import { query, withTransaction } from '../config/database.js';
import { verifySupabaseAccessToken } from './supabaseAuth.js';

const REQUESTABLE_ROLES = new Set(['operator', 'government_authority', 'police', 'fire_department', 'medical', 'rescue_team', 'volunteer']);
const ASSIGNABLE_ROLES = new Set([...REQUESTABLE_ROLES, 'admin']);
const normalizeEmail = (value) => typeof value === 'string' ? value.trim().toLowerCase() : '';
const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role, requestedRole: u.requested_role || null,
  phone: u.phone, organization: u.organization, isActive: u.is_active,
  isApproved: u.is_approved, createdAt: u.created_at,
});
function httpError(status, code, message) { const e = new Error(message); e.statusCode = status; e.errorCode = code; return e; }

class AuthService {
  async resolveSupabaseUser(token) {
    const identity = await verifySupabaseAccessToken(token);
    const email = normalizeEmail(identity.email);
    const existingIdentity = await query('SELECT * FROM users WHERE supabase_auth_id=$1', [identity.id]);
    if (existingIdentity.rows[0]) return this.getCurrentUser(existingIdentity.rows[0].id);
    const meta = identity.user_metadata || {};
    const requestedRole = REQUESTABLE_ROLES.has(meta.role) ? meta.role : 'volunteer';
    const name = String(meta.name || meta.full_name || email.split('@')[0]).trim().slice(0, 100) || 'ResQGrid user';
    const phone = String(meta.phone || '').slice(0, 50);
    const organization = String(meta.organization || 'Disaster Management Authority').slice(0, 200);
    const mapped = await withTransaction(async (client) => {
      await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [email]);
      const byIdentity = await client.query('SELECT * FROM users WHERE supabase_auth_id=$1 FOR UPDATE', [identity.id]);
      if (byIdentity.rows[0]) return byIdentity.rows[0];
      const matches = byIdentity.rows.length ? byIdentity : await client.query('SELECT * FROM users WHERE lower(btrim(email))=$1 ORDER BY created_at ASC FOR UPDATE', [email]);
      if (matches.rows.length > 1) throw httpError(409, 'AMBIGUOUS_ACCOUNT', 'This email matches multiple ResQGrid accounts. Contact an administrator.');
      let user = matches.rows[0];
      if (user && user.supabase_auth_id && user.supabase_auth_id !== identity.id) throw httpError(409, 'ACCOUNT_ALREADY_LINKED', 'This ResQGrid account is already linked to another sign-in identity. Contact an administrator.');
      if (user) {
        if (!user.supabase_auth_id) {
          const updated = await client.query('UPDATE users SET supabase_auth_id=$1,password_hash=NULL,email_verified=true,updated_at=now() WHERE id=$2 RETURNING *', [identity.id, user.id]);
          user = updated.rows[0];
        }
      } else {
        const inserted = await client.query(
          "INSERT INTO users(name,email,password_hash,role,requested_role,phone,organization,email_verified,is_approved,supabase_auth_id) VALUES($1,$2,NULL,'viewer',$3,$4,$5,true,true,$6) RETURNING *",
          [name, email, requestedRole, phone, organization, identity.id],
        );
        user = inserted.rows[0];
      }
      return user;
    });
    return this.getCurrentUser(mapped.id);
  }

  async listPendingUsers() {
    const result = await query("SELECT * FROM users WHERE is_active=true AND requested_role IS NOT NULL AND role='viewer' ORDER BY created_at ASC");
    return result.rows.map(publicUser);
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
