import { prisma } from '../prisma/client.js';
import { escopoSolicitacoes } from './acesso.service.js';

export const decisoesPublicas = {
  orderBy: { versaoAnterior: 'asc' },
  select: {
    id: true,
    autor: { select: { id: true, nome: true } },
    criadoEm: true,
    resposta: true,
    statusAnterior: true,
    statusNovo: true,
    versaoAnterior: true,
  },
};

const consultaComDecisoes = { decisoes: decisoesPublicas };

function conflito({ id, status, versao }) {
  return { resultado: 'conflito', solicitacao: { id, status, versao } };
}

function resolverRepeticao(solicitacao, { autor, versao, statusNovo, resposta }) {
  if (!solicitacao) return { resultado: 'inexistente' };

  const anterior = solicitacao.decisoes.find((decisao) => decisao.versaoAnterior === versao);
  if (anterior?.autor?.id === autor.id && anterior.statusNovo === statusNovo && anterior.resposta === resposta) {
    return { resultado: 'repetida', solicitacao };
  }
  return conflito(solicitacao);
}

export async function registrarDecisao(id, decisao) {
  const { autor, versao, statusNovo, resposta } = decisao;
  const where = { AND: [{ id }, escopoSolicitacoes(autor)] };

  return prisma.$transaction(async (tx) => {
    const solicitacao = await tx.solicitacao.findFirst({ where });
    if (!solicitacao) return { resultado: 'inexistente' };

    if (solicitacao.versao !== versao) {
      const atual = await tx.solicitacao.findFirst({ where, include: consultaComDecisoes });
      return resolverRepeticao(atual, decisao);
    }

    const transicaoValida = solicitacao.status === 'PENDENTE' ? statusNovo !== 'PENDENTE' : statusNovo === 'PENDENTE';
    if (!transicaoValida || versao === 2_147_483_647) {
      return conflito(solicitacao);
    }

    const atualizacao = await tx.solicitacao.updateMany({
      where: { ...where, versao, status: solicitacao.status },
      data: {
        status: statusNovo,
        versao: { increment: 1 },
        feedbackResposta: resposta,
      },
    });

    if (atualizacao.count === 0) {
      const atual = await tx.solicitacao.findFirst({ where, include: consultaComDecisoes });
      return resolverRepeticao(atual, decisao);
    }

    await tx.decisao.create({
      data: { solicitacaoId: id, autorId: autor.id, statusAnterior: solicitacao.status, statusNovo, versaoAnterior: versao, resposta },
    });

    const atual = await tx.solicitacao.findUnique({ where: { id }, include: consultaComDecisoes });
    return { resultado: 'registrada', solicitacao: atual };
  }, { isolationLevel: 'ReadCommitted' });
}
