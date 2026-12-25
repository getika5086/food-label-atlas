import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../build/load.mjs';
import { parseQuery, run, basePool } from '../lib/search.mjs';
const ps = load('nut-butter'), ask = t => run(parseQuery(t), ps);
test('flavored peanut butters are not counted unless asked for', () => {
  const r = ask('peanut butter with only peanuts');
  assert.deepEqual([r.results.length, r.total, r.flavored], [11, 126, 30]);
  assert.ok(basePool(parseQuery('peanut butter'), ps).some(p => p.brand === 'Skippy'), 'plain spreads count');
  for (const t of ['peanut butter with chocolate', 'peanut butter with honey']) { const x = ask(t); assert.ok(x.results.some(p => p.otherForm), t); assert.equal(x.total, 156, t); }
  assert.equal(ask('peanut butter without honey').total, 126);
});
