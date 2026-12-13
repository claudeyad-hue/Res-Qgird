import assert from 'node:assert/strict';
import { apiFetch, readApiResponse } from '../src/services/apiClient.js';

const originalFetch = globalThis.fetch;
let passed = 0;
const check = async (name, run) => {
  await run();
  passed += 1;
  console.log(`PASS ${name}`);
};

try {
  await check('API requests abort at their timeout and return a useful message', async () => {
    globalThis.fetch = (_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
    });
    await assert.rejects(apiFetch('auth/register', { timeoutMs: 5 }), /server did not respond in time/i);
  });

  await check('network failures return a useful connection message', async () => {
    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    await assert.rejects(apiFetch('auth/login'), /unable to reach the server/i);
  });

  await check('API error responses preserve the backend validation message and code', async () => {
    const response = new Response(JSON.stringify({ success: false, message: 'A name, valid email address, and password are required.', error: { code: 'INVALID_REGISTRATION' } }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    await assert.rejects(readApiResponse(response, 'Registration failed'), (error) => error.status === 400 && error.code === 'INVALID_REGISTRATION' && /valid email/i.test(error.message));
  });
} finally {
  globalThis.fetch = originalFetch;
}

console.log(`${passed} API client checks passed.`);
