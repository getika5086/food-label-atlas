// Search without AI (BRD section 6). Fixed rules: the same sentence always gives the same answer.
import { FOODS, FOOD_BY_ID } from './foods.mjs';
import { CONCEPTS, CONCEPT_BY_ID, literalConcept, parseIngredients, countIngredients, missingCommas, flatten, lists, mayHide, listsOnly } from './ingredients.mjs';

export const NUTRIENTS = {
  kcal: { label: 'calories', unit: '', words: ['calories', 'calorie', 'kcal', 'cals'] },
  addedSugar: { label: 'added sugar', unit: 'g', words: ['added sugar', 'added sugars'] },
  sugar: { label: 'sugar', unit: 'g', words: ['sugar', 'sugars', 'sugary'] },
  protein: { label: 'protein', unit: 'g', words: ['protein'] },
  fiber: { label: 'fiber', unit: 'g', words: ['fiber', 'fibre'] },
  satFat: { label: 'saturated fat', unit: 'g', words: ['saturated fat', 'sat fat'] },
  fat: { label: 'fat', unit: 'g', words: ['fat'] },
  carbs: { label: 'carbs', unit: 'g', words: ['carbs', 'carb', 'carbohydrates'] },
  sodium: { label: 'sodium', unit: 'mg', words: ['sodium'] },
  count: { label: 'ingredients', unit: '', words: ['ingredients', 'ingredient'] },
};
const OPS = {
  with: ['with', 'has', 'have', 'having', 'containing', 'contains', 'including', 'lists', 'list', 'made with', 'plus'],
  without: ['without', 'no', 'minus', 'excluding', 'not', "don't have", 'dont have', "doesn't have", 'free of'],
  only: ['only', 'just', 'nothing but'],
  low: ['low', 'lower', 'low in'], high: ['high', 'higher', 'high in', 'rich in'],
  desc: ['most', 'highest', 'more', 'max', 'maximum'], asc: ['least', 'lowest', 'fewest', 'less', 'fewer', 'min', 'minimum'],
  max: ['under', 'below', 'less than', 'fewer than', 'at most', 'up to', 'no more than'], min: ['over', 'above', 'more than', 'at least'],
  between: ['between'],
};
const FILLER = new Set('a an and or the that which what whats are is in of for me my i im show find give get some any want need to please by per 100 100g g gram grams mg one ones product products brand brands best looking like can you there really it its do does from'.split(' '));
/** Words about a person's health are never used as filters, so they never reach the page address (EM-12). */
const PRIVATE = /^(?:diabet|prediabet|pregnan|cancer|cholesterol|hypertens|celiac|coeliac|allerg|anaphyla|intoleran|disease|healthy|healthier|healthiest|safe$|safely)/;
/** Words that describe every product of a food, so filtering on them would only hide some by accident. */
const GENERIC = new Set('frozen canned fresh packaged bottled jarred boxed food foods flavor flavors flavored flavour style type types kind kinds brand'.split(' '));
const NOTICE = /\ballerg(?:y|ic|ies|en|ens)\b|\bceliac\b|\bcoeliac\b|\banaphyla\w*|\bsafe(?:ly)?\b|\bintoleran(?:t|ce)\b|\bepipen\b|\b(?:gluten|dairy|nut|peanut|egg|soy|lactose|wheat|sesame|shellfish)[ -]free\b/i;

