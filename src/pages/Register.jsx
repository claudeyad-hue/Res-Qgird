import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import authApiService from '../services/authApiService.js';

const roles = [
  ['volunteer', 'Volunteer'], ['government_authority', 'Government authority'], ['police', 'Police'],
  ['fire_department', 'Fire department'], ['medical', 'Medical team'], ['rescue_team', 'Rescue team'], ['operator', 'Operations staff'],
];

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'volunteer', phone: '', organization: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [emailDeliveryFailed, setEmailDeliveryFailed] = useState(false);
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault(); setError(''); setEmailDeliveryFailed(false); setBusy(true);
    try { await authApiService.register(form); setSent(true); }
    catch (reason) {
      if (reason.code === 'EMAIL_DELIVERY_FAILED') setEmailDeliveryFailed(true);
      setError(reason.message || 'Registration failed.');
    }
    finally { setBusy(false); }
  };

  return <main className="auth-screen"><section className="auth-panel" aria-labelledby="register-title">
    <div className="auth-brand"><span className="auth-brand-mark" aria-hidden="true">U</span><span>UNIFIED</span></div>
    <p className="auth-eyebrow">DISASTER RESPONSE CONSOLE</p>
    <h1 id="register-title">Request an account</h1>
    {sent ? <><div className="auth-notice" role="status">Registration received. Check your inbox for the verification link. An administrator must approve your account category before you can sign in.</div><button className="btn-primary auth-submit" onClick={() => navigate('/login')}>Return to sign in</button></> : <>
      <p className="auth-description">Verify your email and wait for an administrator to review your request.</p>
      {!authApiService.isConfigured && <div className="auth-notice" role="status">Account registration is unavailable because the backend URL is not configured.</div>}
      {emailDeliveryFailed ? <>
        <div className="auth-error" role="alert">
          Your account request may already be saved, but the verification email could not be sent. Do not register again. Once email delivery is available, resend the verification link for this address.
        </div>
        <Link className="btn-primary auth-submit" to="/resend-verification" state={{ email: form.email.trim() }}>Resend verification email</Link>
      </> : <form className="auth-form" onSubmit={submit}>
        <label htmlFor="register-name">Full name</label><input id="register-name" name="name" autoComplete="name" maxLength="100" value={form.name} onChange={change} required disabled={busy} />
        <label htmlFor="register-email">Work email</label><input id="register-email" type="email" name="email" autoComplete="email" value={form.email} onChange={change} required disabled={busy} />
        <label htmlFor="register-password">Password (at least 10 characters)</label><input id="register-password" type="password" name="password" autoComplete="new-password" minLength="10" maxLength="200" value={form.password} onChange={change} required disabled={busy} />
        <label htmlFor="register-role">Organization category requested</label><select id="register-role" name="role" value={form.role} onChange={change} disabled={busy}>{roles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        <label htmlFor="register-organization">Organization</label><input id="register-organization" name="organization" maxLength="200" value={form.organization} onChange={change} disabled={busy} />
        <label htmlFor="register-phone">Phone (optional)</label><input id="register-phone" name="phone" type="tel" maxLength="50" autoComplete="tel" value={form.phone} onChange={change} disabled={busy} />
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="btn-primary auth-submit" type="submit" disabled={busy || !authApiService.isConfigured}>{busy ? 'Submitting…' : 'Request account'}</button>
      </form>}
      <p className="auth-footnote"><Link to="/login">{emailDeliveryFailed ? 'Return to sign in' : 'Already have an account? Sign in'}</Link></p>
    </>}
  </section></main>;
}
