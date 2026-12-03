import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { createAuthController } from '../controllers/auth.js';
import { ApiError } from '../errors.js';

export function authRoutes(users, session) {
  const router = Router();
  const controller = createAuthController(users, session);
  const attemptLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new ApiError(429, 'RATE_LIMITED', 'Too many attempts. Please wait and try again.'));
    },
  });
  router.post('/register', attemptLimit, controller.register);
  router.post('/login', attemptLimit, controller.login);
  router.get('/session', session.require, controller.current);
  router.post('/logout', controller.logout);
  return router;
}
