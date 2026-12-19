import { validatePasswordStrength } from '../utils/password.js';
import prisma from '../prisma/client.js';
import { escopoUsuarios, lerId, PERFIS_EQUIPE, UNIDADES } from '../services/acesso.service.js';
import { hashPassword } from '../utils/hash.js';

const tiposUsuarios = ['SECUNDARIO', ...PERFIS_EQUIPE];
const mensagemDuplicidade = 'Email, CPF, telefone ou login já cadastrado.';
const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const camposBasicos = {
  id: true,
  nome: true,
  email: true,
  tipo: true,
  ativo: true,
  criadoEm: true,
  atualizadoEm: true,
};
const camposUsuario = {
  ...camposBasicos,
  cpf: true,
  telefone: true,
  endereco: true,
  login: true,
  unidadeSaude: true,
};
const camposEdicao = { ...camposUsuario, telefoneVerificado: true };
const camposBuscaEquipe = { id: true, nome: true, email: true, cpf: true, unidadeSaude: true, tipo: true };

function validarCPF(cpf) {
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;

  for (const tamanho of [9, 10]) {
    const soma = [...cpf.slice(0, tamanho)].reduce(
      (total, digito, indice) => total + Number(digito) * (tamanho + 1 - indice),
      0,
    );
    const resto = (soma * 10) % 11;
    if ((resto === 10 ? 0 : resto) !== Number(cpf[tamanho])) return false;
  }
  return true;
}

function textoPreenchido(valor) {
  return typeof valor === 'string' && valor.trim() !== '';
}

function textoOpcional(valor) {
  return valor == null || typeof valor === 'string';
}

function senhaValida(senha) {
  return typeof senha === 'string' && validatePasswordStrength(senha).isValid;
}

function erroUsuario(res, erro, message) {
  if (erro.code === 'P2025') return usuarioInexistente(res);
  if (erro.code === 'P2002') {
    return res.status(409).json({ message: mensagemDuplicidade });
  }
  if (erro.code === 'P2003') {
    return res.status(409).json({ message: 'O usuário tem registros vinculados.' });
  }
  console.error(message);
  return res.status(500).json({ message });
}

function usuarioInexistente(res) {
  return res.status(404).json({ message: 'Usuário não encontrado.' });
}

function idInvalido(res) {
  return res.status(400).json({ message: 'ID inválido.' });
}

function usuarioNoEscopo(ator, id) {
  return { id, AND: [escopoUsuarios(ator)] };
}

function revogarSessoes(tx, usuarioId) {
  return tx.sessao.updateMany({
    where: { usuarioId, revogadaEm: null },
    data: { revogadaEm: new Date() },
  });
}

function editarUsuario(where, select, obterDados) {
  return prisma.$transaction(async (tx) => {
    const { id } = await tx.usuario.findUniqueOrThrow({ where, select: { id: true } });
    // O login também bloqueia este usuário antes de criar uma sessão.
    await tx.$queryRaw`SELECT "id" FROM "Usuario" WHERE "id" = ${id} FOR UPDATE`;
    const atual = await tx.usuario.findUniqueOrThrow({ where, select });
    const data = obterDados(atual);
    if (data === null) return null;
    if (Object.keys(data).length === 0) return atual;

    const atualizado = await tx.usuario.update({ where, data, select });
    if (data.tipo !== undefined && data.tipo !== atual.tipo) await revogarSessoes(tx, id);
    return atualizado;
  }, { isolationLevel: 'ReadCommitted' });
}

