import { UnidadeSaude } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { prisma } from '../prisma/client.js';
import {
  createSession, findAccessSession, findRefreshSession, profileUserSelect, revokeSession, rotateSession,
} from '../services/session.service.js';
import { clearSessionCookies, matchesCsrf, setSessionCookies } from '../utils/session-credentials.js';
import { validatePasswordStrength } from '../utils/password.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const unidades = new Set(Object.values(UnidadeSaude));

function sanitizeInput(input) {
  return typeof input === 'string'
    ? input.replace(/[<>]/g, '').replace(/javascript:/gi, '').replace(/on\w+=/gi, '').trim()
    : undefined;
}

function sessionResponse(req, res, status, user, credentials) {
  setSessionCookies(req, res, credentials);
  return res.status(status).json({ user, csrfToken: credentials.data.csrfToken });
}

function invalidSession(res) {
  return res.status(401).json({ message: 'Sessão inválida ou expirada' });
}

function invalidCsrf(res) {
  return res.status(403).json({ message: 'Token CSRF inválido ou ausente' });
}

function authError(res, message) {
  console.error(message);
  return res.status(500).json({ message });
}

export async function register(req, res) {
  const nome = sanitizeInput(req.body.nome);
  const email = sanitizeInput(req.body.email)?.toLowerCase();
  const senha = req.body.senha;
  const unidadeSaude = sanitizeInput(req.body.unidadeSaude);

  if (!nome || !email || typeof senha !== 'string' || !senha) {
    return res.status(400).json({ message: 'Campos obrigatórios ausentes ou inválidos' });
  }
  if (!emailPattern.test(email)) {
    return res.status(400).json({ message: 'E-mail inválido' });
  }
  if (unidadeSaude && !unidades.has(unidadeSaude)) {
    return res.status(400).json({ message: 'Unidade de saúde inválida' });
  }

  const passwordValidation = validatePasswordStrength(senha);
  if (!passwordValidation.isValid) {
    return res.status(400).json({ message: 'Senha inválida', errors: passwordValidation.errors });
  }

  try {
    const senhaHash = await bcrypt.hash(senha, 12);
    const telefone = sanitizeInput(req.body.telefone) || null;
    const { user, credentials } = await prisma.$transaction(async (db) => {
      const user = await db.usuario.create({
        data: {
          nome,
          email,
          senhaHash,
          tipo: 'SECUNDARIO',
          ativo: true,
          unidadeSaude: unidadeSaude || null,
          telefone,
          cpf: sanitizeInput(req.body.cpf) || null,
          endereco: sanitizeInput(req.body.endereco) || null,
          login: sanitizeInput(req.body.login) || null,
          notificacoesSMS: req.body.notificacoesSMS !== false,
          notificacoesWhatsApp: req.body.notificacoesWhatsApp !== false,
          expoPushToken: sanitizeInput(req.body.expoPushToken) || null,
          telefoneVerificado: false,
        },
        select: profileUserSelect,
      });
      return { user, credentials: await createSession(user.id, db) };
    });

    return sessionResponse(req, res, 201, user, credentials);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ message: 'E-mail, CPF, telefone ou login já cadastrado' });
    }
    return authError(res, 'Erro ao registrar usuário');
  }
}

export async function login(req, res) {
  const email = sanitizeInput(req.body.email)?.toLowerCase();
  const loginField = sanitizeInput(req.body.login);
  const { senha } = req.body;
  const loginOrEmail = email || loginField;

  if (!loginOrEmail || typeof senha !== 'string' || !senha) {
    return res.status(400).json({ message: 'E-mail/login e senha são obrigatórios' });
  }

  try {
    const usuario = await prisma.usuario.findFirst({
      where: { OR: [{ email: loginOrEmail }, { login: loginOrEmail }] },
      select: { ...profileUserSelect, senhaHash: true },
    });

    if (!usuario || !(await bcrypt.compare(senha, usuario.senhaHash))) {
      return res.status(400).json({ message: 'Credenciais inválidas' });
    }
    if (!usuario.ativo) {
      return res.status(403).json({ message: 'Usuário inativo' });
    }

    const session = await prisma.$transaction(async (db) => {
      const [conta] = await db.$queryRaw`
        SELECT "id" FROM "Usuario"
        WHERE "id" = ${usuario.id} AND "ativo" = true AND "senhaHash" = ${usuario.senhaHash}
        FOR UPDATE
      `;
      if (!conta) return null;

      const user = await db.usuario.findUnique({ where: { id: conta.id }, select: profileUserSelect });
      return { user, credentials: await createSession(conta.id, db) };
    });
    if (!session) {
      return res.status(400).json({ message: 'Credenciais inválidas' });
    }
    return sessionResponse(req, res, 200, session.user, session.credentials);
  } catch {
    return authError(res, 'Erro ao logar');
  }
}

export async function me(req, res) {
  try {
    const user = await prisma.usuario.findUnique({
      where: { id: req.user.id, ativo: true },
      select: profileUserSelect,
    });
    if (!user) return invalidSession(res);
    return res.json(user);
  } catch {
    return authError(res, 'Erro ao consultar o perfil');
  }
}