const lexicon = new Map();
const put = (word, v) => { if (!lexicon.has(word)) lexicon.set(word, []); lexicon.get(word).push(v); };
for (const [op, ws] of Object.entries(OPS)) ws.forEach(w => put(w, { t: 'op', op }));
for (const [id, n] of Object.entries(NUTRIENTS)) n.words.forEach(w => put(w, { t: 'nutrient', id }));
// Kinds go in first, so "brownies" means brownies and not every cake.
for (const f of FOODS) for (const k of Object.keys(f.kinds ?? {})) for (const w of new Set([k, k.replace(/(?<!s)s$/, ''), ...(f.aliases?.[k] ?? [])])) put(w, { t: 'food', id: f.id, kind: k });
for (const f of FOODS) f.words.forEach(w => put(w, { t: 'food', id: f.id }));
/** Foods we do not cover whose names contain one we do. */
export const NOT_COVERED = ['rice cakes', 'rice cake', 'coconut water', 'ice cream cones', 'pie crust', 'pizza dough', 'pizza sauce', 'cookie dough', 'chewing gum', 'cocktail sauce', 'baby food'];
for (const w of NOT_COVERED) put(w, { t: 'other' });
for (const x of CONCEPTS) x.words.forEach(w => put(w, { t: 'ingredient', id: x.id }));
for (const w of ['no added sugar', 'no added sugars', 'no sugar added', 'without added sugar', 'zero added sugar', 'unsweetened']) put(w, { t: 'noAddedSugar' });
const LONGEST = Math.max(...[...lexicon.keys()].map(w => w.split(' ').length));
const SINGLE = [...lexicon.keys()].filter(w => !w.includes(' ') && w.length >= 5);

