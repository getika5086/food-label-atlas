// The private dashboard. Answers only on this computer (TR-19).
//   node telemetry/dashboard.mjs               open the dashboard at http://localhost:8791
//   node telemetry/dashboard.mjs excel [real|test|sample]   save an Excel file in telemetry/data/
//   node telemetry/dashboard.mjs init          make the read key and your copy of the collector
//   node telemetry/dashboard.mjs connect URL   after deploying the collector
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { COLS, RULES, cleanEvent } from './schema.mjs';
import { HERE, clearLocal, config, events, meta, pull, saveConfig, totals } from './store.mjs';
import { addDays, daily, dayOf, report, sheets } from './report.mjs';
import { VIEWS, page } from './page.mjs';
import { workbook } from './xlsx.mjs';

const PORT = Number(process.env.TELEMETRY_PORT ?? 8791), EVERY = 120_000, CELLS = 10_000_000;
let lastTry = 0, lastError = '';
export function collectorCode(key) {
  const clean = cleanEvent.toString();
  return readFileSync(path.join(HERE, 'collector.template.gs'), 'utf8').replace('/*KEY*/', () => key).replace('/*RULES*/', () => JSON.stringify(RULES, null, 1)).replace('/*CLEAN*/', () => clean);
}
async function options(params) {
  const today = dayOf(new Date()), get = k => params.get(k) ?? '', view = Object.hasOwn(VIEWS, get('view')) ? get('view') : 'real', range = ['7', '30', '90', 'all', 'day'].includes(get('range')) ? get('range') : '30', c = config(), connected = Boolean(c.endpoint && c.key);
  const picked = /^\d{4}-\d\d-\d\d$/.test(get('d')) && !Number.isNaN(Date.parse(get('d'))) ? get('d') : today, d = picked > today ? today : picked, to = range === 'day' ? d : today, from = range === 'day' ? d : range === 'all' ? null : addDays(today, 1 - Number(range));
  if (view !== 'sample' && connected && (params.has('refresh') || Date.now() - lastTry > EVERY)) { lastTry = Date.now(); lastError = (await pull(daily)).error ?? ''; }
  const only = Object.fromEntries(['food', 'platform', 'country', 'device'].map(k => [k, get(k).slice(0, 60)])), rows = view === 'sample' ? (await import('./sample.mjs')).sample() : events(view === 'test');
  const r = report(rows, { from, to, only, least: view === 'test' ? 1 : 3, totals: view === 'real' ? totals() : {} }), m = meta();
  return { r, o: { view, range, d, only, connected, error: view === 'real' ? lastError : '', canClear: view === 'test' && rows.length > 0, full: Math.round(100 * (m.total ?? 0) * COLS.length / CELLS), pulled: m.pulled ? new Date(m.pulled).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'never' } };
}
const label = o => [VIEWS[o.view] + (o.view === 'sample' ? ' (made up)' : ''), ...Object.values(o.only).filter(Boolean)].join(', ');
const nameOf = (r, o) => `food-label-atlas-${o.view === 'real' ? '' : `${o.view.toUpperCase()}-`}${r.from}${r.single ? '' : `-to-${r.to}`}`;
// A leading = + - or @ would make a spreadsheet run the text as a formula.
const csv = t => `\ufeff${[t.head, ...t.rows].map(x => x.map(v => { const s = typeof v === 'string' && /^[=+\-@\t]/.test(v) ? `'${v}` : String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; }).join(',')).join('\r\n')}\r\n`;

export const server = () => createServer(async (req, res) => {
  const send = (code, type, body, more = {}) => res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', ...more }).end(body);
  try {
    // Another website must not be able to reach this page by pointing its own name at this computer.
    if (!/^(?:localhost|127\.0\.0\.1):\d+$/.test(req.headers.host ?? '')) return send(403, 'text/plain', 'Not allowed');
    const u = new URL(req.url, 'http://localhost');
    if (req.method === 'POST') { if (u.pathname !== '/clear-tests' || req.headers['x-atlas'] !== '1') return send(403, 'text/plain', 'Not allowed'); clearLocal(); return send(200, 'text/plain', 'ok'); }
    if (u.pathname === '/') { const { r, o } = await options(u.searchParams); return send(200, 'text/html; charset=utf-8', page(r, o)); }
    if (u.pathname === '/excel') { const { r, o } = await options(u.searchParams); return send(200, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', workbook(sheets(r, label(o))), { 'content-disposition': `attachment; filename="${nameOf(r, o)}.xlsx"` }); }
    const m = u.pathname.match(/^\/csv\/([a-z-]+)$/); if (m) { const { r, o } = await options(u.searchParams); if (Object.hasOwn(r.tables, m[1])) return send(200, 'text/csv; charset=utf-8', csv(r.tables[m[1]]), { 'content-disposition': `attachment; filename="${nameOf(r, o)}-${m[1]}.csv"` }); }
    send(404, 'text/plain', 'Not found');
  } catch (e) { console.error(e); if (!res.headersSent) send(500, 'text/plain', 'The dashboard hit a problem. The terminal shows the details.'); }
});

if (import.meta.filename === process.argv[1]) {
  const [, , cmd = 'serve', arg = ''] = process.argv, secret = path.join(HERE, 'collector.private.gs');
  if (cmd === 'serve') server().on('error', e => { console.error(e.code === 'EADDRINUSE' ? `The dashboard is already running: http://localhost:${PORT}` : e.message); process.exit(1); }).listen(PORT, '127.0.0.1', () => console.log(`Telemetry dashboard: http://localhost:${PORT}`));
  else if (cmd === 'init') {
    const c = config(); c.key ??= randomBytes(24).toString('base64url'); saveConfig(c); writeFileSync(secret, collectorCode(c.key)); chmodSync(secret, 0o600);
    console.log('Made telemetry/collector.private.gs with your key filled in. Next: step 2 in telemetry/README.md');
  } else if (cmd === 'connect') {
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(arg)) { console.error("That doesn't look like a web app address. It should be https://script.google.com/macros/s/.../exec"); process.exit(1); }
    if (!config().key) { console.error('Run "npm run telemetry:init" first.'); process.exit(1); }
    saveConfig({ ...config(), endpoint: arg }); writeFileSync(path.join(HERE, 'endpoint.txt'), `${arg}\n`); const r = await pull(daily);
    console.log(r.error ?? 'Connected. Run "npm run site" so the website uses it, then try http://localhost:4321/?test=sheet');
    if (r.error) process.exitCode = 1;
  } else if (cmd === 'excel') {
    const { r, o } = await options(new URLSearchParams({ view: arg, range: 'all', refresh: '1' })), file = path.join(process.env.TELEMETRY_DATA ?? path.join(HERE, 'data'), `${nameOf(r, o)}.xlsx`);
    if (o.error) console.error(o.error); mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, workbook(sheets(r, label(o)))); console.log(`Saved ${existsSync(file) ? file : ''}`);
  } else { console.error('Use: serve, init, connect <address> or excel [real|test|sample]'); process.exit(1); }
}
