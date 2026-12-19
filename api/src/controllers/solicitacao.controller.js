import { prisma } from '../prisma/client.js';
import { sendStatusChangeNotification } from '../services/notification.service.js';
import {
  escopoSolicitacoes,
  lerId,
  TIPOS_ESPECIALISTAS,
  TIPOS_MEDICOS,
  UNIDADES,
} from '../services/acesso.service.js';
import { decisoesPublicas, registrarDecisao } from '../services/decisao.service.js';
import { lerPaginacaoSolicitacoes, proximoCursorSolicitacoes } from '../utils/cursor-solicitacoes.js';
import { consultarStatusHistorico } from '../services/historico-status.service.js';

const tiposSolicitacao = [...TIPOS_MEDICOS, ...TIPOS_ESPECIALISTAS];
const servicosMedicos = ['CLINICO_GERAL', 'PEDIATRIA', 'GINECOLOGIA', 'ODONTOLOGIA'];
const servicosCadastrados = [...servicosMedicos, ...TIPOS_ESPECIALISTAS];

const camposCidadao = {
  id: true,
  tipo: true,
  tipoServico: true,
  status: true,
  descricao: true,
  confirmUnidade: true,
  criadoEm: true,
  atualizadoEm: true,
  feedbackResposta: true,
  versao: true,
};
const identidadeEquipe = {
  confirmNome: true,
  usuario: { select: { nome: true } },
};
const camposFilaEquipe = {
  id: true, tipo: true, tipoServico: true, status: true, criadoEm: true, confirmUnidade: true, versao: true,
  ...identidadeEquipe,
};
const camposHistoricoEquipe = { ...camposCidadao, ...identidadeEquipe };
const camposDetalheEquipe = {
  ...camposHistoricoEquipe,
  confirmCpf: true,
  usuario: { select: { nome: true, email: true, cpf: true, telefone: true } },
};

const mensagemDuplicidade = 'Já existe uma solicitação pendente deste tipo para o cidadão.';

function erroInterno(res, message) {
  console.error(message);
  return res.status(500).json({ message });
}

export async function criarSolicitacao(req, res) {
  const { tipo: tipoEnviado = 'SERVICO', tipoServico, descricao } = req.body ?? {};
  const tipo = typeof tipoEnviado === 'string' ? tipoEnviado.toUpperCase() : null;
  if (!tiposSolicitacao.includes(tipo)) {
    return res.status(400).json({ message: 'Tipo de solicitação inválido.' });
  }
  if ((tipo === 'SERVICO' && !servicosMedicos.includes(tipoServico)) ||
      (tipo !== 'SERVICO' && tipoServico != null)) {
    return res.status(400).json({ message: 'Tipo de serviço incompatível com a solicitação.' });
  }
  if (descricao != null && typeof descricao !== 'string') {
    return res.status(400).json({ message: 'Descrição inválida.' });
  }

  try {
    const usuarioId = req.user.id;
    const usuario = await prisma.usuario.findFirst({
      where: { id: usuarioId, ativo: true, tipo: 'SECUNDARIO' },
      select: { unidadeSaude: true, nome: true, cpf: true },
    });
    if (!usuario) return res.status(404).json({ message: 'Usuário não encontrado.' });
    if (!usuario.unidadeSaude) {
      return res.status(400).json({
        message: 'Você não possui unidade de saúde cadastrada. Atualize seu perfil antes de fazer solicitações.',
      });
    }

    const nova = await prisma.solicitacao.create({
      data: {
        usuarioId,
        tipo,
        tipoServico: tipoServico ?? null,
        descricao,
        confirmNome: usuario.nome,
        confirmCpf: usuario.cpf,
        confirmUnidade: usuario.unidadeSaude,
      },
    });
    return res.status(201).json(nova);
  } catch (error) {
    if (error.code === 'P2002') return res.status(409).json({ message: mensagemDuplicidade });
    return erroInterno(res, 'Erro ao criar solicitação.');
  }
}

