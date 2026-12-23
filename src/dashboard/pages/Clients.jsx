import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { ago, fmtDate } from '../../lib/util.js';
import Layout from '../Layout.jsx';
import { D, Icon, Badge, Empty, Field, LoadError, Pager, qs, CLIENT_STATUSES, useApi, useFlash } from '../core.jsx';

export function Clients() {
  const [sp, setSp] = useSearchParams();
  const status = sp.get('status') || 'all';
  const q = sp.get('q') || '';
  const page = sp.get('page') || '1';
  const [qIn, setQIn] = useState(q);
  useEffect(() => setQIn(q), [q]);
  const { data: d, error } = useApi('/dash/admin/clients' + qs({ status, q, page }));
  const cur = d ? d.status : status;
  const filtered = d && (d.q !== '' || d.status !== 'all');
  const search = (e) => { e.preventDefault(); setSp(Object.fromEntries(Object.entries({ status: cur === 'all' ? '' : cur, q: qIn.trim() }).filter(([, v]) => v))); };
  const tabs = [['all', 'All'], ...Object.entries(CLIENT_STATUSES)];
  return (
    <Layout title="Clients" active="clients" sub="Everyone you work with">
      <LoadError error={error} />
      <div className="toolbar">
        <div className="tabs">
          {tabs.map(([k, label]) => (
            <Link key={k} className={'tab ' + (cur === k ? 'on' : '')} to={D + '/clients' + qs({ status: k === 'all' ? '' : k, q })}>{label} <small>{d ? d.counts[k] : 0}</small></Link>
          ))}
        </div>
        <div className="actions">
          <form className="search" onSubmit={search}><Icon name="search" size={18} /><input type="search" name="q" value={qIn} onChange={(e) => setQIn(e.target.value)} placeholder="Search clients…" aria-label="Search clients" /></form>
          <Link className="btn btn-primary" to={D + '/clients/new'}><Icon name="plus" size={17} /> Add client</Link>
        </div>
      </div>
      <div className="card">
        {d && d.rows.length ? (
          <>
            <div className="table-wrap"><table>
              <thead><tr><th>Client</th><th>Phone</th><th>Status</th><th>Login</th><th>Leads</th><th>Projects</th><th>Since</th></tr></thead>
              <tbody>{d.rows.map((c) => (
                <tr key={c.id}>
                  <td><Link className="row-link" to={D + '/clients/' + c.id}><span className="name">{c.name}</span><span className="sub">{c.company ? c.company + ' · ' : ''}{c.email || 'no email'}</span></Link></td>
                  <td>{c.phone || '—'}</td>
                  <td><Badge status={c.status} /></td>
                  <td>{c.user_id ? (c.acc_status === 'active' ? <span className="badge b-client">Has account</span> : <Badge status="disabled" />) : <span className="muted">—</span>}</td>
                  <td>{c.leads}</td><td>{c.projects}</td>
                  <td className="muted">{fmtDate(c.created_at)}<span className="sub">{c.source}</span></td>
                </tr>))}</tbody>
            </table></div>
            <Pager path={D + '/clients'} page={d.page} pages={d.pages} params={{ status: d.status === 'all' ? '' : d.status, q: d.q }} />
          </>
        ) : d ? (
          <Empty icon="users" title={filtered ? 'No clients match your filters' : 'No clients yet'}>
            <p>{filtered ? 'Try a different search or status.' : 'Clients appear when people sign up, when you convert a lead, or when you add one yourself.'}</p>
            {!filtered ? <Link className="btn btn-primary btn-sm" to={D + '/clients/new'}>Add your first client</Link> : null}
          </Empty>
        ) : null}
      </div>
    </Layout>
  );
}

const EMPTY = { name: '', company: '', email: '', phone: '', status: 'active', notes: '' };

