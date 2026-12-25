// What may be recorded about a question. Used by the website, the tests and the private tools, so the rules are the same everywhere (BRD 9.4).
/** Health and personal words. Never recorded, whatever the visitor typed. */
export const BLOCKED = '^(?:diabet|prediabet|insulin|pregnan|trimester|breastfeed|nursing|cancer|chemo|tumou?r|cholesterol|hypertens|celiac|coeliac|allerg|anaphyla|intoleran|disease|disorder|syndrome|illness|sick|patient|doctor|medic|medicine|surgery|health|kidney|renal|liver|cardiac|stroke|gout|crohn|colitis|ibs$|ibd$|gerd$|reflux|thyroid|pcos$|hiv$|aids$|asthma|arthritis|eczema|psoriasis|epilep|seizure|autis|adhd$|depress|anxiet|bipolar|dementia|alzheimer|anorex|bulimi|obes|overweight|bariatric|ozempic|wegovy|semaglutid|metformin|statin|ssn$|passport|password|phone|address|email|gmail|yahoo|hotmail|outlook)';
const blocked = new RegExp(BLOCKED);
export const WORD = '^[a-z]{3,30}$';
const plain = new RegExp(WORD);
/** Up to 5 single words, letters only. Nothing at all if the text looks like contact or account details. */
export function safeWords(words, text = '') {
  if (/@|https?:|www\.|(?:\d[ -]?){6,}/i.test(text)) return [];
  return [...new Set(words.map(w => w.toLowerCase()))].filter(w => plain.test(w) && !blocked.test(w)).slice(0, 5);
}
/** A question as understood filters, such as "without:palm-oil low:sodium". A word the food's labels don't use is replaced by "other". */
export function tokens(q, known) {
  const seen = w => known.has(w) || known.names?.has(w) || known.brands?.has(w);
  const word = s => { const ws = s.toLowerCase().split(/[ -]+/); return ws.every(w => /^[a-z']{2,30}$/.test(w) && !blocked.test(w) && (seen(w) || seen(w.replace(/e?s$/, '')) || seen(`${w}s`))) ? ws.join('-') : 'other'; };
  const id = x => (x.startsWith('word:') ? word(x.slice(5)) : x);
  const one = f => (f.type === 'only' ? `only:${f.ids.map(id).join('+')}` : f.id ? `${f.type}:${id(f.id)}` : f.word ? `${f.type}:${word(f.word)}` : f.type === 'noAddedSugar' ? 'no-added-sugar' : `${f.type}:${f.nutrient}${f.value === undefined ? '' : `.${f.value}`}`);
  return [...(q.kind ? [`kind:${q.kind.replaceAll(' ', '-')}`] : []), ...q.filters.map(one), ...(q.position ? [`where:${q.position.nutrient}`] : []), ...(q.includeUnclear ? ['include-unclear'] : [])];
}
export const sortTokens = q => q.sorts.map(s => `${s.dir === 'desc' ? 'most' : 'least'}:${s.nutrient}`);
/** Europe is left out until the consent question in BRD 14 is answered. */
export const inEurope = tz => /^(?:Europe\/|Atlantic\/(?:Azores|Canary|Faroe|Faeroe|Madeira|Reykjavik)|Africa\/Ceuta|Asia\/(?:Nicosia|Famagusta)|Arctic\/|GB$|Eire$|Iceland$|Portugal$|Poland$|CET$|MET$|EET$|WET$)/.test(tz);
export const isBot = ua => /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i.test(ua);
export function deviceOf(ua, width, touch = false) {
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch), has = r => r.test(ua);
  return {
    device: ipad || (has(/Android/) && !has(/Mobile/)) || has(/Tablet/) ? 'tablet' : has(/Mobi|iPhone|iPod/) ? 'phone' : 'desktop',
    os: ipad || has(/iPhone|iPod/) ? 'iOS' : has(/Android/) ? 'Android' : has(/Mac OS X/) ? 'Mac' : has(/Windows/) ? 'Windows' : has(/CrOS/) ? 'ChromeOS' : has(/Linux/) ? 'Linux' : 'Other',
    browser: has(/Edg/) ? 'Edge' : has(/OPR\//) ? 'Opera' : has(/SamsungBrowser/) ? 'Samsung' : has(/Firefox|FxiOS/) ? 'Firefox' : has(/Chrome|CriOS/) ? 'Chrome' : has(/Safari/) ? 'Safari' : 'Other',
    screen: width < 480 ? 'small' : width < 900 ? 'medium' : width < 1400 ? 'large' : 'extra large',
  };
}