export async function createUsuario(req, res) {
  const {
    nome, email, senha, cpf, tipo = 'SECUNDARIO', unidadeSaude, telefone, endereco,
    login, notificacoesSMS, notificacoesWhatsApp,
  } = req.body ?? {};
  const ator = req.user;
  const primario = ator.tipo === 'PRIMARIO';

  if (primario && (!UNIDADES.includes(ator.unidadeSaude) || tipo !== 'SECUNDARIO' ||
      (unidadeSaude && unidadeSaude !== ator.unidadeSaude))) {
    return res.status(403).json({ message: 'Você só pode cadastrar cidadãos da sua unidade.' });
  }
  if (!tiposUsuarios.includes(tipo) || (unidadeSaude && !UNIDADES.includes(unidadeSaude))) {
    return res.status(400).json({ message: 'Perfil ou unidade inválidos.' });
  }

  if (![nome, email, cpf, telefone, endereco, login].every(textoOpcional) ||
      !textoOpcional(unidadeSaude) ||
      [notificacoesSMS, notificacoesWhatsApp].some((valor) => valor !== undefined && typeof valor !== 'boolean')) {
    return res.status(400).json({ message: 'Dados de cadastro inválidos.' });
  }
  if (!senhaValida(senha)) {
    return res.status(400).json({ message: 'Use no mínimo 8 caracteres e até 72 bytes, com maiúscula, minúscula, número e símbolo.' });
  }

  const modoSimplificado = ator.tipo === 'ADMIN' && !nome && !email && !cpf && textoPreenchido(login);
  const cpfLimpo = cpf?.replace(/\D/g, '');
  if (!modoSimplificado && (!textoPreenchido(nome) || !textoPreenchido(email) || !cpfLimpo)) {
    return res.status(400).json({ message: 'Campos obrigatórios: nome, email, senha e CPF.' });
  }
  if (!modoSimplificado && !emailValido.test(email.trim())) {
    return res.status(400).json({ message: 'Email inválido.' });
  }
  if (!modoSimplificado && !validarCPF(cpfLimpo)) {
    return res.status(400).json({ message: 'CPF inválido.' });
  }

  try {
    const telefoneLimpo = telefone?.trim() || null;
    const senhaHash = await hashPassword(senha);
    const loginLimpo = login?.trim() || null;

    const novo = await prisma.usuario.create({
      data: {
        nome: modoSimplificado ? loginLimpo : nome.trim(),
        email: modoSimplificado ? loginLimpo.toLowerCase() + '@temp.local' : email.trim().toLowerCase(),
        senhaHash,
        cpf: modoSimplificado ? null : cpfLimpo,
        tipo,
        unidadeSaude: primario ? ator.unidadeSaude : unidadeSaude || null,
        telefone: telefoneLimpo,
        endereco: endereco?.trim() || null,
        login: loginLimpo,
        notificacoesSMS: notificacoesSMS ?? true,
        notificacoesWhatsApp: notificacoesWhatsApp ?? true,
        telefoneVerificado: false,
      },
      select: { ...camposUsuario, notificacoesSMS: true, notificacoesWhatsApp: true },
    });
    return res.status(201).json(novo);
  } catch (erro) {
    return erroUsuario(res, erro, 'Erro ao criar usuário.');
  }
}

export async function getUsuarios(req, res) {
  const { q, visao } = req.query;
  if ((q !== undefined && typeof q !== 'string') || (visao !== undefined && visao !== 'busca')) {
    return res.status(400).json({ message: 'Busca inválida.' });
  }
  const termo = q?.trim();
  if (visao === 'busca' && !termo) return res.json([]);

  try {
    const where = { AND: [escopoUsuarios(req.user)] };
    if (termo) {
      const busca = { contains: termo, mode: 'insensitive' };
      where.OR = [
        { nome: busca },
        { email: busca },
        { cpf: busca },
        { telefone: busca },
        { login: busca },
      ];
    }

    const usuarios = await prisma.usuario.findMany({
      where,
      select: req.user.tipo === 'ADMIN' && visao === undefined ? camposUsuario : camposBuscaEquipe,
      orderBy: [{ nome: 'asc' }, { id: 'asc' }],
    });
    return res.json(usuarios);
  } catch (erro) {
    return erroUsuario(res, erro, 'Erro ao listar usuários.');
  }
}

