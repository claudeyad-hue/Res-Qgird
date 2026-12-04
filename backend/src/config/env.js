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
const FRONTEND_URL = process.env.FRONTEND_URL || (NODE_ENV === 'production' ? '' : 'http://localhost:5173');
const FRONTEND_ACTION_ORIGIN = FRONTEND_URL.split(',')[0].trim().replace(/\/$/, '');
const SMTP_HOST = process.env.SMTP_HOST || '';
const SMTP_PORT = parseInt(process.env.SMTP_PORT, 10) || 587;
const SMTP_SECURE = process.env.SMTP_SECURE === 'true';
const SMTP_REQUIRE_TLS = process.env.SMTP_REQUIRE_TLS !== 'false' && !SMTP_SECURE;
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASSWORD = process.env.SMTP_PASSWORD || '';
const SMTP_FROM = process.env.SMTP_FROM || SMTP_USER;
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const RESEND_FROM = process.env.RESEND_FROM || '';
const MAILJET_API_KEY = process.env.MAILJET_API_KEY || '';
const MAILJET_API_SECRET = process.env.MAILJET_API_SECRET || '';
const MAILJET_FROM = process.env.MAILJET_FROM || '';
const EMAIL_PROVIDER = (process.env.EMAIL_PROVIDER || (RESEND_API_KEY ? 'resend' : MAILJET_API_KEY ? 'mailjet' : 'smtp')).toLowerCase();
const EMAIL_VERIFICATION_URL = process.env.EMAIL_VERIFICATION_URL || `${FRONTEND_ACTION_ORIGIN}/verify-email`;
const PASSWORD_RESET_URL = process.env.PASSWORD_RESET_URL || `${FRONTEND_ACTION_ORIGIN}/reset-password`;
const RATE_LIMIT_WINDOW_MINUTES = parseInt(process.env.RATE_LIMIT_WINDOW_MINUTES, 10) || 15;
const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX, 10) || 300;

if (NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  console.error('FATAL ERROR: JWT_SECRET environment variable is required in production mode.');
  process.exit(1);
}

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
  JWT_SECRET,
  JWT_EXPIRES_IN,
  FRONTEND_URL,
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_REQUIRE_TLS,
  SMTP_USER,
  SMTP_PASSWORD,
  SMTP_FROM,
  EMAIL_PROVIDER,
  RESEND_API_KEY,
  RESEND_FROM,
  MAILJET_API_KEY,
  MAILJET_API_SECRET,
  MAILJET_FROM,
  EMAIL_VERIFICATION_URL,
  PASSWORD_RESET_URL,
  RATE_LIMIT_WINDOW_MINUTES,
  RATE_LIMIT_MAX,
  isProduction: NODE_ENV === 'production',
};

export default env;
