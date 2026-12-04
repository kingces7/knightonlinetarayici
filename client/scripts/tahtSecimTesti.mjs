// Geliştirme aracı: gerçek giriş ekranı → karakter seçim sahnesi (taht) → sağ ok → Start; hangi karakterle girildiğini ve ekran görüntülerini verir.
// Kullanım: KO_HESAP=.. KO_SIFRE=.. node scripts/tahtSecimTesti.mjs <klasör> [kac sağ ok]
import { chromium } from 'playwright-core';
const klasor = process.argv[2] ?? '.'; const ok = Number(process.argv[3] ?? 1); const { KO_HESAP: h, KO_SIFRE: p } = process.env;
const t = await chromium.connectOverCDP(process.env.KO_CDP ?? 'http://127.0.0.1:9333');
const ctx = t.contexts()[0] ?? await t.newContext(); const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
const log = []; s.on('response', (r) => { if (r.status() >= 400) log.push('HTTP ' + r.status() + ' ' + r.url()); }); s.on('pageerror', (e) => log.push('HATA ' + e.message)); s.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(m.type() + ' ' + m.text().slice(0, 200)); });
await s.goto('http://localhost:5173/?unut=1&giris=1'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.removeItem('ke_giris_sifre'); } catch {} });
await s.goto('http://localhost:5173/?giris=1&harita=14th_oldmoradon');
await s.waitForSelector('input[type=password]', { timeout: 120000 }); await s.waitForTimeout(800);
await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await s.waitForTimeout(1200);
await s.dblclick('[data-sunucu]'); await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 40000 }); await s.waitForTimeout(3000); // sunucu seçimi → karakter seçimi
await s.screenshot({ path: `${klasor}/taht_1.png` });
const bilgi = () => s.evaluate(() => [...document.querySelectorAll('.ui-yazi')].map((e) => e.textContent.trim()).filter((x) => /^Ko/.test(x)).join(','));
console.log('ilk bilgi:', await bilgi());
for (let i = 0; i < ok; i++) { await s.locator('[data-id=btn_right]').last().click(); await s.waitForTimeout(2500); console.log('sağ ok sonrası:', await bilgi()); }
await s.screenshot({ path: `${klasor}/taht_2.png` });
await s.keyboard.press('Enter');
await s.waitForFunction(() => /^KoTest/.test(window.ke?.oyuncu?.ad ?? ''), null, { timeout: 90000 }).catch(() => console.log('OYUNA GİRİLEMEDİ'));
console.log('girilen karakter:', await s.evaluate(() => window.ke?.oyuncu?.ad));
console.log(log.join('\n')); await s.close(); await t.close();
