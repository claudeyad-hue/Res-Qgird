import assert from 'node:assert/strict';
import { hashPassword, normalizeEmail, verifyPassword } from '../src/utils/authCredentials.js';

let passed = 0;
const check = async (name, run) => {
  await run();
  passed += 1;
  console.log(`PASS ${name}`);
};

await check('email normalization trims whitespace and folds case', async () => {
  assert.equal(normalizeEmail('  Ops.User@Example.COM  '), 'ops.user@example.com');
  assert.equal(normalizeEmail(undefined), '');
});

await check('bcrypt registration hashes validate at login', async () => {
  const hash = await hashPassword('correct horse battery staple');
  assert.match(hash, /^\$2[aby]\$12\$/);
  assert.equal(await verifyPassword('correct horse battery staple', hash), true);
  assert.equal(await verifyPassword('incorrect password', hash), false);
});

await check('password characters are preserved exactly', async () => {
  const hash = await hashPassword('  password with spaces  ');
  assert.equal(await verifyPassword('  password with spaces  ', hash), true);
  assert.equal(await verifyPassword('password with spaces', hash), false);
});

await check('malformed legacy hashes fail closed', async () => {
  assert.equal(await verifyPassword('any password', 'not-a-bcrypt-hash'), false);
  assert.equal(await verifyPassword('any password', null), false);
});

console.log(`${passed} authentication credential checks passed.`);
