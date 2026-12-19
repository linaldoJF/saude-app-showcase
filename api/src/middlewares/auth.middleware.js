import { findAccessSession } from '../services/session.service.js';
import { matchesCsrf } from '../utils/session-credentials.js';

const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

export async function authMiddleware(req, res, next) {
  res.set('Cache-Control', 'no-store');

  try {
    const session = await findAccessSession(req);
    if (!session) {
      return res.status(401).json({ message: 'Sessão inválida ou expirada' });
    }
    if (!safeMethods.has(req.method) && !matchesCsrf(req, session.csrfToken)) {
      return res.status(403).json({ message: 'Token CSRF inválido ou ausente' });
    }

    req.user = session.usuario;
    req.sessionId = session.id;
    next();
  } catch {
    console.error('Erro ao verificar a sessão');
    return res.status(500).json({ message: 'Erro ao verificar a sessão' });
  }
}

export function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user?.ativo || !roles.includes(req.user.tipo)) {
      return res.status(403).json({ message: 'Acesso negado' });
    }
    next();
  };
}
