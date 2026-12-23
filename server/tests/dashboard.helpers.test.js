const test = require('node:test');
const assert = require('node:assert');
const H = require('../routes/dash/helpers');

test('paginate clamps pages', () => {
  assert.deepStrictEqual(H.paginate(0, 12, 5), { offset: 0, page: 1, pages: 1 });
  assert.deepStrictEqual(H.paginate(25, 12, 9), { offset: 24, page: 3, pages: 3 });
  assert.strictEqual(H.paginate(25, 12, 'x').page, 1);
});
test('normalizeUrl', () => {
  assert.strictEqual(H.normalizeUrl('example.com'), 'https://example.com/');
  assert.strictEqual(H.normalizeUrl('javascript:alert(1)'), '');
  assert.strictEqual(H.normalizeUrl(''), '');
});
test('cleanImageRef', () => {
  assert.strictEqual(H.cleanImageRef('https://a.com/x.png'), 'https://a.com/x.png');
  assert.strictEqual(H.cleanImageRef('assets/img/a.png'), 'assets/img/a.png');
  assert.strictEqual(H.cleanImageRef('assets/../x'), '');
  assert.strictEqual(H.cleanImageRef('javascript:x'), '');
  assert.strictEqual(H.uploadedFileId('/api/files/' + 'a'.repeat(24)), 'a'.repeat(24));
});
test('sniffImage', () => {
  assert.strictEqual(H.sniffImage(Buffer.from('89504e470d0a1a0a0000000d', 'hex')).ext, 'png');
  assert.strictEqual(H.sniffImage(Buffer.from('ffd8ffe000104a464946', 'hex').fill(0, 10) && Buffer.concat([Buffer.from('ffd8ffe0', 'hex'), Buffer.alloc(10)])).ext, 'jpg');
  assert.strictEqual(H.sniffImage(Buffer.from('GIF89a000000')).ext, 'gif');
  assert.strictEqual(H.sniffImage(Buffer.from('RIFF0000WEBPVP8 ')).ext, 'webp');
  assert.strictEqual(H.sniffImage(Buffer.from('<svg xmlns="http://www.w3.org"></svg>')), null);
});
test('csv escaping and formula neutralising', () => {
  assert.strictEqual(H.csvField('a b'), '"a b"');
  assert.strictEqual(H.csvField('=cmd', true), "'=cmd");
  const csv = H.subscribersCsv([{ email: '+x@y.com', created_at: new Date('2026-01-02T03:04:05Z') }]);
  assert.strictEqual(csv, "Email,\"Subscribed on\"\n'+x@y.com,\"2026-01-02 03:04:05\"\n");
});
test('lastMonths', () => {
  const m = H.lastMonths(6, new Date('2026-02-10T00:00:00Z'));
  assert.deepStrictEqual(m.map((x) => x.key), ['2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02']);
  assert.strictEqual(m[5].label, 'February 2026');
});
test('validators', () => {
  assert.ok(H.validateSignup({ name: 'A', email: 'bad', password: 'short' }).errors.name);
  const ok = H.validateSignup({ name: 'Ann Lee', email: 'ANN@x.com', password: 'longenough', password2: 'longenough' });
  assert.deepStrictEqual(ok.errors, {}); assert.strictEqual(ok.values.email, 'ann@x.com');
  assert.ok(H.validateSignup({ name: 'Ann Lee', email: 'a@x.com', password: 'longenough', password2: 'nope' }).errors.password2);
  assert.ok(H.validateRequest({ service: 'x', message: 'short' }).errors.message);
  assert.ok(H.validateClient({ name: 'Bob', phone: 'abc' }).errors.phone);
  const p = H.parseProject({ title: 'T', category: 'C', description: 'D', accent: 'red', link_url: 'foo.com', is_featured: 'on', sort_order: '3' });
  assert.deepStrictEqual(p.errors, {}); assert.strictEqual(p.values.accent, '#C6F432'); assert.strictEqual(p.values.is_featured, true);
  assert.ok(H.parseProject({}).errors.title);
});
