// Geliştirme aracı: karakter seçim ekranında ok/Start düğmelerinin üstünde başka bir öğe var mı (elementFromPoint).
import { chromium } from 'playwright-core';
const { KO_HESAP: h, KO_SIFRE: p } = process.env;
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0]; const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
await s.goto('http://localhost:5173/?giris=1&harita=14th_oldmoradon'); await s.waitForSelector('input[type=password]', { timeout: 120000 }); await s.waitForTimeout(800);
await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await s.waitForTimeout(1200); await s.dblclick('[data-sunucu]'); await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 40000 }); await s.waitForTimeout(2500);
const r = await s.evaluate(() => [[647+24, 676+12 ], [585+24, 688], [1222, 351], [1222, 374]].map(([x, y]) => { const e = document.elementFromPoint(x, y); const zinc = []; for (let n = e; n; n = n.parentElement) zinc.push(n.tagName + (n.dataset?.id ? '#' + n.dataset.id : '') + '.' + (n.className || '') + '/z=' + getComputedStyle(n).zIndex + '/pe=' + getComputedStyle(n).pointerEvents); return zinc.slice(0, 6).join(' < '); }));
console.log(r.join('\n')); await s.close(); await t.close();
