import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { AuthShell } from '../Layout.jsx';
import { D, Icon, Field, PwInput, FlashAlert, useAuth, useFlash } from '../core.jsx';

export function Login() {
  const { setUser, refresh } = useAuth();
  const { clear } = useFlash();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setError('');
    try {
      const r = await api('/dash/auth/login', { method: 'POST', body: { email, password } });
      clear(); setUser(r.user); refresh();
      nav(D, { replace: true });
    } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <AuthShell title="Log in">
      <h1>Welcome <em>back</em></h1>
      <p>Log in to your Avarik dashboard.</p>
      <FlashAlert icon={false} />
      {error ? <div className="alert alert-error" role="alert"><span>{error}</span></div> : null}
      <form onSubmit={submit} noValidate>
        <div className="form-grid">
          <div className="field full">
            <label htmlFor="email">Email address</label>
            <input type="email" id="email" name="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required autoFocus />
          </div>
          <div className="field full">
            <label htmlFor="password">Password</label>
            <PwInput id="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </div>
          <div className="field full"><button className="btn btn-primary btn-block" type="submit" disabled={busy}>Log in <Icon name="arrow" size={17} /></button></div>
        </div>
      </form>
      <p className="auth-alt">New to Avarik? <Link to={D + '/signup'}>Create an account</Link></p>
    </AuthShell>
  );
}

export function Signup() {
  const { next } = useFlash();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', phone: '', company: '', password: '', password2: '', website: '' });
  const [errors, setErrors] = useState({});
  const [fail, setFail] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setErrors({}); setFail('');
    try {
      const r = await api('/dash/auth/signup', { method: 'POST', body: f });
      if (r.message) next('success', r.message);
      nav(D + '/login');
    } catch (err) {
      if (err.data && err.data.errors) setErrors(err.data.errors); else setFail(err.message);
      setBusy(false);
    }
  };
  return (
    <AuthShell title="Sign up">
      <h1>Create your <em>account</em></h1>
      <p>Sign up to send project requests and follow your projects with Avarik.</p>
      {fail ? <div className="alert alert-error" role="alert"><span>{fail}</span></div> : null}
      <form onSubmit={submit} noValidate>
        <div className="hp" aria-hidden="true"><label>Leave empty <input type="text" name="website" tabIndex={-1} autoComplete="off" value={f.website} onChange={set('website')} /></label></div>
        <div className="form-grid">
          <Field name="name" errors={errors} full label={<label htmlFor="name">Full name</label>}>
            <input id="name" name="name" value={f.name} onChange={set('name')} maxLength={120} autoComplete="name" required autoFocus />
          </Field>
          <Field name="email" errors={errors} full label={<label htmlFor="email">Email address</label>}>
            <input type="email" id="email" name="email" value={f.email} onChange={set('email')} maxLength={190} autoComplete="email" required />
          </Field>
          <Field name="phone" errors={errors} label={<label htmlFor="phone">Phone / WhatsApp</label>}>
            <input type="tel" id="phone" name="phone" value={f.phone} onChange={set('phone')} maxLength={40} placeholder="+92 300 0000000" autoComplete="tel" />
          </Field>
          <Field name="company" errors={errors} label={<label htmlFor="company">Company</label>}>
            <input id="company" name="company" value={f.company} onChange={set('company')} maxLength={120} autoComplete="organization" />
          </Field>
          <Field name="password" errors={errors} label={<label htmlFor="password">Password</label>}>
            <PwInput id="password" value={f.password} onChange={set('password')} autoComplete="new-password" minLength={8} />
          </Field>
          <Field name="password2" errors={errors} label={<label htmlFor="password2">Confirm password</label>}>
            <PwInput id="password2" value={f.password2} onChange={set('password2')} autoComplete="new-password" />
          </Field>
          <div className="field full"><button className="btn btn-primary btn-block" type="submit" disabled={busy}>Create account <Icon name="arrow" size={17} /></button></div>
        </div>
      </form>
      <p className="auth-alt">Already have an account? <Link to={D + '/login'}>Log in</Link></p>
    </AuthShell>
  );
}
