import React, { useState } from 'react';
import { api } from '../../lib/api.js';
import Layout from '../Layout.jsx';
import { Field, PwInput, useAuth, useFlash } from '../core.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const { show } = useFlash();
  const isAdmin = user.role === 'admin';
  const [f, setF] = useState({ name: user.name, email: user.email, phone: user.phone || '', company: user.company || '' });
  const [p, setP] = useState({ current: '', password: '', confirm: '' });
  const [e1, setE1] = useState({});
  const [e2, setE2] = useState({});
  const [busy, setBusy] = useState(false);

  const saveProfile = async (ev) => {
    ev.preventDefault();
    if (busy) return;
    setBusy(true); setE1({});
    try {
      const r = await api('/dash/profile', { method: 'POST', body: f });
      setUser((u) => ({ ...u, ...r.user })); show('success', r.message);
    } catch (err) { if (err.data && err.data.errors) setE1(err.data.errors); else show('error', err.message); }
    setBusy(false);
  };
  const savePassword = async (ev) => {
    ev.preventDefault();
    if (busy) return;
    setBusy(true); setE2({});
    try {
      const r = await api('/dash/profile/password', { method: 'POST', body: p });
      setP({ current: '', password: '', confirm: '' }); show('success', r.message);
    } catch (err) { if (err.data && err.data.errors) setE2(err.data.errors); else show('error', err.message); }
    setBusy(false);
  };
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
  const setPw = (k) => (e) => setP((o) => ({ ...o, [k]: e.target.value }));

  return (
    <Layout title="Profile" active="profile" sub={isAdmin ? 'Your admin account' : 'Your account details'}>
      <div className="grid grid-2">
        <div className="card">
          <h3>Your details</h3>
          <form onSubmit={saveProfile} noValidate>
            <div className="form-grid" style={{ marginTop: 14 }}>
              <Field name="name" errors={e1} full label={<label htmlFor="name">Full name</label>}><input id="name" name="name" value={f.name} onChange={set('name')} maxLength={120} required /></Field>
              <Field name="email" errors={e1} full label={<label htmlFor="email">Email (used to log in)</label>}><input type="email" id="email" name="email" value={f.email} onChange={set('email')} maxLength={190} autoComplete="email" required /></Field>
              <Field name="phone" errors={e1} label={<label htmlFor="phone">Phone</label>}><input id="phone" name="phone" value={f.phone} onChange={set('phone')} maxLength={40} /></Field>
              <Field name="company" errors={e1} label={<label htmlFor="company">Company</label>}><input id="company" name="company" value={f.company} onChange={set('company')} maxLength={120} /></Field>
              <div className="field full"><button className="btn btn-primary" type="submit" disabled={busy}>Save changes</button></div>
            </div>
          </form>
        </div>
        <div className="card">
          <h3>Change password</h3>
          <form onSubmit={savePassword} noValidate>
            <div className="form-grid" style={{ marginTop: 14 }}>
              <Field name="current" errors={e2} full label={<label htmlFor="current">Current password</label>}><PwInput id="current" value={p.current} onChange={setPw('current')} autoComplete="current-password" /></Field>
              <Field name="password" errors={e2} full label={<label htmlFor="password">New password</label>}><PwInput id="password" value={p.password} onChange={setPw('password')} autoComplete="new-password" /></Field>
              <Field name="confirm" errors={e2} full label={<label htmlFor="confirm">Confirm new password</label>}><PwInput id="confirm" value={p.confirm} onChange={setPw('confirm')} autoComplete="new-password" /></Field>
              <div className="field full"><button className="btn btn-dark" type="submit" disabled={busy}>Update password</button></div>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
}
