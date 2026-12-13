import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import authApiService from '../services/authApiService.js';

export default function Login() {
  const { signIn, authApiConfigured, user, authLoading } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    if (!authLoading && user) navigate(location.state?.from || '/dashboard', { replace: true });
  }, [authLoading, user, navigate, location.state]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [resendAvailable, setResendAvailable] = useState(false);
  const [resendMessage, setResendMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setResendAvailable(false);
    setResendMessage('');
    if (!email.trim() || !password) {
      setError('Enter your work email and password.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (loginError) {
      setError(loginError.message || 'Sign in failed. Check your credentials and try again.');
      setResendAvailable(/email not confirmed|email.*confirm|not verified/i.test(loginError.message || ''));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-screen">
      <section className="auth-panel" aria-labelledby="login-title">
        <div className="auth-brand"><span className="auth-brand-mark" aria-hidden="true">U</span><span>UNIFIED</span></div>
        <p className="auth-eyebrow">DISASTER RESPONSE CONSOLE</p>
        <h1 id="login-title">Sign in to your workspace</h1>
        <p className="auth-description">Use your authorized operations account to continue.</p>
        {!authApiConfigured && (
          <div className="auth-notice" role="status">Sign in is unavailable because the authentication provider or backend URL is not configured. Contact the system administrator.</div>
        )}
        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Work email</label>
          <input id="login-email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={!authApiConfigured || submitting} />
          <label htmlFor="login-password">Password</label>
          <input id="login-password" name="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={!authApiConfigured || submitting} />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="btn-primary auth-submit" type="submit" disabled={!authApiConfigured || submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        {resendAvailable && <div className="auth-footnote"><button type="button" className="auth-text-button" onClick={async () => { setResendMessage(''); try { await authApiService.resendVerification(email); setResendMessage('A new verification email has been sent.'); } catch (err) { setResendMessage(err.message || 'Could not resend the email.'); } }}>Resend verification email</button>{resendMessage && <p role="status">{resendMessage}</p>}</div>}
        <p className="auth-footnote">Access is managed by your organization. Contact an administrator if your account is not active.</p>
        <nav className="auth-links" aria-label="Account help"><Link to="/register">Request an account</Link><Link to="/forgot-password">Forgot password?</Link></nav>
      </section>
    </main>
  );
}
