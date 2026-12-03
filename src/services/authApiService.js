import { API_BASE } from './apiConfig.js';
import { apiFetch, readApiResponse, readSessionToken, requireApi } from './apiClient.js';

const TOKEN_KEY = 'resquard_auth_token';

function normalizeUser(user) {
  return {
    ...user,
    id: user?.id || user?._id,
    organization: user?.organization || user?.org || '',
    org: user?.organization || user?.org || '',
    hospitalIds: Array.isArray(user?.hospitalIds) ? user.hospitalIds : [],
  };
}

export const authApiService = {
  isConfigured: Boolean(API_BASE),

  async register({ name, email, password, role, phone, organization }) {
    requireApi();
    const response = await apiFetch('auth/register', { method: 'POST', body: JSON.stringify({ name, email, password, role, phone, organization }) });
    const payload = await readApiResponse(response, 'Registration failed');
    return payload.data;
  },

  async verifyEmail(token) {
    const response = await apiFetch('auth/verify-email', { method: 'POST', body: JSON.stringify({ token }) });
    return readApiResponse(response, 'Email verification failed');
  },

  async resendVerification(email) {
    const response = await apiFetch('auth/resend-verification', { method: 'POST', body: JSON.stringify({ email }) });
    return readApiResponse(response, 'Could not request a verification email');
  },

  async requestPasswordReset(email) {
    const response = await apiFetch('auth/password-reset/request', { method: 'POST', body: JSON.stringify({ email }) });
    return readApiResponse(response, 'Could not request a password reset');
  },

  async resetPassword(token, password) {
    const response = await apiFetch('auth/password-reset/confirm', { method: 'POST', body: JSON.stringify({ token, password }) });
    return readApiResponse(response, 'Could not reset password');
  },

  async listPendingUsers() {
    const response = await apiFetch('auth/users/pending');
    return readApiResponse(response, 'Could not load account requests');
  },

  async reviewUser(userId, approved, role) {
    const response = await apiFetch(`auth/users/${encodeURIComponent(userId)}/review`, { method: 'PATCH', body: JSON.stringify({ approved, role }) });
    return readApiResponse(response, 'Could not update account access');
  },

  async login(email, password) {
    requireApi();
    const response = await apiFetch('auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
    const payload = await readApiResponse(response, 'Sign in failed');
    const { token, user } = payload.data || {};
    if (!token || !user) throw new Error('The authentication service returned an incomplete response.');
    try { sessionStorage.setItem(TOKEN_KEY, token); } catch { throw new Error('This browser cannot store a sign-in session. Enable session storage and try again.'); }
    return normalizeUser(user);
  },

  async getCurrentUser() {
    const response = await apiFetch('auth/me');
    const payload = await readApiResponse(response, 'Your session could not be restored');
    return normalizeUser(payload.data);
  },

  async logout() {
    if (!API_BASE || !readSessionToken()) return;
    const response = await apiFetch('auth/logout', { method: 'POST' });
    return readApiResponse(response, 'Could not sign out');
  },

  clearSession() {
    try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* Session storage may be unavailable. */ }
  },
};

export default authApiService;
