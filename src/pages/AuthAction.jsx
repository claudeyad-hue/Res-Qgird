import { useState } from 'react';
import { Link } from 'react-router-dom';
import authApiService from '../services/authApiService.js';

export default function AuthAction({ mode }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      if (mode === 'forgot') await authApiService.requestPasswordReset(email);
      else {
        if (password !== confirmPassword) throw new Error('The passwords do not match.');
        if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) throw new Error('Use an uppercase letter, a lowercase letter, and a number in your password.');
        await authApiService.resetPassword(password);
      }
      setMessage(mode === 'reset' ? 'Password updated. You can sign in with your new password.' : 'If the account is eligible, an email has been sent.');
    } catch (reason) { setError(reason.message || 'The request could not be completed.'); }
    finally { setBusy(false); }
  };

  const title = { forgot: 'Reset password', reset: 'Choose a new password' }[mode];
  return <main className="auth-screen"><section className="auth-panel" aria-labelledby="action-title">
    <div className="auth-brand"><span className="auth-brand-mark" aria-hidden="true">U</span><span>UNIFIED</span></div>
    <p className="auth-eyebrow">DISASTER RESPONSE CONSOLE</p><h1 id="action-title">{title}</h1>
    {!authApiService.isConfigured && <p className="auth-notice" role="status">This action is unavailable because the authentication or backend URL is not configured.</p>}
    <form className="auth-form" onSubmit={submit}>
      {mode === 'forgot' ? (
        <>
          <label htmlFor="auth-action-email">Email</label>
          <input id="auth-action-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={busy} />
        </>
      ) : (
        <>
          <label htmlFor="auth-action-password">New password (at least 10 characters)</label>
          <input id="auth-action-password" type="password" autoComplete="new-password" minLength="10" maxLength="200" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={busy} />
          <label htmlFor="auth-action-confirm-password">Confirm new password</label>
          <input id="auth-action-confirm-password" type="password" autoComplete="new-password" minLength="10" maxLength="200" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required disabled={busy} />
        </>
      )}
      {error && <p className="auth-error" role="alert">{error}</p>}{message && <p className="auth-notice" role="status">{message}</p>}
      <button className="btn-primary auth-submit" type="submit" disabled={!authApiService.isConfigured || busy}>{busy ? 'Sending…' : mode === 'reset' ? 'Update password' : 'Send email'}</button>
    </form>
    <p className="auth-footnote"><Link to="/staff/login">Return to sign in</Link></p>
  </section></main>;
}
