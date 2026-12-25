// Turns events into the numbers and tables that the dashboard, the CSV files and the Excel file all share (BRD 9.5 and 9.6).
import { existsSync, readFileSync } from 'node:fs';
import { FOOD_BY_ID } from '../lib/foods.mjs';
import { RULES } from './schema.mjs';

const pad = n => String(n).padStart(2, '0');
export const dayOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (day, n) => { const [y, m, d] = day.split('-').map(Number); return dayOf(new Date(y, m - 1, d + n)); };
export const niceDay = (day, long) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(long ? { weekday: 'short', year: 'numeric' } : {}) }); };
export const pct = (a, b) => (b ? Math.round(100 * a / b) : null);
const median = v => { if (!v.length) return null; const s = [...v].sort((a, b) => a - b), i = (s.length - 1) / 2; return (s[Math.floor(i)] + s[Math.ceil(i)]) / 2; };
const tally = list => { const m = new Map(); for (const x of list) m.set(x, (m.get(x) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))); };
export const foodName = id => FOOD_BY_ID.get(id)?.name ?? (id ? id : 'No food named');

// Time zone → country. The nearest thing to a location we record.
const regions = new Intl.DisplayNames('en', { type: 'region' }), same = z => { try { return new Intl.DateTimeFormat('en', { timeZone: z }).resolvedOptions().timeZone; } catch { return z; } }, countries = new Map();
for (let a = 65; a < 91; a++) for (let b = 65; b < 91; b++) { const r = String.fromCharCode(a, b); let z; try { z = new Intl.Locale(`und-${r}`); z = z.getTimeZones?.() ?? z.timeZones; } catch { z = null; } if (z && regions.of(r) !== r) for (const t of z) if (!countries.has(same(t))) countries.set(same(t), regions.of(r)); }
const known = new Map();
export const countryOf = tz => { if (!known.has(tz)) known.set(tz, countries.get(same(tz)) ?? 'Unknown'); return known.get(tz); };

const WORDS = { with: 'With', without: 'Without', about: 'Name or ingredients say', only: 'Only', name: 'Name says', brand: 'Brand', kind: 'Kind:', low: 'Low', high: 'High', max: 'At most', min: 'At least', most: 'Most', least: 'Least', where: 'Where does my', drop: 'Removed:', add: 'Added:' }, NUTRIENT = { kcal: 'calories', satFat: 'saturated fat', addedSugar: 'added sugar', count: 'ingredients' };
/** "without:palm-oil low:sodium" → "Without palm oil, Low sodium" */
export const readable = s => String(s || '').split(' ').filter(Boolean).map(one).join(', ');
function one(t) {
  if (t === 'no-added-sugar') return 'No added sugar'; if (t === 'include-unclear') return 'Include unclear labels';
  const i = t.indexOf(':'); if (i < 0) return t; const k = t.slice(0, i), v = t.slice(i + 1); if (k === 'drop' || k === 'add') return `${WORDS[k]} ${one(v)}`;
  const m = v.match(/^([a-zA-Z]+)\.([\d.]+)$/); if (m) return `${WORDS[k]} ${m[2]} ${NUTRIENT[m[1]] ?? m[1]}`;
  return `${WORDS[k] ?? k} ${v === 'other' ? 'another word' : NUTRIENT[v] ?? v.replaceAll('+', ' and ').replaceAll('-', ' ')}`;
}

