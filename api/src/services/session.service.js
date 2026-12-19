import { prisma } from '../prisma/client.js';
import { createCredentials, readCredential, SESSION_TTL } from '../utils/session-credentials.js';

export const meUserSelect = {
  id: true,
  nome: true,
  email: true,
  tipo: true,
  ativo: true,
  unidadeSaude: true,
  expoPushToken: true,
};

export const profileUserSelect = {
  ...meUserSelect,
  cpf: true,
  telefone: true,
  telefoneVerificado: true,
  endereco: true,
  notificacoesSMS: true,
  notificacoesWhatsApp: true,
  notificacoesEmail: true,
  login: true,
  criadoEm: true,
  atualizadoEm: true,
};

function validSessionWhere(now) {
  return {
    revogadaEm: null,
    expiraEm: { gt: now },
    criadaEm: { gt: new Date(now.getTime() - SESSION_TTL) },
  };
}

export async function createSession(usuarioId, db = prisma) {
  const now = new Date();
  const credentials = createCredentials(now);
  await db.sessao.create({ data: { usuarioId, criadaEm: now, ...credentials.data } });
  return credentials;
}

export async function findAccessSession(req) {
  const acessoHash = readCredential(req, 'access');
  if (!acessoHash) return null;

  const now = new Date();
  return prisma.sessao.findFirst({
    where: {
      acessoHash,
      acessoExpiraEm: { gt: now },
      usuario: { ativo: true },
      ...validSessionWhere(now),
    },
    select: { id: true, csrfToken: true, usuario: { select: meUserSelect } },
  });
}

export async function findRefreshSession(req, { allowInactive = false } = {}) {
  const renovacaoHash = readCredential(req, 'refresh');
  if (!renovacaoHash) return null;

  return prisma.sessao.findFirst({
    where: {
      renovacaoHash,
      ...validSessionWhere(new Date()),
      ...(!allowInactive && { usuario: { ativo: true } }),
    },
    select: {
      id: true,
      renovacaoHash: true,
      csrfToken: true,
      criadaEm: true,
      usuario: { select: profileUserSelect },
    },
  });
}

export async function rotateSession(session) {
  const now = new Date();
  const credentials = createCredentials(now, session.criadaEm, session.csrfToken);
  const { count } = await prisma.sessao.updateMany({
    where: {
      id: session.id,
      renovacaoHash: session.renovacaoHash,
      usuario: { ativo: true },
      ...validSessionWhere(now),
    },
    data: credentials.data,
  });
  return count === 1 ? credentials : null;
}

export async function revokeSession(session) {
  const now = new Date();
  const { count } = await prisma.sessao.updateMany({
    where: {
      id: session.id,
      ...validSessionWhere(now),
    },
    data: { revogadaEm: now },
  });
  return count === 1;
}