function filtroConsultas(usuario, { q, unidade, tipo, tipoServico }) {
  if ((q !== undefined && typeof q !== 'string') ||
      (unidade !== undefined && unidade !== '' && !UNIDADES.includes(unidade)) ||
      (tipo !== undefined && tipo !== '' && !tiposSolicitacao.includes(tipo) && tipo !== 'ESPECIALISTAS') ||
      (tipoServico !== undefined && tipoServico !== '' && !servicosCadastrados.includes(tipoServico))) {
    return null;
  }

  const filtro = {};
  if (unidade) filtro.confirmUnidade = unidade;
  if (tipo === 'ESPECIALISTAS') {
    filtro.tipo = { in: ['FISIOTERAPIA', 'NUTRICIONISTA', 'PSICOLOGO'] };
  } else if (tipo) {
    filtro.tipo = tipo;
  }
  if (tipoServico) filtro.tipoServico = tipoServico;

  const termo = q?.trim();
  if (termo) {
    const busca = { contains: termo, mode: 'insensitive' };
    filtro.OR = [
      { confirmNome: busca },
      { confirmCpf: busca },
      { usuario: { nome: busca } },
      { usuario: { email: busca } },
      { usuario: { cpf: busca } },
    ];
    const usuarioId = lerId(termo);
    if (usuarioId !== null) filtro.OR.push({ usuarioId });
  }

  return { AND: [escopoSolicitacoes(usuario), filtro] };
}

async function responderPaginaEquipe(req, res, { where, grupo, mensagemErro, vazio = false }) {
  const paginacao = lerPaginacaoSolicitacoes(req.query, [grupo, req.user.id, req.user.tipo, where]);
  if (!paginacao) return res.status(400).json({ message: 'Cursor ou limite inválido.' });
  if (vazio) return res.json([]);

  const { depois, limite, chave } = paginacao;
  const recorte = depois ? {
    AND: [where, {
      criadoEm: { lte: depois.criadoEm },
      OR: [
        { criadoEm: { lt: depois.criadoEm } },
        { criadoEm: depois.criadoEm, id: { lt: depois.id } },
      ],
    }],
  } : where;
  try {
    const registros = await prisma.solicitacao.findMany({
      where: recorte,
      orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }],
      select: camposFilaEquipe,
      take: limite + 1,
    });
    if (registros.length > limite) {
      registros.pop();
      res.set('X-Next-Cursor', proximoCursorSolicitacoes(registros.at(-1), chave));
    }
    return res.json(registros);
  } catch {
    return erroInterno(res, mensagemErro);
  }
}

export function listarPendentes(req, res) {
  const where = filtroConsultas(req.user, req.query);
  if (!where) return res.status(400).json({ message: 'Filtros inválidos.' });
  return responderPaginaEquipe(req, res, {
    where: { ...where, status: 'PENDENTE' },
    grupo: 'pendentes',
    mensagemErro: 'Erro ao carregar pendentes.',
  });
}

export async function minhasSolicitacoes(req, res) {
  try {
    const minhas = await prisma.solicitacao.findMany({
      where: { AND: [escopoSolicitacoes(req.user), { usuarioId: req.user.id }] },
      orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }],
      select: { ...camposCidadao, decisoes: decisoesPublicas },
    });
    return res.json(minhas);
  } catch {
    return erroInterno(res, 'Erro ao listar minhas solicitações.');
  }
}

