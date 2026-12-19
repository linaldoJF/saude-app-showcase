import { UnidadeSaude } from '@prisma/client';

export const TIPOS_MEDICOS = ['SERVICO', 'EXAME'];
export const TIPOS_ESPECIALISTAS = ['FISIOTERAPIA', 'NUTRICIONISTA', 'PSICOLOGO', 'CRAS', 'MEDICAMENTOS'];
export const PERFIS_EQUIPE = ['ADMIN', 'PRIMARIO', ...TIPOS_ESPECIALISTAS];
export const UNIDADES = Object.values(UnidadeSaude);

const nenhumRegistro = { id: { in: [] } };

export function escopoSolicitacoes(usuario) {
  if (usuario.tipo === 'ADMIN') return {};
  if (usuario.tipo === 'SECUNDARIO') return { usuarioId: usuario.id };
  if (!UNIDADES.includes(usuario.unidadeSaude)) return nenhumRegistro;
  if (usuario.tipo === 'PRIMARIO') {
    return { confirmUnidade: usuario.unidadeSaude, tipo: { in: TIPOS_MEDICOS } };
  }
  if (TIPOS_ESPECIALISTAS.includes(usuario.tipo)) {
    return { confirmUnidade: usuario.unidadeSaude, tipo: usuario.tipo };
  }
  return nenhumRegistro;
}

export function escopoUsuarios(usuario) {
  if (usuario.tipo === 'ADMIN') return {};
  if (usuario.tipo === 'PRIMARIO' && UNIDADES.includes(usuario.unidadeSaude)) {
    return { tipo: 'SECUNDARIO', unidadeSaude: usuario.unidadeSaude };
  }
  return nenhumRegistro;
}

export function lerId(valor) {
  if (typeof valor !== 'string' || !/^\d+$/.test(valor)) return null;
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 && id <= 2_147_483_647 ? id : null;
}