export async function csrf(req, res) {
  try {
    const session = await findRefreshSession(req) || await findAccessSession(req);
    if (!session) return invalidSession(res);
    return res.json({ csrfToken: session.csrfToken });
  } catch {
    return authError(res, 'Erro ao consultar a sessão');
  }
}

export async function updateProfile(req, res) {
  const {
    nome, email, telefone, unidadeSaude, cpf, endereco, senhaAtual, novaSenha,
    notificacoesSMS, notificacoesWhatsApp, expoPushToken,
  } = req.body ?? {};
  const emailNormalizado = sanitizeInput(email)?.toLowerCase();

  if (email && (!emailNormalizado || !emailPattern.test(emailNormalizado))) {
    return res.status(400).json({ message: 'E-mail inválido' });
  }

  try {
    const usuario = await prisma.usuario.findUnique({ where: { id: req.user.id, ativo: true } });
    if (!usuario) return invalidSession(res);

    const unidadeInicial = usuario.tipo === 'SECUNDARIO' && !usuario.unidadeSaude && Boolean(unidadeSaude);
    const podeEscolherUnidade = usuario.tipo === 'ADMIN' || unidadeInicial;
    if (podeEscolherUnidade && unidadeSaude && !unidades.has(unidadeSaude)) {
      return res.status(400).json({ message: 'Unidade de saúde inválida' });
    }

    const telefoneNormalizado = sanitizeInput(telefone);
    const podeEditarNomeEndereco = usuario.tipo !== 'SECUNDARIO';
    const data = {
      nome: podeEditarNomeEndereco ? sanitizeInput(nome) : undefined,
      email: emailNormalizado || undefined,
      telefone: telefoneNormalizado || undefined,
      endereco: podeEditarNomeEndereco ? sanitizeInput(endereco) : undefined,
      cpf: sanitizeInput(cpf) || undefined,
      unidadeSaude: podeEscolherUnidade ? unidadeSaude || undefined : undefined,
      notificacoesSMS: typeof notificacoesSMS === 'boolean' ? notificacoesSMS : undefined,
      notificacoesWhatsApp: typeof notificacoesWhatsApp === 'boolean' ? notificacoesWhatsApp : undefined,
      expoPushToken: expoPushToken === null ? null : sanitizeInput(expoPushToken),
    };
    if (telefoneNormalizado && telefoneNormalizado !== usuario.telefone) {
      data.telefoneVerificado = false;
    }

    const trocarSenha = senhaAtual !== undefined || novaSenha !== undefined;
    if (trocarSenha) {
      if (typeof senhaAtual !== 'string' || typeof novaSenha !== 'string' || !senhaAtual || !novaSenha) {
        return res.status(400).json({ message: 'Informe a senha atual e a nova senha' });
      }
      const passwordValidation = validatePasswordStrength(novaSenha);
      if (!passwordValidation.isValid) {
        return res.status(400).json({ message: 'Senha inválida', errors: passwordValidation.errors });
      }
      if (!(await bcrypt.compare(senhaAtual, usuario.senhaHash))) {
        return res.status(400).json({ message: 'Senha atual incorreta' });
      }
      data.senhaHash = await bcrypt.hash(novaSenha, 12);
    }

    const atualizado = await prisma.$transaction(async (db) => {
      const user = await db.usuario.update({
        where: {
          id: usuario.id,
          ativo: true,
          tipo: usuario.tipo,
          ...(unidadeInicial && { unidadeSaude: null }),
          ...(trocarSenha && { senhaHash: usuario.senhaHash }),
        },
        data,
        select: profileUserSelect,
      });
      if (trocarSenha) {
        await db.sessao.updateMany({
          where: { usuarioId: usuario.id, id: { not: req.sessionId }, revogadaEm: null },
          data: { revogadaEm: new Date() },
        });
      }
      return user;
    });
    return res.json(atualizado);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ message: 'E-mail, CPF ou telefone já cadastrado' });
    }
    if (error.code === 'P2025') {
      return res.status(409).json({ message: 'Perfil alterado durante a edição. Recarregue a página.' });
    }
    return authError(res, 'Erro ao atualizar perfil');
  }
}

export async function refreshToken(req, res) {
  try {
    const session = await findRefreshSession(req);
    if (!session) return invalidSession(res);
    if (!matchesCsrf(req, session.csrfToken)) return invalidCsrf(res);

    const credentials = await rotateSession(session);
    if (!credentials) return invalidSession(res);
    return sessionResponse(req, res, 200, session.usuario, credentials);
  } catch {
    return authError(res, 'Erro ao renovar a sessão');
  }
}

export async function logout(req, res) {
  try {
    const session = await findRefreshSession(req, { allowInactive: true }) || await findAccessSession(req);
    if (!session) return invalidSession(res);
    if (!matchesCsrf(req, session.csrfToken)) return invalidCsrf(res);
    if (!(await revokeSession(session))) return invalidSession(res);

    clearSessionCookies(req, res);
    return res.json({ message: 'Logout realizado com sucesso' });
  } catch {
    return authError(res, 'Erro ao encerrar a sessão');
  }
}