async function decidirSolicitacao(req, res, statusNovo) {
  const id = lerId(req.params.id);
  const { versao, feedback } = req.body ?? {};
  if (id === null) return res.status(400).json({ message: 'ID inválido.' });
  if (!Number.isInteger(versao) || versao < 0 || versao > 2_147_483_647) {
    return res.status(400).json({ message: 'Informe uma versão inteira válida.' });
  }
  if (feedback != null && typeof feedback !== 'string') {
    return res.status(400).json({ message: 'Feedback inválido.' });
  }

  const resposta = feedback?.trim() || null;
  if (statusNovo !== 'PENDENTE' && !resposta) {
    return res.status(400).json({ message: 'Feedback é obrigatório.' });
  }

  try {
    const { resultado, solicitacao } = await registrarDecisao(id, { autor: req.user, versao, statusNovo, resposta });
    if (resultado === 'inexistente') {
      return res.status(404).json({ message: 'Solicitação não encontrada.' });
    }
    if (resultado === 'conflito') {
      return res.status(409).json({
        message: 'A solicitação já mudou ou não permite esta decisão. Confira a situação atual.',
        solicitacao,
      });
    }

    if (resultado === 'registrada') {
      await sendStatusChangeNotification(id, solicitacao);
    }

    return res.json(solicitacao);
  } catch (error) {
    if (error.code === 'P2002' && statusNovo === 'PENDENTE') {
      return res.status(409).json({ message: mensagemDuplicidade });
    }
    return erroInterno(res, 'Erro ao registrar decisão.');
  }
}

export function aprovarSolicitacao(req, res) {
  return decidirSolicitacao(req, res, 'APROVADA');
}

export function rejeitarSolicitacao(req, res) {
  return decidirSolicitacao(req, res, 'REJEITADA');
}

export function pendenteSolicitacao(req, res) {
  return decidirSolicitacao(req, res, 'PENDENTE');
}

export async function resumoSolicitacoes(req, res) {
  const where = filtroConsultas(req.user, req.query);
  if (!where) return res.status(400).json({ message: 'Filtros inválidos.' });

  try {
    const grupos = await prisma.solicitacao.groupBy({ by: ['status'], where, _count: { _all: true } });
    const totais = new Map(grupos.map(({ status, _count }) => [status, _count._all]));
    return res.json({
      pendentes: totais.get('PENDENTE') ?? 0,
      aprovadas: totais.get('APROVADA') ?? 0,
      rejeitadas: totais.get('REJEITADA') ?? 0,
    });
  } catch {
    return erroInterno(res, 'Erro ao carregar resumo.');
  }
}

export async function historicoSolicitacoes(req, res) {
  const id = req.query.id === undefined ? undefined : lerId(req.query.id);
  if (id === null) return res.status(400).json({ message: 'ID inválido.' });
  const { visao } = req.query;
  if (visao !== undefined && (visao !== 'status' || id === undefined ||
      Object.keys(req.query).some((campo) => campo !== 'id' && campo !== 'visao'))) {
    return res.status(400).json({ message: 'Para consultar status, informe apenas a visão status e o ID.' });
  }
  const where = filtroConsultas(req.user, req.query);
  if (!where) return res.status(400).json({ message: 'Filtros inválidos.' });
  let campos = camposCidadao;
  if (req.user.tipo !== 'SECUNDARIO') campos = id === undefined ? camposHistoricoEquipe : camposDetalheEquipe;
  try {
    if (visao === 'status') {
      const resultado = await consultarStatusHistorico(req.user, id);
      return res.json(resultado ? [resultado] : []);
    }
    const historico = await prisma.solicitacao.findMany({
      where: { ...where, id },
      orderBy: [{ atualizadoEm: 'desc' }, { id: 'desc' }],
      select: { ...campos, decisoes: decisoesPublicas },
    });
    return res.json(historico);
  } catch {
    return erroInterno(res, 'Erro ao carregar histórico.');
  }
}

export function buscarSolicitacoes(req, res) {
  const where = filtroConsultas(req.user, req.query);
  if (!where) return res.status(400).json({ message: 'Filtros inválidos.' });
  return responderPaginaEquipe(req, res, {
    where, grupo: 'busca', mensagemErro: 'Erro ao buscar solicitações.',
    vazio: !req.query.q?.trim(),
  });
}
