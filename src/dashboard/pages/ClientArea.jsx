import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { fmtDate, projectImage, projectLink } from '../../lib/util.js';
import Layout from '../Layout.jsx';
import { Icon, Badge, Empty, Field, LoadError, trunc, useApi, useFlash } from '../core.jsx';

export function Requests() {
  const { show } = useFlash();
  const loc = useLocation();
  const { data: d, error, reload } = useApi('/dash/client/requests');
  const [f, setF] = useState({ service: '', budget: '', message: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
  useEffect(() => {
    if (loc.hash === '#new') { const el = document.getElementById('new'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }
  }, [loc.hash, !!d]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setErrors({});
    try {
      const r = await api('/dash/client/requests', { method: 'POST', body: f });
      setF({ service: '', budget: '', message: '' }); show('success', r.message); reload();
    } catch (err) { if (err.data && err.data.errors) setErrors(err.data.errors); else show('error', err.message); }
    setBusy(false);
  };
  return (
    <Layout title="My Requests" active="requests" sub="Ask for work and follow progress">
      <LoadError error={error} />
      <div className="grid grid-main">
        <div className="card">
          <h3>Your requests</h3>
          {d && d.rows.length ? (
            <div className="table-wrap"><table>
              <thead><tr><th>Service</th><th>Message</th><th>Status</th><th>Sent</th></tr></thead>
              <tbody>{d.rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.service || '—'}</strong>{r.budget ? <><br /><span className="muted small">{r.budget}</span></> : null}</td>
                  <td className="muted">{trunc(r.message, 90)}</td>
                  <td><Badge status={r.status || 'new'} /></td><td className="muted">{fmtDate(r.created_at)}</td>
                </tr>))}</tbody>
            </table></div>
          ) : d ? <Empty icon="inbox" title="No requests yet"><p>Use the form to tell us what you need.</p></Empty> : null}
        </div>
        <div className="card" id="new">
          <h3>New request</h3>
          <form onSubmit={submit} noValidate>
            <div className="form-grid" style={{ marginTop: 14 }}>
              <Field name="service" errors={errors} full label={<label htmlFor="service">Service <sup>*</sup></label>}>
                <select id="service" name="service" value={f.service} onChange={set('service')}><option value="">Choose…</option>{(d ? d.services : []).map((s) => <option key={s} value={s}>{s}</option>)}</select>
              </Field>
              <Field name="budget" errors={errors} full label={<label htmlFor="budget">Budget (optional)</label>}><input id="budget" name="budget" value={f.budget} onChange={set('budget')} maxLength={60} placeholder="e.g. $1,000 – $3,000" /></Field>
              <Field name="message" errors={errors} full label={<label htmlFor="message">Details <sup>*</sup></label>}><textarea id="message" name="message" value={f.message} onChange={set('message')} required /></Field>
              <div className="field full"><button className="btn btn-primary" type="submit" disabled={busy}>Send request</button></div>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
}

export function MyProjects() {
  const { data: d, error } = useApi('/dash/client/projects');
  return (
    <Layout title="My Projects" active="my-projects" sub="Websites we built for you">
      <LoadError error={error} />
      {d && d.projects.length ? (
        <div className="proj-tiles">{d.projects.map((p) => { const img = projectImage(p); const link = projectLink(p); return (
          <div className="tile" key={p.id}>
            <div className="shot">{img ? <img src={img} alt="" /> : null}</div>
            <div className="body">
              <span className="muted small">{p.category}</span>
              <h3>{p.title}</h3>
              <p className="muted small">{trunc(p.description, 140)}</p>
              {link ? <a className="btn btn-dark btn-sm" href={link} target="_blank" rel="noopener noreferrer">Visit project <Icon name="link" size={15} /></a> : null}
            </div>
          </div>); })}</div>
      ) : d ? <div className="card"><Empty icon="folder" title="No projects yet"><p>Projects we build for you will appear here.</p></Empty></div> : null}
    </Layout>
  );
}
