// The site's drawings. Every shape stands for one real product, so counts must be exact.
const MAIN = '#A3341F', GOLD = '#E0B46C', PALE = '#E0CFBA', TINT = '#E9C3B7', WHITE = '#fff';
const box = (x, y, w, h, fill, r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;

/** One jar per product, the `picked` ones dark and first. One path per color keeps the page small. */
export function jars(total, picked, cols = Math.max(1, Math.ceil(1.25 * Math.sqrt(total)))) {
  const draw = (from, to) => { let d = ''; for (let i = from; i < to; i++) d += `M${(i % cols) * 21 + 4} ${Math.floor(i / cols) * 21 + 2}h12v3.5h-12zm-2 5h16v12.5h-16z`; return d; };
  return `<svg class="jars" viewBox="0 0 ${cols * 21} ${Math.ceil(total / cols) * 21}" role="img" aria-label="${total} jars, ${picked} of them red"><path d="${draw(0, picked)}" fill="${MAIN}"/><path d="${draw(picked, total)}" fill="${PALE}"/></svg>`;
}
/** One cereal box per product: `empty` of them are outlines. */
export function boxes(total, empty, cols = 10) {
  let s = '';
  for (let i = 0; i < total; i++) { const full = i < total - empty; s += `<rect x="${(i % cols) * 28 + 3}" y="${Math.floor(i / cols) * 32 + 2}" width="19" height="25" rx="2" fill="${full ? GOLD : 'none'}" stroke="${full ? GOLD : '#DE9C8C'}" stroke-width="1.3"/>`; }
  return `<svg viewBox="0 0 ${cols * 28} ${Math.ceil(total / cols) * 32}" role="img" aria-label="${total} cereal boxes, ${empty} of them empty outlines">${s}</svg>`;
}
const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`, path = (d, fill, line) => `<path d="${d}" fill="${fill}"${line ? ` stroke="${line}"` : ''}/>`;
const can = (body, label, top = 36) => box(26, top, 48, 100 - top, body, 4) + box(24, top - 4, 52, 6, PALE) + box(24, 96, 52, 4, PALE, 1) + box(26, top + 16, 48, 28, label, 0);
const drink = (body, label) => box(32, 14, 36, 86, body, 6) + box(36, 8, 28, 7, PALE) + box(32, 40, 36, 32, label, 0);
const bottle = (body, cap, label) => box(43, 6, 14, 10, cap) + path('M44 18h12v18l12 14v50H32V50l12-14z', body) + box(32, 62, 36, 24, label, 0);
const jar = (body, lid, label) => box(28, 30, 44, 11, lid) + box(24, 43, 52, 57, body, 7) + box(24, 58, 52, 25, label, 0);
const carton = (body, top) => path('M28 34l12-18h20l12 18z', top) + box(38, 8, 24, 9, top) + box(28, 34, 44, 66, body, 1);
const bag = (body, label) => path('M22 24h56l-4 38 4 38H22l4-38z', body) + box(22, 20, 56, 7, GOLD) + box(35, 48, 30, 28, label);
const tray = (rim, food) => path('M8 70h84l-8 30H16z', rim) + food;
const tub = (body, lid) => path('M22 50h56l-6 50H28z', body, '#E9C3B7') + box(18, 42, 64, 9, lid);
export const PACKAGE = {
  waffles: box(20, 28, 60, 72, TINT) + box(30, 48, 40, 40, GOLD, 6) + [40, 50, 60].map(x => box(x - 1, 48, 2, 40, WHITE, 0)).join('') + [58, 68, 78].map(y => box(30, y - 1, 40, 2, WHITE, 0)).join('') + box(20, 28, 60, 11, MAIN),
  'breakfast-sandwiches': path('M18 66q0-26 32-26t32 26z', GOLD) + box(14, 68, 72, 7, WHITE) + box(18, 76, 64, 9, MAIN, 4) + box(18, 86, 64, 14, GOLD, 6),
  jam: jar(MAIN, GOLD, WHITE) + circle(50, 70, 8, TINT),
  syrup: box(42, 10, 16, 11, MAIN) + path('M42 22h16l3 16q15 8 15 26v36H24V64q0-18 15-26z', GOLD) + box(30, 62, 40, 24, WHITE),
  cookies: circle(38, 70, 30, GOLD) + circle(66, 78, 22, PALE) + [[28, 60], [44, 58], [36, 78], [50, 74], [66, 72], [74, 84]].map(([x, y]) => circle(x, y, 4, MAIN)).join(''),
  cakes: path('M16 58l62-18v18z', PALE) + box(16, 58, 62, 12, GOLD, 0) + box(16, 70, 62, 8, WHITE, 0) + box(16, 78, 62, 14, GOLD, 0) + box(8, 93, 84, 7, MAIN) + circle(62, 40, 6, MAIN),
  'baking-mixes': box(24, 14, 52, 86, GOLD) + box(24, 14, 52, 14, MAIN) + path('M34 66h32l-5 20H39z', WHITE) + box(32, 60, 36, 6, MAIN),
  'dried-fruit': bag(TINT, WHITE) + circle(44, 60, 6, MAIN) + circle(56, 58, 6, GOLD) + circle(50, 68, 6, MAIN),
  nuts: path('M22 46h56l-7 54H29z', WHITE, '#E9C3B7') + path('M33 46h9l2 54h-7zM58 46h9l-4 54h-7z', MAIN) + [[32, 40], [46, 36], [60, 38], [70, 42], [40, 28], [54, 25]].map(([x, y]) => circle(x, y, 9, GOLD)).join(''),
  chocolate: box(24, 16, 52, 84, MAIN, 3) + [0, 1].flatMap(x => [0, 1, 2].map(y => box(31 + x * 20, 22 + y * 14, 18, 11, '#C4563F', 1))).join('') + box(24, 66, 52, 34, GOLD, 0),
  candy: path('M6 58l18 10v8L6 88zM94 58L76 68v8l18 12z', PALE) + circle(50, 72, 28, MAIN) + path('M34 50q26 20 10 49M56 45q22 24 6 53', 'none', '#E0B46C'),
  'ice-cream': path('M30 58h40L50 100z', GOLD) + circle(38, 46, 16, PALE) + circle(62, 46, 16, TINT) + circle(50, 28, 17, MAIN),
  pudding: tub(WHITE, MAIN) + box(36, 64, 28, 18, GOLD),
  cheese: path('M8 66L84 40l8 26z', PALE) + box(8, 66, 84, 34, GOLD, 0) + circle(30, 82, 7, WHITE) + circle(58, 76, 5, WHITE) + circle(74, 88, 6, WHITE),
  'plant-milk': carton(WHITE, GOLD) + box(28, 34, 44, 66, 'none') + path('M50 80q-16-14 0-32 16 18 0 32z', MAIN),
  milk: carton(TINT, MAIN) + box(28, 56, 44, 24, WHITE, 0),
  cream: path('M34 34h32l10 24v42H24V58z', WHITE, '#E9C3B7') + box(38, 20, 24, 14, MAIN) + box(24, 66, 52, 18, GOLD, 0),
  'iced-tea': bottle(GOLD, MAIN, WHITE),
  'energy-drinks': drink(MAIN, MAIN) + path('M54 32L40 60h9l-4 22 16-30h-9z', GOLD),
  juice: box(28, 34, 44, 66, GOLD, 3) + path('M56 34V16h14', 'none', '#A3341F') + circle(50, 68, 14, WHITE) + circle(50, 68, 9, MAIN),
  soda: drink(TINT, MAIN) + circle(50, 56, 9, WHITE),
  'drink-mixes': path('M22 58h48v32q0 10-10 10H32q-10 0-10-10z', MAIN) + '<circle cx="74" cy="74" r="10" fill="none" stroke="#A3341F" stroke-width="5"/>' + box(20, 53, 52, 7, GOLD) + circle(38, 46, 7, PALE) + circle(54, 46, 7, PALE),
  pasta: box(24, 10, 52, 90, MAIN, 3) + box(33, 34, 34, 46, WHITE) + [38, 44, 50, 56, 61].map(x => box(x, 38, 2, 38, GOLD, 0)).join(''),
  rice: bag(WHITE, TINT) + '<path d="M22 24h56l-4 38 4 38H22l4-38z" fill="none" stroke="#E9C3B7"/>',
  beans: can(MAIN, WHITE) + circle(42, 66, 5, GOLD) + circle(54, 62, 5, GOLD) + circle(56, 71, 5, GOLD),
  soup: path('M10 58h80q-4 34-26 40H36Q14 92 10 58z', MAIN) + box(8, 53, 84, 7, GOLD) + path('M38 44q-6-8 0-16M52 44q-6-8 0-16M66 44q-6-8 0-16', 'none', '#E0CFBA'),
  'canned-vegetables': can(GOLD, MAIN),
  'canned-fruit': can(TINT, WHITE, 48) + circle(50, 77, 9, GOLD),
  'canned-seafood': '<ellipse cx="50" cy="82" rx="42" ry="17" fill="#A3341F"/><ellipse cx="50" cy="76" rx="42" ry="17" fill="#E9C3B7"/>' + path('M28 76q18-14 36 0l9-7v14l-9-7q-18 14-36 0z', MAIN),
  condiments: path('M46 8h8l4 20H42z', MAIN) + box(30, 30, 40, 70, MAIN, 9) + box(30, 52, 40, 28, GOLD, 0),
  dips: path('M12 66h76q-4 34-26 34H38q-22 0-26-34z', TINT) + '<ellipse cx="50" cy="66" rx="38" ry="8" fill="#A3341F"/>' + path('M54 64l12-34 16 28z', GOLD),
  pickles: jar(TINT, MAIN, TINT) + [32, 46, 60].map(x => box(x - 2, 52, 11, 42, GOLD, 5)).join(''),
  'cooking-sauces': bottle(MAIN, GOLD, GOLD),
  seasonings: box(34, 26, 32, 16, GOLD, 4) + box(30, 43, 40, 57, WHITE, 3) + box(30, 58, 40, 30, MAIN, 0) + circle(43, 33, 2, MAIN) + circle(50, 33, 2, MAIN) + circle(57, 33, 2, MAIN),
  oils: box(44, 4, 12, 9, MAIN) + path('M45 14h10v24l15 12v50H30V50l15-12z', GOLD) + path('M50 84q-10-10 0-22 10 12 0 22z', WHITE),
  pizza: path('M12 44q38-18 76 0L50 100z', GOLD) + path('M20 50q30-13 60 0L50 93z', WHITE) + circle(40, 56, 6, MAIN) + circle(58, 58, 6, MAIN) + circle(50, 74, 6, MAIN),
  'frozen-appetizers': tray(TINT, [16, 38, 60].map(x => box(x, 50, 22, 24, GOLD, 9)).join('')) + box(12, 76, 76, 8, MAIN),
  'frozen-dinners': box(8, 48, 84, 52, MAIN, 7) + box(15, 55, 38, 38, WHITE, 5) + box(58, 55, 27, 17, GOLD, 4) + box(58, 76, 27, 17, TINT, 4),
  'frozen-vegetables': bag(MAIN, WHITE) + circle(45, 58, 6, GOLD) + circle(55, 58, 6, GOLD) + box(47, 60, 6, 12, GOLD),
  'frozen-seafood': path('M10 74q30-34 62 0l18-16v32L72 74q-32 34-62 0z', MAIN) + circle(26, 71, 3, WHITE) + path('M40 60q8 14 0 28', 'none', '#E0B46C'),
  'deli-meat': '<ellipse cx="50" cy="84" rx="42" ry="16" fill="#E0CFBA"/><ellipse cx="46" cy="74" rx="34" ry="14" fill="#E0B46C"/><ellipse cx="54" cy="64" rx="32" ry="13" fill="#A3341F"/><ellipse cx="54" cy="64" rx="24" ry="8" fill="#E9C3B7"/>',
  sausages: box(10, 80, 80, 18, MAIN, 9) + box(16, 60, 68, 18, GOLD, 9) + box(24, 40, 52, 18, MAIN, 9),
  granola: box(24, 20, 52, 80, MAIN, 5) + box(24, 20, 52, 8, GOLD, 3) + box(34, 46, 32, 28, WHITE),
  cereal: box(22, 8, 56, 92, TINT) + box(22, 8, 56, 24, MAIN) + '<circle cx="50" cy="66" r="17" fill="#fff"/>',
  bars: box(10, 72, 80, 28, MAIN, 3) + box(10, 72, 8, 28, GOLD) + box(82, 72, 8, 28, GOLD) + box(28, 80, 44, 12, WHITE),
  yogurt: '<path d="M24 48h52l-7 52H31z" fill="#fff" stroke="#E9C3B7"/>' + box(20, 42, 60, 8, MAIN) + box(36, 64, 28, 16, TINT),
  bread: '<path d="M10 100V62q0-20 20-20h40q20 0 20 20v38z" fill="#E0B46C"/>' + box(32, 58, 36, 26, WHITE),
  chips: '<path d="M20 12h60l-5 44 5 44H20l5-44z" fill="#A3341F"/><circle cx="50" cy="56" r="17" fill="#E0B46C"/>',
  crackers: box(12, 50, 76, 50, TINT) + box(12, 50, 76, 14, GOLD) + box(26, 73, 48, 16, WHITE),
  'pasta-sauce': box(32, 16, 36, 12, GOLD) + box(24, 30, 52, 70, MAIN, 9) + box(24, 50, 52, 30, WHITE, 0),
  'nut-butter': box(24, 42, 52, 11, MAIN) + box(20, 55, 60, 45, GOLD, 7) + box(20, 67, 60, 20, WHITE, 0),
  dressing: box(42, 6, 16, 12, GOLD) + '<path d="M43 20h14v14l13 16v50H30V50l13-16z" fill="#E9C3B7"/>' + box(30, 60, 40, 26, WHITE, 0),
};

const quant = (v, q) => v[Math.min(v.length - 1, Math.floor(q * v.length))];
/** Groups values into even steps. The last step holds everything above it. */
export function bins(items) {
  const v = items.map(i => i.v).sort((a, b) => a - b), top = quant(v, .985) || v.at(-1) || 1;
  const step = [.1, .2, .5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 2000, 5000].find(s => top / s <= 24) ?? 10000, n = Math.max(6, Math.floor(top / step) + 1);
  const out = Array.from({ length: n }, () => ({ on: 0, off: 0 }));
  for (const i of items) out[Math.min(n - 1, Math.floor(i.v / step + 1e-9))][i.on ? 'on' : 'off']++;
  return { step, n, out, over: v.at(-1) >= n * step, max: n * step };
}
/** One square per product. `items` is [{ v, on }]; `fmt` turns a value into text. */
export function histogram(items, { width, typical, mark, fmt, label }) {
  const b = bins(items), top = mark === undefined ? 30 : 52, plot = width < 500 ? 150 : 190, bottom = top + plot, colW = width / b.n, tall = Math.max(...b.out.map(x => x.on + x.off));
  let p = Math.min(12, colW - 2); while (p > 1 && Math.ceil(tall / Math.floor((colW - 2) / p)) * p > plot) p -= .1;
  const cols = Math.floor((colW - 2) / p), s = (p * .84).toFixed(2), path = { on: '', off: '' };
  b.out.forEach((x, i) => { for (let k = 0; k < x.on + x.off; k++) path[k < x.on ? 'on' : 'off'] += `M${(i * colW + 1 + (k % cols) * p).toFixed(1)} ${(bottom - 3 - (Math.floor(k / cols) + 1) * p).toFixed(1)}h${s}v${s}h-${s}z`; });
  const X = v => Math.min(width - 1, (v / b.max) * width), every = Math.max(1, Math.ceil(b.n / (width < 500 ? 4 : 6)));
  let axis = '';
  for (let i = 0; i < b.n; i += every) if (X(i * b.step) < width - 40 && X(i * b.step) + fmt(i * b.step).length * 3.8 + 8 < width - (b.over ? 34 : 0)) axis += `<text x="${X(i * b.step).toFixed(1)}" y="${bottom + 20}" text-anchor="${i ? 'middle' : 'start'}">${fmt(i * b.step)}</text>`;
  if (b.over) axis += `<text x="${width}" y="${bottom + 20}" text-anchor="end">more</text>`;
  const line = (v, y, text, cls) => { const x = X(v), right = x < 170; return `<g class="${cls}"><line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${y - 10}" y2="${bottom}"/><text x="${(x + (right ? 8 : -8)).toFixed(1)}" y="${y}" text-anchor="${right ? 'start' : 'end'}">${text}</text></g>`; };
  return `<svg width="${width}" height="${bottom + 28}" viewBox="0 0 ${width} ${bottom + 28}" role="img" aria-label="${label}"><path d="${path.off}" fill="${PALE}"/><path d="${path.on}" fill="${MAIN}"/><line class="base" x1="0" x2="${width}" y1="${bottom}" y2="${bottom}"/>${axis}${line(typical, 14, `Typical: ${fmt(typical)}`, 'typ')}${mark === undefined ? '' : line(mark, 38, `Yours: ${fmt(mark)}`, 'you')}</svg>`;
}
