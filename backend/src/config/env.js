import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend settings first, then fill any missing values from the repository root.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const PORT = parseInt(process.env.PORT, 10) || 5000;
const DATABASE_URL = process.env.DATABASE_URL || '';
const DB_POOL_MAX = Math.max(1, parseInt(process.env.DB_POOL_MAX, 10) || 10);
const DB_SSL = process.env.DB_SSL === 'true';
const DB_SSL_REJECT_UNAUTHORIZED = process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false';
const DB_SSL_CA = process.env.DB_SSL_CA || undefined;
const JWT_SECRET = process.env.JWT_SECRET || (NODE_ENV === 'production' ? null : 'resquard_development_secret_key_change_me');
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const RATE_LIMIT_WINDOW_MINUTES = parseInt(process.env.RATE_LIMIT_WINDOW_MINUTES, 10) || 15;
const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX, 10) || 300;

if (NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET environment variable is required in production mode.');
  process.exit(1);
}

if (NODE_ENV === 'production' && !DATABASE_URL) {
  console.error('FATAL ERROR: DATABASE_URL environment variable is required in production mode.');
  process.exit(1);
}

export const env = {
  NODE_ENV,
  PORT,
  DATABASE_URL,
  DB_POOL_MAX,
  DB_SSL,
  DB_SSL_REJECT_UNAUTHORIZED,
  DB_SSL_CA,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  FRONTEND_URL,
  RATE_LIMIT_WINDOW_MINUTES,
  RATE_LIMIT_MAX,
  isProduction: NODE_ENV === 'production',
};

export default env;
