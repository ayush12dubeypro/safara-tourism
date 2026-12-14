import React, { useEffect, useState } from 'react';
import { LogIn, ShieldCheck, UserPlus, X } from 'lucide-react';
import { appLinks } from '../../config/appLinks';

const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || '';
const emptyForm = { name: '', email: '', phone: '', emergencyPhone: '', password: '', confirmPassword: '' };

export default function AuthDialog({ mode, onClose, onModeChange }) {
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [googleOpen, setGoogleOpen] = useState(false);
  const [googleForm, setGoogleForm] = useState({ name: 'Ayush Dubey', email: '', phone: '', emergencyPhone: '' });
  const gsiContainerRef = React.useRef(null);

  useEffect(() => {
    if (!mode || !googleClientId) return undefined;
    let active = true;
    const renderGoogleButton = () => {
      if (!active || !window.google?.accounts?.id || !gsiContainerRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (credentialResponse) => {
          if (!credentialResponse?.credential) return;
          setSubmitting(true);
          setStatus({ type: '', message: '' });
          try {
            const response = await fetch(`${appLinks.authApi}/api/auth/google`, {
              method: 'POST',
              credentials: 'include',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                idToken: credentialResponse.credential,
                phone: googleForm.phone,
                emergencyPhone: googleForm.emergencyPhone,
              }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Google sign-in failed.');
            window.location.assign(appLinks.dashboard);
          } catch (error) {
            setStatus({ type: 'error', message: error.message || 'Unable to verify Google account.' });
          } finally {
            setSubmitting(false);
          }
        },
      });
      gsiContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(gsiContainerRef.current, {
        theme: 'outline',
        size: 'large',
        width: 370,
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
    } else if (!document.querySelector('script[data-safara-gsi]')) {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.dataset.safaraGsi = 'true';
      script.onload = renderGoogleButton;
      document.head.appendChild(script);
    }
    return () => { active = false; };
  }, [mode, googleForm.phone, googleForm.emergencyPhone]);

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
        ? {
            name: form.name,
            email: form.email,
            phone: form.phone,
            emergencyPhone: form.emergencyPhone,
            password: form.password,
          }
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

  const submitGoogle = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setStatus({ type: '', message: '' });
    try {
      const response = await fetch(`${appLinks.authApi}/api/auth/google`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: googleForm.name,
          email: googleForm.email,
          phone: googleForm.phone,
          emergencyPhone: googleForm.emergencyPhone,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Google sign-in failed.');
      window.location.assign(appLinks.dashboard);
    } catch (error) {
      setStatus({ type: 'error', message: error.message || 'Unable to sign in with Google.' });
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
        <p className="auth-intro">{isRegister ? 'Register once, then sign in to access your protected dashboard.' : 'Sign in once — your session stays active across all SAFARA pages.'}</p>

        {googleClientId ? (
          <div style={{ marginBottom: 12 }}>
            <div ref={gsiContainerRef} style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }} />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              setGoogleOpen((v) => !v);
              setStatus({ type: '', message: '' });
            }}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              padding: '11px 16px',
              borderRadius: 12,
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#0f172a',
              fontWeight: 700,
              fontSize: 14,
              cursor: 'pointer',
              marginBottom: 12,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
            </svg>
            <span>Continue with Google</span>
          </button>
        )}

        {!googleClientId && googleOpen && (
          <form className="auth-form" onSubmit={submitGoogle} style={{ marginBottom: 14, padding: 12, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <p style={{ margin: '0 0 8px', fontSize: 12, color: '#475569', lineHeight: 1.4 }}>
              <strong>Local Dev Mode:</strong> Browsers block reading Chrome Google accounts without a free{' '}
              <code>VITE_GOOGLE_CLIENT_ID</code> in <code>SAFARA-Landing-page/.env</code>. Enter your Gmail below for local sign-in, or add your free Google OAuth Client ID to enable Chrome’s 1-click Google picker.
            </p>
            <label>
              <span>Google Name</span>
              <input
                value={googleForm.name}
                onChange={(e) => setGoogleForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="Your full name"
                required
              />
            </label>
            <label>
              <span>Google Email (Gmail)</span>
              <input
                type="email"
                value={googleForm.email}
                onChange={(e) => setGoogleForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="you@gmail.com"
                required
                autoFocus
              />
            </label>
            <label>
              <span>Phone number (for SMS &amp; live location alerts)</span>
              <input
                type="tel"
                value={googleForm.phone}
                onChange={(e) => setGoogleForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+91 98765 43210"
                autoComplete="tel"
                required
              />
            </label>
            <label>
              <span>Alternate Family / Friend Emergency Number (Required)</span>
              <input
                type="tel"
                value={googleForm.emergencyPhone}
                onChange={(e) => setGoogleForm((p) => ({ ...p, emergencyPhone: e.target.value }))}
                placeholder="+91 98111 22334"
                autoComplete="tel"
                required
              />
            </label>
            {status.message && <p className={`auth-status auth-status--${status.type}`} role="status">{status.message}</p>}
            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? 'Signing in with Google…' : 'Sign In with Google Account'}
            </button>
          </form>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '8px 0 12px', color: '#64748b', fontSize: 12 }}>
          <span style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
          <span>or use email &amp; password</span>
          <span style={{ flex: 1, height: 1, background: '#e2e8f0' }} />
        </div>

        <form className="auth-form" onSubmit={submit}>
          {isRegister && <label><span>Full name</span><input name="name" value={form.name} onChange={updateField} autoComplete="name" minLength={2} maxLength={80} required autoFocus /></label>}
          <label><span>{isRegister ? 'Email address' : 'Email or phone number'}</span><input name="email" type={isRegister ? 'email' : 'text'} value={form.email} onChange={updateField} autoComplete="email" placeholder={isRegister ? 'you@example.com' : 'you@example.com or +91 98765 43210'} required autoFocus={!isRegister} /></label>
          {isRegister && <label><span>Phone number (for SMS &amp; live location alerts)</span><input name="phone" type="tel" value={form.phone} onChange={updateField} autoComplete="tel" placeholder="+91 98765 43210" required /></label>}
          {isRegister && <label><span>Alternate Family / Friend Emergency Number (Required)</span><input name="emergencyPhone" type="tel" value={form.emergencyPhone} onChange={updateField} autoComplete="tel" placeholder="+91 98111 22334" required /></label>}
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
