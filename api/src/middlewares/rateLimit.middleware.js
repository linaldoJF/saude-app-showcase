import rateLimit from 'express-rate-limit';

// ========== RATE LIMITING CONFIGURATION ==========
// Proteção contra ataques de força bruta e abuso

// Rate Limiting global - Proteção geral
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200, // Máximo 200 requisições por IP
  message: { 
    error: 'Muitas requisições deste IP',
    message: 'Tente novamente em 15 minutos',
    retryAfter: 15 * 60 
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Skip health check routes
  skip: (req) => ['/', '/health', '/ready'].includes(req.path),
});

// Rate limit para login - MUITO restritivo (previne brute force)
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 5, // Máximo 5 tentativas de login por IP
  message: { 
    error: 'Muitas tentativas de login',
    message: 'Sua conta foi temporariamente bloqueada. Tente novamente em 15 minutos',
    retryAfter: 15 * 60 
  },
  skipSuccessfulRequests: true, // Não conta logins bem-sucedidos
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit para registro - Evitar spam de contas
export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 3, // Máximo 3 registros por IP por hora
  message: { 
    error: 'Muitas tentativas de registro',
    message: 'Tente novamente em 1 hora',
    retryAfter: 60 * 60 
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit para APIs sensíveis (SMS, notificações, refresh token)
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 10, // Máximo 10 requisições
  message: { 
    error: 'Muitas requisições para esta API',
    message: 'Tente novamente em 15 minutos',
    retryAfter: 15 * 60 
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit para refresh token - Moderado
export const refreshTokenLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 20, // Máximo 20 refreshs por janela
  message: { 
    error: 'Muitas solicitações de refresh token',
    message: 'Tente novamente em 15 minutos',
    retryAfter: 15 * 60 
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limit para ações administrativas
export const adminLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 50, // Máximo 50 ações admin por hora
  message: { 
    error: 'Muitas ações administrativas',
    message: 'Tente novamente em 1 hora',
    retryAfter: 60 * 60 
  },
  standardHeaders: true,
  legacyHeaders: false,
});
