// Checks the built data and the hand-checked answers. Run `npm run build:data` first.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { FOODS } from '../lib/foods.mjs';
import { parseQuery, run, describe } from '../lib/search.mjs';
import { toParams, fromParams } from '../lib/url.mjs';
import { load, vocab } from '../build/load.mjs';
const accepted = JSON.parse(readFileSync(new URL('./accepted-answers.json', import.meta.url), 'utf8'));

for (const [text, want] of Object.entries(accepted)) test(`answer unchanged: ${text}`, () => {
  const q = parseQuery(text, { vocab }), t0 = performance.now(), r = run(q, load(q.food)), ms = performance.now() - t0;
  assert.deepEqual({ matches: r.results.length, top: r.results.slice(0, 3).map(p => p.id) }, want);
  assert.ok(ms < 200, `NFR-3: took ${ms} ms`);
});
for (const f of FOODS) test(`${f.id}: data rules hold`, () => {
  assert.ok(gzipSync(readFileSync(new URL(`../data/${f.id}.json`, import.meta.url))).length < 500_000, 'NFR-1');
  const ps = load(f.id);
  assert.ok(ps.length >= 150, 'needs 150 products');
  assert.equal(new Set(ps.map(p => p.id)).size, ps.length);
  for (const p of ps) { assert.ok(p.date >= '2023', `${p.id} date`); assert.ok(p.parts.length && p.count !== 0, `${p.id} has no readable ingredients`); if (!(f.tiny && p.serving <= 5)) assert.ok(p.protein + p.fat + p.carbs >= f.minMass, `${p.id} mass`); }
});

test('plain keywords filter on every food page', () => {
  const small = new Set('a an and or the with in of for from by to on at is no not low high less more free only just made your our you it one per oz lb ct pack count size net wt fl each'.split(' '));
  const jumps = [], ignored = [], empty = [];
  let tried = 0;
  for (const f of FOODS) {
    const v = vocab(f.id), top = (m, n) => [...m].filter(([w]) => /^[a-z]{4,}$/.test(w) && !small.has(w) && !w.startsWith('health')).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, n).map(x => x[0]);
    for (const w of new Set([...top(v.names, 40), ...top(v.brands, 15)])) {
      tried++;
      const q = parseQuery(w, { food: f.id, vocab });
      if (q.food !== f.id) { jumps.push(`${f.id}:${w}>${q.food}`); continue; }
      if (q.unused.length) ignored.push(`${f.id}:${w}`);
      if (!run(q, load(f.id)).results.length) empty.push(`${f.id}:${w}`);
      assert.equal(toParams(fromParams(toParams(q), f.id)), toParams(q), `${f.id}:${w}`);
    }
  }
  console.log(`# keywords ${tried}, jumps ${jumps.join(' ')}`);
  for (const x of ['pizza:sausage', 'crackers:cheddar', 'oils:olive', 'soup:noodle', 'cookies:chip']) assert.ok(!jumps.some(j => j.startsWith(x)), x);
  assert.deepEqual({ ignored, empty }, { ignored: [], empty: [] });
});
test('protein, apricots and brands work on their own', () => {
  const ask = (t, food) => { const q = parseQuery(t, { food, vocab }); return [describe(q).slice(1), q.unused]; };
  assert.deepEqual(ask('protein', 'dried-fruit'), [['most protein first'], []]);
  assert.deepEqual(ask('apricots', 'dried-fruit'), [['name says "apricots"'], []]);
  assert.deepEqual(ask('sunsweet', 'dried-fruit'), [['brand or name says "sunsweet"'], []]);
  assert.deepEqual(ask('cheddar with no palm oil', 'crackers'), [['name or ingredients say cheddar', 'does not list palm oil'], []]);
  assert.equal(parseQuery('yogurt', { food: 'granola', vocab }).food, 'yogurt');
  assert.equal(parseQuery('chocolate chip', { food: 'cookies', vocab }).food, 'cookies');
  assert.deepEqual(ask('sugar', 'cheese'), [['least sugar first'], []]);
  assert.deepEqual(ask('diabetic', 'dried-fruit'), [[], ['diabetic']]);
  assert.deepEqual(ask('healthy', 'nuts'), [[], ['healthy']]);
});