const AFTER = new Set(['product_open', 'filter_tap', 'filter_change', 'share']);
/** Groups events by visit and works out which searches were answered. Times are in this computer's time zone. */
export function read(rows) {
  const visits = new Map(), loose = [];
  const list = rows.map((r, i) => { const d = new Date(r.ts); return { ...r, i, at: d, day: dayOf(d), hour: d.getHours() }; }).sort((a, b) => a.at - b.at || a.i - b.i);
  for (const e of list) {
    if (!e.visit) { loose.push(e); continue; }
    let v = visits.get(e.visit); if (!v) visits.set(e.visit, v = { id: e.visit, day: e.day, hour: e.hour, events: [], searches: [], from: {} });
    v.events.push(e);
    if (e.type === 'visit_start') { v.from = e; v.country = countryOf(e.tz); }
    const last = v.searches.at(-1);
    if (e.type === 'search') v.searches.push({ ...e, n: e.count === undefined || e.count === '' ? null : Number(e.count), understood: !Number(e.unused || 0) && Boolean(e.food), answered: false });
    else if (last?.n && e.food === last.food && (AFTER.has(e.type) || (e.type === 'feedback' && e.item === 'yes'))) last.answered = true;
  }
  return { visits: [...visits.values()], loose };
}
function summary(visits, loose) {
  const ev = visits.flatMap(v => v.events), n = t => ev.reduce((k, e) => k + (e.type === t), 0), s = visits.flatMap(v => v.searches);
  return {
    visits: visits.length, views: n('page_view'), searches: s.length, answered: s.filter(x => x.answered).length, understood: s.filter(x => x.understood).length, nomatch: s.filter(x => x.n === 0).length, taps: n('filter_tap'), opens: n('product_open'),
    yes: ev.filter(e => e.type === 'feedback' && e.item === 'yes').length, no: ev.filter(e => e.type === 'feedback' && e.item === 'no').length, errors: n('error'), bots: loose.filter(e => e.type === 'bot').length, events: ev.length + loose.length,
    time: median(visits.map(v => v.events.reduce((k, e) => k + (e.type === 'leave' ? Number(e.ms) : 0), 0)).filter(Boolean)), load: median(ev.filter(e => e.type === 'performance' && e.ms).map(e => Number(e.ms))),
  };
}
const split = r => { const days = new Map(), at = d => { if (!days.has(d)) days.set(d, { visits: [], loose: [] }); return days.get(d); }; for (const v of r.visits) at(v.day).visits.push(v); for (const e of r.loose) at(e.day).loose.push(e); return days; };
export const daily = rows => Object.fromEntries([...split(read(rows))].map(([d, x]) => [d, summary(x.visits, x.loose)]));

const names = new Map();
function product(id, food) {
  if (!names.has(food)) { const f = new URL(`../data/${food}.json`, import.meta.url); names.set(food, new Map(FOOD_BY_ID.has(food) && existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).products.map(p => [String(p.id), `${p.brand}: ${p.name}`]) : [])); }
  return names.get(food).get(String(id)) ?? `USDA ${id}`;
}
const secs = ms => (ms === null || ms === undefined ? null : Math.round(ms / 100) / 10);
const TYPE = { visit_start: 'Visit started', page_view: 'Page opened', search: 'Search', no_match: 'Search found nothing', food_requested: 'Food we lack', filter_tap: 'One-tap filter', filter_change: 'Filter changed', product_open: 'Product opened', finding_view: 'Finding', feedback: 'Feedback', share: 'Share', performance: 'Speed', leave: 'Left page', error: 'Error', unknown_word: 'Word not understood', notice_shown: 'Allergy notice', bot: 'Bot' };

/**
 * `from` and `to` are days; from null means all time. `only` filters by food, platform, country or device.
 * `least` is how many visits must share an unknown word before it is shown (TR-7).
 */
