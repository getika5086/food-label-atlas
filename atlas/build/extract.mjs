// Step 1: stream the USDA zip and keep only recent US labels, with only the fields we use.
// Usage: node build/extract.mjs [path-to-zip]
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { createWriteStream, mkdirSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const parent = path.resolve(root, '..');
const zip = process.argv[2] ?? readdirSync(parent).filter(f => /branded_food_json.*\.zip$/.test(f)).sort().map(f => path.join(parent, f)).at(-1);
if (!zip) throw new Error('No USDA branded food zip found. Pass its path as the first argument.');

const MIN_YEAR = 2023;                               // DR-1
const MARKETS = new Set(['United States', 'US']);    // DR-1: USDA uses both
const NUTRIENTS = { 1003: 'protein', 1004: 'fat', 1005: 'carbs', 1008: 'kcal', 2000: 'sugar', 1063: 'sugar', 1235: 'addedSugar', 1079: 'fiber', 1093: 'sodium', 1258: 'satFat', 1086: 'sugarAlcohol' };

mkdirSync(path.join(root, '.cache'), { recursive: true });
const outFile = path.join(root, '.cache/products.jsonl');
const out = createWriteStream(outFile + '.tmp');
const count = { records: 0, oldLabel: 0, otherMarket: 0, discontinued: 0, missingRequired: 0, kept: 0, unreadable: 0 };

const unzip = spawn('unzip', ['-p', zip], { stdio: ['ignore', 'pipe', 'inherit'] });
const exited = new Promise((ok, fail) => unzip.on('close', c => (c === 0 ? ok() : fail(new Error(`unzip exited with ${c}`)))));
for await (let line of createInterface({ input: unzip.stdout, crlfDelay: Infinity })) {
  if (!line.startsWith('{"foodClass"')) continue;
  count.records++;
  // Cheap date check first: most records are old, and parsing them all is slow.
  const year = Number(line.match(/"availableDate":"\d+\/\d+\/(\d{4})"/)?.[1] ?? 0);
  if (year < MIN_YEAR) { count.oldLabel++; continue; }
  line = line.replace(/,\s*$/, '');
  let d;
  try { d = JSON.parse(line); } catch {
    try { d = JSON.parse(line.replace(/\]\}\s*$/, '')); } catch { count.unreadable++; continue; }
  }
  if (!MARKETS.has(d.marketCountry)) { count.otherMarket++; continue; }
  if (d.discontinuedDate) { count.discontinued++; continue; }
  const n = {};
  for (const x of d.foodNutrients ?? []) {
    const key = NUTRIENTS[x.nutrient?.id];
    if (key && typeof x.amount === 'number') n[key] = x.amount;
  }
  if (!d.description || !d.ingredients?.trim() || n.kcal === undefined || !d.servingSize) { count.missingRequired++; continue; } // DR-2
  const [m, day, y] = d.availableDate.split('/');
  out.write(JSON.stringify({
    id: d.fdcId, name: d.description, brand: d.brandName || d.brandOwner || '', owner: d.brandOwner || '',
    category: d.brandedFoodCategory || '', date: `${y}-${m.padStart(2, '0')}-${day.padStart(2, '0')}`,
    serving: d.servingSize, unit: d.servingSizeUnit || '', household: d.householdServingFullText || '',
    pack: d.packageWeight || '', ingredients: d.ingredients, ...n,
  }) + '\n');
  count.kept++;
}
await exited;
await new Promise(r => out.end(r));
if (count.unreadable > 0) throw new Error(`${count.unreadable} records could not be read`);
renameSync(outFile + '.tmp', outFile);
writeFileSync(path.join(root, '.cache/extract.json'), JSON.stringify({ source: path.basename(zip), ...count }, null, 2));
console.log(count);
