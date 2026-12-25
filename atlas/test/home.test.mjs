import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { answer, HEADLINE, SHARE_FACT } from '../build/home.mjs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url));
test('the share image is 1200 by 630, small enough for chat apps, and matches the data', () => {
  const png = read('site/share.png');
  assert.equal(png.toString('latin1', 1, 4), 'PNG'); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  assert.ok(png.length < 300_000); assert.equal(read('site/share.txt').toString().trim(), `${HEADLINE.join(' ')}. ${SHARE_FACT}`);
});
test('home page examples are counted from the data and open the filtered page', () => {
  const x = answer('Pasta sauce without onion or garlic'); assert.match(x.url, /^\/pasta-sauce\?no=onion,garlic$/); assert.ok(x.n > 0 && x.n < x.of);
  assert.throws(() => answer('something with zzyzx'));
});