// Atualiza os dados cadastrais e, quando autorizado, o tipo na mesma transação.
export async function updateUsuario(req, res) {
  const id = lerId(req.params.id);
  if (id === null) return idInvalido(res);

  const ator = req.user;
  const { nome, email, telefone, endereco, cpf, login, unidadeSaude, tipo } = req.body ?? {};
  if (ator.tipo === 'PRIMARIO' && (
    (unidadeSaude !== undefined && unidadeSaude !== ator.unidadeSaude) ||
    (tipo !== undefined && tipo !== 'SECUNDARIO')
  )) {
    return res.status(403).json({ message: 'Você só pode editar cidadãos da sua unidade.' });
  }
  if (ator.tipo === 'ADMIN' && tipo !== undefined && !tiposUsuarios.includes(tipo)) {
    return res.status(400).json({ message: 'Tipo de usuário inválido.' });
  }

  if ([nome, email].some((valor) => valor !== undefined && !textoPreenchido(valor)) ||
      ![telefone, endereco, cpf, login].every(textoOpcional) ||
      (unidadeSaude != null && unidadeSaude !== '' && !UNIDADES.includes(unidadeSaude))) {
    return res.status(400).json({ message: 'Dados de cadastro inválidos.' });
  }
  if (email !== undefined && !emailValido.test(email.trim())) {
    return res.status(400).json({ message: 'Email inválido.' });
  }

  const data = {};
  if (nome !== undefined) data.nome = nome.trim();
  if (email !== undefined) data.email = email.trim().toLowerCase();
  if (telefone !== undefined) data.telefone = telefone?.trim() || null;
  if (endereco !== undefined) data.endereco = endereco?.trim() || null;
  if (cpf !== undefined) data.cpf = cpf?.replace(/\D/g, '') || null;
  if (login !== undefined) data.login = login?.trim() || null;
  if (ator.tipo === 'ADMIN') {
    if (unidadeSaude !== undefined) data.unidadeSaude = unidadeSaude || null;
    if (tipo !== undefined) data.tipo = tipo;
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ message: 'Nenhum campo para atualizar.' });
  }

  try {
    const atualizado = await editarUsuario(usuarioNoEscopo(ator, id), camposEdicao, (atual) => {
      if (cpf?.trim() && (!data.cpf || (data.cpf !== atual.cpf && !validarCPF(data.cpf)))) return null;

      if (data.tipo === atual.tipo) delete data.tipo;
      if (telefone !== undefined) {
        if (data.telefone === atual.telefone) delete data.telefone;
        else data.telefoneVerificado = false;
      }
      return data;
    });
    if (!atualizado) return res.status(400).json({ message: 'CPF inválido.' });
    return res.json(atualizado);
  } catch (erro) {
    return erroUsuario(res, erro, 'Erro ao atualizar usuário.');
  }
}

export async function toggleAtivo(req, res) {
  const id = lerId(req.params.id);
  if (id === null) return idInvalido(res);
  const { ativo } = req.body ?? {};
  if (ativo !== undefined && typeof ativo !== 'boolean') {
    return res.status(400).json({ message: 'A situação do usuário é inválida.' });
  }

  try {
    const where = usuarioNoEscopo(req.user, id);
    const atualizado = await prisma.$transaction(async (tx) => {
      if (ativo === undefined) {
        const usuario = await tx.usuario.findUniqueOrThrow({ where, select: { ativo: true } });
        where.ativo = usuario.ativo;
      }

      const novoAtivo = ativo ?? !where.ativo;
      const usuario = await tx.usuario.update({ where, data: { ativo: novoAtivo }, select: camposBasicos });
      if (!novoAtivo) await revogarSessoes(tx, id);
      return usuario;
    });
    return res.json(atualizado);
  } catch (erro) {
    return erroUsuario(res, erro, 'Erro ao alternar status do usuário.');
  }
}

export async function changeRole(req, res) {
  const id = lerId(req.params.id);
  if (id === null) return idInvalido(res);
  const { tipo } = req.body ?? {};
  if (!tiposUsuarios.includes(tipo)) return res.status(400).json({ message: 'Tipo de usuário inválido.' });

  try {
    const atualizado = await editarUsuario({ id }, camposBasicos, (atual) => atual.tipo === tipo ? {} : { tipo });
    return res.json(atualizado);
  } catch (erro) {
    return erroUsuario(res, erro, 'Erro ao mudar tipo do usuário.');
  }
}

export async function changePassword(req, res) {
  const id = lerId(req.params.id);
  if (id === null) return idInvalido(res);
  const { novaSenha } = req.body ?? {};
  if (!senhaValida(novaSenha)) {
    return res.status(400).json({ message: 'Use no mínimo 8 caracteres e até 72 bytes, com maiúscula, minúscula, número e símbolo.' });
  }

  try {
    const senhaHash = await hashPassword(novaSenha);
    await prisma.$transaction(async (tx) => {
      await tx.usuario.update({ where: { id }, data: { senhaHash }, select: { id: true } });
      await revogarSessoes(tx, id);
    });
    return res.json({ message: 'Senha alterada com sucesso.' });
  } catch (erro) {
    return erroUsuario(res, erro, 'Erro ao alterar senha do usuário.');
  }
}

export async function deleteUsuario(req, res) {
  const id = lerId(req.params.id);
  if (id === null) return idInvalido(res);
  if (id === req.user.id) {
    return res.status(400).json({ message: 'Você não pode deletar sua própria conta.' });
  }

  try {
    await prisma.usuario.delete({ where: { id }, select: { id: true } });
    return res.json({ message: 'Usuário deletado com sucesso.' });
  } catch (erro) {
    return erroUsuario(res, erro, 'Erro ao deletar usuário.');
  }
}
