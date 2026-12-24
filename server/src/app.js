import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { config } from './config.js';
import alertsRouter from './routes/alerts.js';
import certificatesRouter from './routes/certificates.js';
import domainsRouter from './routes/domains.js';
import gateRouter from './routes/gate.js';
import renewalsRouter from './routes/renewals.js';
import sslRouter from './routes/ssl.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
  });

  app.get('/api/ready', (req, res) => {
    const state = mongoose.connection.readyState;
    const database = ['disconnected', 'connected', 'connecting', 'disconnecting'][state] || 'unknown';
    const ready = state === 1;
    res.status(ready ? 200 : 503).json({
      status: ready ? 'READY' : 'NOT_READY',
      database,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/domains', domainsRouter);
  app.use('/api/certificates', certificatesRouter);
  app.use('/api/renewals', renewalsRouter);
  app.use('/api/gate', gateRouter);
  app.use('/api/alerts', alertsRouter);
  app.use('/api/ssl', sslRouter);

  app.use((req, res) => {
    res.status(404).json({ error: 'Not Found' });
  });

  app.use(errorHandler);

  return app;
}
