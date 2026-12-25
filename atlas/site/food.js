import { wireAsk, track, trackWords } from '/common.js';
import { tokens, sortTokens } from '/lib/usage.mjs';
import { parseQuery, prepare, vocabulary, describe, run, basePool, values, quantile, NUTRIENTS } from '/lib/search.mjs';
import { QUICK } from '/lib/quick.mjs';
import { CONCEPT_BY_ID, literalConcept, mayHide } from '/lib/ingredients.mjs';
import { FOOD_BY_ID } from '/lib/foods.mjs';
import { toParams, fromParams } from '/lib/url.mjs';
import { esc, int, amount, month, plural, brandName, ALLERGY, DISCLAIMER } from '/lib/text.mjs';
import { bins, histogram } from '/lib/draw.mjs';

const id = document.body.dataset.food, food = FOOD_BY_ID.get(id), $ = s => document.getElementById(s);
let products = null, words = new Set(), q = fromParams(location.search, id), per = '100', shown = 10, extra = { unused: [], corrected: [], notice: false };
const many = () => (q.kind ? plural(q.kind) : food.many);
const conceptOf = x => (x.startsWith('word:') ? literalConcept(x.slice(5)) : CONCEPT_BY_ID.get(x));
const val = (p, n) => (p[n] === undefined ? undefined : per === '100' || n === 'count' ? p[n] : (p[n] * p.serving) / 100);
const cap = s => s[0].toUpperCase() + s.slice(1);
const base = () => basePool(q, products);
/** The one nutrient this question is about: it drives the chart and the bars. */
const metric = () => q.position?.nutrient ?? q.sorts[0]?.nutrient ?? q.filters.find(f => f.nutrient)?.nutrient ?? document.body.dataset.metric;
const unit = food.per ?? '100 g', per100 = n => (n === 'count' ? '' : ` per ${unit}`);
let scale = { max: 1, typical: 0 }, rated = null;

function readAsked() {
  try { const a = JSON.parse(sessionStorage.getItem('asked') ?? 'null'); sessionStorage.removeItem('asked'); extra = a?.food === id ? a : { unused: [], corrected: [], notice: false }; } catch { /* storage blocked: the page still works */ }
  if (extra.text) $('q').value = extra.text;
}
function go(next, tap) {
  const had = [...tokens(q, words), ...sortTokens(q)], has = [...tokens(next, words), ...sortTokens(next)], count = run(next, products).results.length, before = run(q, products).results.length;
  if (tap) track('filter_tap', { item: has.find(x => !had.includes(x)) ?? '', before, count });
  else for (const item of [...had.filter(x => !has.includes(x)).map(x => `drop:${x}`), ...has.filter(x => !had.includes(x)).map(x => `add:${x}`)]) track('filter_change', { item, before, count });
  q = next; shown = 10; history.replaceState(null, '', location.pathname + toParams(q)); q.allergenReminder = q.filters.some(f => f.type === 'without' && conceptOf(f.id).allergen); render(); }
const without = i => ({ ...q, filters: q.filters.filter((_, j) => j !== i) });