/** One wrong, missing, extra or swapped letter. */
export function oneAway(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/**
 * Finds the word that names the food. In "chocolate milk" and "peanut butter cookies" it is the last one.
 * Words such as "chocolate" are foods and ingredients: after "with" or "no" they are ingredients.
 */
function pickFood(toks, pageFood, known) {
  const has = (t, k) => t?.v.some(v => v.t === k), id = t => t.v.find(v => v.t === 'food').id;
  const listOp = t => t?.v.some(v => v.t === 'op' && ['with', 'without', 'only'].includes(v.op));
  const free = [], listed = [];
  let mode = false;
  toks.forEach((t, i) => {
    if (listOp(t)) mode = true;
    else if (has(t, 'nutrient') || has(t, 'noAddedSugar') || has(t, 'op')) mode = false;
    else if (has(t, 'food')) (mode ? listed : free).push(i);
  });
  if (!free.length) return pageFood ? -1 : listed.filter(i => !has(toks[i], 'ingredient') && i > 1).at(-1) ?? -1;
  let at = free[0];
  for (let j = at + 1; j < toks.length; j++) {
    const t = toks[j];
    if (has(t, 'op') || has(t, 'nutrient') || has(t, 'noAddedSugar') || has(t, 'other') || t.w === ',' || (FILLER.has(t.w) && t.w !== 'of') || ['vs', 'versus', 'on', 'from'].includes(t.w)) break;
    if (has(t, 'food')) at = j;
  }
  // On the ice cream page, "chocolate" is about the ice cream. "Chocolate with no milk" is still a new question.
  const t = toks[at];
  if (pageFood && id(t) !== pageFood && has(t, 'ingredient') && !listOp(toks[at + 1])) return -1;
  // "Sausage" on the pizza page is about the pizza, because many pizzas say so. A food's full name on its own, such as "yogurt", still switches.
  if (pageFood && id(t) !== pageFood && known.names) {
    const alone = toks.every((x, i) => i === at || FILLER.has(x.w) || x.w === ','), isName = FOOD_BY_ID.get(id(t)).name.toLowerCase() === t.w;
    if (!(isName && (alone || listOp(toks[at + 1]))) && Math.min(...t.w.split(' ').map(w => seen(known.names, w))) >= Math.max(5, known.total / 100)) return -1;
  }
  return at;
}

const forms = w => [w, w.replace(/'s$/, ''), w.replace(/'?s$/, ''), w.replace(/ies$/, 'y'), w.replace(/es$/, ''), `${w}s`, `${w}es`, w.replace(/y$/, 'ies')];
const seen = (counts, w) => Math.max(0, ...forms(w).map(x => counts?.get(x) ?? 0));
/** On the dried fruit page "dried" says nothing new. "Olives" on the pickles and olives page does. */
const ownWord = (food, w) => { if (w === 'sports') return false; const name = FOOD_BY_ID.get(food)?.name.toLowerCase() ?? ''; return name.split(/[^a-z]+/).includes(w) && !name.split(/, | and /).slice(name.includes(' and ') ? 0 : 1).includes(w); };

/** Turns a sentence into visible filters. `vocab(foodId)` optionally returns the words found on that food's labels. */
export function parseQuery(text, { food: pageFood = null, vocab = () => new Set() } = {}) {
  const words = text.toLowerCase().replace(/[’]/g, "'").replace(/(\d)\s*(g|grams?|mg)\b/g, '$1').replace(/[^a-z0-9.%'\- ]+/g, ' , ').replace(/(?<!\d)\.|\.(?!\d)/g, ' ').split(/\s+/).filter(Boolean);
  const q = { food: pageFood, kind: null, filters: [], sorts: [], corrected: [], unused: [], position: null, notice: NOTICE.test(text), allergenReminder: false };

  const toks = [];
  for (let i = 0; i < words.length;) {
    let hit = null;
    for (let n = Math.min(LONGEST, words.length - i); n > 0 && !hit; n--) {
      const w = words.slice(i, i + n).join(' ');
      if (lexicon.has(w)) hit = { w, n, v: lexicon.get(w) };
    }
    if (hit) { toks.push(hit); i += hit.n; } else toks.push({ w: words[i++], v: [] });
  }
  // The food first, because it decides how other words are read.
  let foodAt = pickFood(toks, pageFood, pageFood ? vocab(pageFood) : new Set());
  if (foodAt >= 0) { const f = toks[foodAt].v.find(v => v.t === 'food'); q.food = f.id; q.kind = f.kind ?? null; }
  const known = q.food ? vocab(q.food) : new Set();
  for (const [i, t] of toks.entries()) {
    if (t.v.length || i === foodAt || t.w.length < 5 || FILLER.has(t.w) || known.has(t.w) || seen(known.names, t.w) || seen(known.brands, t.w)) continue;
    const near = SINGLE.filter(w => oneAway(t.w, w));
    if (near.length) { q.corrected.push([t.w, near[0]]); t.w = near[0]; t.v = lexicon.get(near[0]);
      const f = t.v.find(v => v.t === 'food'); if (f && foodAt < 0) { q.food = f.id; q.kind = f.kind ?? null; foodAt = i; } }
  }

  const add = f => { if (!q.filters.some(x => JSON.stringify(x) === JSON.stringify(f))) q.filters.push(f); };
  let mode = null, pending = null, number = [], lastNutrient = null;
  const isLot = /\b(?:a lot|too much|normal|high|a little)\b/.test(text.toLowerCase()) && /^\s*(?:is|are)\b/i.test(text);
  for (const [i, t] of toks.entries()) {
    if (i === foodAt) { continue; }
    if (t.w === ',') continue;
    const has = k => t.v.find(v => v.t === k);
    const nextIs = k => toks[i + 1]?.v.some(v => v.t === k);
    if (has('noAddedSugar')) { add({ type: 'noAddedSugar' }); mode = null; continue; }
    if (/^\d+(?:\.\d+)?$/.test(t.w)) { number.push(Number(t.w)); if (!pending) pending = isLot ? 'position' : null; 
      if (lastNutrient && ['max', 'min'].includes(pending)) { add({ type: pending, nutrient: lastNutrient, value: number[0] }); pending = null; number = []; } continue; }
    if (has('op')) {
      const op = has('op').op;
      if (['with', 'without', 'only'].includes(op)) { mode = op === 'only' && mode === 'without' ? mode : op; if (op !== 'with') pending = null; }
      else { pending = op; if (op !== 'between') number = []; }
      continue;
    }
    const nut = has('nutrient');
    if (nut) {
      const id = nut.id;
      if (isLot && number.length) q.position = { nutrient: id, value: number[0] };
      else if (pending === 'between' && number.length >= 2) { add({ type: 'min', nutrient: id, value: Math.min(...number) }); add({ type: 'max', nutrient: id, value: Math.max(...number) }); }
      else if (['max', 'min'].includes(pending) && number.length) add({ type: pending, nutrient: id, value: number[0] });
      else if (pending === 'low' || pending === 'high') add({ type: pending, nutrient: id });
      else if (pending === 'asc' || pending === 'desc') q.sorts.push({ nutrient: id, dir: pending });
      else if (mode === 'without' && id !== 'count') add({ type: 'max', nutrient: id, value: 0.5, perServing: id === 'sugar' || id === 'fat' });
      // "Protein" on its own ranks by protein. Nobody types "sugar" to find the most, so the rest rank from the least.
      else if (id !== 'count' && !number.length && (!mode || (mode === 'with' && ['protein', 'fiber'].includes(id)))) q.sorts.push({ nutrient: id, dir: ['protein', 'fiber'].includes(id) ? 'desc' : 'asc' });
      else if (id !== 'count') q.unused.push(t.w);
      lastNutrient = ['max', 'min'].includes(pending) && !number.length ? id : null;
      if (!lastNutrient) { pending = null; number = []; }
      if (mode !== 'without' || !nextIs('nutrient')) mode = mode === 'without' ? null : mode;
      continue;
    }
    if (has('food') && !has('ingredient') && !mode && foodAt >= 0 && i > foodAt) continue;
    let concept = has('ingredient') ? CONCEPT_BY_ID.get(has('ingredient').id) : has('food') ? literalConcept(t.w) : null;
    if (!concept) {
      if (FILLER.has(t.w) || t.w === '-') continue;
      const stem = t.w.replace(/s$/, '');
      if (PRIVATE.test(t.w) && !(t.w === 'healthy' && toks[i + 1]?.w === 'choice')) { q.unused.push(t.w); continue; }
      if (!mode && known.names) {
        // A plain keyword: a kind of product ("apricots"), a brand ("sunsweet"), or something on the label.
        if (GENERIC.has(t.w) || ownWord(q.food, t.w)) continue;
        const named = seen(known.names, t.w), branded = seen(known.brands, t.w);
        if (branded && branded * 4 >= named) {
          const last = q.filters.at(-1), phrase = last?.type === 'brand' && last.at === i - 1 ? `${last.word} ${t.w}` : null;
          if (phrase && known.brandList.some(b => b.includes(phrase))) { last.word = phrase; last.at = i; } else add({ type: 'brand', word: t.w, at: i });
        } else if (named) add({ type: 'name', word: t.w });
        else if (known.has(t.w) || known.has(stem)) add({ type: 'with', id: literalConcept(t.w).id });
        else q.unused.push(t.w);
        continue;
      }
      if (!(mode || i < foodAt) || !(known.has(t.w) || known.has(stem))) { q.unused.push(t.w); continue; }
      concept = literalConcept(t.w);
    }
    if (!mode && seen(known.brands, t.w) > seen(known.names, t.w) * 2 && !known.has(t.w)) { add({ type: 'brand', word: t.w, at: i }); continue; }
    // "strawberry yogurt" is about the name; "yogurt with strawberries" is about the label.
    if (!mode && i < foodAt) add({ type: 'name', word: t.w });
    else {
      // "Strawberry" on its own on the yogurt page means either: in the name or on the label.
      const type = mode ?? 'about';
      if (type === 'only') { const o = q.filters.find(f => f.type === 'only'); if (o) o.ids.push(concept.id); else add({ type: 'only', ids: [concept.id] }); }
      else add({ type, id: concept.id });
      if (type === 'without' && concept.allergen) q.allergenReminder = true;
    }
  }
  for (const f of q.filters) delete f.at;
  return q;
}

/** What label values are measured against: drinks use 100 ml. */
export const per = food => FOOD_BY_ID.get(food)?.per ?? '100 g';
const cleanNum = v => String(Math.round(v * 10) / 10);
export function describe(q) {
  const label = id => (id.startsWith('word:') ? id.slice(5) : CONCEPT_BY_ID.get(id).label);
  const f = { with: x => `lists ${label(x.id)}`, about: x => `name or ingredients say ${label(x.id)}`, without: x => `does not list ${label(x.id)}`, only: x => `lists only ${x.ids.map(label).join(' and ')}`, name: x => `name says "${x.word}"`, brand: x => `brand or name says "${x.word}"`, noAddedSugar: () => 'no added sugar',
    low: x => `low ${NUTRIENTS[x.nutrient].label}`, high: x => `high ${NUTRIENTS[x.nutrient].label}`,
    max: x => `under ${cleanNum(x.value)}${NUTRIENTS[x.nutrient].unit && ' ' + NUTRIENTS[x.nutrient].unit} ${NUTRIENTS[x.nutrient].label} per ${x.perServing ? 'serving' : per(q.food)}`,
    min: x => `at least ${cleanNum(x.value)}${NUTRIENTS[x.nutrient].unit && ' ' + NUTRIENTS[x.nutrient].unit} ${NUTRIENTS[x.nutrient].label} per ${per(q.food)}` };
  return [q.food && (q.kind ?? FOOD_BY_ID.get(q.food).name), ...q.filters.map(x => f[x.type](x)),
    ...q.sorts.map(s => `${s.dir === 'desc' ? 'most' : ['kcal', 'count'].includes(s.nutrient) ? 'fewest' : 'least'} ${NUTRIENTS[s.nutrient].label} first`)].filter(Boolean);
}

const bracketsOpen = s => (s.match(/[([{]/g) ?? []).length > (s.match(/[)\]}]/g) ?? []).length;

/** Adds the parsed ingredient list once, when a food's file is loaded. */
export function prepare(products) {
  for (const p of products) { const tree = parseIngredients(p.ingredients); p.count = missingCommas(tree) || bracketsOpen(p.ingredients) ? undefined : countIngredients(tree); p.parts = flatten(tree); }
  return products;
}
export function vocabulary(products, food = null) {
  const v = new Set(); v.total = products.length;
  // How many products carry each word in their name or brand. Forms we don't rank are left out, so a keyword never leads to an empty list.
  v.names = new Map(); v.brands = new Map(); const brands = new Set();
  const count = (map, text) => { const ws = text.toLowerCase().replace(/[’]/g, "'").split(/[^a-z0-9'-]+/).filter(w => w.length > 1); for (const w of new Set(ws.flatMap(w => [w, w.replace(/'s$/, '')]))) map.set(w, (map.get(w) ?? 0) + 1); };
  for (const p of products) if (!p.otherForm || FOOD_BY_ID.get(food)?.flavored) { count(v.names, p.name); count(v.brands, p.brand); brands.add(p.brand.toLowerCase().replace(/[’]/g, "'")); }
  v.brandList = [...brands];
  for (const p of products) for (const x of p.parts) for (const w of x.name.split(/[^a-z]+/)) if (w.length > 2) v.add(w);
  return v;
}
export const quantile = (sorted, at) => { if (!sorted.length) return undefined; const i = (sorted.length - 1) * at, lo = Math.floor(i); return sorted[lo] + (sorted[Math.ceil(i)] - sorted[lo]) * (i - lo); };
export const values = (products, n) => products.map(p => p[n]).filter(v => v !== undefined).sort((a, b) => a - b);

