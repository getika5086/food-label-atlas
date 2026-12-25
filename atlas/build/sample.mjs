// Prints random products per food for a person to check (EM-14). Usage: node build/sample.mjs [seed] [food ...]
import { FOODS } from '../lib/foods.mjs';
import { load } from './load.mjs';
let s = Number(process.argv[2] ?? 1); const only = process.argv.slice(3);
const rnd = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
for (const f of FOODS) {
  const ps = load(f.id).filter(p => !p.otherForm), pick = new Set();
  while (pick.size < 20) pick.add(ps[Math.floor(rnd() * ps.length)]);
  if (only.length && !only.includes(f.id)) continue;
  console.log(`## ${f.id}`);
  for (const p of pick) console.log(`${p.id} ${p.name.slice(0, 75)} | ${p.brand.slice(0, 22)} | ${p.kcal} | ${p.ingredients.slice(0, 48)}`);
}
