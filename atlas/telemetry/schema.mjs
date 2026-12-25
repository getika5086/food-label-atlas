// The one list of what may be stored. The Google Sheet collector is generated from it, and the local one uses it directly (TR-22).
import { BLOCKED, WORD } from '../lib/usage.mjs';

const ID = '^[a-z0-9-]{1,40}$', NUM = '^\\d{1,8}(?:\\.\\d{1,3})?$', NAME = '^[A-Za-z][A-Za-z ()/-]{0,30}$', TAG = '^[a-z0-9._-]{1,60}$', FILTERS = "^[A-Za-z0-9:.+' -]{1,300}$";
/** Column name → what a value must look like. Anything else is stored as blank. */
export const FIELDS = {
  visit: '^[a-f0-9]{12}$', page: '^(?:home|food|about|other)$', food: ID, filters: FILTERS, sort: FILTERS, count: NUM, before: NUM, unused: NUM, via: '^(?:typed|link|seen|opened)$', item: "^[A-Za-z0-9:.+' -]{1,80}$", pos: NUM, ms: NUM, ms2: NUM,
  platform: NAME, how: '^(?:tag|site|app|none)$', channel: NAME, ref: '^[a-z0-9.-]{1,80}$', landing: '^/[a-z0-9/.-]{0,60}$', source: TAG, medium: TAG, campaign: TAG, content: TAG,
  device: '^(?:phone|tablet|desktop)$', os: NAME, browser: NAME, screen: '^(?:small|medium|large|extra large)$', lang: '^[A-Za-z0-9-]{2,10}$', tz: '^[A-Za-z0-9_+/-]{2,40}$',
};
export const COLS = ['n', 'ts', 'test', 'type', ...Object.keys(FIELDS), 'site', 'data'];
const all = ['visit', 'page', 'food'];
/** Event → the columns it may fill. */
export const TYPES = {
  visit_start: [...all, 'platform', 'how', 'channel', 'ref', 'landing', 'source', 'medium', 'campaign', 'content', 'device', 'os', 'browser', 'screen', 'lang', 'tz'],
  page_view: all, search: [...all, 'filters', 'sort', 'count', 'unused', 'via'], no_match: [...all, 'filters', 'item'], food_requested: [...all, 'item'],
  filter_tap: [...all, 'item', 'before', 'count'], filter_change: [...all, 'item', 'before', 'count'], product_open: [...all, 'item', 'pos'], finding_view: [...all, 'item', 'via'],
  feedback: [...all, 'item', 'filters'], share: all, performance: [...all, 'ms', 'ms2'], leave: [...all, 'ms', 'pos'], error: [...all, 'item'],
  // No visit number, page or device on these three.
  unknown_word: ['item', 'food'], notice_shown: [], bot: [],
};
export const RULES = { FIELDS, COLS, TYPES, WORD, BLOCKED, MAX_EVENTS: 30, MAX_BYTES: 30000, MAX_PER_MINUTE: 1200, KEEP_DAYS: 90 };

/** A clean row, or null. Self-contained on purpose: its text is copied into the Google Sheet collector. */
export function cleanEvent(ev, now, R) {
  if (!ev || typeof ev !== 'object' || !Object.prototype.hasOwnProperty.call(R.TYPES, ev.type)) return null;
  const may = R.TYPES[ev.type], row = { type: ev.type, test: ev.test === '1' ? '1' : '' };
  // Trust the visitor's clock only within a day of ours.
  row.ts = new Date(typeof ev.t === 'number' && Math.abs(ev.t - now) < 864e5 ? ev.t : now).toISOString();
  Object.keys(R.FIELDS).forEach(function (k) { const v = ev[k] === undefined || ev[k] === null ? '' : String(ev[k]); row[k] = may.indexOf(k) >= 0 && new RegExp(R.FIELDS[k]).test(v) ? v : ''; });
  if (may.indexOf('visit') >= 0 && !row.visit) return null;
  // Events without a visit number keep only the hour, so their time can't be matched to a visit's.
  if (may.indexOf('visit') < 0) row.ts = row.ts.slice(0, 13) + ':00:00.000Z';
  if (ev.type === 'unknown_word' && (!new RegExp(R.WORD).test(row.item) || new RegExp(R.BLOCKED).test(row.item))) return null;
  row.site = /^[a-f0-9]{7}$/.test(ev.site) ? ev.site : ''; row.data = /^\d{4}-\d\d-\d\d$/.test(ev.data) ? ev.data : '';
  return row;
}
