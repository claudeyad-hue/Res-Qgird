import assert from 'node:assert/strict';
import pg from 'pg';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgres://auth-test:auth-test@127.0.0.1:5432/auth-test';
process.env.SUPABASE_URL = 'https://resqgrid-auth-test.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-publishable-key';

const identityId = '00000000-0000-4000-8000-000000000001';
const userId = '10000000-0000-4000-8000-000000000001';
const linkedUser = {
  id: userId, supabase_auth_id: null, name: 'Existing Admin', email: 'admin@example.com',
  role: 'admin', requested_role: null, phone: '123', organization: 'Existing Org',
  is_active: true, is_approved: true, created_at: new Date(),
};
let sqlCalls = [];
let dbUser = { ...linkedUser };
let authEmail = 'ADMIN@example.com';
let confirmedAt = new Date().toISOString();
let registrationMatches = [linkedUser];
globalThis.fetch = async (input, init = {}) => {
  assert.match(String(input), /\/auth\/v1\/user$/);
  assert.equal(new Headers(init.headers).get('Authorization'), 'Bearer supabase-test-token');
  return new Response(JSON.stringify({
    id: identityId, email: authEmail, email_confirmed_at: confirmedAt,
    user_metadata: { name: 'Attacker Name', role: 'volunteer' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
pg.Pool.prototype.connect = async () => ({
  async query(sql, params = []) {
    sqlCalls.push({ sql, params });
    if (/SELECT \* FROM users WHERE supabase_auth_id/.test(sql)) return { rows: [] };
    if (/SELECT \* FROM users WHERE lower\(btrim\(email\)\)/.test(sql)) return { rows: registrationMatches };
    if (/UPDATE users SET supabase_auth_id/.test(sql)) {
      dbUser = { ...linkedUser, supabase_auth_id: params[0], password_hash: null, email_verified: true };
      return { rows: [dbUser] };
    }
    if (/INSERT INTO users/.test(sql)) { dbUser = {
      ...linkedUser, id: '20000000-0000-4000-8000-000000000001', supabase_auth_id: params[5],
      name: params[0], email: params[1], password_hash: null, role: 'viewer', requested_role: params[2],
      phone: params[3], organization: params[4],
    }; return { rows: [dbUser] }; }
    return { rows: [] };
  },
  release() {},
});
pg.Pool.prototype.query = async (sql) => {
  sqlCalls.push({ sql, params: [] });
  if (/SELECT \* FROM users WHERE id::text/.test(sql)) return { rows: [dbUser] };
  return { rows: [] };
};

const { authService } = await import('../src/services/authService.js');
const { protect } = await import('../src/middleware/authMiddleware.js');
const { authorize } = await import('../src/middleware/roleMiddleware.js');
let passed = 0;
const check = async (name, run) => { await run(); passed += 1; console.log(`PASS ${name}`); };
const response = () => ({ statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return body; } });

await check('Supabase session links to existing user and preserves role and organization', async () => {
  sqlCalls = [];
  const profile = await authService.resolveSupabaseUser('supabase-test-token');
  assert.equal(profile.id, userId);
  assert.equal(profile.role, 'admin');
  assert.equal(profile.organization, 'Existing Org');
  assert.ok(sqlCalls.some(({ sql }) => /UPDATE users SET supabase_auth_id/.test(sql)));
});

await check('server authentication rejects missing bearer token', async () => {
  const res = response(); let nextCalled = false;
  await protect({ headers: {} }, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 401);
  assert.equal(nextCalled, false);
});

await check('verified Supabase bearer is accepted by protected backend middleware', async () => {
  const req = { headers: { authorization: 'Bearer supabase-test-token' } };
  const res = response(); let nextCalled = false;
  await protect(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(req.user.role, 'admin');
});

await check('viewer is denied admin-only actions and preserved admin is allowed', async () => {
  let viewerNext = false; const viewerResponse = response();
  authorize('admin')({ user: { role: 'viewer' } }, viewerResponse, () => { viewerNext = true; });
  assert.equal(viewerNext, false); assert.equal(viewerResponse.statusCode, 403);
  let adminNext = false;
  authorize('admin')({ user: { role: 'admin' } }, response(), () => { adminNext = true; });
  assert.equal(adminNext, true);
});

await check('new verified users receive viewer role; requested role cannot grant privilege', async () => {
  authEmail = 'new@example.com'; registrationMatches = [];
  const profile = await authService.resolveSupabaseUser('supabase-test-token');
  assert.equal(profile.role, 'viewer');
  assert.equal(profile.requestedRole, 'volunteer');
  authEmail = 'ADMIN@example.com'; registrationMatches = [linkedUser]; dbUser = { ...linkedUser };
});

await check('unverified email identities are rejected by the backend', async () => {
  confirmedAt = null;
  await assert.rejects(authService.resolveSupabaseUser('supabase-test-token'), (error) => error.statusCode === 403 && error.errorCode === 'EMAIL_NOT_VERIFIED');
  confirmedAt = new Date().toISOString();
});

console.log(`${passed} Supabase auth integration checks passed.`);
