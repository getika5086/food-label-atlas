import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
process.env.TELEMETRY_DATA = mkdtempSync(path.join(tmpdir(), 'fla-'));
const { platformOf } = await import('../lib/platforms.mjs');
const { safeWords, tokens, inEurope, isBot, deviceOf } = await import('../lib/usage.mjs');
const { parseQuery } = await import('../lib/search.mjs');
const { load, vocab } = await import('../build/load.mjs');
const { RULES, COLS, TYPES, cleanEvent } = await import('../telemetry/schema.mjs');
const { collect, events, clearLocal } = await import('../telemetry/store.mjs');
const { report, daily, sheets, dayOf, countryOf } = await import('../telemetry/report.mjs');
const { sample } = await import('../telemetry/sample.mjs');
const { collectorCode, server } = await import('../telemetry/dashboard.mjs');
const { workbook } = await import('../telemetry/xlsx.mjs');
const V = 'aaaaaaaaaaaa', now = Date.parse('2026-12-20T18:30:00Z'), ev = (type, d = {}, t = now) => cleanEvent({ type, visit: V, t, ...d }, t, RULES);

test('platforms: tag, then site, then app, never a guess', () => {
  const p = x => { const r = platformOf(x); return [r.platform, r.how]; };
  assert.deepEqual(p({ tag: 'linkedin', ref: 'youtube.com' }), ['LinkedIn', 'tag']);
  for (const [ref, want] of [['lnkd.in', 'LinkedIn'], ['m.youtube.com', 'YouTube'], ['t.co', 'X (Twitter)'], ['google.co.in', 'Google'], ['chatgpt.com', 'ChatGPT'], ['notlinkedin.com', 'other'], ['netflix.com', 'other']]) assert.deepEqual(p({ ref }), [want, 'site'], ref);
  assert.deepEqual(p({ tag: 'nanobits' }), ['Nanobits newsletter', 'tag']); assert.deepEqual(p({ ua: 'Mozilla LinkedInApp/9' }), ['LinkedIn', 'app']); assert.deepEqual(p({}), ['unknown', 'none']);
});
test('health words, contact details and sentences are never recorded', () => {
  assert.deepEqual(safeWords(['crunchy', 'diabetic', 'pregnant', 'Celiac', 'a1c', 'ab']), ['crunchy']);
  assert.deepEqual(safeWords(['gem', 'example'], 'mail gem@example.com'), []); assert.deepEqual(safeWords(['call'], 'call 415 555 0172'), []);
  assert.equal(safeWords(['one', 'two', 'three', 'four', 'five', 'six']).length, 5);
  const q = parseQuery('bread without diabetes and with walnuts', { vocab }); assert.ok(!tokens(q, vocab('bread')).join(' ').includes('diabet'));
  assert.deepEqual(tokens({ kind: null, filters: [{ type: 'with', id: 'word:smith' }, { type: 'name', word: 'zzqq' }], sorts: [] }, vocab('bread')), ['with:other', 'name:other']);
  assert.deepEqual(tokens(parseQuery('sunsweet', { food: 'dried-fruit', vocab }), vocab('dried-fruit')), ['brand:sunsweet']);
});
test('Europe, bots and devices', () => {
  assert.ok(inEurope('Europe/London') && inEurope('Atlantic/Canary') && !inEurope('America/New_York') && !inEurope('Asia/Kolkata'));
  assert.ok(isBot('Googlebot/2.1') && !isBot('Mozilla/5.0 (iPhone) Safari'));
  assert.deepEqual(Object.values(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X) Safari', 1024, true)).slice(0, 2), ['tablet', 'iOS']);
  assert.deepEqual([countryOf('Asia/Calcutta'), countryOf('America/Chicago')], ['India', 'United States']);
});
test('the collector keeps only listed events and fields', () => {
  assert.equal(cleanEvent({ type: 'question', visit: V, text: 'x' }, now, RULES), null); assert.equal(cleanEvent({ type: 'constructor' }, now, RULES), null); assert.equal(cleanEvent({ type: 'search' }, now, RULES), null);
  const s = ev('search', { food: 'bread', filters: 'low:sodium', text: 'my question', ip: '1.2.3.4', device: 'phone', count: 9 }); assert.equal(s.count, '9'); assert.equal(s.device, ''); assert.ok(!('text' in s) && !('ip' in s));
  assert.equal(ev('search', { filters: '=HYPERLINK("x")' }).filters, '');
  const w = ev('unknown_word', { item: 'crunchy', food: 'bread', tz: 'Asia/Kolkata', device: 'phone' }); assert.deepEqual([w.visit, w.tz, w.device, w.ts], ['', '', '', '2026-12-20T18:00:00.000Z']);
  assert.equal(ev('unknown_word', { item: 'diabetic' }), null); assert.equal(ev('unknown_word', { item: 'two words' }), null);
  assert.equal(cleanEvent({ type: 'page_view', visit: V, t: 1 }, now, RULES).ts, new Date(now).toISOString());
  assert.deepEqual(TYPES.notice_shown, []);
});
test('answered and understood follow the definitions', () => {
  const v = (id, list) => list.map(([type, d], i) => cleanEvent({ type, visit: id.repeat(12), t: now + i * 1000, ...d }, now, RULES)), S = (count, unused = 0) => ['search', { food: 'bread', count, unused }];
  const rows = [...v('a', [S(5), ['product_open', { food: 'bread', item: '1', pos: 1 }]]), ...v('b', [S(5, 1)]), ...v('c', [S(0), ['filter_change', { food: 'bread' }]]), ...v('d', [S(5), S(4), ['feedback', { food: 'bread', item: 'no' }]]), ...v('e', [S(5), ['product_open', { food: 'milk', item: '1', pos: 1 }]])];
  const t = Object.values(daily(rows))[0]; assert.deepEqual([t.visits, t.searches, t.answered, t.understood, t.nomatch], [5, 6, 1, 5, 1]);
});
test('rare words stay hidden, in the table and in the event list', () => {
  const rows = [...['crunchy', 'crunchy', 'crunchy', 'smithson', 'smithson'].map(item => ev('unknown_word', { item })), ev('page_view')], day = dayOf(new Date(now)), r = report(rows, { from: day, to: day });
  assert.deepEqual(r.tables.words.rows.map(x => x[0]), ['crunchy']); assert.ok(!JSON.stringify(sheets(r, 'x')).includes('smithson')); assert.ok(!JSON.stringify(sheets(r, 'x')).includes(V), 'no visit numbers in Excel');
});
test('totals add up across days, platforms and filters', () => {
  const rows = sample(), to = dayOf(new Date()), all = report(rows, { from: null, to }), sum = (t, i) => all.tables[t].rows.reduce((n, r) => n + r[i], 0);
  assert.equal(sum('days', 1), all.sum.visits); assert.equal(sum('platforms', 1), all.sum.visits); assert.equal(sum('devices', 1), all.sum.visits); assert.equal(sum('days', 3), all.sum.searches);
  assert.equal(all.heat.flat().reduce((a, b) => a + b), all.sum.visits); assert.ok(all.funnel.every(([, n], i, f) => !i || n <= f[i - 1][1]));
  const parts = all.choices.platform.map(platform => report(rows, { from: null, to, only: { platform } }).sum.visits); assert.equal(parts.reduce((a, b) => a + b), all.sum.visits);
  const day = all.days[10], one = report(rows, { from: day, to: day }); assert.equal(one.sum.visits, all.perDay[10][1].visits);
  const old = { '2026-01-05': { ...all.perDay[0][1], visits: 7, events: 50 } }; assert.equal(report(rows, { from: null, to, totals: old }).sum.visits, all.sum.visits + 7);
});
test('test visits are stored apart from real ones', () => {
  assert.equal(collect(JSON.stringify({ e: [{ type: 'page_view', visit: V, page: 'home' }, { type: 'nope' }] })), 1); assert.equal(collect('not json'), 0); assert.equal(collect(`"${'x'.repeat(40000)}"`), 0);
  assert.equal(events(true).length, 1); assert.equal(events(true)[0].test, '1'); assert.equal(events(false).length, 0); clearLocal(); assert.equal(events(true).length, 0);
});

/** Just enough of Google Sheets to run the real collector code. */
function google() {
  const tabs = {}, props = {}, cache = {};
  const sheet = () => { let g = [], max = 1000; return { get g() { return g; }, getMaxRows: () => max, getLastRow: () => g.length, setFrozenRows() {}, insertRowAfter() { max++; }, deleteRows(a, n) { g.splice(a - 1, n); max -= n; }, getRange: (r, c, h = 1, w = 1) => { const range = { setNumberFormat: () => range, setFontWeight: () => range, setValues: v => { v.forEach((row, i) => { g[r - 1 + i] = [...row]; }); max = Math.max(max, g.length); return range; }, getValues: () => g.slice(r - 1, r - 1 + h).map(x => x.slice(c - 1, c - 1 + w)), getValue: () => g[r - 1][c - 1] }; return range; } }; };
  const book = { getSheetByName: n => tabs[n] ?? null, insertSheet: n => (tabs[n] = sheet()) }, trigger = { timeBased: () => trigger, everyDays: () => trigger, atHour: () => trigger, create() {} };
  const box = vm.createContext({ SpreadsheetApp: { getActiveSpreadsheet: () => book, flush() {} }, ScriptApp: { getProjectTriggers: () => [], newTrigger: () => trigger }, ContentService: { MimeType: { JSON: 1 }, createTextOutput: s => ({ s, setMimeType() { return this; } }) }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, CacheService: { getScriptCache: () => ({ get: k => cache[k] ?? null, put: (k, v) => { cache[k] = v; } }) }, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) } });
  vm.runInContext(collectorCode('secret'), box); box.setup();
  return { tabs, box, cache, post: b => JSON.parse(box.doPost({ postData: { contents: typeof b === 'string' ? b : JSON.stringify(b) } }).s) };
}
test('Google Sheet collector: add-only for visitors, key needed to read', () => {
  const g = google(), t = Date.now();
  assert.deepEqual(g.post({ e: [{ type: 'page_view', visit: V, page: 'home', t }, { type: 'evil' }, { type: 'unknown_word', item: 'crunchy', t }] }), { ok: true });
  assert.deepEqual(g.post('broken'), { ok: true }); assert.equal(g.tabs.events.g.length, 3); assert.deepEqual([...g.tabs.events.g[0]], COLS);
  assert.deepEqual(g.post({ read: 'wrong', after: 0 }), { error: 'forbidden' }); assert.deepEqual(g.post({ read: '' }), { error: 'forbidden' });
  let r = g.post({ read: 'secret', after: 0 }); assert.deepEqual([r.rows.length, r.total], [2, 2]); assert.equal(g.post({ read: 'secret', after: 1 }).rows.length, 1); assert.equal(g.post({ read: 'secret', after: 2 }).rows.length, 0);
  // Events older than 90 days go; what is left can still be read from where we stopped.
  const old = new Date(t - 100 * 864e5).toISOString(); g.tabs.events.g[1][1] = old; g.box.purge();
  assert.equal(g.tabs.events.g.length, 2); assert.deepEqual([...g.tabs.daily.g[1]], [old.slice(0, 10), 'page_view', '1']);
  g.post({ e: [{ type: 'page_view', visit: V, page: 'home', t }] }); r = g.post({ read: 'secret', after: 2 }); assert.deepEqual(r.rows.map(x => x[0]), ['3']); assert.equal(g.post({ read: 'secret', after: 0 }).rows.length, 2);
  for (let i = 0; i < 60; i++) g.post({ e: Array(30).fill({ type: 'bot', t }) }); assert.ok(g.tabs.events.g.length < 1300, 'rate limit');
});
test('nothing private reaches the public site', () => {
  const dist = new URL('../dist/', import.meta.url), files = [...readdirSync(dist).filter(f => /\.(?:html|js|css)$/.test(f)), ...readdirSync(new URL('lib/', dist)).map(f => `lib/${f}`)];
  for (const f of files) { const s = readFileSync(new URL(f, dist), 'utf8'); assert.ok(!/8791|READ_KEY|telemetry/i.test(s), f); if (f.endsWith('.html')) assert.ok(s.includes('/visits.js')); }
});
test('dashboard answers this computer only, and every page and file works', async () => {
  const s = server(); await new Promise(r => s.listen(0, '127.0.0.1', r)); const at = `http://127.0.0.1:${s.address().port}`;
  try {
    for (const q of ['', '?view=sample', '?view=sample&range=day', '?view=test&range=all', '?view=sample&platform=%3Cscript%3E', '?view=sample&range=day&d=2026-02-31']) { const r = await fetch(`${at}/${q}`), t = await r.text(); assert.equal(r.status, 200, q); assert.ok(!t.includes('<script>"') && !/NaN|undefined|\[object/.test(t), `${q} ${t.match(/.{40}(?:NaN|undefined|\[object).{20}/)?.[0]}`); assert.ok(!t.includes('value="<script>')); }
    const x = Buffer.from(await (await fetch(`${at}/excel?view=sample`)).arrayBuffer()); assert.equal(x.subarray(0, 2).toString(), 'PK');
    assert.match(await (await fetch(`${at}/csv/platforms?view=sample`)).text(), /LinkedIn/); assert.equal((await fetch(`${at}/csv/constructor`)).status, 404); assert.equal((await fetch(`${at}/clear-tests`, { method: 'POST' })).status, 403);
  } finally { s.close(); s.closeAllConnections(); }
});
