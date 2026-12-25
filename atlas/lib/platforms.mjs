// Where a visit came from. To add a platform, add one line: [name, channel, referring sites, tag names, names used by in-app browsers].
export const PLATFORMS = [
  ['LinkedIn', 'social', ['linkedin.com', 'lnkd.in'], ['linkedin'], ['LinkedInApp']],
  ['YouTube', 'video', ['youtube.com', 'youtu.be'], ['youtube', 'yt'], []],
  ['X (Twitter)', 'social', ['x.com', 'twitter.com', 't.co'], ['x', 'twitter'], ['Twitter']],
  ['Instagram', 'social', ['instagram.com'], ['instagram', 'ig'], ['Instagram']],
  ['Threads', 'social', ['threads.net', 'threads.com'], ['threads'], ['Barcelona']],
  ['Facebook', 'social', ['facebook.com', 'fb.com', 'fb.me'], ['facebook', 'fb'], ['FBAN', 'FBAV']],
  ['TikTok', 'video', ['tiktok.com'], ['tiktok'], ['musical_ly', 'BytedanceWebview']],
  ['Reddit', 'social', ['reddit.com', 'redd.it'], ['reddit'], []],
  ['WhatsApp', 'social', ['whatsapp.com', 'wa.me'], ['whatsapp'], []],
  ['Hacker News', 'social', ['news.ycombinator.com'], ['hackernews', 'hn'], []],
  ['Product Hunt', 'social', ['producthunt.com'], ['producthunt'], []],
  ['Nanobits newsletter', 'newsletter', ['nanobits.com'], ['nanobits'], []],
  ['ChatGPT', 'AI assistant', ['chatgpt.com', 'chat.openai.com'], ['chatgpt', 'chatgpt.com', 'openai'], []],
  ['Claude', 'AI assistant', ['claude.ai'], ['claude', 'claude.ai'], []],
  ['Perplexity', 'AI assistant', ['perplexity.ai'], ['perplexity'], []],
  ['Google', 'search', ['google.com'], ['google'], []],
  ['Bing', 'search', ['bing.com'], ['bing'], []],
];
const onSite = (host, site) => host === site || host.endsWith(`.${site}`);
/** The first rule that gives an answer wins, and `how` says which one it was. Never a guess. */
export function platformOf({ tag = '', ref = '', ua = '' }) {
  const t = tag.toLowerCase();
  if (t) { const p = PLATFORMS.find(p => p[3].includes(t)); return p ? { platform: p[0], channel: p[1], how: 'tag' } : { platform: 'other', channel: 'other site', how: 'tag' }; }
  if (ref) { const p = PLATFORMS.find(p => p[2].some(s => onSite(ref, s))) ?? (/^(?:www\.)?google\.[a-z.]{2,6}$/.test(ref) ? PLATFORMS.find(p => p[0] === 'Google') : null); return p ? { platform: p[0], channel: p[1], how: 'site' } : { platform: 'other', channel: 'other site', how: 'site' }; }
  const app = PLATFORMS.find(p => p[4].some(s => ua.includes(s)));
  return app ? { platform: app[0], channel: app[1], how: 'app' } : { platform: 'unknown', channel: 'direct or unknown', how: 'none' };
}
