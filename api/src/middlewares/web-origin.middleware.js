const localOrigins = ['localhost', '127.0.0.1', '[::1]'].flatMap((host) =>
  [5173, 5174, 5175].map((port) => `http://${host}:${port}`)
);

export function isWebOriginAllowed(origin) {
  if (typeof origin !== 'string' || !URL.canParse(origin)) return false;

  const url = new URL(origin);
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin) return false;

  const configured = process.env.WEB_ORIGINS;
  if (configured !== undefined) {
    return configured.split(',').some((allowed) => allowed.trim() === origin);
  }

  return process.env.NODE_ENV !== 'production' && localOrigins.includes(origin);
}

export function rejectUntrustedOrigin(req, res, next) {
  res.vary('Origin');
  const origin = req.get('Origin');
  if (origin !== undefined && !isWebOriginAllowed(origin)) {
    return res.status(403).json({ message: 'Origem não permitida' });
  }
  next();
}

export function requireWebJson(req, res, next) {
  if (!isWebOriginAllowed(req.get('Origin'))) {
    return res.status(403).json({ message: 'Origem não permitida' });
  }
  if (!req.is('application/json')) {
    return res.status(415).json({ message: 'Envie o corpo como application/json' });
  }
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ message: 'Corpo da requisição inválido' });
  }
  next();
}