export function report(rows, { from, to, only = {}, least = 3, totals = {}, today = dayOf(new Date()) }) {
  const whole = read(rows), first = [...whole.visits.map(v => v.day), ...whole.loose.map(e => e.day), ...(from ? [] : Object.keys(totals))].sort()[0] ?? to;
  const start = from ?? first, length = Math.round((new Date(`${to}T12:00`) - new Date(`${start}T12:00`)) / 864e5) + 1, days = Array.from({ length }, (_, i) => addDays(start, i));
  const narrowed = Object.values(only).some(Boolean);
  const passes = v => (!only.platform || v.from.platform === only.platform) && (!only.country || v.country === only.country) && (!only.device || v.from.device === only.device) && (!only.food || v.events.some(e => e.food === only.food));
  const cut = (a, b) => ({
    visits: whole.visits.filter(v => v.day >= a && v.day <= b && passes(v)).map(v => (only.food ? { ...v, events: v.events.filter(e => e.food === only.food || e.type === 'visit_start'), searches: v.searches.filter(s => s.food === only.food) } : v)),
    // These carry no visit, so they can be narrowed by food only.
    loose: only.platform || only.country || only.device ? [] : whole.loose.filter(e => e.day >= a && e.day <= b && (!only.food || e.food === only.food)),
  });
  const now = cut(start, to), { visits, loose } = now, sum = summary(visits, loose), byDay = split(now), none = summary([], []);
  // Older days exist only as totals. They can't be narrowed.
  const day = d => { const x = byDay.get(d), live = x ? summary(x.visits, x.loose) : none, old = totals[d]; return !narrowed && old && old.events > live.events ? old : live; };
  const perDay = days.map(d => [d, day(d)]);
  if (!from && !narrowed) for (const k of ['visits', 'views', 'searches', 'answered', 'understood', 'nomatch', 'taps', 'opens', 'yes', 'no', 'errors', 'bots', 'events']) sum[k] = perDay.reduce((n, [, x]) => n + x[k], 0);
  let before = null; if (from) { const b = cut(addDays(start, -length), addDays(start, -1)); before = b.visits.length ? summary(b.visits, b.loose) : null; }
  const hours = Array.from({ length: 24 }, (_, h) => summary(visits.filter(v => v.hour === h), loose.filter(e => e.hour === h)));

  const ev = visits.flatMap(v => v.events), of = t => ev.filter(e => e.type === t), searches = visits.flatMap(v => v.searches), single = length === 1;
  const share = (list, total = visits.length) => tally(list).map(([k, n]) => [k, n, pct(n, total)]);
  const group = (key, vs = visits) => { const m = new Map(); for (const v of vs) { const k = key(v); if (k) { if (!m.has(k)) m.set(k, []); m.get(k).push(v); } } return [...m].sort((a, b) => b[1].length - a[1].length || String(a[0]).localeCompare(String(b[0]))); };
  const worth = vs => { const s = vs.flatMap(v => v.searches); return [vs.length, pct(vs.filter(v => v.searches.length).length, vs.length), pct(vs.filter(v => v.searches.some(x => x.answered)).length, vs.length), s.length ? pct(s.filter(x => x.answered).length, s.length) : null]; };
  const W = ['Visits', 'Searched %', 'Got an answer %', 'Searches answered %'];
  const line = (label, x) => [label, x.visits, x.views, x.searches, pct(x.answered, x.searches), pct(x.understood, x.searches), x.nomatch, x.taps, x.opens, x.yes, x.no, secs(x.time), x.errors];
  const LINE = ['Visits', 'Pages opened', 'Searches', 'Answered %', 'Understood %', 'No match', 'One-tap filters', 'Products opened', 'Yes', 'No', 'Typical visit, seconds', 'Errors'];
  const words = tally(loose.filter(e => e.type === 'unknown_word').map(e => e.item)), foodsOf = w => tally(loose.filter(e => e.type === 'unknown_word' && e.item === w && e.food).map(e => foodName(e.food))).slice(0, 3).map(x => x[0]).join(', ');
  const perVisit = (type, key) => tally(visits.flatMap(v => [...new Set(v.events.filter(e => e.type === type).map(key))]));
  const none0 = searches.filter(s => s.n === 0), platformOf = v => v.from.platform || 'unknown', T = {};
  const table = (id, title, head, rs, note = '', empty = 'Nothing yet.') => { T[id] = { id, title, head, rows: rs, note, empty }; };

  table('days', single ? 'Every hour' : 'Every day', [single ? 'Hour' : 'Date', ...LINE], single ? hours.flatMap((x, h) => (x.events ? [line(`${pad(h)}:00`, x)] : [])) : [...perDay].reverse().map(([d, x]) => line(niceDay(d, true), x)));
  table('words', 'Fix next: words we didn\'t understand', ['Word', 'Visits', 'Foods'], words.filter(([, n]) => n >= least).slice(0, 50).map(([w, n]) => [w, n, foodsOf(w)]), least > 1 ? `Shown once ${least} separate visits use a word. ${words.filter(([, n]) => n < least).length} more are waiting.` : 'Test view: every word is shown. In the real view a word needs 3 visits.', 'No word has reached 3 visits yet.');
  table('foods-wanted', 'Build next: foods we don\'t have', ['Food', 'Visits'], perVisit('food_requested', e => e.item));
  table('nomatch', 'Questions that found nothing', ['Food', 'Filters', 'Times'], tally(none0.map(s => `${s.food}|${s.filters ?? ''}`)).slice(0, 50).map(([k, n]) => { const [f, x] = k.split('|'); return [foodName(f), readable(x), n]; }), '"Another word" means one that isn\'t on that food\'s labels.');
  table('platforms', 'Where visitors come from', ['Platform', ...W], group(platformOf).map(([k, vs]) => [k === 'unknown' ? 'Unknown or direct' : k === 'other' ? 'Other site' : k, ...worth(vs)]), 'Compare the answer columns, not only visits.');
  table('campaigns', 'Tagged links', ['Platform', 'Medium', 'Campaign', 'Post', ...W], group(v => (v.from.source || v.from.campaign ? [platformOf(v), v.from.medium ?? '', v.from.campaign ?? '', v.from.content ?? ''].join('|') : null)).map(([k, vs]) => [...k.split('|'), ...worth(vs)]), '', 'No visit has used a tagged link yet. Make one with the link builder below.');
  table('sites', 'Referring sites', ['Site', 'Visits', 'Share %'], share(visits.map(v => v.from.ref || 'None given')));
  table('landings', 'First page', ['Page', 'Visits', 'Share %'], share(visits.map(v => v.from.landing || 'Not known')));
  const foods = tally(ev.filter(e => e.food && e.type === 'page_view').map(e => e.food)), sOf = f => searches.filter(s => s.food === f), nOf = (t, f) => ev.reduce((n, e) => n + (e.type === t && e.food === f), 0);
  table('foods', 'Foods', ['Food', 'Page opened', 'Searches', 'Answered %', 'No match', 'One-tap filters', 'Products opened'], foods.map(([f, n]) => { const s = sOf(f); return [foodName(f), n, s.length, pct(s.filter(x => x.answered).length, s.length), s.filter(x => x.n === 0).length, nOf('filter_tap', f), nOf('product_open', f)]; }));
  table('filters', 'Most used filters', ['Food', 'Filter', 'Searches', 'One-tap'], (() => { const a = searches.flatMap(s => `${s.filters ?? ''} ${s.sort ?? ''}`.split(' ').filter(Boolean).map(t => `${s.food}|${t}`)), b = of('filter_tap').filter(e => e.item).map(e => `${e.food}|${e.item}`), A = new Map(tally(a)), B = new Map(tally(b)); return tally([...a, ...b]).slice(0, 60).map(([k]) => { const [f, t] = k.split('|'); return [foodName(f), readable(t), A.get(k) ?? 0, B.get(k) ?? 0]; }); })());
  table('how', 'How searches start', ['Start', 'Searches', 'Share %'], share(searches.map(s => (s.via === 'link' ? 'Opened a link with filters' : 'Typed a question')), searches.length));
  table('products', 'Products opened', ['Product', 'Food', 'Times', 'Usual place in list'], tally(of('product_open').map(e => `${e.food}|${e.item}`)).slice(0, 50).map(([k, n]) => { const [f, id] = k.split('|'); return [product(id, f), foodName(f), n, Math.round(median(of('product_open').filter(e => e.item === id && e.food === f).map(e => Number(e.pos))))]; }));
  table('findings', 'Findings', ['Finding', 'Seen', 'Opened', 'Opened %'], tally(of('finding_view').filter(e => e.via === 'seen').map(e => e.item)).map(([f, n]) => { const o = of('finding_view').filter(e => e.item === f && e.via === 'opened').length; return [f === 'home' ? 'Home page' : foodName(f), n, o, pct(o, n)]; }));
  table('feedback', 'Did this answer your question?', ['Food', 'Filters', 'Yes', 'No'], tally(of('feedback').map(e => `${e.food}|${e.filters ?? ''}`)).map(([k]) => { const [f, x] = k.split('|'), g = of('feedback').filter(e => e.food === f && (e.filters ?? '') === x); return [foodName(f), readable(x), g.filter(e => e.item === 'yes').length, g.filter(e => e.item === 'no').length]; }));
  table('countries', 'Countries', ['Country', ...W], group(v => v.country).map(([k, vs]) => [k, ...worth(vs)]), 'Worked out from the browser\'s time zone, so treat it as approximate.');
  table('zones', 'Time zones', ['Time zone', 'Visits', 'Share %'], share(visits.filter(v => v.from.tz).map(v => v.from.tz.replaceAll('_', ' '))));
  table('devices', 'Devices', ['Device', ...W], group(v => v.from.device).map(([k, vs]) => [k[0].toUpperCase() + k.slice(1), ...worth(vs)]));
  table('browsers', 'Browsers', ['Browser', 'Visits', 'Share %'], share(visits.map(v => v.from.browser).filter(Boolean)));
  table('systems', 'Systems', ['System', 'Visits', 'Share %'], share(visits.map(v => v.from.os).filter(Boolean)));
  table('languages', 'Languages', ['Language', 'Visits', 'Share %'], share(visits.map(v => v.from.lang).filter(Boolean)));
  const pageOf = e => (e.food ? foodName(e.food) : e.page === 'home' ? 'Home' : e.page === 'about' ? 'About' : 'Other');
  table('speed', 'Speed', ['Page', 'Times', 'Page ready, seconds', 'Products ready, seconds'], tally(of('performance').map(pageOf)).map(([p, n]) => { const g = of('performance').filter(e => pageOf(e) === p); return [p, n, secs(median(g.map(e => Number(e.ms)))), secs(median(g.filter(e => e.ms2).map(e => Number(e.ms2))))]; }));
  table('time', 'Time on page', ['Page', 'Times', 'Typical time, seconds', 'Typical scroll %'], tally(of('leave').map(pageOf)).map(([p, n]) => { const g = of('leave').filter(e => pageOf(e) === p); return [p, n, secs(median(g.map(e => Number(e.ms)))), Math.round(median(g.map(e => Number(e.pos))))]; }));
  table('errors', 'Errors', ['Error', 'Page', 'Times', 'Last seen'], tally(of('error').map(e => `${e.item}|${pageOf(e)}`)).map(([k, n]) => { const [i, p] = k.split('|'); return [i, p, n, of('error').filter(e => e.item === i && pageOf(e) === p).at(-1).at.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })]; }), '', 'No errors.');

  // Each platform opened up, as totals only (TR-26, TR-29).
  const platforms = group(platformOf).map(([k, vs]) => ({ name: k === 'unknown' ? 'Unknown or direct' : k === 'other' ? 'Other site' : k, worth: worth(vs), days: days.map(d => vs.filter(v => v.day === d).length), posts: tally(vs.map(v => [v.from.campaign, v.from.content].filter(Boolean).join(' / ')).filter(Boolean)).slice(0, 8), landings: tally(vs.map(v => v.from.landing).filter(Boolean)).slice(0, 8), foods: tally(vs.flatMap(v => [...new Set(v.events.map(e => e.food).filter(Boolean))].map(foodName))).slice(0, 8) }));
  const has = f => visits.filter(f).length;
  const funnel = [['Visited', visits.length], ['Searched', has(v => v.searches.length)], ['Found a match', has(v => v.searches.some(s => s.n))], ['Opened, refined or said yes', has(v => v.searches.some(s => s.answered))]];
  const heat = Array.from({ length: 7 }, () => Array(24).fill(0)), DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (const v of visits) if (v.from.tz) { const p = Object.fromEntries(clock(v.from.tz).formatToParts(v.from.at).map(x => [x.type, x.value])), d = DAYS.indexOf(p.weekday); if (d >= 0) heat[d][Number(p.hour) % 24]++; }
  const marks = []; for (const k of ['site', 'data']) { let last = null; for (const e of whole.visits.flatMap(v => v.events).sort((a, b) => a.at - b.at)) if (e[k] && e[k] !== last) { if (last !== null && e.day >= start && e.day <= to) marks.push([e.day, k === 'site' ? `New site version ${e[k]}` : `New USDA data ${e[k]}`]); last = e[k]; } }
  const choices = { food: tally(whole.visits.flatMap(v => v.events.map(e => e.food).filter(Boolean))).map(x => x[0]).sort(), platform: [...new Set(whole.visits.map(v => v.from.platform).filter(Boolean))].sort(), country: [...new Set(whole.visits.map(v => v.country).filter(Boolean))].sort(), device: [...new Set(whole.visits.map(v => v.from.device).filter(Boolean))].sort() };
  const unknown = pct(visits.filter(v => platformOf(v) === 'unknown').length, visits.length);
  // The event list leaves out the visit number, so one visit's place, device and searches can't be put back together (TR-26).
  const shownWords = new Set(words.filter(([, n]) => n >= least).map(x => x[0]));
  const log = [...ev, ...loose].sort((a, b) => b.at - a.at).slice(0, 100000).map(e => { const it = e.item ?? ''; return [e.day, `${pad(e.hour)}:${pad(e.at.getMinutes())}`, TYPE[e.type] ?? e.type, e.food ? foodName(e.food) : e.page === 'home' ? 'Home page' : e.page === 'about' ? 'About page' : '', readable([e.filters, e.sort].filter(Boolean).join(' ')), e.type === 'product_open' ? product(it, e.food) : e.type === 'unknown_word' ? (shownWords.has(it) ? it : `Hidden until ${least} visits`) : e.type.startsWith('filter') || e.type === 'no_match' ? readable(it) : e.type === 'finding_view' ? e.via : it, e.count ? Number(e.count) : null]; });
  return { from: start, to, today, single, days, perDay, hours, sum, before, tables: T, platforms, funnel, heat, DAYS, marks, choices, unknown, log, narrowed };
}
const clocks = new Map();
function clock(tz) { if (!clocks.has(tz)) { let f; try { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', hourCycle: 'h23' }); } catch { f = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', hour: '2-digit', hourCycle: 'h23' }); } clocks.set(tz, f); } return clocks.get(tz); }

