import { Router } from 'express';
import { authMiddleware, authorizeRoles } from '../middlewares/auth.middleware.js';
import {
    createUsuario,
    getUsuarios as listUsuarios,
    updateUsuario,
    toggleAtivo,
    changeRole,
    changePassword,
    deleteUsuario,
} from '../controllers/usuario.controller.js';

const router = Router();

// Todas as rotas requerem autenticação
router.use(authMiddleware);

// Rotas para ADMIN e PRIMARIO
router.post('/', authorizeRoles('ADMIN', 'PRIMARIO'), createUsuario);
router.get('/', authorizeRoles('ADMIN', 'PRIMARIO'), listUsuarios);
router.patch('/:id', authorizeRoles('ADMIN', 'PRIMARIO'), updateUsuario);
router.patch('/:id/ativo', authorizeRoles('ADMIN', 'PRIMARIO'), toggleAtivo);

// Rotas apenas para ADMIN
router.patch('/:id/tipo', authorizeRoles('ADMIN'), changeRole);
router.patch('/:id/senha', authorizeRoles('ADMIN'), changePassword);
router.delete('/:id', authorizeRoles('ADMIN'), deleteUsuario);

export default router;
