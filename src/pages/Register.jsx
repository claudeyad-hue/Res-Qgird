import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import authApiService from '../services/authApiService.js';

const roles = [
  ['volunteer', 'Volunteer'], ['government_authority', 'Government authority'], ['police', 'Police'],
  ['fire_department', 'Fire department'], ['medical', 'Medical team'], ['rescue_team', 'Rescue team'], ['operator', 'Operations staff'],
];

export default function Register() {
  const { user, authLoading } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'volunteer', phone: '', organization: '', acceptedTerms: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!authLoading && user) navigate('/dashboard', { replace: true });
  }, [authLoading, user, navigate]);
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (form.password !== form.confirmPassword) { setError('The passwords do not match.'); return; }
    if (!/[A-Z]/.test(form.password) || !/[a-z]/.test(form.password) || !/[0-9]/.test(form.password)) { setError('Use at least one uppercase letter, one lowercase letter, and one number in your password.'); return; }
    if (!form.acceptedTerms) { setError('Accept the terms and conditions to continue.'); return; }
    setBusy(true);
    try { await authApiService.register(form); setSent(true); }
    catch (reason) { setError(reason.message || 'Registration failed.'); }
    finally { setBusy(false); }
  };

  return <main className="auth-screen"><section className="auth-panel" aria-labelledby="register-title">
    <div className="auth-brand"><span className="auth-brand-mark" aria-hidden="true">U</span><span>UNIFIED</span></div>
    <p className="auth-eyebrow">DISASTER RESPONSE CONSOLE</p>
    <h1 id="register-title">Request an account</h1>
    {sent ? <><div className="auth-notice" role="status">Registration received. Check your inbox for the Supabase verification link, then sign in. An administrator will review your requested account category.</div><Link className="btn-primary auth-submit" to="/staff/login">Go to sign in</Link></> : <>
      <p className="auth-description">Verify your email to finish creating your account. An administrator reviews your requested organization category.</p>
      {!authApiService.isConfigured && <div className="auth-notice" role="status">Account registration is unavailable because the backend URL is not configured.</div>}
      <form className="auth-form" onSubmit={submit}>
        <label htmlFor="register-name">Full name</label><input id="register-name" name="name" autoComplete="name" maxLength="100" value={form.name} onChange={change} required disabled={busy} />
        <label htmlFor="register-email">Work email</label><input id="register-email" type="email" name="email" autoComplete="email" value={form.email} onChange={change} required disabled={busy} />
        <label htmlFor="register-password">Password (at least 10 characters)</label><input id="register-password" type="password" name="password" autoComplete="new-password" minLength="10" maxLength="200" value={form.password} onChange={change} required disabled={busy} />
        <label htmlFor="register-confirm-password">Confirm password</label><input id="register-confirm-password" type="password" name="confirmPassword" autoComplete="new-password" minLength="10" maxLength="200" value={form.confirmPassword} onChange={change} required disabled={busy} />
        <label htmlFor="register-role">Organization category requested</label><select id="register-role" name="role" value={form.role} onChange={change} disabled={busy}>{roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        <label htmlFor="register-organization">Organization</label><input id="register-organization" name="organization" maxLength="200" value={form.organization} onChange={change} disabled={busy} />
        <label htmlFor="register-phone">Phone (optional)</label><input id="register-phone" name="phone" type="tel" maxLength="50" autoComplete="tel" value={form.phone} onChange={change} disabled={busy} />
        <label className="auth-checkbox"><input type="checkbox" name="acceptedTerms" checked={form.acceptedTerms} onChange={(event) => setForm((current) => ({ ...current, acceptedTerms: event.target.checked }))} disabled={busy} required /> I accept the ResQGrid terms and conditions.</label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="btn-primary auth-submit" type="submit" disabled={busy || !authApiService.isConfigured}>{busy ? 'Submitting…' : 'Request account'}</button>
      </form>
      <p className="auth-footnote"><Link to="/staff/login">Already have an account? Sign in</Link></p>
    </>}
  </section></main>;
}