/** Sheets for the Excel file: the day-by-day view first, then every table, then the event list. */
export function sheets(r, label) {
  const about = { name: 'About', head: ['Food Label Atlas telemetry', ''], rows: [['Showing', label], ['From', r.from], ['To', r.to], ['Made', new Date().toLocaleString('en-US')], ['Visits', r.sum.visits], ['Searches', r.sum.searches], ['Answered search', 'At least one match, and then the visitor opened a product, changed a filter or said yes. People who read the answer and leave are not counted, so it reads low.'], ['Understood search', 'A food was named and every word was used.'], ['Times', "This computer's time zone"], ['Kept for', `${RULES.KEEP_DAYS} days for single events. Daily totals stay.`]] };
  const name = { days: r.single ? 'By hour' : 'Day by day', words: 'Fix next', 'foods-wanted': 'Build next', nomatch: 'No match', platforms: 'Platforms', campaigns: 'Tagged links', feedback: 'Feedback' };
  return [{ ...r.tables.days, name: name.days, note: '' }, about, ...Object.values(r.tables).filter(t => t.id !== 'days').map(t => ({ ...t, name: name[t.id] ?? t.title })), { name: 'Events', head: ['Date', 'Time', 'Event', 'Page or food', 'Filters', 'Detail', 'Matches'], rows: r.log }];
}
