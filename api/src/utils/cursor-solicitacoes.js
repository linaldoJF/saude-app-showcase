import { createHash } from 'node:crypto';
import { lerId } from '../services/acesso.service.js';

const limiteMaximo = 50;
const dataIso = /^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

export function lerPaginacaoSolicitacoes(query, escopo) {
  const { cursor, limite: parametroLimite } = query;
  const limite = parametroLimite === undefined ? limiteMaximo : lerId(parametroLimite);
  if (limite === null || limite > limiteMaximo) return null;

  const chave = createHash('sha256').update(JSON.stringify(escopo)).digest('base64url');
  if (cursor === undefined) return { limite, chave, depois: null };
  if (typeof cursor !== 'string' || !/^[A-Za-z0-9_-]{1,160}$/.test(cursor)) return null;

  try {
    const bytes = Buffer.from(cursor, 'base64url');
    if (bytes.toString('base64url') !== cursor) return null;
    const campos = JSON.parse(bytes.toString('utf8'));
    if (!Array.isArray(campos) || campos.length !== 3) return null;
    const [data, id, chaveCursor] = campos;
    if (chaveCursor !== chave || typeof data !== 'string' || !dataIso.test(data)
        || !Number.isInteger(id) || id < 1 || id > 2_147_483_647) {
      return null;
    }
    const criadoEm = new Date(data);
    if (!Number.isFinite(criadoEm.getTime()) || criadoEm.toISOString() !== data) return null;
    return { limite, chave, depois: { criadoEm, id } };
  } catch {
    return null;
  }
}

export function proximoCursorSolicitacoes({ criadoEm, id }, chave) {
  return Buffer.from(JSON.stringify([criadoEm.toISOString(), id, chave])).toString('base64url');
}
