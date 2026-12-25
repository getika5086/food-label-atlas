import test from 'node:test';
import assert from 'node:assert/strict';
import { FOODS } from '../lib/foods.mjs';
import { load } from '../build/load.mjs';
import { jars, boxes, bins, histogram, PACKAGE } from '../lib/draw.mjs';
import { brandName } from '../lib/text.mjs';
const count = (s, x) => s.split(x).length - 1;
test('jars and boxes draw exact counts', () => {
  for (const [t, n] of [[604, 320], [156, 11], [40, 40], [7, 1]]) assert.deepEqual([...jars(t, n).matchAll(/ d="([^"]*)" fill="([^"]*)"/g)].map(m => [m[2], count(m[1], 'M')]), [['#A3341F', n], ['#E0CFBA', t - n]]);
  assert.equal(count(boxes(37, 20), 'fill="none"'), 20); assert.equal(count(boxes(37, 20), '<rect'), 37);
});
for (const f of FOODS) test(`the chart draws one square per product: ${f.name}`, () => {
  assert.ok(PACKAGE[f.id]);
  for (const k of ['sugar', 'kcal', 'sodium', 'protein', 'count']) for (const width of [343, 1056]) {
    const items = load(f.id).filter(p => p[k] !== undefined).map((p, i) => ({ v: p[k], on: i % 3 === 0 })), b = bins(items);
    assert.equal(b.out.reduce((n, x) => n + x.on + x.off, 0), items.length);
    const svg = histogram(items, { width, typical: 1, fmt: String, label: '' }), d = [...svg.matchAll(/<path d="([^"]*)"/g)].map(m => m[1]).join('');
    assert.equal(count(d, 'M'), items.length); assert.ok(!svg.includes('NaN'));
    for (const m of d.matchAll(/M([\d.-]+) ([\d.-]+)/g)) assert.ok(m[1] >= 0 && m[1] <= width && m[2] >= 18, `${k} ${m[0]}`);
  }
});
test('placeholder brands are not shown as brands', () => { assert.equal(brandName('Not A Branded Item'), 'Brand not listed'); assert.equal(brandName('N/A'), 'Brand not listed'); assert.equal(brandName('Brandless'), 'Brandless'); });
