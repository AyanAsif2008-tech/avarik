import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { fmtDate } from '../../lib/util.js';
import Layout from '../Layout.jsx';
import { D, Icon, Empty, LoadError, Pager, qs, useApi, useFlash } from '../core.jsx';

export default function Subscribers() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') || '';
  const page = sp.get('page') || '1';
  const [qIn, setQIn] = useState(q);
  const [busy, setBusy] = useState(false);
  const { show } = useFlash();
  useEffect(() => setQIn(q), [q]);
  const { data: d, error, reload } = useApi('/dash/admin/subscribers' + qs({ q, page }));
  const search = (e) => { e.preventDefault(); setSp(qIn.trim() ? { q: qIn.trim() } : {}); };
  const del = async (e, r) => {
    e.preventDefault();
    if (busy || !window.confirm('Remove this subscriber?')) return;
    setBusy(true);
    try { const res = await api('/dash/admin/subscribers/' + r.id, { method: 'DELETE' }); show('success', res.message); reload(); }
    catch (err) { show('error', err.message); }
    setBusy(false);
  };
  return (
    <Layout title="Subscribers" active="subscribers" sub="People who joined your email list">
      <LoadError error={error} />
      <div className="toolbar">
        <form className="search" onSubmit={search}><Icon name="search" size={18} /><input type="search" name="q" value={qIn} onChange={(e) => setQIn(e.target.value)} placeholder="Search emails…" aria-label="Search subscribers" /></form>
        <a className="btn btn-dark" href="/api/dash/admin/subscribers/export"><Icon name="download" size={17} /> Export CSV</a>
      </div>
      <div className="card">
        {d && d.rows.length ? (
          <>
            <div className="table-wrap"><table>
              <thead><tr><th>Email</th><th>Subscribed</th><th className="t-right">Action</th></tr></thead>
              <tbody>{d.rows.map((r) => (
                <tr key={r.id}>
                  <td><a className="name" href={'mailto:' + r.email}>{r.email}</a></td>
                  <td className="muted">{fmtDate(r.created_at, true)}</td>
                  <td className="t-right"><form onSubmit={(e) => del(e, r)} style={{ display: 'inline' }}><button className="btn btn-danger btn-sm" type="submit" disabled={busy} aria-label="Remove subscriber"><Icon name="trash" size={15} /></button></form></td>
                </tr>))}</tbody>
            </table></div>
            <Pager path={D + '/subscribers'} page={d.page} pages={d.pages} params={{ q: d.q }} />
          </>
        ) : d ? <Empty icon="mail" title={q ? 'No subscribers match' : 'No subscribers yet'}><p>{q ? 'Try another search.' : 'Emails entered in your website footer appear here.'}</p></Empty> : null}
      </div>
    </Layout>
  );
}
