const test = require('node:test');
const assert = require('node:assert');
const { reset, serve, state } = require('./chatbot.helpers');

const lead = (o = {}) => Object.assign({ action: 'lead', website: '', elapsed: 20, name: 'Sara Khan', email: 'sara@example.com', phone: '+92 300 1234567', service: 'Web Application', budget: '$800 – $2000', timeline: 'Within a month', note: 'Need a dashboard' }, o);

test('first abusive message warns, second pauses; cookie is set', async () => {
  reset(); const s = await serve();
  const a = await s.post({ action: 'moderate', text: 'fuck you' });
  assert.strictEqual(a.status, 200); assert.strictEqual(a.body.verdict, 'warn');
  assert.ok(a.setCookie && /HttpOnly/i.test(a.setCookie) && /SameSite=Lax/i.test(a.setCookie));
  assert.ok(s.jar.avc_id.length >= 32);
  await new Promise((r) => setTimeout(r, 3100));
  const b = await s.post({ action: 'moderate', text: 'you bitch' });
  assert.strictEqual(b.body.verdict, 'block'); assert.ok(b.body.until > Date.now() / 1000 + 500);
  const st = await s.post({ action: 'status' });
  assert.strictEqual(st.body.verdict, 'block');
  await s.close();
});

test('same text within 3s gets the same verdict without a second strike', async () => {
  const db = reset(); const s = await serve();
  const a = await s.post({ action: 'moderate', text: 'fuck you' });
  const b = await s.post({ action: 'moderate', text: 'fuck you' }, { form: true });
  assert.strictEqual(a.body.verdict, 'warn'); assert.strictEqual(b.body.verdict, 'warn');
  assert.strictEqual([...db.blocks.values()].find((d) => d.ident.startsWith('c:')).strikes, 1);
  await s.close();
});

test('clean text is ok; offtopic flag warns; status ok', async () => {
  reset(); const s = await serve();
  assert.deepStrictEqual((await s.post({ action: 'moderate', text: 'how much for a website?' })).body, { ok: true, verdict: 'ok' });
  assert.strictEqual((await s.post({ action: 'moderate', text: 'what is the capital of france', offtopic: true })).body.verdict, 'warn');
  assert.deepStrictEqual((await s.post({ action: 'status' })).body, { ok: true, verdict: 'ok' });
  await s.close();
});

test('database failure during moderation gives no verdict, so the widget uses its in-browser rules', async () => {
  reset(); state.dbUp = false; const s = await serve();
  const r = await s.post({ action: 'moderate', text: 'fuck you' });
  assert.strictEqual(r.status, 503); assert.strictEqual(r.body.ok, false); assert.strictEqual(r.body.verdict, undefined);
  await s.close();
});

test('clean lead is saved with composed message', async () => {
  const db = reset(); const s = await serve();
  const r = await s.post(lead());
  assert.deepStrictEqual(r.body, { ok: true });
  assert.strictEqual(db.leads.length, 1);
  const l = db.leads[0];
  assert.strictEqual(l.budget, '$800 – $2000'); assert.strictEqual(l.source, 'chatbot'); assert.strictEqual(l.service, 'Web Application');
  assert.strictEqual(l.message, 'Sent through the website chatbot.\nBudget: $800 – $2000.\nTimeline: Within a month.\nNotes: Need a dashboard');
  // re-sent lead (lost reply) = ok, not saved twice
  assert.deepStrictEqual((await s.post(lead(), { form: true })).body, { ok: true });
  assert.strictEqual(db.leads.length, 1);
  // other email right away = 429
  assert.strictEqual((await s.post(lead({ email: 'other@example.com' }))).status, 429);
  await s.close();
});

test('honeypot and too-fast leads fake success without saving', async () => {
  const db = reset(); const s = await serve();
  assert.deepStrictEqual((await s.post(lead({ website: 'http://spam' }))).body, { ok: true });
  assert.deepStrictEqual((await s.post(lead({ elapsed: 1 }))).body, { ok: true });
  assert.strictEqual(db.leads.length, 0);
  await s.close();
});

test('lead validation, spam lead, dedupe, db failure', async () => {
  const db = reset(); const s = await serve();
  assert.strictEqual((await s.post(lead({ name: 'x' }))).status, 422);
  assert.strictEqual((await s.post(lead({ email: 'bad' }))).status, 422);
  assert.strictEqual((await s.post(lead({ email: 'a@mailinator.com' }))).status, 422);
  assert.strictEqual((await s.post(lead({ phone: 'abc' }))).status, 422);
  assert.deepStrictEqual((await s.post(lead({ note: 'buy cheap viagra at a.com' }))).body, { ok: true });
  assert.strictEqual(db.leads.length, 0);
  await s.close();
  reset(); const s2 = await serve();
  const first = await s2.post(lead({ budget: 'PKR 150,000', service: 'zzz' }));
  assert.strictEqual(first.status, 200);
  const dbs = reset(); dbs.leads.push({ email: 'Sara@Example.com' });
  const s3 = await serve();
  assert.deepStrictEqual((await s3.post(lead())).body, { ok: true });
  assert.strictEqual(dbs.leads.length, 1);       // 24h duplicate: silent ok
  state.dbUp = false;
  const down = await s3.post(lead({ email: 'q@example.com' }));
  assert.strictEqual(down.status, 503); assert.strictEqual(down.body.ref, 'DB');
  await s2.close(); await s3.close();
});

test('bad requests answer JSON', async () => {
  reset(); const s = await serve();
  assert.strictEqual((await s.post({})).status, 400);
  await s.close();
});
