import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS } from '../lib/foods.mjs';
import { QUICK } from '../lib/quick.mjs';
import { fromParams } from '../lib/url.mjs';
import { run } from '../lib/search.mjs';
import { load } from '../build/load.mjs';
for (const f of FOODS) test(`one-tap filters work: ${f.name}`, () => {
  const ps = load(f.id), all = run(fromParams('', f.id), ps).results.length;
  for (const [label, params] of QUICK[f.id]) { const q = fromParams(`?${params}`, f.id), n = run(q, ps).results.length; assert.equal(q.filters.length, 1, label); assert.ok(n > 0 && n < all, `${label}: ${n} of ${all}`); }
});
