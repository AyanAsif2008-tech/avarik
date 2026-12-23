import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { initMain } from '../legacy/main.js';

const cache = new Map(); // query -> { projects } | Promise

/** Projects from GET /api/projects (cached per query for the lifetime of the page). */
export function useProjects({ featured = false, limit = 0 } = {}) {
  const qs = [featured ? 'featured=1' : '', limit ? 'limit=' + limit : ''].filter(Boolean).join('&');
  const key = qs;
  const [state, setState] = useState(() => {
    const c = cache.get(key);
    return c && c.projects ? { projects: c.projects, loading: false } : { projects: [], loading: true };
  });
  useEffect(() => {
    let alive = true;
    const hit = cache.get(key);
    if (hit && hit.projects) { setState({ projects: hit.projects, loading: false }); return undefined; }
    const p = hit && hit.promise ? hit.promise : api('/projects' + (qs ? '?' + qs : '')).then((d) => d.projects || []);
    if (!hit) cache.set(key, { promise: p });
    p.then((projects) => { cache.set(key, { projects }); if (alive) setState({ projects, loading: false }); })
      .catch(() => { cache.delete(key); if (alive) setState({ projects: [], loading: false }); });
    return () => { alive = false; };
  }, [key, qs]);
  return state;
}

/** <title>, meta description and body.page-<slug> (set in an effect, like header.php did). */
export function usePageMeta(title, desc, slug) {
  useEffect(() => {
    document.title = title;
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'description'); document.head.appendChild(m); }
    m.setAttribute('content', desc);
    document.body.className = 'page-' + slug;
  }, [title, desc, slug]);
}

/** Re-binds the vanilla page behaviours after the route rendered / when data arrived. */
export function useMainInit(deps = []) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => initMain(), deps);
}

export const delay = (i, step) => String(+(i * step).toFixed(3)) + 's';
