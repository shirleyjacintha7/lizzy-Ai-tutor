import test from 'node:test';
import assert from 'node:assert/strict';
import { extractJson } from '../src/jsonparse.js';
import { day, addDays, diffDays, num, str, emailOk } from '../src/utils.js';

test('extractJson handles fences, chatter and braces inside strings', () => {
  assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(extractJson('Sure! Here you go: {"a":"x } y","b":[1,2]} hope it helps {not json}'), { a: 'x } y', b: [1, 2] });
  assert.deepEqual(extractJson('[{"i":1}]'), [{ i: 1 }]);
  assert.equal(extractJson('no json here'), null);
  assert.equal(extractJson(undefined), null);
});

test('date helpers', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(diffDays('2026-12-01', '2026-12-04'), 3);
  assert.match(day(), /^\d{4}-\d{2}-\d{2}$/);
});

test('input helpers', () => {
  assert.equal(num('500', 1, 100, 7), 100);
  assert.equal(num('abc', 1, 100, 7), 7);
  assert.equal(str('  hi  ', 5), 'hi');
  assert.equal(str(42), '');
  assert.ok(emailOk('a@b.co'));
  assert.ok(!emailOk('a@b'));
});
