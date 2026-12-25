// Made-up visits, so the dashboard can be tried before launch. Built in memory and never saved with real ones.
import { FOODS, FOOD_BY_ID } from '../lib/foods.mjs';
import { QUICK } from '../lib/quick.mjs';
import { fromParams } from '../lib/url.mjs';
import { run } from '../lib/search.mjs';
import { tokens, sortTokens } from '../lib/usage.mjs';
import { load, vocab } from '../build/load.mjs';
import { RULES, cleanEvent } from './schema.mjs';

const BUSY = ['pasta-sauce', 'bread', 'cereal', 'yogurt', 'chips', 'nut-butter', 'bars', 'granola', 'pizza', 'juice'];
const FROM = [['LinkedIn', 'social', 'tag', 'linkedin.com', 'linkedin', 'post', ['strawberry-cereal', 'pasta-sauce'], .3], ['YouTube', 'video', 'tag', 'youtube.com', 'youtube', 'video', ['launch-video'], .18], ['Google', 'search', 'site', 'google.com', '', '', [], .14], ['Nanobits newsletter', 'newsletter', 'tag', '', 'nanobits', 'email', ['issue-12'], .1], ['X (Twitter)', 'social', 'site', 't.co', '', '', [], .06], ['ChatGPT', 'AI assistant', 'site', 'chatgpt.com', '', '', [], .04], ['unknown', 'direct or unknown', 'none', '', '', '', [], .18]];
const ZONES = [['America/New_York', .32], ['America/Chicago', .18], ['America/Los_Angeles', .2], ['America/Denver', .05], ['Asia/Kolkata', .15], ['America/Toronto', .06], ['Australia/Sydney', .04]];
const MACHINE = [['phone', 'iOS', 'Safari', 'small', .38], ['phone', 'Android', 'Chrome', 'small', .2], ['desktop', 'Mac', 'Chrome', 'extra large', .2], ['desktop', 'Windows', 'Edge', 'large', .15], ['tablet', 'iOS', 'Safari', 'medium', .07]];
let kept = null;
export function sample(now = Date.now(), DAYS = 60) {
  const today = new Date(now).toDateString(); if (kept?.today === today) return kept.rows;
  let seed = 20261224; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)], weigh = a => { let x = rnd(); for (const v of a) if ((x -= v.at(-1)) < 0) return v; return a[0]; };
  const menu = new Map(), options = id => { if (!menu.has(id)) menu.set(id, QUICK[id].map(([, p]) => { const q = fromParams(`?${p}`, id), r = run(q, load(id)).results; return { filters: tokens(q, vocab(id)).join(' '), sort: sortTokens(q).join(' '), n: r.length, ids: r.slice(0, 10).map(x => x.id), all: load(id).length }; })); return menu.get(id); };
  const rows = [], midnight = new Date(now); midnight.setHours(0, 0, 0, 0);
  for (let back = DAYS - 1; back >= 0; back--) {
    const day = new Date(midnight); day.setDate(day.getDate() - back);
    const age = DAYS - back, visits = Math.round((14 + age * .7 + (age === 32 ? 60 : age === 33 ? 34 : age === 34 ? 15 : 0)) * ([0, 6].includes(day.getDay()) ? .7 : 1) * (.8 + rnd() * .4)), site = age < 32 ? 'a1b2c3d' : 'b2c3d4e';
    for (let v = 0; v < visits; v++) {
      const hour = weigh([[7, .06], [8, .09], [10, .1], [12, .14], [13, .08], [15, .09], [17, .11], [19, .12], [20, .12], [21, .09]])[0]; let t = day.getTime() + (hour + rnd()) * 36e5; if (t > now) continue;
      const visit = Math.floor(rnd() * 2 ** 48).toString(16).padStart(12, '0'), put = (type, d = {}) => { const r = cleanEvent({ type, visit, t, site, data: '2026-10-29', ...d }, t, RULES); if (r && t <= now) rows.push(r); t += 2000 + rnd() * 9000; };
      const [platform, channel, how, ref, source, medium, posts] = weigh(FROM), [device, os, browser, screen] = weigh(MACHINE), food = rnd() < .7 ? pick(BUSY) : pick(FOODS).id, home = rnd() < .6, post = posts.length ? pick(posts) : '';
      put('visit_start', { page: home ? 'home' : 'food', food: home ? '' : food, platform, channel, how, ref, landing: home ? '/' : `/${food}`, source, medium, campaign: source ? 'launch' : '', content: post, device, os, browser, screen, lang: rnd() < .9 ? 'en-US' : 'es-US', tz: weigh(ZONES)[0] });
      const open = (page, f) => { put('page_view', { page, food: f }); put('performance', { page, food: f, ms: Math.round((device === 'phone' ? 900 : 500) * (.7 + rnd())), ms2: f ? Math.round(180 + rnd() * 400) : '' }); };
      if (home) { open('home', ''); if (rnd() < .3) put('finding_view', { page: 'home', item: 'home', via: 'seen' }); if (rnd() < .3) { put('leave', { page: 'home', ms: 4000 + rnd() * 9000 | 0, pos: 60 }); continue; } if (rnd() < .07) { put('search', { page: 'home', via: 'typed', unused: 0 }); put('food_requested', { page: 'home', item: weigh([['mayonnaise', .35], ['coffee', .25], ['baby food', .2], ['butter', .2]])[0] }); continue; } }
      const page = { page: 'food', food }; open('food', food);
      for (let s = 0; s < 1 + (rnd() < .35); s++) {
        if (rnd() < .22) break;
        if (rnd() < .02) { put('notice_shown'); break; }
        const o = pick(options(food)), odd = rnd() < .2, nil = rnd() < .08;
        put('search', { ...page, filters: nil ? `${o.filters} with:other`.trim() : o.filters, sort: o.sort, count: nil ? 0 : o.n, unused: odd ? 1 : 0, via: rnd() < .85 ? 'typed' : 'link' });
        if (odd) put('unknown_word', { item: weigh([['crunchy', .3], ['glutenfree', .25], ['cheap', .2], ['kids', .15], ['tasty', .1]])[0], food });
        if (nil) { put('no_match', { ...page, filters: `${o.filters} with:other`.trim(), item: 'with:other' }); continue; }
        if (rnd() < .4) { const x = pick(options(food)); put('filter_tap', { ...page, item: (x.filters || x.sort).split(' ')[0], before: o.n, count: Math.max(1, Math.round(o.n * .4)) }); }
        if (rnd() < .45 && o.ids.length) { const i = Math.floor(rnd() ** 2 * o.ids.length); put('product_open', { ...page, item: o.ids[i], pos: i + 1 }); }
        if (rnd() < .08) put('feedback', { ...page, filters: o.filters, item: rnd() < .78 ? 'yes' : 'no' });
      }
      if (rnd() < .25) { put('finding_view', { ...page, item: food, via: 'seen' }); if (rnd() < .2) put('finding_view', { ...page, item: food, via: 'opened' }); }
      if (rnd() < .006) put('error', { ...page, item: 'data did not load' });
      put('leave', { ...page, ms: Math.round(8000 + rnd() ** 2 * 150000), pos: Math.round(30 + rnd() * 70) });
    }
    for (let b = 0; b < rnd() * 6; b++) { const t = day.getTime() + rnd() * 864e5; if (t <= now) rows.push(cleanEvent({ type: 'bot', t, site, data: '2026-10-29' }, t, RULES)); }
  }
  kept = { today, rows }; return rows;
}
