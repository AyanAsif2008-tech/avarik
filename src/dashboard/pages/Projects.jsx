import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { projectImage, projectLink } from '../../lib/util.js';
import Layout from '../Layout.jsx';
import { D, Icon, Empty, Field, LoadError, useApi, useFlash } from '../core.jsx';

const blank = (order) => ({ id: '', title: '', category: '', description: '', tags: '', accent: '#C6F432', link_url: '', image: '', is_featured: false, sort_order: order, client_id: '' });

function ProjectForm({ editing, categories, clients, onSaved }) {
  const { show } = useFlash();
  const [f, setF] = useState(editing);
  const [imageUrl, setImageUrl] = useState('');
  const [remove, setRemove] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  useEffect(() => { setF(editing); setImageUrl(''); setRemove(false); setErrors({}); if (fileRef.current) fileRef.current.value = ''; }, [editing]);
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
  const ci = projectImage({ image: editing.image });

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setErrors({});
    const fd = new FormData();
    ['title', 'category', 'description', 'tags', 'link_url', 'accent', 'sort_order', 'client_id'].forEach((k) => fd.append(k, f[k] == null ? '' : f[k]));
    if (f.is_featured) fd.append('is_featured', '1');
    if (remove) fd.append('remove_image', '1');
    if (imageUrl.trim()) fd.append('image_url', imageUrl.trim());
    const file = fileRef.current && fileRef.current.files[0];
    if (file) fd.append('image', file);
    try {
      const r = await api('/dash/admin/projects' + (editing.id ? '/' + editing.id : ''), { method: editing.id ? 'PUT' : 'POST', body: fd });
      show('success', r.message); onSaved();
    } catch (err) { if (err.data && err.data.errors) setErrors(err.data.errors); else show('error', err.message); }
    setBusy(false);
  };

  return (
    <div className="card" id="form">
      <h3>{editing.id ? 'Edit project' : 'Add a project'}</h3>
      <form onSubmit={submit} noValidate>
        <div className="form-grid" style={{ marginTop: 14 }}>
          <Field name="title" errors={errors} full label={<label htmlFor="title">Project name</label>}><input id="title" name="title" value={f.title} onChange={set('title')} maxLength={150} required /></Field>
          <Field name="category" errors={errors} label={<label htmlFor="category">Category</label>}>
            <input id="category" name="category" list="cats" value={f.category} onChange={set('category')} maxLength={60} placeholder="e.g. Web App" required />
            <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
          <Field name="tags" errors={errors} label={<label htmlFor="tags">Tags</label>}><input id="tags" name="tags" value={f.tags || ''} onChange={set('tags')} maxLength={255} placeholder="PHP, MySQL, SEO" /></Field>
          <Field name="description" errors={errors} full label={<label htmlFor="description">Description</label>}><textarea id="description" name="description" value={f.description} onChange={set('description')} required /></Field>
          <Field name="link_url" errors={errors} full label={<label htmlFor="link_url">Website link (visitors can open it)</label>}><input id="link_url" name="link_url" value={f.link_url || ''} onChange={set('link_url')} maxLength={255} placeholder="https://yourclient.com" /></Field>
          <Field name="image" errors={errors} full label={<label htmlFor="image">Project picture (JPG, PNG, WebP or GIF, max 2 MB)</label>}>
            {ci ? (
              <>
                <img src={ci} alt="Current picture" style={{ maxWidth: 240, border: '1px solid var(--border)' }} />
                <div className="check field"><input type="checkbox" id="rm" checked={remove} onChange={(e) => setRemove(e.target.checked)} /><label htmlFor="rm">Remove current picture</label></div>
              </>
            ) : null}
            <input type="file" id="image" name="image" ref={fileRef} accept="image/jpeg,image/png,image/webp,image/gif" />
            <span className="hint">A wide screenshot of the homepage works best (16:10).</span>
            <input name="image_url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="…or paste a picture link (https://…)" maxLength={255} />
          </Field>
          <div className="field full"><label htmlFor="client_id">Client (optional)</label>
            <select id="client_id" name="client_id" value={f.client_id || ''} onChange={set('client_id')}>
              <option value="">— Not linked to a client —</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name + (c.company ? ' — ' + c.company : '')}</option>)}
            </select><span className="hint">The client will see this project in their own area.</span></div>
          <div className="field"><label htmlFor="accent">Accent colour</label><input type="color" id="accent" name="accent" value={f.accent} onChange={set('accent')} /></div>
          <div className="field"><label htmlFor="sort_order">Order (1 = first)</label><input type="number" id="sort_order" name="sort_order" value={f.sort_order} onChange={set('sort_order')} /></div>
          <div className="field full check"><input type="checkbox" id="is_featured" name="is_featured" checked={!!f.is_featured} onChange={(e) => setF((o) => ({ ...o, is_featured: e.target.checked }))} /><label htmlFor="is_featured">Show on the Home page too</label></div>
          <div className="field full"><div className="actions"><button className="btn btn-primary" type="submit" disabled={busy}>{editing.id ? 'Save changes' : 'Add project'}</button>{editing.id ? <Link className="btn btn-ghost" to={D + '/projects'}>Cancel</Link> : null}</div></div>
        </div>
      </form>
    </div>
  );
}

