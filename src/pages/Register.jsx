import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import authApiService from '../services/authApiService.js';

export default function Register() {
  const { user, authLoading } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  useEffect(() => { if (!authLoading && user) navigate('/dashboard', { replace: true }); }, [authLoading, user, navigate]);
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (form.password !== form.confirmPassword) { setError('The passwords do not match.'); return; }
    if (form.password.length < 8) { setError('Use at least 8 characters for your password.'); return; }
    setBusy(true);
    try { const result = await authApiService.register(form); setSent(result.verificationRequired); if (!result.verificationRequired) navigate('/dashboard', { replace: true }); }
    catch (reason) { setError(reason.message || 'Account creation failed.'); }
    finally { setBusy(false); }
  };

  return <main className="auth-screen auth-screen--branded"><section className="auth-panel" aria-labelledby="register-title">
    <div className="auth-brand"><span className="auth-brand-mark" aria-hidden="true">R</span><span>ResQGrid</span></div>
    <p className="auth-eyebrow">DISASTER RESPONSE NETWORK</p><h1 id="register-title">Create your account</h1>
    {sent ? <><div className="auth-notice" role="status">Check your inbox for a verification link to activate your account.</div><Link className="btn-primary auth-submit" to="/login">Back to sign in</Link></> : <>
      <p className="auth-description">Join the response network with your email address.</p>
      {!authApiService.isConfigured && <div className="auth-notice" role="status">Authentication is not configured. Add your Supabase URL and anon key to the environment.</div>}
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="register-name">Full name</label><input id="register-name" name="name" autoComplete="name" maxLength="100" value={form.name} onChange={change} required disabled={busy} />
        <label htmlFor="register-email">Email</label><input id="register-email" type="email" name="email" autoComplete="email" value={form.email} onChange={change} required disabled={busy} />
        <label htmlFor="register-password">Password</label><input id="register-password" type="password" name="password" autoComplete="new-password" minLength="8" maxLength="200" value={form.password} onChange={change} required disabled={busy} />
        <label htmlFor="register-confirm-password">Confirm password</label><input id="register-confirm-password" type="password" name="confirmPassword" autoComplete="new-password" minLength="8" maxLength="200" value={form.confirmPassword} onChange={change} required disabled={busy} />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="btn-primary auth-submit" type="submit" disabled={busy || !authApiService.isConfigured}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="auth-footnote"><Link to="/login">Back to login</Link></p>
    </>}
  </section></main>;
}
