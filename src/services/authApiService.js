import { API_BASE } from './apiConfig.js';
import { apiFetch, readApiResponse, requireApi } from './apiClient.js';
import { isSupabaseConfigured, supabase } from './supabaseClient.js';

function normalizeUser(user) {
  return {
    ...user,
    id: user?.id || user?._id,
    organization: user?.organization || user?.org || '',
    org: user?.organization || user?.org || '',
    hospitalIds: Array.isArray(user?.hospitalIds) ? user.hospitalIds : [],
  };
}

async function syncBackendProfile() {
  requireApi();
  const response = await apiFetch('auth/session', { method: 'POST' });
  const payload = await readApiResponse(response, 'Could not load your ResQGrid account');
  return normalizeUser(payload.data);
}

export const authApiService = {
  isConfigured: Boolean(API_BASE) && isSupabaseConfigured,

  async register({ name, email, password, role, phone, organization }) {
    if (!supabase) throw new Error('Supabase authentication is not configured. Contact the system administrator.');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { name: name.trim(), role, phone: phone || '', organization: organization || '' },
      },
    });
    if (error) throw error;
    if (!data.user) throw new Error('Supabase did not return a registration record. Please try again.');
    if (!data.session) return { verificationRequired: true };
    return { verificationRequired: false, user: await syncBackendProfile() };
  },

  async resendVerification(email) {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim().toLowerCase(), options: { emailRedirectTo: `${window.location.origin}/auth/callback` } });
    if (error) throw error;
  },

  async requestPasswordReset(email) {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/reset-password` });
    if (error) throw error;
  },

  async resetPassword(password) {
    if (!supabase) throw new Error('Supabase authentication is not configured.');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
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
    if (!supabase) throw new Error('Supabase authentication is not configured. Contact the system administrator.');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
    if (error) throw error;
    try { return await syncBackendProfile(); }
    catch (error) { await supabase.auth.signOut(); throw error; }
  },

  async getCurrentUser() { return syncBackendProfile(); },

  async logout() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getAccessToken() {
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session?.access_token || null;
  },
};

export default authApiService;
