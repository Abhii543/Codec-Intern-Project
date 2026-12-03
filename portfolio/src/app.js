import express from 'express';
import { fileURLToPath } from 'node:url';
import { createApiRouter } from './routes/api.js';

const publicDirectory = fileURLToPath(new URL('../public/', import.meta.url));

export function createApp({ trustProxy = false, logger = console, ...dependencies }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);
  app.use((_req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
    });
    next();
  });

  app.use('/api', createApiRouter({ logger, ...dependencies }));
  app.use(express.static(publicDirectory, { maxAge: 0 }));

  app.use((_req, res) => res.status(404).json({
    error: { code: 'NOT_FOUND', message: 'This resource does not exist.' },
  }));
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);

    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' } });
    }
    if (error.type === 'entity.too.large') {
      return res.status(413).json({ error: { code: 'BODY_TOO_LARGE', message: 'The request body exceeds the size limit.' } });
    }
    if (error.status === 415) {
      return res.status(415).json({ error: { code: 'UNSUPPORTED_MEDIA_TYPE', message: 'Unsupported request encoding.' } });
    }

    logger.error('Portfolio request failed.', error.name);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Please try again.' } });
  });

  return app;
}
