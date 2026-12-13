import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function Login() {
  const { signIn, authApiConfigured, user, authLoading } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    if (!authLoading && user) navigate(location.state?.from?.pathname || '/dashboard', { replace: true });
  }, [authLoading, user, navigate, location.state]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault(); setError(''); setSubmitting(true);
    try { await signIn(email, password); navigate(location.state?.from?.pathname || '/dashboard', { replace: true }); }
    catch (reason) { setError(/email not confirmed/i.test(reason.message || '') ? 'Verify your email using the link we sent before signing in.' : reason.message || 'Sign in failed. Check your email and password.'); }
    finally { setSubmitting(false); }
  };

  return <main className="auth-screen auth-screen--branded">
    <section className="auth-panel" aria-labelledby="login-title">
      <div className="auth-brand"><span className="auth-brand-mark" aria-hidden="true">R</span><span>ResQGrid</span></div>
      <p className="auth-eyebrow">DISASTER RESPONSE NETWORK</p>
      <h1 id="login-title">Welcome back</h1>
      <p className="auth-description">Sign in to coordinate response and support your community.</p>
      {!authApiConfigured && <div className="auth-notice" role="status">Authentication is not configured. Add your Supabase URL and anon key to the environment.</div>}
      <form className="auth-form" onSubmit={handleSubmit}>
        <label htmlFor="login-email">Email</label>
        <input id="login-email" name="email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required disabled={!authApiConfigured || submitting} />
        <label htmlFor="login-password">Password</label>
        <div className="auth-password-field"><input id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required disabled={!authApiConfigured || submitting} /><button type="button" className="auth-text-button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? 'Hide' : 'Show'}</button></div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button className="btn-primary auth-submit" type="submit" disabled={!authApiConfigured || submitting}>{submitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <nav className="auth-links" aria-label="Account help"><Link to="/register">Create account</Link><Link to="/forgot-password">Forgot password?</Link></nav>
    </section>
  </main>;
}
