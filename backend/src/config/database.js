import pg from 'pg';
import env from './env.js';

const { Pool } = pg;
let pool;

export function getPool() {
  if (!env.DATABASE_URL) {
    const error = new Error('DATABASE_URL is required to connect to PostgreSQL.');
    error.statusCode = 503;
    error.errorCode = 'DATABASE_NOT_CONFIGURED';
    throw error;
  }
  if (!pool) {
    pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: env.DB_POOL_MAX,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      ssl: env.DB_SSL ? { rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED, ca: env.DB_SSL_CA } : undefined,
      application_name: 'resqgrid-api',
    });
    pool.on('error', (error) => console.error('[Database] Idle PostgreSQL client error:', error.message));
  }
  return pool;
}

export async function query(text, params) {
  return getPool().query(text, params);
}

export async function connectDatabase() {
  const client = await getPool().connect();
  try {
    await client.query('SELECT 1');
    return client;
  } finally {
    client.release();
  }
}

export async function disconnectDatabase() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}

export async function isDatabaseConnected() {
  try {
    await query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

export async function withTransaction(work) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const value = await work(client);
    await client.query('COMMIT');
    return value;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export default { getPool, query, connectDatabase, disconnectDatabase, isDatabaseConnected, withTransaction };
