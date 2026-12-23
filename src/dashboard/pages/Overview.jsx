import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../Layout.jsx';
import { ago, projectImage, projectLink } from '../../lib/util.js';
import { D, Icon, Badge, Empty, LoadError, LEAD_STATUSES, trunc, useApi, useAuth } from '../core.jsx';

/** Leads-per-month line chart: same geometry as dashboard/index.php (viewBox 640 x 280). */
function LeadsChart({ months, totalLeads }) {
  const svgRef = useRef(null);
  const [tip, setTip] = useState(null);
  const vals = months.map((m) => m.count);
  const n = vals.length;
  const maxM = Math.max(1, ...vals);
  let step = maxM <= 4 ? 1 : Math.ceil(maxM / 4);
  const top = Math.max(4, step * 4);
  step = Math.floor(top / 4);
  const L = 44, R = 20, T = 24, B = 40, W = 640, H = 280;
  const pw = W - L - R, ph = H - T - B;
  const px = (i) => L + (n > 1 ? (i * pw) / (n - 1) : pw / 2);
  const py = (v) => T + ph - (v / top) * ph;
  const r1 = (x) => Math.round(x * 10) / 10;
  const line = 'M' + vals.map((v, i) => r1(px(i)) + ',' + r1(py(v))).join(' L');
  const area = line + ' L' + r1(px(n - 1)) + ',' + (T + ph) + ' L' + r1(px(0)) + ',' + (T + ph) + ' Z';
  const cur = vals[n - 1] || 0, prev = vals[n - 2] || 0;
  const show = (x, y, label) => {
    const r = svgRef.current.getBoundingClientRect();
    setTip({ label, left: (x / W) * r.width, top: (y / H) * r.height });
  };
  const grid = [];
  for (let g = 0; g <= 4; g++) { const gv = g * step; const gy = r1(py(gv)); grid.push({ g, gv, gy }); }
  return (
    <div className="chart" data-chart>
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Leads per month for the last 6 months. Current month: ${cur}, last month: ${prev}.`}>
        <defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="stop-a" /><stop offset="1" className="stop-b" /></linearGradient></defs>
        {grid.map(({ g, gv, gy }) => (
          <g key={g}><line className={'grid-line' + (g === 0 ? ' base' : '')} x1={L} x2={W - R} y1={gy} y2={gy} /><text className="ytick" x={L - 12} y={gy + 4}>{gv}</text></g>
        ))}
        <path className="area" d={area} fill="url(#areaFill)" />
        <path className="trend-line" d={line} pathLength="1" />
        {vals.map((v, i) => {
          const x = r1(px(i)), y = r1(py(v)), isCur = i === n - 1;
          const label = months[i].label + ': ' + v + (v === 1 ? ' lead' : ' leads');
          return (
            <g key={months[i].key}>
              <text className={'xtick' + (isCur ? ' cur' : '')} x={x} y={H - 14}>{months[i].short}</text>
              {v > 0 || isCur ? <text className={'val' + (isCur ? ' cur' : '')} x={x} y={y - 14}>{v}</text> : null}
              <g className={'pt' + (isCur ? ' cur' : '')} tabIndex={0} role="img" aria-label={label}
                onMouseEnter={() => show(x, y, label)} onFocus={() => show(x, y, label)} onClick={() => show(x, y, label)}
                onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)}>
                <circle className="hit" cx={x} cy={y} r="18" /><circle className="ring" cx={x} cy={y} r="10" /><circle className="dot" cx={x} cy={y} r="5.5" />
              </g>
            </g>
          );
        })}
      </svg>
      <div className="chart-tip" role="tooltip" hidden={!tip} style={tip ? { left: tip.left + 'px', top: tip.top + 'px' } : undefined}>{tip ? tip.label : ''}</div>
      {!totalLeads ? <p className="chart-empty muted small">No leads yet. The line will fill in as messages arrive.</p> : null}
    </div>
  );
}

function AdminOverview({ user }) {
  const { data: d, error } = useApi('/dash/admin/overview');
  const first = user.name.trim().split(' ')[0];
  return (
    <Layout title="Overview" active="index" sub="A live look at your studio">
      <LoadError error={error} />
      {d ? <AdminBody d={d} first={first} /> : null}
    </Layout>
  );
}

function AdminBody({ d, first }) {
  const total = d.total_leads;
  const vals = d.months.map((m) => m.count);
  const diff = (vals[vals.length - 1] || 0) - (vals[vals.length - 2] || 0);
  const winRate = total ? Math.round((d.won / total) * 100) : 0;
  return (
    <>
      {d.default_password ? <div className="alert alert-error"><span>Security: you are still using the default admin password. <Link to={D + '/profile'}><u>Change it in Profile</u></Link>.</span></div> : null}
      <div className="welcome">
        <div>
          <h2>Hello, <em>{first}</em></h2>
          <p>{d.new_leads ? <>You have <strong>{d.new_leads}</strong> new lead{d.new_leads > 1 ? 's' : ''} waiting for a reply.</> : 'No new leads right now — you are all caught up.'}</p>
        </div>
        <Link className="btn btn-primary" to={D + '/leads?status=new'}>Open leads <Icon name="arrow" size={17} /></Link>
      </div>

      <div className="stats">
        {[['inbox', d.new_leads, 'New leads'], ['users', d.clients, 'Clients'], ['briefcase', d.projects, 'Projects'], ['mail', d.subscribers, 'Subscribers']].map(([ic, num, lbl]) => (
          <div className="card stat" key={lbl}><div className="chip-ico"><Icon name={ic} size={22} /></div><div><div className="num">{num}</div><div className="lbl">{lbl}</div></div></div>
        ))}
      </div>

      <div className="grid grid-main">
        <div className="card">
          <div className="card-head">
            <div><h3>Leads per month</h3><span className="muted small">{d.this_month} this month · {total} in total</span></div>
            <span className={'trend ' + (diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat')} title="Compared with last month">{diff > 0 ? '▲ +' + diff : diff < 0 ? '▼ ' + diff : '■ 0'} <small>vs last month</small></span>
          </div>
          <LeadsChart months={d.months} totalLeads={total} />
        </div>

        <div className="card">
          <div className="card-head"><div><h3>Lead pipeline</h3><span className="muted small">{total} lead{total === 1 ? '' : 's'} by status</span></div><span className="trend up" title="Won leads out of all leads">{winRate}% <small>won</small></span></div>
          {total ? (
            <>
              <div className="stack" role="img" aria-label={'Lead status split: ' + Object.keys(LEAD_STATUSES).map((s) => LEAD_STATUSES[s] + ' ' + d.dist[s]).join(', ')}>
                {Object.keys(LEAD_STATUSES).map((s) => (d.dist[s] ? <span key={s} className={'s-' + s} style={{ width: Math.round((d.dist[s] / total) * 10000) / 100 + '%' }} title={`${LEAD_STATUSES[s]}: ${d.dist[s]} (${Math.round((d.dist[s] / total) * 100)}%)`} /> : null))}
              </div>
              <ul className="pipe">
                {Object.keys(LEAD_STATUSES).map((s) => { const c = d.dist[s]; const pc = Math.round((c / total) * 100); return (
                  <li key={s} className={c ? '' : 'zero'}>
                    <i className={'s-' + s} /><span className="pl">{LEAD_STATUSES[s]}</span><span className="pbar"><b className={'s-' + s} style={{ width: pc + '%' }} /></span><strong>{c}</strong><small>{pc}%</small>
                  </li>); })}
              </ul>
            </>
          ) : <Empty icon="chart" title="No leads yet"><p>Messages from your Contact page will show up here.</p></Empty>}
        </div>
      </div>

      <div className="grid grid-main" style={{ marginTop: 22 }}>
        <div className="card">
          <div className="card-head"><h3>Recent leads</h3><Link className="btn btn-ghost btn-sm" to={D + '/leads'}>View all</Link></div>
          {d.recent_leads.length ? (
            <div className="table-wrap"><table>
              <thead><tr><th>Name</th><th>Service</th><th>Status</th><th>Received</th></tr></thead>
              <tbody>{d.recent_leads.map((l) => (
                <tr key={l.id}>
                  <td><Link className="row-link" to={D + '/leads/' + l.id}><span className="name">{l.name}</span><span className="sub">{l.email}</span></Link></td>
                  <td>{l.service || '—'}</td><td><Badge status={l.status} /></td><td className="muted">{ago(l.created_at)}</td>
                </tr>))}</tbody>
            </table></div>
          ) : <Empty icon="inbox" title="Nothing here yet"><p>When someone uses your Contact form, it appears here.</p></Empty>}
        </div>

        <div className="card">
          <div className="card-head"><h3>Newest clients</h3><Link className="btn btn-ghost btn-sm" to={D + '/clients'}>View all</Link></div>
          {d.recent_clients.length ? (
            <div className="kv">{d.recent_clients.map((c) => (
              <div key={c.id}><span><Link className="row-link" to={D + '/clients/' + c.id}><strong>{c.name}</strong></Link><br /><small className="muted">{c.company || c.source}</small></span><span className="muted small">{ago(c.created_at)}</span></div>
            ))}</div>
          ) : <Empty icon="users" title="No clients yet"><p>People who sign up appear here automatically.</p></Empty>}
        </div>
      </div>
    </>
  );
}

function ClientOverview({ user }) {
  const { data: d, error } = useApi('/dash/client/overview');
  const first = user.name.trim().split(' ')[0];
  return (
    <Layout title="Overview" active="index" sub="Your Avarik client area">
      <LoadError error={error} />
      <div className="welcome">
        <div><h2>Welcome, <em>{first}</em></h2><p>Send us a new project request and follow everything here.</p></div>
        <Link className="btn btn-primary" to={D + '/requests#new'}>New request <Icon name="plus" size={17} /></Link>
      </div>
      {d ? (
        <>
          <div className="stats">
            {[['inbox', d.total_requests, 'Requests sent'], ['clock', d.open_requests, 'Open requests'], ['briefcase', d.project_count, 'Your projects']].map(([ic, num, lbl]) => (
              <div className="card stat" key={lbl}><div className="chip-ico"><Icon name={ic} size={22} /></div><div><div className="num">{num}</div><div className="lbl">{lbl}</div></div></div>
            ))}
          </div>
          <div className="grid grid-main">
            <div className="card">
              <div className="card-head"><h3>Latest requests</h3><Link className="btn btn-ghost btn-sm" to={D + '/requests'}>All requests</Link></div>
              {d.requests.length ? (
                <div className="table-wrap"><table>
                  <thead><tr><th>Request</th><th>Status</th><th>Sent</th></tr></thead>
                  <tbody>{d.requests.map((r) => (
                    <tr key={r.id}><td><span className="name">{r.service || 'Project request'}</span><span className="sub">{trunc(r.message, 70)}</span></td><td><Badge status={r.status} /></td><td className="muted">{ago(r.created_at)}</td></tr>
                  ))}</tbody>
                </table></div>
              ) : <Empty icon="inbox" title="No requests yet"><p>Tell us about your idea and we will get back to you.</p><Link className="btn btn-primary btn-sm" to={D + '/requests#new'}>Send a request</Link></Empty>}
            </div>
            <div className="card">
              <div className="card-head"><h3>Your projects</h3><Link className="btn btn-ghost btn-sm" to={D + '/my-projects'}>View</Link></div>
              {d.projects.length ? d.projects.map((p) => { const pi = projectImage(p); const l = projectLink(p); return (
                <div className="proj-card" key={p.id}>
                  <div className="thumb">{pi ? <img src={pi} alt="" /> : 'No picture'}</div>
                  <div><h4>{p.title}</h4><span className="muted small">{p.category}</span></div>
                  {l ? <a className="btn btn-ghost btn-sm" href={l} target="_blank" rel="noopener noreferrer">Visit</a> : <span />}
                </div>); }) : <Empty icon="briefcase" title="No projects yet"><p>Projects we build for you will be listed here.</p></Empty>}
            </div>
          </div>
        </>
      ) : null}
    </Layout>
  );
}

export default function Overview() {
  const { user } = useAuth();
  return user.role === 'admin' ? <AdminOverview user={user} /> : <ClientOverview user={user} />;
}
