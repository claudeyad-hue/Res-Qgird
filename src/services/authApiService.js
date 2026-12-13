import { apiFetch, readApiResponse } from './apiClient.js';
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

function fromSupabaseUser(user) {
  if (!user) return null;
  const metadata = user.user_metadata || {};
  return normalizeUser({ ...metadata, id: user.id, email: user.email, name: metadata.name || user.email, role: metadata.role || 'user' });
}

export const authApiService = {
  isConfigured: isSupabaseConfigured,

  async register({ name, email, password }) {
    if (!supabase) throw new Error('Supabase authentication is not configured. Contact the system administrator.');
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: { name: name.trim() },
      },
    });
    if (error) throw error;
    if (!data.user) throw new Error('Supabase did not return a registration record. Please try again.');
    return { verificationRequired: !data.session, user: fromSupabaseUser(data.user) };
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
    const { data } = await supabase.auth.getUser();
    return fromSupabaseUser(data.user);
  },

  async getCurrentUser() {
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    return fromSupabaseUser(data.user);
  },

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
