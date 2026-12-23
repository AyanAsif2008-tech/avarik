const test = require('node:test');
const assert = require('node:assert');
const { validateContact, validateEmail, fallbackProjects, BUDGETS } = require('../routes/public')._test;

const good = { name: 'John Doe', email: 'john@company.com', phone: '+92 300 0000000', service: 'Website Design', budget: '$300 – $800', message: 'I need a new website please.' };

test('valid contact passes', () => {
  const r = validateContact(good);
  assert.deepStrictEqual(r.errors, {});
  assert.strictEqual(r.values.budget, '$300 – $800');
});
test('invalid fields are reported', () => {
  const r = validateContact({ name: 'A', email: 'nope', phone: 'abc', message: 'short' });
  assert.deepStrictEqual(Object.keys(r.errors).sort(), ['email', 'message', 'name', 'phone']);
});
test('unknown service/budget are dropped, long message rejected', () => {
  const r = validateContact({ ...good, service: 'x', budget: 'y', message: 'a'.repeat(4001) });
  assert.strictEqual(r.values.service, '');
  assert.strictEqual(r.values.budget, '');
  assert.ok(r.errors.message);
});
test('budget list is in USD', () => assert.ok(BUDGETS.includes('Under $300') && BUDGETS.length === 5));
test('email validation', () => {
  assert.strictEqual(validateEmail(' a@b.co '), 'a@b.co');
  assert.strictEqual(validateEmail('a@b'), '');
  assert.strictEqual(validateEmail(''), '');
});
test('fallback projects', () => {
  assert.strictEqual(fallbackProjects(false, 0).length, 6);
  assert.strictEqual(fallbackProjects(true, 3).length, 3);
  assert.strictEqual(fallbackProjects(true, 2).length, 2);
});