/** DR-11 */
export function noAddedSugar(p, food) {
  // Juice made from concentrate and water is still just juice.
  if (p.addedSugar === undefined && food === 'juice') return !p.parts.some(x => !/juice concentrates?|\bnectar\b/.test(x.name) && CONCEPT_BY_ID.get('added-sugar').match.test(x.name));
  if (p.addedSugar !== undefined) return p.addedSugar === 0;
  return !lists(p, CONCEPT_BY_ID.get('added-sugar'));
}

const conceptOf = id => (id.startsWith('word:') ? literalConcept(id.slice(5)) : CONCEPT_BY_ID.get(id));
/** "Chocolate peanut butter" and "peanut butter with honey" ask for the flavored ones. */
const wantsFlavor = q => { const f = FOOD_BY_ID.get(q.food); return !!f.flavored && q.filters.some(x => (['with', 'about'].includes(x.type) && f.otherForm.test(conceptOf(x.id).label)) || (x.type === 'name' && f.otherForm.test(x.word))); };
/** The products a question is compared against, before its filters. */
export function basePool(q, products, all = wantsFlavor(q)) {
  const food = FOOD_BY_ID.get(q.food);
  if (q.kind) {
    const kind = products.filter(p => food.kinds[q.kind].test(p.name) && (!food.flavored || all || !p.otherForm));
    // Dry and ready-to-eat forms (otherForm 2) are never ranked together: the more common one is shown.
    const main = kind.filter(p => p.otherForm !== 2);
    return main.length * 2 >= kind.length ? main : kind.filter(p => p.otherForm === 2);
  }
  return products.filter(p => !p.otherForm || (food.flavored && all));
}
export function run(q, products) {
  const base = basePool(q, products);
  let pool = base, unclear = 0, missing = 0;
  const need = n => { const before = pool.length; pool = pool.filter(p => p[n] !== undefined); missing += before - pool.length; };
  for (const f of q.filters) {
    if (f.type === 'with') { const c = conceptOf(f.id); pool = pool.filter(p => lists(p, c)); }
    else if (f.type === 'about') { const c = conceptOf(f.id), ms = c.words.map(w => literalConcept(w).match); pool = pool.filter(p => lists(p, c) || ms.some(m => m.test(p.name.toLowerCase()))); }
    else if (f.type === 'without') { const c = conceptOf(f.id); pool = pool.filter(p => !lists(p, c)); }
    else if (f.type === 'only') { const cs = f.ids.map(conceptOf); pool = pool.filter(p => listsOnly(p, cs)); }
    else if (f.type === 'name') { const m = literalConcept(f.word).match; pool = pool.filter(p => m.test(p.name.toLowerCase())); }
    else if (f.type === 'brand') { const m = literalConcept(f.word).match; pool = pool.filter(p => m.test(p.brand.toLowerCase().replace(/[’]/g, "'")) || m.test(p.name.toLowerCase())); }
    else if (f.type === 'noAddedSugar') pool = pool.filter(p => noAddedSugar(p, q.food));
    else {
      need(f.nutrient);
      const v = p => (f.perServing ? (p[f.nutrient] * p.serving) / 100 : p[f.nutrient]);
      if (f.type === 'max') pool = pool.filter(p => v(p) <= f.value);
      if (f.type === 'min') pool = pool.filter(p => v(p) >= f.value);
      const all = values(base, f.nutrient);
      if (f.type === 'low') { const cut = quantile(all, 0.25); pool = pool.filter(p => p[f.nutrient] <= cut); }
      if (f.type === 'high') { const cut = quantile(all, 0.75); pool = pool.filter(p => p[f.nutrient] >= cut); }
    }
  }
  // "No garlic" cannot be confirmed when a label only says "spices".
  const avoid = q.filters.filter(f => f.type === 'without').map(f => conceptOf(f.id));
  if (avoid.some(c => c.vague)) { const clear = pool.filter(p => !avoid.some(c => mayHide(p, c))); unclear = pool.length - clear.length; if (!q.includeUnclear) pool = clear; }
  // With no sort asked for, rank on whatever nutrient the question is about, else on calories.
  const implied = q.filters.filter(f => f.nutrient).map(f => ({ nutrient: f.nutrient, dir: ['low', 'max'].includes(f.type) ? 'asc' : 'desc' }));
  const sorts = q.sorts.length ? q.sorts : implied.length ? implied : [{ nutrient: 'kcal', dir: 'asc' }];
  for (const s of q.sorts) need(s.nutrient);
  const score = new Map(pool.map(p => [p, 0]));
  for (const s of sorts) {                                        // two sorts rank on both, equal weight
    const all = values(pool, s.nutrient), rank = new Map();
    all.forEach((v, i) => { if (!rank.has(v)) rank.set(v, i); });
    const sign = s.dir === 'desc' ? -1 : 1;
    for (const p of pool) score.set(p, score.get(p) + sign * (rank.get(p[s.nutrient]) ?? 0));
  }
  const results = [...pool].sort((a, b) => score.get(a) - score.get(b) || a.kcal - b.kcal || a.id - b.id);
  let suggestion = null;
  if (!results.length && q.filters.length) suggestion = q.filters.map((f, i) => ({ remove: f, count: run({ ...q, filters: q.filters.filter((_, j) => j !== i), sorts: [] }, products).results.length })).sort((a, b) => b.count - a.count)[0];
  const flavored = FOOD_BY_ID.get(q.food).flavored && !wantsFlavor(q) ? basePool(q, products, true).length - base.length : 0;
  return { flavored, total: base.length, results, unclear, missing, typical: quantile(values(base, 'kcal'), 0.5), suggestion };
}
