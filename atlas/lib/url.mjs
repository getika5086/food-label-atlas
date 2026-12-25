// The page address holds the understood filters only, never the typed sentence (FR-16, EM-12).
import { CONCEPT_BY_ID } from './ingredients.mjs';
import { NUTRIENTS } from './search.mjs';
import { FOOD_BY_ID } from './foods.mjs';

const slug = s => s.replaceAll(' ', '-');
const pairs = (q, type) => q.filters.filter(f => f.type === type);
export function toParams(q) {
  const p = [];
  const put = (k, list) => { if (list.length) p.push(`${k}=${list.map(encodeURIComponent).join(',')}`); };
  if (q.kind) put('kind', [slug(q.kind)]);
  put('has', pairs(q, 'with').map(f => f.id.replace(/^word:/, '~')));
  put('about', pairs(q, 'about').map(f => f.id.replace(/^word:/, '~')));
  put('no', pairs(q, 'without').map(f => f.id.replace(/^word:/, '~')));
  put('only', pairs(q, 'only').flatMap(f => f.ids.map(i => i.replace(/^word:/, '~'))));
  put('name', pairs(q, 'name').map(f => f.word));
  put('brand', pairs(q, 'brand').map(f => f.word));
  if (pairs(q, 'noAddedSugar').length) put('noaddedsugar', ['1']);
  for (const t of ['low', 'high']) put(t, pairs(q, t).map(f => f.nutrient));
  for (const t of ['max', 'min']) put(t, pairs(q, t).map(f => `${f.nutrient}.${f.value}${f.perServing ? '.serving' : ''}`));
  put('sort', q.sorts.map(s => `${s.dir === 'desc' ? 'most' : 'least'}.${s.nutrient}`));
  if (q.position) put('where', [`${q.position.nutrient}.${q.position.value}`]);
  if (q.includeUnclear) put('unclear', ['1']);
  return p.length ? `?${p.join('&')}` : '';
}
export function fromParams(search, food) {
  const s = new URLSearchParams(search), q = { food, kind: null, filters: [], sorts: [], corrected: [], unused: [], position: null, notice: false, allergenReminder: false };
  const list = k => (s.get(k) ?? '').split(',').filter(Boolean).slice(0, 12);
  const id = v => (v.startsWith('~') ? (/^~[a-z][a-z' -]{1,30}$/.test(v) ? `word:${v.slice(1)}` : null) : CONCEPT_BY_ID.has(v) ? v : null);
  const nut = n => Object.hasOwn(NUTRIENTS, n);
  q.kind = Object.keys(FOOD_BY_ID.get(food).kinds ?? {}).find(k => slug(k) === s.get('kind')) ?? null;
  for (const [k, type] of [['has', 'with'], ['about', 'about'], ['no', 'without']]) for (const v of list(k)) if (id(v)) q.filters.push({ type, id: id(v) });
  const only = list('only').map(id).filter(Boolean); if (only.length) q.filters.push({ type: 'only', ids: only });
  for (const k of ['name', 'brand']) for (const w of list(k)) if (/^[a-z][a-z' -]{1,30}$/.test(w)) q.filters.push({ type: k, word: w });
  if (s.has('noaddedsugar')) q.filters.push({ type: 'noAddedSugar' });
  for (const t of ['low', 'high']) for (const n of list(t)) if (nut(n)) q.filters.push({ type: t, nutrient: n });
  const num = v => { const m = v.match(/^([a-zA-Z]+)\.(\d+(?:\.\d+)?)(\.serving)?$/); return m && nut(m[1]) ? { nutrient: m[1], value: Number(m[2]), ...(m[3] ? { perServing: true } : {}) } : null; };
  for (const t of ['max', 'min']) for (const v of list(t)) if (num(v)) q.filters.push({ type: t, ...num(v) });
  for (const v of list('sort')) { const [d, n] = v.split('.'); if (nut(n) && ['most', 'least'].includes(d)) q.sorts.push({ nutrient: n, dir: d === 'most' ? 'desc' : 'asc' }); }
  q.position = num(s.get('where') ?? '');
  q.includeUnclear = s.get('unclear') === '1';
  q.allergenReminder = q.filters.some(f => f.type === 'without' && CONCEPT_BY_ID.get(f.id)?.allergen);
  return q;
}