export default function Projects() {
  const [sp, setSp] = useSearchParams();
  const { show } = useFlash();
  const { data: d, error, reload } = useApi('/dash/admin/projects');
  const editId = sp.get('edit');
  const [busy, setBusy] = useState(false);
  const found = d && editId ? d.projects.find((p) => p.id === editId) : null;
  const editing = found ? { ...blank(0), ...found, tags: found.tags || '', link_url: found.link_url || '', image: found.image || '', client_id: found.client_id || '' } : blank(d ? d.projects.length + 1 : 1);
  const edit = (id) => (e) => { e.preventDefault(); setSp({ edit: id }); const el = document.getElementById('form'); if (el) el.scrollIntoView({ behavior: 'smooth' }); };
  const del = async (e, p) => {
    e.preventDefault();
    if (busy || !window.confirm('Delete this project?')) return;
    setBusy(true);
    try { const r = await api('/dash/admin/projects/' + p.id, { method: 'DELETE' }); show('success', r.message); if (editId === p.id) setSp({}); reload(); }
    catch (err) { show('error', err.message); }
    setBusy(false);
  };

  return (
    <Layout title="Projects" active="projects" sub="What appears in your Portfolio">
      <LoadError error={error} />
      {d ? (
        <div className="grid grid-main">
          <div>
            <p className="muted small" style={{ marginTop: 0 }}>The first three projects that have a picture appear layered in the Portfolio hero (lowest “Order” is in front). Projects linked to a client also show in that client’s area.</p>
            {d.projects.map((p) => { const pi = projectImage(p); const pl = projectLink(p); return (
              <div className="proj-card" key={p.id}>
                <div className="thumb">{pi ? <img src={pi} alt="" /> : 'No picture'}</div>
                <div>
                  <h4>{p.title}</h4>
                  <span className="muted small">{p.category} · order {p.sort_order}{p.is_featured ? ' · on Home' : ''}</span><br />
                  <span className="muted small">{pl || 'No link'}{p.client_name ? ' · client: ' + p.client_name : ''}</span>
                </div>
                <div className="actions">
                  <a className="btn btn-ghost btn-sm" href={'?edit=' + p.id + '#form'} onClick={edit(p.id)}><Icon name="edit" size={15} /> Edit</a>
                  <form onSubmit={(e) => del(e, p)}><button className="btn btn-danger btn-sm" type="submit" disabled={busy} aria-label="Delete project"><Icon name="trash" size={15} /></button></form>
                </div>
              </div>); })}
            {!d.projects.length ? <div className="card"><Empty icon="briefcase" title="No projects yet"><p>Add your first project with the form.</p></Empty></div> : null}
          </div>
          <ProjectForm key={editing.id || 'new'} editing={editing} categories={d.categories} clients={d.clients} onSaved={() => { setSp({}); reload(); }} />
        </div>
      ) : null}
    </Layout>
  );
}
