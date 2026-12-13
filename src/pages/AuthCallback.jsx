import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authApiService from '../services/authApiService.js';
import { supabase } from '../services/supabaseClient.js';

export default function AuthCallback() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    const finish = async () => {
      if (!supabase) { setError('Authentication is not configured. Contact the system administrator.'); return; }
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!data.session?.access_token) throw new Error('This verification link is invalid or expired. Register again or request a new verification email.');
      await authApiService.getCurrentUser();
      if (active) navigate('/dashboard', { replace: true });
    };
    finish().catch((reason) => { if (active) setError(reason.message || 'Could not complete email verification.'); });
    return () => { active = false; };
  }, [navigate]);
  return <main className="auth-screen"><section className="auth-panel"><h1>Verifying your email</h1>{error ? <><p className="auth-error" role="alert">{error}</p><Link to="/staff/login">Return to sign in</Link></> : <p role="status">Finishing your sign-in securely…</p>}</section></main>;
}
