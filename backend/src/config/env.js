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
const FRONTEND_URL = process.env.FRONTEND_URL || (NODE_ENV === 'production' ? '' : 'http://localhost:5173');
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_PUBLISHABLE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || '';
const RATE_LIMIT_WINDOW_MINUTES = parseInt(process.env.RATE_LIMIT_WINDOW_MINUTES, 10) || 15;
const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX, 10) || 300;

if (process.env.RAILWAY_ENVIRONMENT_ID && NODE_ENV !== 'production') {
  console.error('FATAL ERROR: NODE_ENV must be production when running on Railway.');
  process.exit(1);
}

if (NODE_ENV === 'production' && !DATABASE_URL) {
  console.error('FATAL ERROR: DATABASE_URL environment variable is required in production mode.');
  process.exit(1);
}

if (NODE_ENV === 'production') {
  const origins = FRONTEND_URL.split(',').map((value) => value.trim().replace(/\/$/, '')).filter(Boolean);
  const validOrigins = origins.length > 0 && origins.every((origin) => {
    try {
      const parsed = new URL(origin);
      return parsed.protocol === 'https:' && parsed.origin === origin && parsed.pathname === '/';
    } catch { return false; }
  });
  if (!validOrigins) {
    console.error('FATAL ERROR: FRONTEND_URL must contain one or more HTTPS origins, comma-separated, in production mode.');
    process.exit(1);
  }
}

export const env = {
  NODE_ENV,
  PORT,
  DATABASE_URL,
  DB_POOL_MAX,
  DB_SSL,
  DB_SSL_REJECT_UNAUTHORIZED,
  DB_SSL_CA,
  FRONTEND_URL,
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY,
  RATE_LIMIT_WINDOW_MINUTES,
  RATE_LIMIT_MAX,
  isProduction: NODE_ENV === 'production',
};

export default env;
