import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import authApiService from '../services/authApiService.js';

export default function AuthAction({ mode }) {
  const location = useLocation();
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [email, setEmail] = useState(() => mode === 'resend' ? (location.state?.email || '') : '');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const verificationRequest = useRef(null);
  const autoVerify = mode === 'verify';

  useEffect(() => {
    if (!autoVerify || !authApiService.isConfigured) return;
    let active = true;
    if (verificationRequest.current?.token !== token) verificationRequest.current = { token, promise: authApiService.verifyEmail(token) };
    verificationRequest.current.promise.then(() => { if (active) setMessage('Email verified. You can now sign in after administrator approval.'); })
      .catch((reason) => { if (active) setError(reason.message || 'This verification link is invalid or expired.'); });
    return () => { active = false; };
  }, [autoVerify, token]);

  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      if (mode === 'resend') await authApiService.resendVerification(email);
      else if (mode === 'forgot') await authApiService.requestPasswordReset(email);
      else await authApiService.resetPassword(token, password);
      setMessage(mode === 'reset' ? 'Password updated. You can sign in with your new password.' : 'If the account is eligible, an email has been sent.');
    } catch (reason) { setError(reason.message || 'The request could not be completed.'); }
    finally { setBusy(false); }
  };

  const title = { verify: 'Verify email', resend: 'Resend verification email', forgot: 'Reset password', reset: 'Choose a new password' }[mode];
  return <main className="auth-screen"><section className="auth-panel" aria-labelledby="action-title">
    <div className="auth-brand"><span className="auth-brand-mark" aria-hidden="true">U</span><span>UNIFIED</span></div>
    <p className="auth-eyebrow">DISASTER RESPONSE CONSOLE</p><h1 id="action-title">{title}</h1>
    {!authApiService.isConfigured && <p className="auth-notice" role="status">This action is unavailable because the backend URL is not configured.</p>}
    {autoVerify ? <p className={error ? 'auth-error' : 'auth-notice'} role={error ? 'alert' : 'status'}>{error || message || (authApiService.isConfigured ? 'Verifying your email…' : 'Backend URL is not configured.')}</p> : <form className="auth-form" onSubmit={submit}>
      {mode !== 'reset' ? <><label htmlFor="auth-action-email">Email</label><input id="auth-action-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={busy} /></> : <><label htmlFor="auth-action-password">New password (at least 10 characters)</label><input id="auth-action-password" type="password" autoComplete="new-password" minLength="10" maxLength="200" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={busy || !token} /></>}
      {error && <p className="auth-error" role="alert">{error}</p>}{message && <p className="auth-notice" role="status">{message}</p>}
      <button className="btn-primary auth-submit" type="submit" disabled={!authApiService.isConfigured || busy || (mode === 'reset' && !token)}>{busy ? 'Sending…' : mode === 'reset' ? 'Update password' : 'Send email'}</button>
    </form>}
    <p className="auth-footnote"><Link to="/login">Return to sign in</Link></p>
  </section></main>;
}
