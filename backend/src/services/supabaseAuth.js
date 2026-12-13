import { createClient } from '@supabase/supabase-js';
import env from '../config/env.js';

let client;
export function getSupabaseAuthClient() {
  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) {
    const error = new Error('Supabase authentication is not configured on the API.');
    error.statusCode = 503;
    error.errorCode = 'SUPABASE_NOT_CONFIGURED';
    throw error;
  }
  if (!client) client = createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    global: { fetch: (input, init = {}) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);
      const abort = () => controller.abort(init.signal?.reason);
      if (init.signal?.aborted) abort();
      else init.signal?.addEventListener('abort', abort, { once: true });
      return fetch(input, { ...init, signal: controller.signal }).finally(() => {
        clearTimeout(timeout);
        init.signal?.removeEventListener('abort', abort);
      });
    } },
  });
  return client;
}

export async function verifySupabaseAccessToken(token) {
  if (!token || token.length > 8192) {
    const error = new Error('Invalid authentication token.');
    error.statusCode = 401;
    error.errorCode = 'INVALID_TOKEN';
    throw error;
  }
  const { data, error } = await getSupabaseAuthClient().auth.getUser(token);
  if (error || !data.user) {
    const failure = new Error('Invalid or expired authentication session. Please sign in again.');
    failure.statusCode = 401;
    failure.errorCode = 'INVALID_TOKEN';
    throw failure;
  }
  if (!data.user.email || !data.user.email_confirmed_at) {
    const failure = new Error('Verify your email address before using ResQGrid.');
    failure.statusCode = 403;
    failure.errorCode = 'EMAIL_NOT_VERIFIED';
    throw failure;
  }
  return data.user;
}
