const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeMonth, validateRoundInput, validateBlurb, findLeaders, percent } = require('./eotm');

test('normalizeMonth accepts a month or a date and returns the first of the month', () => {
  assert.equal(normalizeMonth('2027-01'), '2027-01-01');
  assert.equal(normalizeMonth('2027-01-17'), '2027-01-01');
  assert.equal(normalizeMonth('2027-13'), null);
  assert.equal(normalizeMonth('January'), null);
  assert.equal(normalizeMonth(null), null);
});

test('validateRoundInput needs a month on create but not on update', () => {
  assert.ok(validateRoundInput({}).error);
  assert.deepEqual(validateRoundInput({ period_month: '2027-02' }).value, { period_month: '2027-02-01' });
  assert.deepEqual(validateRoundInput({ result_visibility: 'full' }, { partial: true }).value, { result_visibility: 'full' });
  assert.ok(validateRoundInput({ period_month: '2027-02', result_visibility: 'everyone' }).error);
  assert.ok(validateRoundInput({ period_month: '2027-02', closes_at: 'soon' }).error);
  assert.equal(validateRoundInput({ period_month: '2027-02', closes_at: '' }).value.closes_at, null);
});

test('validateBlurb trims, allows empty and caps the length', () => {
  assert.equal(validateBlurb('  Great month  ').value, 'Great month');
  assert.equal(validateBlurb('   ').value, null);
  assert.equal(validateBlurb(undefined).value, null);
  assert.ok(validateBlurb('x'.repeat(501)).error);
  assert.ok(validateBlurb(42).error);
});

test('findLeaders reports the top nominee, ties and empty rounds', () => {
  assert.deepEqual(findLeaders([{ user_id: 1, votes: 3 }, { user_id: 2, votes: 5 }]), { top: 5, leaders: [2], tie: false });
  assert.deepEqual(findLeaders([{ user_id: 1, votes: 4 }, { user_id: 2, votes: 4 }, { user_id: 3, votes: 1 }]), { top: 4, leaders: [1, 2], tie: true });
  assert.deepEqual(findLeaders([{ user_id: 1, votes: 0 }]), { top: 0, leaders: [], tie: false });
});

test('percent rounds and never divides by zero', () => {
  assert.equal(percent(68, 100), 68);
  assert.equal(percent(1, 3), 33);
  assert.equal(percent(0, 0), 0);
});
