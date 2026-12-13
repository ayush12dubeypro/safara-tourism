import React, { useEffect, useState } from 'react';
import { LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import { appLinks } from '../../config/appLinks';

const emptyForm = { name: '', email: '', password: '', confirmPassword: '' };

export default function AuthDialog({ mode, onClose, onModeChange }) {
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!mode) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mode, onClose]);

  if (!mode) return null;

  const isRegister = mode === 'register';
  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (status.message) setStatus({ type: '', message: '' });
  };

  const switchMode = (nextMode) => {
    setStatus({ type: '', message: '' });
    setForm((current) => ({ ...emptyForm, email: current.email }));
    onModeChange(nextMode);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (isRegister && form.password !== form.confirmPassword) {
      setStatus({ type: 'error', message: 'Passwords do not match.' });
      return;
    }

    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      const endpoint = isRegister ? 'register' : 'login';
      const payload = isRegister
        ? { name: form.name, email: form.email, password: form.password }
        : { email: form.email, password: form.password };
      const response = await fetch(`${appLinks.authApi}/api/auth/${endpoint}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to continue.');

      if (isRegister) {
        setForm((current) => ({ ...emptyForm, email: current.email }));
        onModeChange('login');
        setStatus({ type: 'success', message: 'Registration successful. Sign in with your new account.' });
      } else {
        window.location.assign(appLinks.dashboard);
      }
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Unable to connect to SAFARA.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="auth-close" type="button" onClick={onClose} aria-label="Close authentication form"><X size={20} /></button>
        <div className="auth-mark"><ShieldCheck size={27} /></div>
        <p className="auth-eyebrow">Secure SAFARA access</p>
        <h2 id="auth-title">{isRegister ? 'Create your account' : 'Welcome back'}</h2>
        <p className="auth-intro">{isRegister ? 'Register once, then sign in to access your protected dashboard.' : 'Sign in to continue to your SAFARA dashboard.'}</p>

        <form className="auth-form" onSubmit={submit}>
          {isRegister && <label><span>Full name</span><input name="name" value={form.name} onChange={updateField} autoComplete="name" minLength={2} maxLength={80} required autoFocus /></label>}
          <label><span>Email address</span><input name="email" type="email" value={form.email} onChange={updateField} autoComplete="email" required autoFocus={!isRegister} /></label>
          <label><span>Password</span><input name="password" type="password" value={form.password} onChange={updateField} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={8} maxLength={128} required /></label>
          {isRegister && <label><span>Confirm password</span><input name="confirmPassword" type="password" value={form.confirmPassword} onChange={updateField} autoComplete="new-password" minLength={8} maxLength={128} required /></label>}
          {status.message && <p className={`auth-status auth-status--${status.type}`} role="status">{status.message}</p>}
          <button className="auth-submit" type="submit" disabled={submitting}>
            {isRegister ? <UserPlus size={18} /> : <LogIn size={18} />}
            {submitting ? 'Please wait…' : isRegister ? 'Register' : 'Sign In'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'Already registered?' : 'New to SAFARA?'}{' '}
          <button type="button" onClick={() => switchMode(isRegister ? 'login' : 'register')}>{isRegister ? 'Sign in' : 'Create an account'}</button>
        </p>
      </section>
    </div>
  );
}
