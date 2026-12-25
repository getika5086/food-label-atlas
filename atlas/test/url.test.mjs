import test from 'node:test';
import assert from 'node:assert/strict';
import { load } from '../build/load.mjs';
import { parseQuery, describe, run } from '../lib/search.mjs';
import { toParams, fromParams } from '../lib/url.mjs';
import { QUESTIONS } from '../build/questions.mjs';
test('every test question survives the trip through the address', () => { for (const [t] of QUESTIONS) { const q = parseQuery(t); assert.deepEqual(describe(fromParams(toParams(q), q.food)).sort(), describe(q).sort(), t); } });
test('unused words never reach the address', () => { const u = toParams(parseQuery('diabetic granola with walnuts for pregnant women')); assert.equal(u, '?has=walnuts'); });
test('the could-contain switch adds exactly the unclear products', () => {
  const ps = load('pasta-sauce'), q = fromParams('?no=onion,garlic', 'pasta-sauce'), off = run(q, ps), on = run(fromParams(toParams({ ...q, includeUnclear: true }), 'pasta-sauce'), ps);
  assert.ok(off.unclear > 0); assert.equal(on.results.length, off.results.length + off.unclear);
});
test('odd addresses are ignored', () => { const q = fromParams('?has=~<script>,nope&max=constructor.5&sort=x&kind=zzz&low=__proto__', 'granola'); assert.deepEqual([q.filters, q.sorts, q.kind], [[], [], null]); });
