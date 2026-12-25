// Draws the picture shown when a link is shared: site/share.png, 1200 by 630. Needs Google Chrome.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { jars } from '../lib/draw.mjs';
import { HEADLINE, SHARE, SHARE_FACT } from './home.mjs';

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', out = fileURLToPath(new URL('../site/share.png', import.meta.url)), dir = mkdtempSync(path.join(tmpdir(), 'share-'));
writeFileSync(path.join(dir, 'share.html'), `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600&family=Inter:wght@600&display=block">
<style>*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#FCF8F2;color:#241814;display:grid;grid-template-columns:600px 1fr;gap:60px;align-items:center;padding:0 72px;font:600 30px/1.35 Inter,sans-serif}
.brand{font:600 32px 'Inter Tight',Inter,sans-serif;letter-spacing:-.02em;display:flex;align-items:center;gap:18px;margin-bottom:36px}.brand i{width:18px;height:18px;border-radius:3px;background:#E0B46C;transform:rotate(45deg)}
h1{font:600 78px/1.05 'Inter Tight',Inter,sans-serif;letter-spacing:-.045em;margin:0}h1 span{color:#A3341F;text-decoration:underline;text-decoration-color:#E0B46C;text-decoration-thickness:.075em;text-underline-offset:.13em;text-decoration-skip-ink:none}svg{display:block;width:100%;height:auto}p{margin:24px 0 0;text-wrap:balance}</style>
<div><div class="brand"><i></i>Food Label Atlas</div><h1>${HEADLINE[0]} <span>${HEADLINE[1]}</span></h1></div><div>${jars(SHARE.of, SHARE.n, 28)}<p>${SHARE_FACT}</p></div>`);
try { execFileSync(chrome, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=8000', `--user-data-dir=${path.join(dir, 'profile')}`, `--screenshot=${out}`, `file://${path.join(dir, 'share.html')}`], { stdio: 'ignore', timeout: 45000 }); }
finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
writeFileSync(new URL('../site/share.txt', import.meta.url), `${HEADLINE.join(' ')}. ${SHARE_FACT}\n`);
console.log(`Saved site/share.png (${Math.round(statSync(out).size / 1024)} KB): ${SHARE_FACT}`);
