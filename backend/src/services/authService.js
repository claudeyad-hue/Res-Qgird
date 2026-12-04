import { createHash, randomBytes } from 'node:crypto';
import { query, withTransaction } from '../config/database.js';
import env from '../config/env.js';
import { assertEmailConfigured, sendActionEmail } from './emailService.js';
import { generateToken } from '../utils/generateToken.js';
import { hashPassword, normalizeEmail, verifyPassword } from '../utils/authCredentials.js';

const REQUESTABLE_ROLES = new Set(['operator', 'government_authority', 'police', 'fire_department', 'medical', 'rescue_team', 'volunteer']);
const ASSIGNABLE_ROLES = new Set([...REQUESTABLE_ROLES, 'admin']);
const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, requestedRole: u.requested_role || null,
  phone: u.phone, organization: u.organization, isActive: u.is_active,
  isApproved: u.is_approved, emailVerified: u.email_verified, createdAt: u.created_at,
});
function httpError(status, code, message) { const e = new Error(message); e.statusCode = status; e.errorCode = code; return e; }
const digest = (token) => createHash('sha256').update(token).digest('hex');
const makeActionUrl = (base, token) => {
  let url;
  try { url = new URL(base); } catch { throw httpError(503, 'EMAIL_ACTION_URL_INVALID', 'Email action links are not configured correctly. Contact the system administrator.'); }
  if (!['http:', 'https:'].includes(url.protocol) || (env.isProduction && url.protocol !== 'https:') || url.username || url.password) {
    throw httpError(503, 'EMAIL_ACTION_URL_INVALID', 'Email action links are not configured correctly. Contact the system administrator.');
  }
  url.searchParams.set('token', token);
  return url.toString();
};

class AuthService {
  async createActionToken(client, userId, purpose, minutes) {
    const rawToken = randomBytes(32).toString('base64url');
    await client.query('UPDATE auth_action_tokens SET consumed_at=now() WHERE user_id=$1 AND purpose=$2 AND consumed_at IS NULL', [userId, purpose]);
    await client.query('INSERT INTO auth_action_tokens(user_id,purpose,token_hash,expires_at) VALUES($1,$2,$3,now()+($4::text || \' minutes\')::interval)', [userId, purpose, digest(rawToken), minutes]);
    return rawToken;
  }

