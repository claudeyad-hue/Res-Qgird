import { Router } from 'express';
import { isDatabaseConnected } from '../config/database.js';
import env from '../config/env.js';

const router = Router();

router.get('/', async (req, res, next) => {
 try {
  const dbConnected = await isDatabaseConnected();
  const database = dbConnected ? 'connected' : 'disconnected';
  const ready = dbConnected;

  return res.status(ready ? 200 : 503).json({
    success: ready,
    message: ready ? 'API is healthy' : 'API is unavailable because the database is not ready',
    data: {
      server: 'ok',
      readiness: ready ? 'ready' : 'not-ready',
      database,
      storage: dbConnected ? 'postgresql' : 'unavailable',
      userStore: dbConnected ? 'postgresql' : 'unavailable',
      notice: dbConnected
        ? 'Operational records are persisted in PostgreSQL; coordinate searches use latitude and longitude.'
        : 'PostgreSQL is disconnected or not configured. Database-backed routes are unavailable.',
      operationalArea: 'Ghaziabad, Uttar Pradesh, India',
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    },
  });
 } catch(error) { next(error); }
});

export default router;
