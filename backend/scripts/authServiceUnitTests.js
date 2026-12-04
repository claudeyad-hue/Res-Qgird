import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import pg from 'pg';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'postgres://auth-test:auth-test@127.0.0.1:5432/auth-test';
process.env.JWT_SECRET = 'auth-service-test-secret';
process.env.FRONTEND_URL = 'http://localhost:5173';

const user = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'mixed.case@example.com',
  name: 'Test User',
  password_hash: await bcrypt.hash('correct test password', 10),
  role: 'viewer',
  requested_role: 'volunteer',
  phone: '',
  organization: '',
  is_active: true,
  is_approved: true,
  email_verified: true,
  created_at: new Date(),
  token_version: 0,
};
let observedSql = '';
let observedEmail = '';
pg.Pool.prototype.query = async (sql, params = []) => {
  observedSql = sql;
  observedEmail = params[0];
  return { rows: [user] };
};

const { authService } = await import('../src/services/authService.js');
let passed = 0;
const check = async (name, run) => {
  await run();
  passed += 1;
  console.log(`PASS ${name}`);
};

await check('login normalizes email and accepts existing bcrypt hashes', async () => {
  const result = await authService.loginUser({ email: '  MIXED.CASE@EXAMPLE.COM ', password: 'correct test password' });
  assert.match(observedSql, /lower\(btrim\(email\)\)=\$1/);
  assert.equal(observedEmail, 'mixed.case@example.com');
  assert.equal(result.user.id, user.id);
  assert.ok(result.token);
});

await check('login rejects incorrect passwords with generic credentials error', async () => {
  await assert.rejects(
    authService.loginUser({ email: user.email, password: 'incorrect test password' }),
    (error) => error.statusCode === 401 && error.errorCode === 'INVALID_CREDENTIALS' && error.message === 'Invalid email or password.',
  );
});

await check('login enforces verification and approval after a correct password', async () => {
  user.email_verified = false;
  await assert.rejects(authService.loginUser({ email: user.email, password: 'correct test password' }), (error) => error.errorCode === 'EMAIL_NOT_VERIFIED');
  user.email_verified = true;
  user.is_approved = false;
  await assert.rejects(authService.loginUser({ email: user.email, password: 'correct test password' }), (error) => error.errorCode === 'ACCOUNT_PENDING_APPROVAL');
  user.is_approved = true;
});

console.log(`${passed} authentication service checks passed.`);
