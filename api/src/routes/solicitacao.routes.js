// backend/src/routes/solicitacao.routes.js
import { Router } from 'express';
import {
  criarSolicitacao,
  listarPendentes,
  minhasSolicitacoes,
  aprovarSolicitacao,
  rejeitarSolicitacao,
  pendenteSolicitacao,
  resumoSolicitacoes,
  historicoSolicitacoes,
  buscarSolicitacoes,
} from '../controllers/solicitacao.controller.js';
import { authMiddleware, authorizeRoles } from '../middlewares/auth.middleware.js';
import { apiLimiter } from '../middlewares/rateLimit.middleware.js';
import { requireWebJson } from '../middlewares/web-origin.middleware.js';
import { buscarAssistenteHistorico, configurarAssistenteHistorico, consultarAssistenteHistorico } from '../controllers/assistente-historico.controller.js';
import { PERFIS_EQUIPE } from '../services/acesso.service.js';

const router = Router();
const autorizarEquipe = authorizeRoles(...PERFIS_EQUIPE);

/**
 * ROTAS DE SOLICITAÇÕES
 * ------------------------------------------------------
 * SECUNDARIO → criar / listar próprias
 * Equipe → consultar e decidir no escopo do perfil
 * ------------------------------------------------------
 */

// Criar nova solicitação (SECUNDARIO)
router.post('/', authMiddleware, authorizeRoles('SECUNDARIO'), criarSolicitacao);

// Listar solicitações pendentes (ADMIN / PRIMARIO / Especializados)
router.get('/pendentes', authMiddleware, autorizarEquipe, listarPendentes);

// Minhas solicitações (do usuário autenticado)
router.get('/minhas', authMiddleware, minhasSolicitacoes);

// Aprovar solicitação (ADMIN / PRIMARIO / Especializados)
router.patch('/:id/aprovar', authMiddleware, autorizarEquipe, aprovarSolicitacao);

// Rejeitar solicitação (ADMIN / PRIMARIO / Especializados)
router.patch('/:id/rejeitar', authMiddleware, autorizarEquipe, rejeitarSolicitacao);

// Marcar como PENDENTE (ADMIN / PRIMARIO / Especializados)
router.patch('/:id/pendente', authMiddleware, autorizarEquipe, pendenteSolicitacao);

// Resumo de solicitações (ADMIN / PRIMARIO / Especializados)
router.get('/resumo', authMiddleware, autorizarEquipe, resumoSolicitacoes);

// Histórico de solicitações e decisões no escopo do perfil
router.get('/historico', authMiddleware, authorizeRoles('SECUNDARIO', ...PERFIS_EQUIPE), historicoSolicitacoes);
const acessoHistorico = [authMiddleware, authorizeRoles('SECUNDARIO', ...PERFIS_EQUIPE)];
router.get('/historico/assistente', ...acessoHistorico, configurarAssistenteHistorico);
router.post('/historico/assistente/status', ...acessoHistorico, requireWebJson, apiLimiter, consultarAssistenteHistorico);
router.post('/historico/assistente/documentos', ...acessoHistorico, requireWebJson, apiLimiter, buscarAssistenteHistorico);

// Buscar solicitações por termo (ADMIN / PRIMARIO / Especializados)
router.get('/busca', authMiddleware, autorizarEquipe, buscarSolicitacoes);

export default router;
