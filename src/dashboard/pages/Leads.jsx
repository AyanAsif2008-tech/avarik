import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { ago, fmtDate } from '../../lib/util.js';
import Layout from '../Layout.jsx';
import { D, Icon, WhatsAppIcon, Badge, Empty, LoadError, Pager, qs, LEAD_STATUSES, useApi, useAuth, useFlash } from '../core.jsx';

export function Leads() {
  const [sp, setSp] = useSearchParams();
  const status = sp.get('status') || 'all';
  const q = sp.get('q') || '';
  const page = sp.get('page') || '1';
  const [qIn, setQIn] = useState(q);
  useEffect(() => setQIn(q), [q]);
  const { data: d, error } = useApi('/dash/admin/leads' + qs({ status, q, page }));
  const cur = d ? d.status : status;
  const filtered = d && (d.q !== '' || d.status !== 'all');
  const search = (e) => { e.preventDefault(); setSp(Object.fromEntries(Object.entries({ status: cur === 'all' ? '' : cur, q: qIn.trim() }).filter(([, v]) => v))); };
  const tabs = [['all', 'All'], ...Object.entries(LEAD_STATUSES)];
  return (
    <Layout title="Leads" active="leads" sub="Everyone who contacted you">
      <LoadError error={error} />
      <div className="toolbar">
        <div className="tabs">
          {tabs.map(([k, label]) => (
            <Link key={k} className={'tab ' + (cur === k ? 'on' : '')} to={D + '/leads' + qs({ status: k === 'all' ? '' : k, q })}>{label} <small>{d ? d.counts[k] : 0}</small></Link>
          ))}
        </div>
        <form className="search" onSubmit={search}>
          <Icon name="search" size={18} /><input type="search" name="q" value={qIn} onChange={(e) => setQIn(e.target.value)} placeholder="Search name, email, message…" aria-label="Search leads" />
        </form>
      </div>
      <div className="card">
        {d && d.rows.length ? (
          <>
            <div className="table-wrap"><table>
              <thead><tr><th>Contact</th><th>Service</th><th>Message</th><th>Status</th><th>Received</th></tr></thead>
              <tbody>{d.rows.map((l) => (
                <tr key={l.id}>
                  <td><Link className="row-link" to={D + '/leads/' + l.id}><span className="name">{l.name}{l.status === 'new' ? <> <span className="badge b-new" style={{ marginLeft: 6 }}>●</span></> : null}</span><span className="sub">{l.email}</span></Link></td>
                  <td>{l.service || '—'}{l.budget ? <span className="sub">Budget: {l.budget}</span> : null}{l.source === 'portal' ? <span className="sub">via client area</span> : l.source === 'chatbot' ? <span className="sub">via chatbot</span> : null}</td>
                  <td><span className="excerpt">{l.message}</span></td>
                  <td><Badge status={l.status} /></td>
                  <td className="muted" title={fmtDate(l.created_at, true)}>{ago(l.created_at)}</td>
                </tr>))}</tbody>
            </table></div>
            <Pager path={D + '/leads'} page={d.page} pages={d.pages} params={{ status: d.status === 'all' ? '' : d.status, q: d.q }} />
          </>
        ) : d ? (
          <Empty icon="inbox" title={filtered ? 'No leads match your filters' : 'No leads yet'}><p>{filtered ? 'Try a different search or status.' : 'Messages sent from your Contact page appear here automatically.'}</p></Empty>
        ) : null}
      </div>
    </Layout>
  );
}

