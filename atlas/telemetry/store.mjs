// Events kept on this computer, in telemetry/data/ (never in the website or in git).
import { appendFileSync, chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { RULES, cleanEvent } from './schema.mjs';

export const HERE = fileURLToPath(new URL('./', import.meta.url));
const DATA = process.env.TELEMETRY_DATA ?? path.join(HERE, 'data'), CONFIG = path.join(HERE, 'config.json');
const at = f => path.join(DATA, f);
const json = (f, other) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : other);
const save = (f, text) => { writeFileSync(`${f}.new`, text); renameSync(`${f}.new`, f); };
export const config = () => json(CONFIG, {});
export function saveConfig(c) { writeFileSync(CONFIG, JSON.stringify(c, null, 1)); chmodSync(CONFIG, 0o600); }
export const meta = () => json(at('meta.json'), { after: 0, pulled: 0, total: 0 });
const lines = f => (existsSync(at(f)) ? readFileSync(at(f), 'utf8').split('\n').filter(Boolean).flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }) : []);
const append = (f, rows) => { if (!rows.length) return; mkdirSync(DATA, { recursive: true }); appendFileSync(at(f), rows.map(r => `${JSON.stringify(Object.fromEntries(Object.entries(r).filter(([, v]) => v !== '')))}\n`).join('')); };
const fresh = r => r.ts >= new Date(Date.now() - RULES.KEEP_DAYS * 864e5).toISOString();

/** Real visits, or your own test visits. Never both. */
export const events = test => (test ? [...lines('local.jsonl'), ...lines('sheet.jsonl').filter(r => r.test)] : lines('sheet.jsonl').filter(r => !r.test));
/** Used by the preview server: test visits on this computer. Everything it stores is marked as a test. */
export function collect(text) {
  if (text.length > RULES.MAX_BYTES) return 0;
  let body; try { body = JSON.parse(text); } catch { return 0; }
  const now = Date.now(), rows = (Array.isArray(body?.e) ? body.e.slice(0, RULES.MAX_EVENTS) : []).map(e => cleanEvent(e, now, RULES)).filter(Boolean).map(r => ({ ...r, test: '1' }));
  append('local.jsonl', rows); return rows.length;
}
export const clearLocal = () => { if (existsSync(at('local.jsonl'))) save(at('local.jsonl'), ''); };
export const totals = () => json(at('daily.json'), {});

/** Fetches rows added to the sheet since last time. */
async function fetchNew() {
  const c = config(); if (!c.endpoint || !c.key) return { off: true };
  const m = meta(); let added = 0;
  try {
    for (let i = 0; i < 60; i++) {
      const res = await fetch(c.endpoint, { method: 'POST', body: JSON.stringify({ read: c.key, after: m.after }), headers: { 'content-type': 'text/plain' }, signal: AbortSignal.timeout(60_000) });
      const d = await res.json(); if (!Array.isArray(d.rows)) return { added, error: d.error === 'forbidden' ? "The sheet didn't accept the key. Paste the collector again and deploy a new version." : 'The sheet gave an unexpected answer.' };
      const rows = d.rows.map(r => Object.fromEntries(d.cols.map((k, j) => [k, String(r[j] ?? '')])));
      append('sheet.jsonl', rows); if (rows.length) m.after = Number(rows.at(-1).n);
      added += rows.length; Object.assign(m, { pulled: Date.now(), total: d.total }); mkdirSync(DATA, { recursive: true }); save(at('meta.json'), JSON.stringify(m));
      if (rows.length < 5000) break;
    }
  } catch (e) { return { added, error: `Could not reach the sheet (${e.name === 'TimeoutError' ? 'it took too long' : 'check the connection'}).` }; }
  return { added };
}
let busy = null;
/** `daily` turns events into totals per day. Totals outlive the events, which go after 90 days (TR-9). */
export function pull(daily) { return (busy ??= sync(daily).finally(() => { busy = null; })); }
async function sync(daily) {
  const r = await fetchNew();
  for (const f of ['sheet.jsonl', 'local.jsonl']) {
    const rows = lines(f), keep = rows.filter(fresh);
    if (f === 'sheet.jsonl' && rows.length) save(at('daily.json'), JSON.stringify({ ...totals(), ...oldest(daily(rows.filter(x => !x.test)), totals()) }));
    if (keep.length < rows.length) save(at(f), keep.map(x => `${JSON.stringify(x)}\n`).join(''));
  }
  return r;
}
/** The first day still on file may already have lost its morning, so never lower a saved total. */
const oldest = (now, had) => Object.fromEntries(Object.entries(now).filter(([d, t]) => !had[d] || t.events >= had[d].events));
