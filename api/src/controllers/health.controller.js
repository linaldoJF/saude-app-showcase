import { prisma } from '../prisma/client.js';
import { medirEtapa } from '../middlewares/observabilidade.middleware.js';

export function health(_req, res) {
  res.set('Cache-Control', 'no-store').json({ status: 'ok' });
}

export function criarReadiness(consulta, timeoutMs = 1_000) {
  let emCurso;
  return async function readiness(req, res) {
    res.set('Cache-Control', 'no-store');
    let timer;
    try {
      await medirEtapa(req, 'postgres', async () => {
        // Compartilha a consulta em curso, inclusive quando a resposta HTTP já expirou.
        emCurso ??= Promise.resolve().then(consulta).finally(() => { emCurso = undefined; });
        const prazo = new Promise((_, reject) => {
          timer = setTimeout(() => reject(Object.assign(new Error(), { codigo: 'timeout' })), timeoutMs);
        });
        await Promise.race([emCurso, prazo]);
      });
      return res.json({ status: 'pronto' });
    } catch { return res.status(503).json({ status: 'indisponivel' }); }
    finally { clearTimeout(timer); }
  };
}

export const readiness = criarReadiness(() => prisma.$queryRaw`SELECT 1`);
