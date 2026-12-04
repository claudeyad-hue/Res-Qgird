import bcrypt from 'bcryptjs';

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function hashPassword(password) {
  if (typeof password !== 'string') throw new TypeError('Password must be a string.');
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, passwordHash) {
  if (typeof password !== 'string' || typeof passwordHash !== 'string' || !passwordHash) return false;
  try {
    return await bcrypt.compare(password, passwordHash);
  } catch {
    // Malformed or non-bcrypt legacy hashes fail closed without logging either value.
    return false;
  }
}
