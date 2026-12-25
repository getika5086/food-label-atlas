import { parseQuery } from '/lib/search.mjs';
import { toParams } from '/lib/url.mjs';
import { FOODS, FOOD_BY_ID } from '/lib/foods.mjs';
import { ALLERGY, esc } from '/lib/text.mjs';
import { safeWords } from '/lib/usage.mjs';

/** Notes something for visits.js. The page works the same if that file is blocked or fails. */
export const track = (type, details) => { (window.flaq ??= []).push([type, details]); };
export const trackWords = (words, text, food) => { for (const item of safeWords(words, text)) track('unknown_word', { item, food }); };

// Foods people may ask for that this version leaves out (BRD 8.2). Longer names first.
const LATER = ['baby food', 'coconut water', 'rice cakes', 'cooking spray', 'cookie dough', 'pizza dough', 'pie crust', 'chewing gum', 'cocktail sauce', 'mayonnaise', 'mayo', 'butter', 'eggs', 'coffee', 'beer', 'wine', 'flour', 'vitamins', 'pet food'];
const POPULAR = ['cereal', 'bread', 'yogurt', 'chips', 'cookies', 'cheese', 'juice', 'soup', 'pizza', 'ice-cream'];

export function ask(text, pageFood, vocab) {
  const q = parseQuery(text, { food: pageFood, ...(vocab ? { vocab } : {}) });
  // On the pasta sauce page, "sauce" is already understood.
  if (q.food && q.food === pageFood) { const own = FOODS.find(f => f.id === q.food).name.toLowerCase(); q.unused = q.unused.filter(w => !own.split(/[^a-z]+/).includes(w)); }
  if (!q.food) return { q, url: null };
  // What was not understood stays in this tab for one page load. It never goes in the address.
  sessionStorage.setItem('asked', JSON.stringify({ food: q.food, unused: q.unused.slice(0, 5), corrected: q.corrected, notice: q.notice, text }));
  return { q, url: `/${q.food}${toParams(q)}` };
}
export function wireAsk(form, { food = null, onLocal, vocab } = {}) {
  const input = form.querySelector('input'), help = document.getElementById('ask-help');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim(); if (!text) { input.focus(); return; }
    const { q, url } = ask(text, food, vocab);
    if (url) { if (onLocal && q.food === food) onLocal(url); else location.href = url; return; }
    const later = LATER.find(w => new RegExp(`\\b${w}\\b`, 'i').test(text));
    if (q.notice) track('notice_shown'); else { track('search', { food: '', via: 'typed', unused: q.unused.length }); if (later) track('food_requested', { item: later.toLowerCase() }); else trackWords(q.unused, text, ''); }
    help.innerHTML = `${q.notice ? `<p class="note strong" role="alert">${esc(ALLERGY)}</p>` : ''}<p><strong>${later ? `We don't cover ${esc(later)} yet.` : 'Which food?'}</strong> Pick one we have:</p><div class="chips">${POPULAR.map(id => `<a class="chip" href="/${id}">${esc(FOOD_BY_ID.get(id).name)}</a>`).join('')}<a class="chip" href="/#foods">See all ${FOODS.length} foods</a></div>`;
    help.hidden = false;
  });
}
