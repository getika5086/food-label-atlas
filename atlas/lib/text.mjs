import { NUTRIENTS } from './search.mjs';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const int = n => Math.round(n).toLocaleString('en-US');
export const amount = (v, n) => { if (v === undefined || Number.isNaN(v)) return 'not listed'; const u = NUTRIENTS[n].unit; const x = n === 'kcal' || n === 'sodium' ? int(v) : String(Math.round(v * 10) / 10); return u ? `${x} ${u}` : x; };
export const plural = s => (/(?:s|sh|ch)$/.test(s) ? s : `${s}s`);
export const month = d => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
export const DISCLAIMER = 'Based on USDA label data. Recipes change. Check the package.';
export const ALLERGY = "This site can't tell you whether a food is safe for an allergy. Labels here may be old and may leave out cross-contact warnings. Use the current package and ask the manufacturer.";
/** USDA uses placeholders when no brand was given. "Brandless" is a real brand. */
export const brandName = b => (!b || /^(?:n\/?a|unbranded|not a branded item|mixed brand|none|unknown)$/i.test(b.trim()) ? 'Brand not listed' : b);
