import { prisma } from '../prisma/client.js';
import { escopoSolicitacoes } from './acesso.service.js';

export function consultarStatusHistorico(ator, id) {
  return prisma.solicitacao.findFirst({
    where: { AND: [escopoSolicitacoes(ator), { id }] },
    select: { id: true, tipo: true, tipoServico: true, status: true, atualizadoEm: true },
  });
}
