// Calculates every candidate finding from the data, with the product IDs behind each number, so a person can check them.
import { writeFileSync } from 'node:fs';
import { load } from './load.mjs';
import { CONCEPT_BY_ID as C, literalConcept, lists, listsOnly, mayHide } from '../lib/ingredients.mjs';
import { basePool, quantile, values, noAddedSugar } from '../lib/search.mjs';

const kind = (food, k) => basePool({ food, kind: k, filters: [] }, load(food));
const main = food => load(food).filter(p => !p.otherForm);
const nameHas = (ps, re) => ps.filter(p => re.test(p.name));
const has = id => p => lists(p, C.get(id));
const word = w => p => lists(p, literalConcept(w));
const firstOil = p => p.parts.find(x => /\boils?\b/.test(x.name))?.name ?? '';
const found = [];
const share = (id, what, base, match) => { const m = base.filter(match); found.push({ id, what, count: m.length, of: base.length, percent: base.length >= 30 ? Math.round(1000 * m.length / base.length) / 10 : null, products: m.map(p => p.id) }); return m; };
const range = (id, what, base, n) => { const v = values(base, n); found.push({ id, what, of: v.length, p10: quantile(v, .1), middle: quantile(v, .5), p90: quantile(v, .9) }); };

const pb = kind('nut-butter', 'peanut butter');
share('pb-only-peanuts', 'peanut butters that list only peanuts', pb, p => listsOnly(p, [C.get('peanuts')]));
share('pb-peanuts-salt', 'peanut butters that list only peanuts, or peanuts and salt', pb, p => listsOnly(p, [C.get('peanuts'), C.get('salt')]));
share('pb-added-sugar', 'peanut butters that list an added sugar', pb, has('added-sugar'));
share('pb-palm', 'peanut butters that list palm oil', pb, has('palm-oil'));
const sauce = main('pasta-sauce');
share('sauce-no-onion-garlic', 'pasta sauces with neither onion nor garlic, and nothing vague like "spices"', sauce, p => !['onion', 'garlic'].some(i => has(i)(p) || mayHide(p, C.get(i))));
share('sauce-added-sugar', 'pasta sauces that list an added sugar', sauce, has('added-sugar'));
const avo = nameHas(load('chips'), /avocado oil/i);
share('avocado-oil-chips-other', 'chips named "avocado oil" that list another oil', avo, p => ['sunflower-oil', 'canola-oil', 'palm-oil', 'soybean-oil'].some(i => has(i)(p)));
const oliveDressing = nameHas(load('dressing'), /olive oil/i);
share('olive-dressing-first', 'dressings named "olive oil" whose first listed oil is something else', oliveDressing, p => !/olive/.test(firstOil(p)));
share('dressing-olive-first', 'dressings that list olive oil, where another oil is listed first', load('dressing').filter(has('olive-oil')), p => !/olive/.test(firstOil(p)));
share('dressing-soy-canola', 'dressings that list soybean or canola oil', load('dressing'), p => has('soybean-oil')(p) || has('canola-oil')(p));
for (const [f, w, id] of [['yogurt', 'strawberry', 'strawberries'], ['yogurt', 'blueberry', 'blueberries'], ['cereal', 'honey', 'honey'], ['bars', 'honey', 'honey'], ['bread', 'honey', 'honey'], ['granola', 'maple', 'maple'], ['cereal', 'maple', 'maple'], ['bars', 'blueberry', 'blueberries'], ['cereal', 'strawberry', 'strawberries']])
  share(`${f}-${w}-not-listed`, `${f}: name says ${w}, label does not list it`, nameHas(main(f), new RegExp(`\\b${w}\\b`, 'i')), p => !has(id)(p));
const wheat = nameHas(main('bread'), /\bwheat\b/i).filter(p => !/whole/i.test(p.name));
share('wheat-bread-not-whole-first', '"wheat bread" (not "whole wheat") whose first ingredient is not whole wheat', wheat, p => !/whole/.test(p.parts[0]?.name ?? ''));
share('bread-added-sugar', 'loaves that list an added sugar', main('bread'), has('added-sugar'));
share('bread-hfcs', 'loaves that list high fructose corn syrup', main('bread'), has('hfcs'));
share('cracker-added-sugar', 'crackers that list an added sugar', main('crackers'), has('added-sugar'));
const veg = nameHas(load('chips'), /\b(?:veggie|vegetable)\b/i);
share('veggie-potato', '"veggie" chips and snacks where potato is the first ingredient', veg, p => /(?<!sweet )potato/.test(p.parts[0]?.name ?? ''));
share('sweet-potato-white', '"sweet potato" chips and crackers', nameHas(load('chips'), /sweet potato/i), p => /(?<!sweet )potato/.test(p.parts.map(x => x.name).join('|')));
const pc = kind('chips', 'potato chips');
share('chips-three', 'potato chips with three ingredients or fewer', pc, p => p.count <= 3);
share('cereal-added-sugar', 'cereals with some added sugar (where the label gives it)', main('cereal').filter(p => p.addedSugar !== undefined), p => p.addedSugar > 0);
share('cereal-quarter-sugar', 'cereals that are at least 30% sugar by weight', main('cereal').filter(p => p.sugar !== undefined), p => p.sugar >= 30);
share('granola-sugar-beats-cereal', 'granolas with less sugar than the middle cereal', main('granola'), p => p.sugar < quantile(values(main('cereal'), 'sugar'), .5));
share('yogurt-sweetener', 'yogurts that list a low-calorie sweetener', main('yogurt'), has('sweeteners'));
const pbars = kind('bars', 'protein bars'); range('protein-bar-protein', 'protein bars: protein per 100 g', pbars, 'protein');
share('protein-bar-sugar', 'protein bars with more sugar than protein', pbars.filter(p => p.sugar !== undefined), p => p.sugar > p.protein);
for (const [f, n] of [['granola', 'sugar'], ['cereal', 'sugar'], ['bars', 'sugar'], ['yogurt', 'sugar'], ['bread', 'sugar'], ['pasta-sauce', 'sugar'], ['pasta-sauce', 'sodium'], ['crackers', 'sodium'], ['chips', 'sodium'], ['yogurt', 'protein']]) range(`${f}-${n}`, `${f}: ${n} per 100 g`, main(f), n);

writeFileSync(new URL('../reports/findings.json', import.meta.url), JSON.stringify(found, null, 1));
for (const f of found) console.log(f.count === undefined ? `${f.id}: ${[f.p10, f.middle, f.p90].map(x => x.toFixed(1)).join(' / ')} (n=${f.of})` : `${f.id}: ${f.count} of ${f.of}${f.percent === null ? '' : ` = ${f.percent}%`} -- ${f.what}`);
