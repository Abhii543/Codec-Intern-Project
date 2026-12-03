import express from 'express';
import { fileURLToPath } from 'node:url';
import { ApiError, handleError } from './errors.js';
import { authRoutes } from './routes/auth.js';
import { tasksRoutes } from './routes/tasks.js';
import { createSession } from './session.js';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const readMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
const csp = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'";

export function createApp({ users, tasks, ping, config }) {
  const app = express();
  const session = createSession(config);
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy ?? false);
  app.use((_req, res, next) => {
    res.set({
      'Content-Security-Policy': csp,
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    });
    next();
  });
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const site = req.get('Sec-Fetch-Site');
    if (!readMethods.has(req.method) && ['same-site', 'cross-site'].includes(site)) {
      throw new ApiError(403, 'INVALID_ORIGIN', 'Open Task Desk directly to change your tasks.');
    }
    next();
  });
  app.use('/api', express.json({ limit: '16kb' }));
  app.get('/api/health', async (_req, res) => {
    try {
      await ping();
    } catch {
      throw new ApiError(503, 'DATABASE_UNAVAILABLE', 'Task storage is unavailable.');
    }
    res.json({ status: 'ok' });
  });
  app.use('/api/auth', authRoutes(users, session));
  app.use('/api/tasks', tasksRoutes(tasks, session));
  app.use('/api', (_req, _res) => {
    throw new ApiError(404, 'NOT_FOUND', 'This endpoint could not be found.');
  });
  app.use('/assets', express.static(`${dist}assets`, { maxAge: '1y', immutable: true }));
  app.use(express.static(dist, { maxAge: 0 }));
  app.use(handleError);
  return app;
}
