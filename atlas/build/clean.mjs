// Step 2: apply the data rules (BRD 8.3) and write one file per food plus a build report.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { FOODS, foodFor } from '../lib/foods.mjs';
import { parseIngredients } from '../lib/ingredients.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** DR-10: "PUMPKIN SPICE GRANOLA, PUMPKIN SPICE" -> "Pumpkin Spice Granola" */
export function cleanName(raw) {
  const kept = [];
  for (const part of raw.split(',').map(s => s.trim()).filter(Boolean)) {
    const before = new Set(norm(kept.join(' ')).split(' '));
    if (!norm(part).split(' ').every(w => before.has(w))) kept.push(part);
  }
  const name = (kept.join(', ') || raw).replace(/\s+/g, ' ');
  return name === name.toUpperCase() ? titleCase(name) : name;
}
export const titleCase = s => s.toLowerCase().replace(/(^|[\s(\-/&"])([a-z])/g, (_, a, b) => a + b.toUpperCase()).replace(/\b(And|With|Of|The|In|For|On)\b/g, (w, _x, at) => (at ? w.toLowerCase() : w));

/** DR-7: returns why a product cannot be trusted, or null. */
export function rejectReason(p, food) {
  const { protein, fat, carbs, kcal, fiber = 0, sugarAlcohol = 0 } = p;
  if ([protein, fat, carbs].some(v => v === undefined)) return 'missing protein, fat or carbs';
  if (food.weighed && /^ml/i.test(p.unit)) return 'measured by volume, not weight';
  const mass = protein + fat + carbs;
  if (mass > 105) return 'adds up to more than 105 g';
  if (mass < food.minMass && !(food.tiny && p.serving <= 5)) return 'adds up to too little for a dry food';
  if (food.minFat && fat < food.minFat) return 'too little fat to be an oil';
  if (food.maxSodium && p.sodium > food.maxSodium) return 'sodium too high to be real';
  if (food.maxMass && mass > food.maxMass) return 'too dry for this food';
  const high = 4 * protein + 4 * carbs + 9 * fat;
  // Labels round to 5 calories, which is a big share of a 5 g serving of mustard or spice.
  const slack = food.tiny ? Math.max(20, 500 / p.serving) : 20;
  const low = high - 4 * Math.min(carbs, fiber + sugarAlcohol);   // fiber and sugar alcohols give fewer calories
  if ((kcal > high * 1.25 && kcal - high > slack) || (kcal < low * 0.75 && low - kcal > slack)) return 'calories do not match protein, fat and carbs';
  if (p.sugar > carbs + 1 || p.addedSugar > (p.sugar ?? carbs) + 1 || fiber > carbs + 1) return 'sugar or fiber higher than allowed by its total';
  return null;
}

/** DR-6: kept, but not ranked with the food's main form. */
function isOtherForm(food, p, name) {
  const mass = p.protein + p.fat + p.carbs, [lo, hi] = food.mainMass ?? [0, Infinity];
  if (food.otherCategory?.test(p.category) || mass < lo || mass > hi) return 2;   // another form altogether, such as a dry mix
  return !!food.otherForm?.test(name);
}

function main() {
  const rows = readFileSync(path.join(root, '.cache/products.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  const extract = JSON.parse(readFileSync(path.join(root, '.cache/extract.json'), 'utf8'));

  const newest = new Map();                                       // DR-5
  for (const p of rows) {
    const key = `${norm(p.owner)}|${norm(p.ingredients)}|${p.kcal}`;
    const old = newest.get(key);
    if (!old || p.date > old.date) newest.set(key, p);
  }
  const byFood = new Map(FOODS.map(f => [f.id, []]));
  for (const p of newest.values()) { const f = foodFor(p); if (f) byFood.get(f.id).push(p); }

  mkdirSync(path.join(root, 'data'), { recursive: true });
  const report = { source: extract, afterDuplicates: newest.size, foods: {} }, excluded = [];
  for (const food of FOODS) {
    const all = byFood.get(food.id), reasons = {}, groups = new Map();
    for (const p of all) {
      const why = rejectReason(p, food) ?? (parseIngredients(p.ingredients).length ? null : 'ingredients missing, only an allergen warning');
      if (why) { reasons[why] = (reasons[why] ?? 0) + 1; excluded.push([food.id, p.id, p.brand, p.name, p.kcal, why]); continue; }
      const name = cleanName(p.name), key = `${norm(p.brand)}|${norm(name)}`;
      const g = groups.get(key);
      if (!g) groups.set(key, { p, name, n: 1 }); else { g.n++; if (p.date > g.p.date) g.p = p; }
    }
    const items = [...groups.values()].map(({ p, name, n }) => {
      const unit = { g: 'g', GRM: 'g', GM: 'g', ml: 'ml', MLT: 'ml' }[p.unit] ?? (food.per === '100 ml' ? 'ml' : 'g');   // DR-4
      return { id: p.id, name, brand: p.brand === p.brand.toUpperCase() ? titleCase(p.brand) : p.brand, date: p.date, serving: p.serving, unit, household: p.household || undefined, pack: p.pack || undefined,
        kcal: p.kcal, protein: p.protein, fat: p.fat, carbs: p.carbs, sugar: p.sugar, addedSugar: p.addedSugar, fiber: p.fiber, sodium: p.sodium, satFat: p.satFat,
        ingredients: p.ingredients, versions: n > 1 ? n : undefined, otherForm: isOtherForm(food, p, name) || undefined };
    }).sort((a, b) => a.id - b.id);
    const json = JSON.stringify({ food: food.id, products: items });
    writeFileSync(path.join(root, `data/${food.id}.json`), json);
    report.foods[food.id] = { found: all.length, excluded: reasons, products: items.length, mainForm: items.filter(x => !x.otherForm).length, compressedKB: Math.round(gzipSync(json).length / 1024) };
  }
  writeFileSync(path.join(root, 'reports/build-report.json'), JSON.stringify(report, null, 2));
  writeFileSync(path.join(root, 'reports/excluded.csv'), 'food,usda_id,brand,name,calories,reason\n' + excluded.map(r => r.map(v => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n'));
  console.table(Object.fromEntries(Object.entries(report.foods).map(([k, v]) => [k, { found: v.found, excluded: Object.values(v.excluded).reduce((a, b) => a + b, 0), products: v.products, mainForm: v.mainForm, KB: v.compressedKB }])));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