export function Client() {
  const { id } = useParams();
  const isNew = !id;
  const nav = useNavigate();
  const { show, next } = useFlash();
  const { data: d, error, reload } = useApi(isNew ? null : '/dash/admin/clients/' + id);
  const [f, setF] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [np, setNp] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setF(EMPTY); setErrors({}); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (d) { const c = d.client; setF({ name: c.name || '', company: c.company || '', email: c.email || (d.account ? d.account.email : '') || '', phone: c.phone || '', status: c.status, notes: c.notes || '' }); }
  }, [d]);
  useEffect(() => {
    if (error && error.status === 404) { next('error', error.message); nav(D + '/clients', { replace: true }); }
  }, [error]); // eslint-disable-line react-hooks/exhaustive-deps

  const account = d && d.account;
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
  const run = async (fn) => {
    if (busy) return;
    setBusy(true);
    try { await fn(); } catch (err) { if (err.data && err.data.errors) setErrors(err.data.errors); else show('error', err.message); }
    setBusy(false);
  };
  const save = (e) => {
    e.preventDefault(); setErrors({});
    run(async () => {
      if (isNew) { const r = await api('/dash/admin/clients', { method: 'POST', body: f }); next('success', r.message); nav(D + '/clients/' + r.id); }
      else { const r = await api('/dash/admin/clients/' + id, { method: 'PUT', body: f }); show('success', r.message); reload(); }
    });
  };
  const toggle = (e) => {
    e.preventDefault();
    if (!window.confirm(account.status === 'active' ? 'Disable this client’s login?' : 'Enable this client’s login?')) return;
    run(async () => { const r = await api('/dash/admin/clients/' + id + '/toggle', { method: 'POST', body: {} }); show('success', r.message); reload(); });
  };
  const changePw = (e) => {
    e.preventDefault();
    run(async () => { const r = await api('/dash/admin/clients/' + id + '/password', { method: 'POST', body: { new_password: np } }); setNp(''); show('success', r.message); });
  };
  const remove = (e) => {
    e.preventDefault();
    if (!window.confirm('Delete this client' + (account ? ' and their login account' : '') + '? Leads are kept but unlinked.')) return;
    run(async () => { const r = await api('/dash/admin/clients/' + id, { method: 'DELETE' }); next('success', r.message); nav(D + '/clients'); });
  };

  const client = d && d.client;
  return (
    <Layout title={isNew ? 'Add client' : 'Client'} active="clients" sub={isNew ? 'Create a client record' : client ? client.name : ''}>
      <Link className="back" to={D + '/clients'}><Icon name="arrow" size={16} /> Back to clients</Link>
      {error && error.status !== 404 ? <LoadError error={error} /> : null}
      {isNew || client ? (
        <div className="grid grid-main">
          <div className="card">
            <h3>{isNew ? 'New client' : 'Client details'}</h3>
            <form onSubmit={save} noValidate>
              <div className="form-grid">
                <Field name="name" errors={errors} label={<label htmlFor="name">Name <sup>*</sup></label>}><input id="name" name="name" value={f.name} onChange={set('name')} maxLength={120} required /></Field>
                <Field name="company" errors={errors} label={<label htmlFor="company">Company</label>}><input id="company" name="company" value={f.company} onChange={set('company')} maxLength={120} /></Field>
                <Field name="email" errors={errors} label={<label htmlFor="email">Email</label>}>
                  <input type="email" id="email" name="email" value={f.email} onChange={set('email')} maxLength={190} readOnly={!!account} />
                  {account ? <span className="hint">Login email can’t be changed.</span> : null}
                </Field>
                <Field name="phone" errors={errors} label={<label htmlFor="phone">Phone / WhatsApp</label>}><input id="phone" name="phone" value={f.phone} onChange={set('phone')} maxLength={40} /></Field>
                <div className="field"><label htmlFor="status">Status</label><select id="status" name="status" value={f.status} onChange={set('status')}>{Object.entries(CLIENT_STATUSES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
                <Field name="notes" errors={errors} full label={<label htmlFor="notes">Private notes</label>}><textarea id="notes" name="notes" value={f.notes} onChange={set('notes')} maxLength={5000} placeholder="Anything worth remembering about this client…" /></Field>
                <div className="field full"><div className="actions"><button className="btn btn-primary" type="submit" disabled={busy}>{isNew ? 'Add client' : 'Save changes'}</button><Link className="btn btn-ghost" to={D + '/clients'}>Cancel</Link></div></div>
              </div>
            </form>
          </div>

          {!isNew && d ? (
            <div>
              <div className="card">
                <h3>Login account</h3>
                {account ? (
                  <>
                    <div className="kv">
                      <div><span>Status</span><span><Badge status={account.status === 'active' ? 'active' : 'disabled'} /></span></div>
                      <div><span>Email</span><span>{account.email}</span></div>
                      <div><span>Joined</span><span>{fmtDate(account.created_at)}</span></div>
                      <div><span>Last login</span><span>{account.last_login ? ago(account.last_login) : 'Never'}</span></div>
                    </div>
                    <div className="actions" style={{ marginTop: 18 }}>
                      <form onSubmit={toggle}><button className="btn btn-ghost btn-sm" type="submit" disabled={busy}><Icon name="lock" size={15} /> {account.status === 'active' ? 'Disable login' : 'Enable login'}</button></form>
                    </div>
                    <form style={{ marginTop: 18 }} onSubmit={changePw}>
                      <div className="field"><label htmlFor="np">Set a new password</label><input type="text" id="np" name="new_password" value={np} onChange={(e) => setNp(e.target.value)} minLength={8} placeholder="At least 8 characters" autoComplete="off" /></div>
                      <button className="btn btn-dark btn-sm" style={{ marginTop: 10 }} type="submit" disabled={busy}>Change password</button>
                    </form>
                  </>
                ) : <p className="muted" style={{ margin: 0 }}>This client has no login. When they sign up with <strong>{client.email || 'their email'}</strong>, the account links to this record automatically.</p>}
              </div>

              <div className="card" style={{ marginTop: 22 }}>
                <div className="card-head"><h3>Projects</h3><Link className="btn btn-ghost btn-sm" to={D + '/projects'}>Manage</Link></div>
                {d.projects.length ? d.projects.map((p) => (
                  <div className="kv" style={{ marginBottom: 10 }} key={p.id}><div><span><strong style={{ color: 'var(--text)' }}>{p.title}</strong></span><span className="muted small">{p.category}</span></div></div>
                )) : <p className="muted" style={{ margin: 0 }}>No projects assigned yet. Assign one from the Projects page.</p>}
              </div>

              <div className="card" style={{ marginTop: 22 }}>
                <h3>Leads &amp; requests</h3>
                {d.leads.length ? d.leads.map((l) => (
                  <div className="kv" style={{ marginBottom: 10 }} key={l.id}><div><span><Link className="row-link" to={D + '/leads/' + l.id}><strong style={{ color: 'var(--text)' }}>{l.service || 'Project request'}</strong></Link><br /><small>{fmtDate(l.created_at)}</small></span><span><Badge status={l.status} /></span></div></div>
                )) : <p className="muted" style={{ margin: 0 }}>No leads linked to this client.</p>}
              </div>

              <form style={{ marginTop: 22 }} onSubmit={remove}>
                <button className="btn btn-danger btn-block btn-sm" type="submit" disabled={busy}><Icon name="trash" size={16} /> Delete client</button>
              </form>
            </div>
          ) : null}
        </div>
      ) : null}
    </Layout>
  );
}
