import { API_BASE, apiUrl } from './apiConfig.js';
import { getSupabaseAccessToken } from './supabaseClient.js';

const API_REQUEST_TIMEOUT_MS = 20_000;

export function readSessionToken() {
  // Supabase owns session persistence; this synchronous helper is retained for
  // legacy callers and must never read or expose a locally stored bearer token.
  return null;
}

export async function apiFetch(path, options = {}) {
  const { timeoutMs = API_REQUEST_TIMEOUT_MS, signal: externalSignal, ...fetchOptions } = options;
  const token = await getSupabaseAccessToken();
  const headers = new Headers(fetchOptions.headers || {});
  if (!headers.has('Content-Type') && fetchOptions.body !== undefined) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortFromCaller = () => controller.abort(externalSignal.reason);
  if (externalSignal?.aborted) abortFromCaller();
  else externalSignal?.addEventListener('abort', abortFromCaller, { once: true });

  try {
    return await fetch(apiUrl(path), { ...fetchOptions, headers, signal: controller.signal });
  } catch (error) {
    if (timedOut) throw new Error('The server did not respond in time. Please try again.');
    if (externalSignal?.aborted) throw new Error('The request was cancelled. Please try again.');
    if (error instanceof TypeError) throw new Error('Unable to reach the server. Check your connection and try again.');
    throw error;
  } finally {
    clearTimeout(timeout);
    externalSignal?.removeEventListener('abort', abortFromCaller);
  }
}

export function requireApi() {
  if (!API_BASE) throw new Error('The API is not configured. Set VITE_API_BASE_URL to the backend URL.');
}

export async function readApiResponse(response, fallback = 'The request could not be completed.') {
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload?.success === false) {
    const error = new Error(payload?.message || `${fallback} (${response.status}).`);
    error.status = response.status;
    error.code = payload?.error?.code;
    throw error;
  }
  return payload;
}

export const apiClient = { apiFetch, readApiResponse, requireApi, readSessionToken };
export default apiClient;
