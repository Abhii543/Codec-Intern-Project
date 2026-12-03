import { json, Router } from 'express';
import { createContactController } from '../controllers/contact.js';
import { createContentController } from '../controllers/content.js';

function limitContactRequests() {
  const windowLength = 10 * 60 * 1000;
  let resetAt = Date.now() + windowLength;
  const requests = new Map();

  return (req, res, next) => {
    const now = Date.now();
    if (now >= resetAt) {
      requests.clear();
      resetAt = now + windowLength;
    }
    const count = requests.get(req.ip) ?? 0;
    if (count >= 5 || (!count && requests.size >= 5000)) {
      return res.status(429).set('Retry-After', String(Math.ceil((resetAt - now) / 1000))).json({
        error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please try again later.' },
      });
    }
    requests.set(req.ip, count + 1);
    next();
  };
}

function requireJson(req, res, next) {
  if (!req.is('application/json')) {
    return res.status(415).json({
      error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Send the message as application/json.' },
    });
  }
  next();
}

export function createApiRouter(dependencies) {
  const router = Router();
  const content = createContentController(dependencies.content);

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  router.get('/health', (_req, res) => res.json({ status: 'ok' }));
  router.get('/ready', async (_req, res) => {
    try {
      await dependencies.checkDatabase();
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });
  router.get('/profile', content.profile);
  router.get('/projects', content.projects);
  router.get('/skills', content.skills);
  router.post('/contact',
    limitContactRequests(),
    requireJson,
    json({ limit: '16kb' }),
    createContactController(dependencies),
  );

  return router;
}