  async registerUser({ name, email, password, phone = '', organization = 'Disaster Management Authority', role = 'volunteer' }) {
    const normalizedEmail = normalizeEmail(email);
    if (!String(name || '').trim() || String(name).trim().length > 100 || !/^\S+@\S+\.\S+$/.test(normalizedEmail) || typeof password !== 'string' || password.length < 10 || password.length > 200) {
      throw httpError(400, 'INVALID_REGISTRATION', 'A name, valid email address, and password of 10 to 200 characters are required.');
    }
    if (!REQUESTABLE_ROLES.has(role)) throw httpError(400, 'INVALID_ROLE', 'Choose a valid ResQGrid account category.');
    assertEmailConfigured();
    makeActionUrl(env.EMAIL_VERIFICATION_URL, 'preflight');
    const hash = await hashPassword(password);
    let created;
    try {
      created = await withTransaction(async (client) => {
        // Serialize registrations for the same normalized address so case variants
        // cannot race past the existing case-sensitive unique constraint.
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [normalizedEmail]);
        const existing = await client.query('SELECT id FROM users WHERE lower(btrim(email))=$1 LIMIT 1', [normalizedEmail]);
        if (existing.rows[0]) throw httpError(409, 'USER_EXISTS', 'An account with this email address already exists.');
        const result = await client.query(
          'INSERT INTO users(name,email,password_hash,role,requested_role,phone,organization,email_verified,is_approved) VALUES($1,$2,$3,\'viewer\',$4,$5,$6,false,false) RETURNING *',
          [name.trim(), normalizedEmail, hash, role, String(phone || '').slice(0, 50), String(organization || 'Disaster Management Authority').slice(0, 200)],
        );
        const token = await this.createActionToken(client, result.rows[0].id, 'email_verification', 30);
        return { user: publicUser(result.rows[0]), token };
      });
    } catch (error) {
      if (error.code === '23505') throw httpError(409, 'USER_EXISTS', 'An account with this email address already exists.');
      throw error;
    }
    // If delivery fails, keep the account pending so a later resend can recover it.
    await sendActionEmail({ to: normalizedEmail, subject: 'Verify your ResQGrid email', heading: 'Verify your email address', message: 'Confirm your email address to continue your ResQGrid registration. The link expires in 30 minutes.', actionUrl: makeActionUrl(env.EMAIL_VERIFICATION_URL, created.token), actionLabel: 'Verify email' });
    return { user: created.user, verificationRequired: true };
  }

  async loginUser({ email, password }) {
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !password) throw httpError(400, 'INVALID_CREDENTIALS', 'Please provide both email and password.');
    const result = await query('SELECT * FROM users WHERE lower(btrim(email))=$1 ORDER BY (btrim(email)=$1) DESC, created_at DESC LIMIT 1', [normalizedEmail]);
    const user = result.rows[0];
    if (!user || !await verifyPassword(password, user.password_hash)) throw httpError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    if (!user.is_active) throw httpError(401, 'ACCOUNT_DEACTIVATED', 'Your account is deactivated. Contact an administrator.');
    if (!user.email_verified) throw httpError(403, 'EMAIL_NOT_VERIFIED', 'Verify your email address before signing in.');
    if (!user.is_approved) throw httpError(403, 'ACCOUNT_PENDING_APPROVAL', 'Your account is awaiting administrator approval.');
    const safeUser = publicUser(user);
    return { user: safeUser, token: generateToken({ id: safeUser.id, role: safeUser.role, tokenVersion: user.token_version || 0 }) };
  }

  async verifyEmail(rawToken) {
    if (typeof rawToken !== 'string' || rawToken.length < 30 || rawToken.length > 200) throw httpError(400, 'INVALID_VERIFICATION_TOKEN', 'This verification link is invalid or expired.');
    return withTransaction(async (client) => {
      const result = await client.query("SELECT t.id,t.user_id FROM auth_action_tokens t WHERE t.token_hash=$1 AND t.purpose='email_verification' AND t.consumed_at IS NULL AND t.expires_at>now() FOR UPDATE", [digest(rawToken)]);
      if (!result.rows[0]) throw httpError(400, 'INVALID_VERIFICATION_TOKEN', 'This verification link is invalid or expired.');
      await client.query('UPDATE users SET email_verified=true,updated_at=now() WHERE id=$1', [result.rows[0].user_id]);
      await client.query('UPDATE auth_action_tokens SET consumed_at=now() WHERE id=$1', [result.rows[0].id]);
      return { emailVerified: true };
    });
  }

  async resendVerification(email) {
    assertEmailConfigured();
    makeActionUrl(env.EMAIL_VERIFICATION_URL, 'preflight');
    const normalizedEmail = normalizeEmail(email);
    const result = await query('SELECT id,email,email_verified FROM users WHERE lower(btrim(email))=$1 ORDER BY (btrim(email)=$1) DESC, created_at DESC LIMIT 1', [normalizedEmail]);
    if (result.rows[0] && !result.rows[0].email_verified) {
      const user = result.rows[0];
      const token = await withTransaction((client) => this.createActionToken(client, user.id, 'email_verification', 30));
      await sendActionEmail({ to: user.email, subject: 'Verify your ResQGrid email', heading: 'Verify your email address', message: 'Confirm your email address to continue your ResQGrid registration. The link expires in 30 minutes.', actionUrl: makeActionUrl(env.EMAIL_VERIFICATION_URL, token), actionLabel: 'Verify email' });
    }
    return { message: 'If this account needs verification, a verification email has been sent.' };
  }

  async requestPasswordReset(email) {
    assertEmailConfigured();
    makeActionUrl(env.PASSWORD_RESET_URL, 'preflight');
    const normalizedEmail = normalizeEmail(email);
    const result = await query('SELECT id,email,is_active FROM users WHERE lower(btrim(email))=$1 ORDER BY (btrim(email)=$1) DESC, created_at DESC LIMIT 1', [normalizedEmail]);
    if (result.rows[0]?.is_active) {
      const user = result.rows[0];
      const token = await withTransaction((client) => this.createActionToken(client, user.id, 'password_reset', 20));
      await sendActionEmail({ to: user.email, subject: 'Reset your ResQGrid password', heading: 'Reset your password', message: 'Use this one-time link to choose a new password. It expires in 20 minutes.', actionUrl: makeActionUrl(env.PASSWORD_RESET_URL, token), actionLabel: 'Reset password' });
    }
    return { message: 'If an active account exists for this address, a password reset email has been sent.' };
  }

  async resetPassword(rawToken, password) {
    if (typeof password !== 'string' || password.length < 10 || password.length > 200) throw httpError(400, 'INVALID_PASSWORD', 'Password must be 10 to 200 characters.');
    if (typeof rawToken !== 'string' || rawToken.length < 30 || rawToken.length > 200) throw httpError(400, 'INVALID_RESET_TOKEN', 'This password reset link is invalid or expired.');
    const passwordHash = await hashPassword(password);
    await withTransaction(async (client) => {
      const result = await client.query("SELECT id,user_id FROM auth_action_tokens WHERE token_hash=$1 AND purpose='password_reset' AND consumed_at IS NULL AND expires_at>now() FOR UPDATE", [digest(rawToken)]);
      if (!result.rows[0]) throw httpError(400, 'INVALID_RESET_TOKEN', 'This password reset link is invalid or expired.');
      await client.query('UPDATE users SET password_hash=$1,token_version=token_version+1,updated_at=now() WHERE id=$2', [passwordHash, result.rows[0].user_id]);
      await client.query('UPDATE auth_action_tokens SET consumed_at=now() WHERE user_id=$1 AND purpose=\'password_reset\' AND consumed_at IS NULL', [result.rows[0].user_id]);
    });
    return { passwordReset: true };
  }

  async listPendingUsers() {
    const result = await query('SELECT * FROM users WHERE is_approved=false AND is_active=true ORDER BY created_at ASC');
    return result.rows.map(publicUser);
  }

  async logout(userId) {
    await query('UPDATE users SET token_version=token_version+1,updated_at=now() WHERE id=$1', [userId]);
    return { loggedOut: true };
  }

  async reviewUser(userId, { approved, role }) {
    if (typeof approved !== 'boolean') throw httpError(400, 'INVALID_APPROVAL', 'approved must be true or false.');
    if (approved && !ASSIGNABLE_ROLES.has(role)) throw httpError(400, 'INVALID_ROLE', 'Choose a valid ResQGrid account category.');
    const result = await query('UPDATE users SET is_approved=$1,is_active=$1,role=CASE WHEN $1 THEN $2 ELSE \'viewer\' END,token_version=token_version+1,updated_at=now() WHERE id=$3 RETURNING *', [approved, approved ? role : 'viewer', userId]);
    if (!result.rows[0]) throw httpError(404, 'USER_NOT_FOUND', 'User not found.');
    return publicUser(result.rows[0]);
  }

  async getCurrentUser(id) {
    const result = await query('SELECT * FROM users WHERE id::text=$1', [String(id)]);
    if (!result.rows[0]) throw httpError(404, 'USER_NOT_FOUND', 'User not found.');
    const user = publicUser(result.rows[0]);
    user.tokenVersion = result.rows[0].token_version || 0;
    const assignments = await query('SELECT h.hospital_code FROM user_hospital_assignments uha JOIN hospitals h ON h.id=uha.hospital_id WHERE uha.user_id=$1', [user.id]);
    user.hospitalIds = assignments.rows.map((row) => row.hospital_code);
    return user;
  }

  async assignHospitalFacilities(userId, hospitalIds) {
    const user = await this.getCurrentUser(userId);
    const ids = [];
    for (const code of hospitalIds) {
      const result = await query('SELECT id FROM hospitals WHERE hospital_code=$1 OR id::text=$1', [code]);
      if (!result.rows[0]) throw httpError(404, 'HOSPITAL_NOT_FOUND', `Hospital '${code}' was not found.`);
      ids.push(result.rows[0].id);
    }
    await withTransaction(async (client) => {
      await client.query('DELETE FROM user_hospital_assignments WHERE user_id=$1', [userId]);
      for (const id of ids) await client.query('INSERT INTO user_hospital_assignments(user_id,hospital_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [userId, id]);
      if (user.role !== 'admin') await client.query('UPDATE users SET role=$1,is_approved=true,token_version=token_version+1,updated_at=now() WHERE id=$2', [ids.length ? 'hospital_admin' : 'viewer', userId]);
    });
    return this.getCurrentUser(userId);
  }
}

export const authService = new AuthService();
export default authService;