function ranges() {
  const all = base();
  for (const el of document.querySelectorAll('.range')) {
    const n = el.dataset.n, v = all.map(p => val(p, n)).filter(x => x !== undefined).sort((a, b) => a - b), [lo, mid, hi] = [.1, .5, .9].map(x => quantile(v, x)), max = Math.max(hi * 1.25, 1), at = x => `${Math.min(100, (x / max) * 100)}%`;
    const you = q.position?.nutrient === n ? q.position.value : null, close = (hi - lo) / max < .16;
    el.querySelector('.t').innerHTML = `<i class="fill" style="left:${at(lo)};right:calc(100% - ${at(hi)})"></i><i class="mid" style="left:${at(mid)}"></i><span class="lab m" style="left:clamp(24px,${at(mid)},calc(100% - 24px))">${amount(mid, n)}</span>${close ? `<span class="lab" style="left:clamp(60px,${at(mid)},calc(100% - 60px))">${amount(lo, n)} to ${amount(hi, n)}</span>` : `<span class="lab" style="left:max(24px,${at(lo)})">${amount(lo, n)}</span><span class="lab" style="left:${at(hi)}">${amount(hi, n)}</span>`}${you === null || per !== '100' ? '' : `<i class="you" style="left:${at(you)}"></i>`}`;
  }
  $('per-note').textContent = per === '100' ? `Per ${unit}, so different package sizes compare fairly.` : `Per serving, using the serving size on each label. Rankings still use ${unit}.`;
}
function answerText(r) {
  const n = r.results.length, kind = many(), f = q.filters[0];
  if (q.position && !q.filters.length) {
    const v = values(base(), q.position.nutrient), below = Math.round(100 * v.filter(x => x < q.position.value).length / v.length);
    return `${amount(q.position.value, q.position.nutrient)} of ${NUTRIENTS[q.position.nutrient].label} per ${unit} is more than ${below}% of ${kind}`;
  }
  if (!f) return q.sorts.length ? `${int(r.total)} ${kind}, ${describe(q).slice(-q.sorts.length).join(', then ')}` : `${int(r.total)} ${kind}`;
  if (!n) return 'Nothing on our list matches all of these';
  const name = x => conceptOf(x).label, one = n === 1;
  const says = q.filters.length > 1 ? null : { low: () => `${one ? 'is' : 'are'} low in ${NUTRIENTS[f.nutrient].label}`, high: () => `${one ? 'is' : 'are'} high in ${NUTRIENTS[f.nutrient].label}`, with: () => `${one ? 'lists' : 'list'} ${name(f.id)}`, without: () => `${one ? "doesn't" : "don't"} list ${name(f.id)}${q.includeUnclear ? ' by name' : ''}`, only: () => `${one ? 'lists' : 'list'} only ${f.ids.map(name).join(' and ')}`, noAddedSugar: () => `${one ? 'has' : 'have'} no added sugar` }[f.type]?.();
  return `${int(n)} of ${int(r.total)} ${kind} ${says ?? (one ? 'matches' : 'match')}`;
}
function chart(r) {
  const n = metric(), all = base().filter(p => p[n] !== undefined), hit = new Set(r.results), el = $('chart');
  if (!all.length) { el.innerHTML = ''; return; }
  const typical = quantile(values(all, n), .5), items = all.map(p => ({ v: p[n], on: hit.has(p) })), on = items.filter(i => i.on).length;
  scale = { max: bins(items).max, typical };
  $('chart-note').textContent = `${cap(NUTRIENTS[n].label)}${per100(n)}. Each square is one product.${on < items.length && on ? ' The red ones match.' : ''}${food.tiny ? ' Servings are small here and labels round them, often to zero, so treat these as rough.' : ''}`;
  el.innerHTML = histogram(items, { width: Math.max(280, el.clientWidth), typical, mark: q.position?.value, fmt: v => amount(v, n), label: `${int(items.length)} products by ${NUTRIENTS[n].label}${per100(n)}. Typical is ${amount(typical, n)}. ${int(on)} match.` });
}
function columns() {
  const n = metric(), rest = ['kcal', ...q.sorts.map(s => s.nutrient), ...q.filters.map(f => f.nutrient).filter(Boolean), ...(food.shows ?? ['protein', 'sugar'])];
  return [n, ...[...new Set(rest)].filter(x => x !== n).sort((a, b) => (b === 'kcal') - (a === 'kcal')).slice(0, 2)];
}
function row(p) {
  const [n, a, b] = columns(), v = p[n], pct = x => Math.min(100, Math.max(0, (x / scale.max) * 100)).toFixed(1);
  const unclear = q.includeUnclear && q.filters.some(f => f.type === 'without' && mayHide(p, conceptOf(f.id)));
  const cell = x => `<span class="cell"><span class="cl">${cap(NUTRIENTS[x].label)} </span>${amount(p[x], x)}</span>`;
  return `<li><details data-id="${p.id}"><summary><span class="who"><span class="bn">${esc(brandName(p.brand))}</span><span class="nm">${esc(p.name)}</span><span class="br">Label ${month(p.date)}${p.versions ? ` · ${p.versions} versions` : ''}${unclear ? ' · <strong>Could contain it</strong>' : ''}</span></span><span class="meter num"><b><span class="sr ml">${cap(NUTRIENTS[n].label)} </span>${amount(v, n)}</b>${v === undefined ? '' : `<span class="tr"><i style="width:${pct(v)}%"></i><u style="left:${pct(scale.typical)}%"></u></span>`}</span>${cell(a)}${cell(b)}</summary><div class="more"></div></details></li>`;
}
function detail(p) {
  const marks = q.filters.flatMap(f => (['with', 'about'].includes(f.type) ? [f.id] : f.type === 'only' ? f.ids : [])).map(x => conceptOf(x).match.source);
  let text = '', at = 0; const raw = p.ingredients.replace(/^ingredients?:\s*/i, '');
  if (marks.length) for (const m of raw.toLowerCase().matchAll(new RegExp(marks.join('|'), 'g'))) { if (!m[0]) continue; text += esc(raw.slice(at, m.index)) + `<mark>${esc(raw.slice(m.index, m.index + m[0].length))}</mark>`; at = m.index + m[0].length; }
  text += esc(raw.slice(at));
  const sugar = values(base(), 'sugar');
  const share = Math.round(100 * sugar.filter(x => x < p.sugar).length / sugar.length), where = p.sugar === undefined || (food.shows && !food.shows.includes('sugar')) ? '' : `<p>${share < 1 ? 'Among the lowest in sugar of all' : `More sugar than ${share}% of`} ${esc(many())}.</p>`;
  const ns = ['kcal', 'sugar', 'addedSugar', 'protein', 'fiber', 'fat', 'satFat', 'carbs', 'sodium'];
  return `<h4>Ingredients on the label</h4><p>${text}</p>${where}<h4>Nutrition</h4><table class="num"><thead><tr><th></th><th>Per 100 ${p.unit}</th><th>Per serving (${Math.round(p.serving * 10) / 10} ${p.unit})</th></tr></thead><tbody>${ns.map(n => `<tr><td>${NUTRIENTS[n].label[0].toUpperCase() + NUTRIENTS[n].label.slice(1)}</td><td>${amount(p[n], n)}</td><td>${amount(p[n] === undefined ? undefined : p[n] * p.serving / 100, n)}</td></tr>`).join('')}</tbody></table><p class="small">${p.household ? `Serving: ${esc(p.household)}. ` : ''}${p.pack ? `Package: ${esc(p.pack)}. ` : ''}Label dated ${month(p.date)}. USDA ID ${p.id}. ${DISCLAIMER}</p>`;
}
function render() {
  const r = run(q, products), list = describe(q);
  ranges();
  const remove = [...(q.kind ? [() => go({ ...q, kind: null })] : [null]), ...q.filters.map((_, i) => () => go(without(i))), ...q.sorts.map((_, i) => () => go({ ...q, sorts: q.sorts.filter((_, j) => j !== i) }))];
  $('chips').replaceChildren(...list.flatMap((t, i) => { if (!remove[i]) return []; const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'chip on'; b.textContent = `${cap(t)} ×`; b.setAttribute('aria-label', `Remove: ${t}`); b.onclick = () => { remove[i](); $('answer').focus({ preventScroll: true }); }; li.append(b); return [li]; }));
  $('chips').hidden = !$('chips').children.length;
  const notes = [];
  if (extra.notice) notes.push(`<p class="note strong" role="alert">${esc(ALLERGY)}</p>`);
  if (q.allergenReminder && !extra.notice) notes.push('<p class="note">Not listed is not the same as safe for an allergy.</p>');
  if (extra.unused.length) notes.push(`<p class="note">We didn't use: <em>${extra.unused.map(esc).join(', ')}</em>.</p>`);
  if (extra.corrected?.length) notes.push(`<p class="note">We read ${extra.corrected.map(([a, b]) => `"${esc(a)}" as "${esc(b)}"`).join(', ')}.</p>`);
  $('notes').innerHTML = notes.join('');
  $('answer').textContent = answerText(r);
  chart(r);
  const facts = [];
  if (q.filters.length && r.results.length) { const v = values(r.results, 'kcal'); facts.push(`Calories run from ${int(v[0])} to ${int(v.at(-1))} per ${unit}. Typical for all is ${int(r.typical)}.`); const typ = n => [values(r.results, n), values(base(), n)].map(v => quantile(v, .5)), [a, b] = typ('sugar'); if (a !== undefined && r.results.length >= 30 && Math.abs(a - b) >= 1) facts.push(`Typical sugar is ${amount(a, 'sugar')}, compared with ${amount(b, 'sugar')} for all ${many()}.`); if (r.results.length < 30) facts.push('This is a small group, so treat it as a list, not a trend.'); }
  if (r.unclear) facts.push(q.includeUnclear ? `${int(r.unclear)} of these could contain it: their label only says something vague, such as "spices" or "vegetable oil."` : `${int(r.unclear)} more could contain it: their label only says something vague, such as "spices" or "vegetable oil." We left them out.`);
  if (r.flavored && (q.kind || q.filters.length)) facts.push(`${int(r.flavored)} flavored ones, such as chocolate or honey, aren't counted.`);
  if (r.missing) facts.push(`${int(r.missing)} left out because ${q.sorts.some(s => s.nutrient === 'count') ? 'their ingredient list is too unclear to count' : 'the label gives no value'}.`);
  $('facts').textContent = facts.join(' ');
  const question = JSON.stringify([q.kind, q.filters, q.sorts, q.position]); $('feedback').hidden = !(q.filters.length || q.sorts.length || q.position);
  if (question !== rated) { rated = null; $('feedback').querySelector('span').textContent = 'Did this answer your question?'; $('feedback').querySelectorAll('button').forEach(b => { b.hidden = false; b.onclick = () => { rated = question; track('feedback', { item: b.dataset.say, filters: tokens(q, words).join(' ') }); $('feedback').querySelector('span').textContent = 'Thank you.'; $('feedback').querySelectorAll('button').forEach(x => { x.hidden = true; }); }; }); }
  $('suggest').innerHTML = '';
  if (r.unclear) { const b = document.createElement('button'); b.className = 'chip'; b.setAttribute('aria-pressed', String(!!q.includeUnclear)); b.textContent = `Include products that could contain it (${int(r.unclear)})`; b.onclick = () => { go({ ...q, includeUnclear: !q.includeUnclear }); $('suggest').querySelector('button')?.focus(); }; $('suggest').append(b); }
  if (r.suggestion?.count) { const i = q.filters.indexOf(r.suggestion.remove), b = document.createElement('button'); b.className = 'btn btn-line'; b.textContent = `Remove "${describe({ ...q, kind: null, food: null, filters: [r.suggestion.remove], sorts: [] })[0]}" to see ${int(r.suggestion.count)}`; b.onclick = () => go(without(i)); $('suggest').append(b); }
  const only = q.filters.findIndex(f => f.type === 'only' && !f.ids.includes('salt'));
  if (only >= 0) {
    const next = { ...q, filters: q.filters.map((f, i) => (i === only ? { ...f, ids: [...f.ids, 'salt'] } : f)) }, n = run(next, products).results.length;
    if (n > r.results.length) { const b = document.createElement('button'); b.className = 'btn btn-line'; b.textContent = `Also allow salt: ${int(n)}`; b.onclick = () => go(next); $('suggest').append(b); }
  }
  const order = q.sorts.length ? list.slice(-q.sorts.length).join(', then ') : 'fewest calories first';
  $('order').textContent = r.results.length ? `Showing ${int(Math.min(shown, r.results.length))} of ${int(r.results.length)}${q.sorts.length || !q.filters.some(f => f.nutrient) ? `, ${order}` : ''}.` : '';
  const cs = columns(); $('cols').hidden = !r.results.length; $('cols').innerHTML = `<span>Brand and product</span><span>${cap(NUTRIENTS[cs[0]].label)}${per100(cs[0])}</span><span>${cap(NUTRIENTS[cs[1]].label)}</span><span>${cap(NUTRIENTS[cs[2]].label)}</span>`;
  $('list').innerHTML = r.results.slice(0, shown).map(row).join('');
  $('more').hidden = r.results.length <= shown;
  quick();
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function quick() {
  // Offer only filters that still leave something to show and change the list.
  const now = run(q, products).results.length;
  const offers = QUICK[id].map(([label, params]) => ({ label, filter: fromParams(`?${params}`, id).filters[0] }))
    .filter(({ filter: f }) => !q.filters.some(x => same(x, f) || (f.id && x.id === f.id) || (f.nutrient && x.nutrient === f.nutrient)))
    .map(o => { const next = { ...q, position: null, filters: [...q.filters, o.filter] }; return { ...o, next, count: run(next, products).results.length }; })
    .filter(o => o.count && o.count < now);
  $('quick').hidden = !offers.length;
  $('quick-chips').replaceChildren(...offers.map(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip num'; b.innerHTML = `${esc(o.label)} <span class="ct">${int(o.count)}<span class="sr"> products</span></span>`; b.onclick = () => { go(o.next, true); $('answer').focus({ preventScroll: true }); }; return b; }));
}
/** Records a question as its understood filters, never the sentence. An allergy question records only that the notice was shown. */
function asked(first) {
  if (extra.notice) { track('notice_shown'); return; }
  const filters = tokens(q, words), sorts = sortTokens(q), typed = Boolean(extra.text);
  if (!typed && (!first || !(filters.length || sorts.length) || performance.getEntriesByType('navigation')[0]?.type !== 'navigate')) return;
  const r = run(q, products), d = { filters: filters.join(' '), sort: sorts.join(' '), count: r.results.length, unused: extra.unused.length, via: typed ? 'typed' : 'link' };
  track('search', d);
  if (!d.count) track('no_match', { filters: d.filters, item: r.suggestion?.count ? tokens({ kind: null, filters: [r.suggestion.remove] }, words)[0] : '' });
  if (typed) trackWords(extra.unused, extra.text, id);
}
function fromAddress(first = false) {
  q = fromParams(location.search, id); readAsked(); shown = 10;
  // Asked from another page, where this food's names and brands were not known yet: read it again.
  if (extra.text && (extra.unused.length || extra.corrected?.length)) {
    const again = parseQuery(extra.text, { food: id, vocab: f => (f === id ? words : new Set()) });
    if (again.food === id) { q = again; extra = { ...extra, unused: again.unused, corrected: again.corrected }; history.replaceState(null, '', location.pathname + toParams(q)); }
  }
  asked(first); render();
}
async function start() {
  $('failed').hidden = true; $('loading').hidden = false;
  const t0 = performance.now();
  try {
    const res = await fetch(`/data/${id}.json`); if (!res.ok) throw new Error(res.status);
    products = prepare((await res.json()).products); words = vocabulary(products, id); track('data', { ms: Math.round(performance.now() - t0) });
  } catch { track('error', { item: 'data did not load' }); $('loading').hidden = true; $('failed').hidden = false; return; }
  $('loading').hidden = true; fromAddress(true);
}
wireAsk($('ask'), { food: id, vocab: f => (f === id ? words : new Set()), onLocal: url => { if (!products) return; history.pushState(null, '', url); $('ask-help').hidden = true; fromAddress(); $('answer').focus({ preventScroll: true }); } });
addEventListener('popstate', () => products && fromAddress());
$('retry').onclick = start;
$('more').onclick = () => { const n = shown; shown += 20; render(); $('list').children[n]?.querySelector('summary').focus(); };
$('list').addEventListener('toggle', e => { const d = e.target; if (d.open) track('product_open', { item: d.dataset.id, pos: [...$('list').children].indexOf(d.parentElement) + 1 }); if (d.open && !d.querySelector('.more').innerHTML) d.querySelector('.more').innerHTML = detail(products.find(p => p.id === Number(d.dataset.id))); }, true);
for (const b of document.querySelectorAll('[data-per]')) b.onclick = () => { if (!products) return; per = b.dataset.per; document.querySelectorAll('[data-per]').forEach(x => x.setAttribute('aria-pressed', x === b)); ranges(); };
let wide = innerWidth; addEventListener('resize', () => { if (products && innerWidth !== wide) { wide = innerWidth; chart(run(q, products)); } });
start();
