// Counts visits without cookies or accounts. What is recorded, and what never is: see "Privacy" on the About page.
import { platformOf } from '/lib/platforms.mjs';
import { inEurope, isBot, deviceOf } from '/lib/usage.mjs';

const conf = document.querySelector('meta[name=visits]')?.dataset ?? {}, params = new URLSearchParams(location.search), here = /^(?:localhost|127\.0\.0\.1)$/.test(location.hostname);
const store = (box, k, v) => { try { return v === undefined ? box().getItem(k) : v === null ? box().removeItem(k) : box().setItem(k, v); } catch { return null; } };
const local = (k, v) => store(() => localStorage, k, v), tab = (k, v) => store(() => sessionStorage, k, v);

// ?test=on records your own visits as tests, ?test=sheet sends them through the real collector, ?test=off stops. ?me=on leaves this browser out.
const t = params.get('test'); if (['on', 'sheet'].includes(t)) { if (local('fla-test') !== t) tab('fla-visit', null); local('fla-test', t); } else if (t === 'off') { local('fla-test', null); tab('fla-visit', null); }
const me = params.get('me'); if (me === 'on') local('fla-me', '1'); else if (me === 'off') local('fla-me', null);
const test = local('fla-test'), tags = Object.fromEntries(['source', 'medium', 'campaign', 'content'].map(k => [k, (params.get(`utm_${k}`) ?? '').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 60)]));
// Tags come off the address, so a copied link doesn't pass on the wrong source.
const extra = [...params.keys()].filter(k => k.startsWith('utm_') || k === 'test' || k === 'me');
if (extra.length) { const rest = location.search.slice(1).split('&').filter(p => !extra.includes(decodeURIComponent(p.split('=')[0]))).join('&'); history.replaceState(history.state, '', location.pathname + (rest ? `?${rest}` : '') + location.hash); }

const to = here && test !== 'sheet' ? '/collect' : conf.to, tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '', ua = navigator.userAgent;
const optedOut = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1';
const on = Boolean(to) && (test ? true : !here && !local('fla-me') && !optedOut && !inEurope(tz));
const queue = window.flaq ?? [];
if (!on) window.flaq = { push() {} }; else start();

if (test) {
  const b = document.createElement('a'); b.className = 'testing'; b.href = `${location.pathname}?test=off`;
  b.textContent = to ? 'Test mode: recording your visit · turn off' : 'Test mode: no collector set up yet · turn off'; document.body.append(b);
}

function start() {
  const page = document.body.dataset.food ? 'food' : location.pathname === '/' ? 'home' : location.pathname.startsWith('/about') ? 'about' : 'other', food = document.body.dataset.food ?? '';
  let out = [], timer = 0, sent = 0, data, loaded, perf = false;
  const send = () => { clearTimeout(timer); timer = 0; if (!out.length) return; const body = JSON.stringify({ e: out.splice(0, 30) }); if (!navigator.sendBeacon?.(to, new Blob([body], { type: 'text/plain' }))) fetch(to, { method: 'POST', body, mode: 'no-cors', keepalive: true, headers: { 'content-type': 'text/plain' } }).catch(() => {}); if (out.length) send(); };
  const put = (type, d = {}) => { if (sent++ > 300) return; out.push({ t: Date.now(), type, test: test ? '1' : '', site: conf.site, data: conf.data, ...d }); if (!timer) timer = setTimeout(send, 3000); };
  // Automated visitors are counted, with nothing else about them.
  if (!test && (navigator.webdriver || isBot(ua))) { window.flaq = { push() {} }; put('bot'); return; }
  let visit = tab('fla-visit'); const first = !visit;
  if (first) { visit = [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, '0')).join(''); tab('fla-visit', visit); }
  const track = (type, d = {}) => {
    if (type === 'data') { data = d.ms; speed(); return; }
    if (type === 'notice_shown') { put(type); return; }
    if (type === 'unknown_word') { // At most once per tab, and never with the visit it came from.
      const had = (tab('fla-words') ?? '').split(' '); if (had.includes(d.item)) return; tab('fla-words', [...had, d.item].join(' ').trim()); put(type, { item: d.item, food: d.food ?? food }); return;
    }
    put(type, { visit, page, food, ...d });
  };
  if (first) {
    let ref = ''; try { ref = new URL(document.referrer).hostname.replace(/^www\./, ''); if (ref === location.hostname) ref = ''; } catch { /* no referrer */ }
    track('visit_start', { ...platformOf({ tag: tags.source, ref, ua }), ref, landing: location.pathname, ...tags, ...deviceOf(ua, innerWidth, navigator.maxTouchPoints > 1), lang: (navigator.language ?? '').slice(0, 10), tz });
  }
  track('page_view');

  const speed = (now = false) => { if (perf || loaded === undefined || (food && data === undefined && !now)) return; perf = true; track('performance', { ms: loaded, ...(data === undefined ? {} : { ms2: data }) }); };
  const ready = () => setTimeout(() => { const n = performance.getEntriesByType('navigation')[0]; loaded = Math.round(n?.loadEventEnd ?? performance.now()); speed(); }, 0);
  document.readyState === 'complete' ? ready() : addEventListener('load', ready);

  let since = document.visibilityState === 'visible' ? Date.now() : 0, deep = 0;
  const depth = () => { const h = document.documentElement; deep = Math.max(deep, Math.min(100, Math.round(100 * (scrollY + innerHeight) / h.scrollHeight))); };
  addEventListener('scroll', depth, { passive: true });
  const leave = () => { if (!since) return; depth(); const ms = Date.now() - since; since = 0; speed(true); if (ms > 500) track('leave', { ms: Math.min(ms, 36e5), pos: deep }); send(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); else since = Date.now(); }); addEventListener('pagehide', leave);

  const panel = document.querySelector('.panel'), finding = food || 'home';
  if (panel) {
    const seen = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { seen.disconnect(); track('finding_view', { item: finding, via: 'seen' }); } }, { threshold: .4 }); seen.observe(panel);
    panel.addEventListener('click', e => { if (e.target.closest('a')) track('finding_view', { item: finding, via: 'opened' }); });
  }
  const failed = new Set(), oops = item => { if (failed.size < 5 && !failed.has(item)) { failed.add(item); track('error', { item }); } };
  const file = (src, line) => `script ${String(src ?? '').split('/').pop().split('?')[0].replace(/[^a-z0-9.-]/gi, '').slice(0, 40)}:${line || 0}`;
  addEventListener('error', e => oops(e.target !== window && e.target?.tagName ? 'file did not load' : file(e.filename, e.lineno)), true);
  addEventListener('unhandledrejection', () => oops('script promise'));
  window.flaq = { push: x => track(...x) }; for (const x of queue) track(...x);
}
