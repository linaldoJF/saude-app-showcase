import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import helmet from 'helmet';
import hpp from 'hpp';
import { globalLimiter } from './middlewares/rateLimit.middleware.js';
import { isWebOriginAllowed, rejectUntrustedOrigin } from './middlewares/web-origin.middleware.js';
import authRoutes from './routes/auth.routes.js';
import usuarioRoutes from './routes/usuario.routes.js';
import solicitacaoRoutes from './routes/solicitacao.routes.js';
import { observabilidadeHttp, obterMetricas } from './middlewares/observabilidade.middleware.js';
import { authMiddleware, authorizeRoles } from './middlewares/auth.middleware.js';
import { health, readiness } from './controllers/health.controller.js';

const app = express();
app.use(observabilidadeHttp);

// Confie apenas nos endereços dos proxies configurados pelo operador.
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", 'https:', 'data:'],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  noSniff: true,
  xssFilter: true,
  hidePoweredBy: true,
}));

app.use(rejectUntrustedOrigin);
app.use(cors({
  origin: (origin, callback) => callback(null, isWebOriginAllowed(origin)),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  exposedHeaders: ['X-Next-Cursor', 'X-Correlation-ID'],
  maxAge: 86400,
}));

app.use(hpp());
app.use(compression());
app.use(globalLimiter);
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

app.get('/health', health);
app.get('/ready', readiness);
app.get('/metrics', authMiddleware, authorizeRoles('ADMIN'), obterMetricas);

app.use('/auth', authRoutes);
app.use('/usuarios', usuarioRoutes);
app.use('/solicitacoes', solicitacaoRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'Servidor rodando com sucesso 🚀' });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Rota não encontrada' });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status === 400) return res.status(400).json({ message: 'Corpo da requisição inválido' });
  if (error.status === 413) return res.status(413).json({ message: 'Corpo da requisição excede o limite' });
  if (error.status === 415) return res.status(415).json({ message: 'Formato da requisição inválido' });

  console.error('Erro inesperado ao processar requisição');
  return res.status(500).json({ message: 'Erro ao processar requisição' });
});

export default app;
