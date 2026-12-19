import { Router } from 'express';
import { csrf, register, login, me, updateProfile, refreshToken, logout } from '../controllers/auth.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { requireWebJson } from '../middlewares/web-origin.middleware.js';
import { sendTestPushNotification } from '../controllers/notification.controller.js';
import { loginLimiter, registerLimiter, apiLimiter, refreshTokenLimiter } from '../middlewares/rateLimit.middleware.js';

const router = Router();

router.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.post('/register', requireWebJson, registerLimiter, register);
router.post('/login', requireWebJson, loginLimiter, login);
router.get('/csrf', csrf);
router.post('/refresh-token', refreshTokenLimiter, refreshToken);
router.post('/logout', logout);
router.get('/me', authMiddleware, me);
router.patch('/profile', authMiddleware, updateProfile);

// Test push notification route
router.post('/test-push-notification', authMiddleware, apiLimiter, sendTestPushNotification);

export default router;
