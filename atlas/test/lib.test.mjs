import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIngredients, countIngredients, missingCommas, flatten, CONCEPT_BY_ID, lists, listsOnly, mayHide } from '../lib/ingredients.mjs';
import { parseQuery, describe, oneAway, run, noAddedSugar } from '../lib/search.mjs';
import { rejectReason, cleanName } from '../build/clean.mjs';
import { FOOD_BY_ID } from '../lib/foods.mjs';
import { QUESTIONS } from '../build/questions.mjs';

const P = (ingredients, extra = {}) => { const tree = parseIngredients(ingredients); return { ingredients, parts: flatten(tree), count: tree.length, name: 'x', kcal: 100, serving: 30, ...extra }; };
const C = id => CONCEPT_BY_ID.get(id);
const names = s => parseIngredients(s).map(x => x.name);

test('commas inside brackets do not split, and sub-ingredients keep their parent', () => {
  const t = parseIngredients('OATS, CHOCOLATE CHIPS (SUGAR, COCOA BUTTER [MILK]), SALT.');
  assert.deepEqual(t.map(x => x.name), ['oats', 'chocolate chips', 'salt']);
  assert.deepEqual(t[1].sub.map(x => x.name), ['sugar', 'cocoa butter']);
});
test('allergen statements are not ingredients', () => {
  for (const s of ['OATS, HONEY. MAY CONTAIN WALNUTS.', 'OATS, HONEY. CONTAINS: WALNUTS.', 'OATS, HONEY. CONTAINS WALNUTS.', 'OATS, HONEY (MAY CONTAIN WALNUTS)', 'OATS, HONEY. MADE IN A FACILITY THAT ALSO PROCESSES WALNUTS.']) assert.equal(lists(P(s), C('walnuts')), false, s);
});
test('"contains 2% or less of" introduces real ingredients', () => {
  for (const s of ['OATS, CONTAINS 2% OR LESS OF: SALT, GARLIC', 'OATS, CONTAINS LESS THAN 2% OF GARLIC, SALT', 'OATS, LESS THAN 2% OF THE FOLLOWING: GARLIC']) { assert.ok(lists(P(s), C('garlic')), s); assert.ok(names(s).includes('garlic'), names(s).join('|')); }
});
test('oil blends are read as oils', () => {
  assert.ok(lists(P('POTATOES, VEGETABLE OIL (SUNFLOWER, CORN AND/OR CANOLA OIL), SALT'), C('sunflower-oil')));
  assert.ok(lists(P('POTATOES, SUNFLOWER AND/OR CANOLA OIL'), C('sunflower-oil')));
  assert.equal(lists(P('OATS, SUNFLOWER SEEDS, SUNFLOWER LECITHIN'), C('sunflower-oil')), false);
  assert.ok(mayHide(P('POTATOES, VEGETABLE OIL, SALT'), C('sunflower-oil')));
});
test('oils a label "may contain" are possible ingredients', () => {
  assert.ok(lists(P('PLANTAINS, PALM OIL (MAY CONTAIN ONE OR MORE OF THE FOLLOWING: CORN, CANOLA AND/OR SUNFLOWER)'), C('sunflower-oil')));
});
test('labels without commas or without ingredients are not trusted', () => {
  assert.ok(missingCommas(parseIngredients('ORGANIC DATES ORGANIC ALMONDS ORGANIC CHIA SEEDS')));
  assert.equal(missingCommas(parseIngredients('POTATOES, CANOLA OIL, SALT')), false);
  assert.equal(parseIngredients('CONTAINS SOY; MAY CONTAIN PEANUT, ALMOND AND PECAN INGREDIENTS.').length, 0);
});
test('only peanuts', () => {
  for (const s of ['PEANUTS', 'DRY ROASTED PEANUTS.', 'Organic Valencia Peanuts', 'INGREDIENTS: PEANUTS']) assert.ok(listsOnly(P(s), [C('peanuts')]), s);
  for (const s of ['PEANUTS, SALT', 'PEANUTS AND SALT', 'PEANUTS, PEANUT OIL', 'ROASTED PEANUTS, SUGAR']) assert.equal(listsOnly(P(s), [C('peanuts')]), false, s);
});
test('"spices" could hide garlic', () => assert.ok(mayHide(P('TOMATOES, SPICES'), C('garlic'))));
test('bad source values are rejected and fair ones kept', () => {
  const g = FOOD_BY_ID.get('granola');
  assert.match(rejectReason({ kcal: 292, protein: 8.33, fat: 14.6, carbs: 39.6 }, g), /too little/);
  assert.match(rejectReason({ kcal: 11, protein: 19.6, fat: 8.93, carbs: 64.3 }, g), /calories/);
  assert.equal(rejectReason({ kcal: 436, protein: 7.27, fat: 20, carbs: 61.8, sugar: 40 }, g), null);
  assert.equal(rejectReason({ kcal: 163, protein: 16, fat: 5, carbs: 35, fiber: 26 }, FOOD_BY_ID.get('bread')), null, 'high fiber bread');
});
test('repeated names are cleaned', () => { assert.equal(cleanName('PUMPKIN SPICE GRANOLA, PUMPKIN SPICE'), 'Pumpkin Spice Granola'); assert.equal(cleanName('GRANOLA, HONEY'), 'Granola, Honey'); });
test('all test questions become the right filters', () => { for (const [text, want] of QUESTIONS) { const q = parseQuery(text); assert.deepEqual(describe(q), want, text); assert.deepEqual(q.unused, [], text); } });
test('other ways of asking', () => {
  const d = (t, o) => describe(parseQuery(t, o));
  assert.deepEqual(d('no onion or garlic', { food: 'pasta-sauce' }), ['Pasta sauce', 'does not list onion', 'does not list garlic']);
  assert.deepEqual(d('granola with pepitas'), ['Granola', 'lists pumpkin seeds']);
  assert.deepEqual(d('granla with walnts'), ['Granola', 'lists walnuts']);
  assert.deepEqual(d('yogurt between 5 and 10 g sugar'), ['Yogurt', 'at least 5 g sugar per 100 g', 'under 10 g sugar per 100 g']);
  assert.deepEqual(d('cereal with at least 10 g protein'), ['Breakfast cereal', 'at least 10 g protein per 100 g']);
  assert.deepEqual(d('granola without nuts with honey'), ['Granola', 'does not list nuts', 'lists honey']);
  assert.deepEqual(parseQuery('is 12 g of sugar a lot for granola').position, { nutrient: 'sugar', value: 12 });
  assert.deepEqual(parseQuery('healthy granola').unused, ['healthy']);
  assert.equal(parseQuery('something tasty').food, null);
});
test('allergy wording triggers the notice', () => {
  for (const t of ['granola safe for nut allergy', 'gluten free bread', 'celiac crackers', 'dairy-free yogurt', 'I am allergic to peanuts']) assert.ok(parseQuery(t).notice, t);
  assert.equal(parseQuery('granola with walnuts').notice, false);
  assert.ok(parseQuery('bars without peanuts').allergenReminder);
});
test('missing values are never treated as zero', () => {
  const r = run(parseQuery('yogurt with least sugar'), [P('milk', { sugar: 5 }), P('milk', {})]);
  assert.equal(r.results.length, 1); assert.equal(r.missing, 1);
});
test('no match suggests the most useful filter to remove', () => {
  const r = run(parseQuery('granola with walnuts and honey'), [P('oats, honey'), P('oats, honey'), P('walnuts')]);
  assert.equal(r.results.length, 0); assert.equal(r.suggestion.remove.id, 'walnuts'); assert.equal(r.suggestion.count, 2);
});
test('fewest ingredients counts the way a shopper would', () => {
  const n = s => countIngredients(parseIngredients(s));
  assert.equal(n('POTATOES AND VEGETABLE OIL (CORN, SUNFLOWER AND/OR CANOLA OIL)'), 2);
  assert.equal(n('POTATOES, CANOLA OIL AND SALT.'), 3);
  assert.equal(n('ENRICHED FLOUR (WHEAT FLOUR, NIACIN, IRON), SALT'), 2);
  assert.equal(n('POTATOES, SEASONING (SUGAR, SALT, GARLIC)'), 4);
});
test('"low sodium" ranks by sodium, not calories', () => {
  const r = run(parseQuery('low sodium crackers'), [P('a', { sodium: 90, kcal: 300 }), P('b', { sodium: 10, kcal: 500 }), P('c', { sodium: 900 }), P('d', { sodium: 900 }), P('e', { sodium: 900 })]);
  assert.deepEqual(r.results.map(p => p.sodium), [10, 90]);
});
test('one letter apart', () => { assert.ok(oneAway('yogrut', 'yogurt')); assert.ok(oneAway('walnts', 'walnuts')); assert.equal(oneAway('honey', 'money2'), false); });
test('words that are both a food and an ingredient', () => {
  const d = (t, o) => describe(parseQuery(t, o));
  assert.deepEqual(d('cookies with chocolate and no milk'), ['Cookies', 'lists chocolate', 'does not list milk']);
  assert.deepEqual(d('milk chocolate'), ['milk chocolate']);
  assert.deepEqual(d('cheese crackers'), ['Crackers', 'name says "cheese"']);
  assert.deepEqual(d('chips with olive oil'), ['Chips and pretzels', 'lists olive oil']);
  assert.deepEqual(d('without milk', { food: 'cookies' }), ['Cookies', 'does not list milk']);
  assert.deepEqual(d('chocolate', { food: 'ice-cream' }), ['Ice cream and frozen desserts', 'name or ingredients say chocolate']);
  for (const t of ['rice cakes', 'coconut water', 'butter', 'baby food']) assert.equal(parseQuery(t).food, null, t);
});
test('drinks are measured per 100 ml', () => assert.deepEqual(describe(parseQuery('soda under 5 g sugar')), ['Soda', 'under 5 g sugar per 100 ml']));
test('juice from concentrate is not added sugar, and lemon juice never is', () => {
  const juice = P('WATER, APPLE JUICE CONCENTRATE, ASCORBIC ACID');
  assert.ok(noAddedSugar(juice, 'juice')); assert.equal(noAddedSugar(juice, 'jam'), false); assert.equal(noAddedSugar(P('WATER, SUGAR'), 'juice'), false);
  assert.ok(noAddedSugar(P('TOMATOES, LEMON JUICE CONCENTRATE'), 'pasta-sauce'));
});
