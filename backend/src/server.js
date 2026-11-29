import app from './app.js';
import env from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';

let server;

async function startServer() {
  try {
    console.log(`[Res-QGIRD Server] Starting in ${env.NODE_ENV} mode...`);

    // PostgreSQL is the only operational data store. In development the API may
    // start without it so /health can report a useful not-ready status.
    try {
      await connectDatabase();
    } catch (dbErr) {
      if (env.isProduction) throw dbErr;
      console.warn(`[ResQGrid Server] PostgreSQL not reachable (${dbErr.message}). Database-backed routes will be unavailable.`);
    }

    // 2. Start HTTP server
    server = app.listen(env.PORT, '0.0.0.0', () => {
      console.log(`[Res-QGIRD Server] Running on 0.0.0.0:${env.PORT}`);
      console.log(`[Res-QGIRD Server] API Version 1: http://localhost:${env.PORT}/api/v1`);
      console.log(`[Res-QGIRD Server] Health check: http://localhost:${env.PORT}/api/v1/health`);
    });

    // 3. Graceful shutdown listeners
    const handleShutdown = async (signal) => {
      console.log(`\n[Res-QGIRD Server] Received ${signal}. Initiating graceful shutdown...`);
      if (server) {
        server.close(async () => {
          console.log('[Res-QGIRD Server] HTTP server closed.');
          try {
            await disconnectDatabase();
            process.exit(0);
          } catch (dbErr) {
            console.error('[Res-QGIRD Server] Error closing database connection:', dbErr);
            process.exit(1);
          }
        });
      } else {
        process.exit(0);
      }
    };

    process.on('SIGTERM', () => handleShutdown('SIGTERM'));
    process.on('SIGINT', () => handleShutdown('SIGINT'));
  } catch (err) {
    console.error(`[Res-QGIRD Server] Startup failure: ${err.message}`);
    process.exit(1);
  }
}

// Global unhandled promise rejection handler
process.on('unhandledRejection', (reason, promise) => {
  console.error('[Res-QGIRD Server] Unhandled Promise Rejection:', reason);
});

// Global uncaught exception handler
process.on('uncaughtException', (err) => {
  console.error('[Res-QGIRD Server] Uncaught Exception:', err);
  process.exit(1);
});

startServer();

export default app;