export function Lead() {
  const { id } = useParams();
  const nav = useNavigate();
  const { refresh } = useAuth();
  const { show, next } = useFlash();
  const { data: d, error, reload } = useApi('/dash/admin/leads/' + id);
  const [status, setStatus] = useState('new');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (d) setStatus(d.lead.status); }, [d]);
  useEffect(() => {
    if (error && error.status === 404) { next('error', error.message); nav(D + '/leads', { replace: true }); }
  }, [error]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (path, opts, after) => {
    if (busy) return;
    setBusy(true);
    try { const r = await api('/dash/admin/leads/' + id + path, opts); await after(r); }
    catch (err) { show('error', err.message); }
    setBusy(false);
  };
  const saveStatus = (e) => { e.preventDefault(); run('/status', { method: 'POST', body: { status } }, (r) => { show('success', r.message); refresh(); reload(); }); };
  const addNote = (e) => { e.preventDefault(); run('/notes', { method: 'POST', body: { note } }, (r) => { setNote(''); show('success', r.message); reload(); }); };
  const delNote = (nid) => run('/notes/' + nid, { method: 'DELETE' }, (r) => { show('success', r.message); reload(); });
  const convert = (e) => {
    e.preventDefault();
    if (!window.confirm('Convert this lead into a client?')) return;
    run('/convert', { method: 'POST', body: {} }, (r) => { if (r.message) next('success', r.message); refresh(); nav(D + '/clients/' + r.client_id); });
  };
  const remove = (e) => {
    e.preventDefault();
    if (!window.confirm('Delete this lead and its notes permanently?')) return;
    run('', { method: 'DELETE' }, (r) => { next('success', r.message); refresh(); nav(D + '/leads'); });
  };

  const lead = d && d.lead;
  const wa = lead ? String(lead.phone || '').replace(/\D+/g, '') : '';
  return (
    <Layout title="Lead" active="leads" sub={lead ? lead.name : ''}>
      <Link className="back" to={D + '/leads'}><Icon name="arrow" size={16} /> Back to leads</Link>
      {error && error.status !== 404 ? <LoadError error={error} /> : null}
      {lead ? (
        <div className="grid grid-main">
          <div>
            <div className="card">
              <div className="card-head">
                <div><h2 style={{ margin: 0 }}>{lead.name}</h2><span className="muted small">Received {fmtDate(lead.created_at, true)}</span></div>
                <Badge status={lead.status} />
              </div>
              <div className="message-box">{lead.message}</div>
              <div className="actions" style={{ marginTop: 20 }}>
                <a className="btn btn-primary btn-sm" href={`mailto:${lead.email}?subject=${encodeURIComponent('Re: your enquiry to Avarik' + (lead.service ? ' — ' + lead.service : ''))}&body=${encodeURIComponent(`Hi ${lead.name},\n\nThank you for contacting Avarik.\n\n`)}`}><Icon name="mail" size={16} /> Reply by email</a>
                {wa.length >= 7 ? <a className="btn btn-wa btn-sm" href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hi ${lead.name}, this is Avarik. Thanks for reaching out!`)}`} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={16} /> WhatsApp</a> : null}
                {lead.phone ? <a className="btn btn-ghost btn-sm" href={'tel:' + lead.phone.replace(/[^\d+]/g, '')}><Icon name="phone" size={16} /> Call</a> : null}
              </div>
            </div>

            <div className="card" style={{ marginTop: 22 }}>
              <h3>Private notes</h3>
              <form onSubmit={addNote}>
                <div className="field"><textarea name="note" value={note} onChange={(e) => setNote(e.target.value)} style={{ minHeight: 90 }} placeholder="Add a note only you can see — call summary, quote sent, next step…" maxLength={2000} required /></div>
                <div className="actions" style={{ marginTop: 12 }}><button className="btn btn-dark btn-sm" type="submit" disabled={busy}><Icon name="plus" size={16} /> Add note</button></div>
              </form>
              {d.notes.length ? (
                <div className="timeline">{d.notes.map((n) => (
                  <div className="note" key={n.id}>{n.note}<small>{n.author || 'Admin'} · {fmtDate(n.created_at, true)} · <a href="#delete" onClick={(e) => { e.preventDefault(); if (window.confirm('Delete this note?')) delNote(n.id); }}>Delete</a></small></div>
                ))}</div>
              ) : null}
            </div>
          </div>

          <div>
            <div className="card">
              <h3>Status</h3>
              <form onSubmit={saveStatus}>
                <div className="field"><select name="status" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Lead status">
                  {Object.entries(LEAD_STATUSES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                </select></div>
                <button className="btn btn-primary btn-block" style={{ marginTop: 12 }} type="submit" disabled={busy}>Update status</button>
              </form>
            </div>

            <div className="card" style={{ marginTop: 22 }}>
              <h3>Contact details</h3>
              <div className="kv">
                <div><span>Email</span><span><a href={'mailto:' + lead.email}>{lead.email}</a></span></div>
                <div><span>Phone</span><span>{lead.phone || '—'}</span></div>
                <div><span>Service</span><span>{lead.service || '—'}</span></div>
                <div><span>Budget</span><span>{lead.budget || '—'}</span></div>
                <div><span>Source</span><span>{lead.source === 'portal' ? 'Client area' : lead.source === 'chatbot' ? 'Website chatbot' : 'Website form'}</span></div>
              </div>
            </div>

            <div className="card" style={{ marginTop: 22 }}>
              <h3>Client</h3>
              {lead.client_id ? (
                <>
                  <p className="muted">This lead is linked to a client.</p>
                  <Link className="btn btn-dark btn-block" to={D + '/clients/' + lead.client_id}>Open client <Icon name="arrow" size={16} /></Link>
                </>
              ) : (
                <>
                  <p className="muted">Won the deal? Turn this lead into a client record.</p>
                  <form onSubmit={convert}><button className="btn btn-dark btn-block" type="submit" disabled={busy}><Icon name="users" size={16} /> Convert to client</button></form>
                </>
              )}
            </div>

            <form onSubmit={remove} style={{ marginTop: 22 }}>
              <button className="btn btn-danger btn-block btn-sm" type="submit" disabled={busy}><Icon name="trash" size={16} /> Delete lead</button>
            </form>
          </div>
        </div>
      ) : null}
    </Layout>
  );
}
