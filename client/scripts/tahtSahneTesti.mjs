// Geliştirme aracı: taht salonu — 3 tahta, hover, ◀ ▶ ve kalkış. KO_HESAP/KO_SIFRE (test hesabı). Kullanım: node scripts/tahtSahneTesti.mjs <klasör> [senaryo: goruntu|hover|oklar|kalk]
import { chromium } from 'playwright-core';
const klasor = process.argv[2] ?? '.'; const sen = process.argv[3] ?? 'goruntu'; const { KO_HESAP: h, KO_SIFRE: p } = process.env;
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0] ?? await t.newContext(); const s = await ctx.newPage(); const [VW, VH] = (process.env.KO_VP ?? '1280x720').split('x').map(Number); await s.setViewportSize({ width: VW, height: VH });
const log = []; s.on('pageerror', (e) => log.push('HATA ' + e.message)); s.on('console', (m) => { if (m.type() === 'error') log.push('console ' + m.text().slice(0, 200)); });
await s.goto('http://localhost:5173/?unut=1&giris=1'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.removeItem('ke_giris_sifre'); } catch {} });
await s.goto('http://localhost:5173/?giris=1&harita=14th_oldmoradon&sessiz');
await s.waitForSelector('input[type=password]', { timeout: 120000 }); await s.waitForTimeout(800);
await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await s.waitForTimeout(1200); await s.dblclick('[data-sunucu]');
await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 40000 });
await s.waitForFunction(() => globalThis.keSahne && globalThis.keSahne.durum().klipler.some((k) => k), null, { timeout: 40000 }).catch(() => log.push('model yüklenmedi'));
await s.waitForTimeout(2500);
const durum = () => s.evaluate(() => globalThis.keSahne.durum());
const foto = (ad) => s.screenshot({ path: `${klasor}/${ad}.png` });
console.log('ilk', JSON.stringify(await durum())); await foto('a_genel');
if (sen === 'hover') {
  for (const [ad, x, y] of [['orta', 640, 420], ['sol', 330, 420], ['sag', 950, 420]]) { await s.mouse.move(x, y); await s.waitForTimeout(1200); console.log('hover', ad, JSON.stringify((await durum()).bakis.map((v) => +v.toFixed(2)))); await foto('h_' + ad); }
  await s.mouse.move(640, 100); await s.waitForTimeout(1200); console.log('hover yok', JSON.stringify((await durum()).bakis.map((v) => +v.toFixed(2))));
}
if (sen === 'oklar') {
  await s.locator('[data-id=btn_left]').last().click(); await s.waitForTimeout(2000); console.log('sol', JSON.stringify(await durum())); await foto('o_sol');
  await s.locator('[data-id=btn_right]').last().click(); await s.waitForTimeout(2000); await s.locator('[data-id=btn_right]').last().click(); await s.waitForTimeout(2000); console.log('sag', JSON.stringify(await durum())); await foto('o_sag');
  await s.locator('[data-id=btn_left]').last().click(); await s.waitForTimeout(2000); console.log('orta', JSON.stringify(await durum()));
}
if (sen === 'bos') { // boş tahta geç, hover ışığı, tahta tıklayınca Create
  await s.locator('[data-id=btn_right]').last().click(); await s.waitForTimeout(2200); await foto('b_bos');
  await s.mouse.move(VW / 2, VH * 0.58); await s.waitForTimeout(1200); console.log('bos hover', JSON.stringify((await durum()).bakis)); await foto('b_hover');
  await s.mouse.click(VW / 2, VH * 0.58); await s.waitForTimeout(2500); await foto('b_create');
}
if (sen === 'kalk') {
  await s.mouse.click(640, 420); await s.waitForTimeout(1200); await foto('k_1'); console.log('k1', JSON.stringify(await durum()));
  await s.waitForTimeout(1500); await foto('k_2'); await s.waitForTimeout(1500); await foto('k_3');
  await s.waitForFunction(() => /^KoTest/.test(window.ke?.oyuncu?.ad ?? ''), null, { timeout: 60000 }).catch(() => log.push('oyuna girilemedi'));
  console.log('girilen', await s.evaluate(() => window.ke?.oyuncu?.ad));
}
console.log(log.join('\n')); await s.close(); await t.close();
