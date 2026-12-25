// Answers to the example questions on the home page and the share image, always counted from the data.
import { parseQuery, run } from '../lib/search.mjs';
import { toParams } from '../lib/url.mjs';
import { int } from '../lib/text.mjs';
import { load } from './load.mjs';

export const HEADLINE = ['Check the label', 'before you go to the store'];
export function answer(text) {
  const q = parseQuery(text); if (!q.food || q.unused.length) throw new Error(`Could not read the example "${text}"`);
  const r = run(q, load(q.food)); if (!r.results.length) throw new Error(`No matches for the example "${text}"`);
  return { n: r.results.length, of: r.total, url: `/${q.food}${toParams(q)}` };
}
export const SHARE = answer('pasta sauce without onion or garlic');
export const SHARE_FACT = `Only ${SHARE.n} of ${int(SHARE.of)} pasta sauces have no onion or garlic`;
