// Thin fetch wrapper for the Express API. Cookies (dashboard login) are same-origin, so credentials are always sent.
export async function api(path, { method = 'GET', body, signal } = {}) {
  const opts = { method, credentials: 'same-origin', headers: {}, signal };
  if (body instanceof FormData) { opts.body = body; }
  else if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
  let res;
  try { res = await fetch('/api' + path, opts); }
  catch (e) { const err = new Error('Network error. Please check your connection and try again.'); err.status = 0; throw err; }
  let data = null;
  try { data = await res.json(); } catch (e) { /* non-JSON reply */ }
  if (!res.ok || (data && data.ok === false)) {
    const err = new Error((data && data.error) || 'Something went wrong. Please try again.');
    err.status = res.status; err.data = data;
    throw err;
  }
  return data;
}
