// Geliştirme aracı (ross): portal seçim halkası + ölüm kutusu görüntüsü (çevrimdışı, Moradon). Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const hata = []; s.on('pageerror', (e) => hata.push(e.message));
await s.setViewportSize({ width: 1280, height: 720 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.kapilar, null, { timeout: 180000 }); await s.waitForTimeout(3500);
const bilgi = await s.evaluate(() => window.ke.kapilar.map((x) => ({ i: x.indeks, x: +x.konum.x.toFixed(1), z: +x.konum.y.toFixed(1), r: +x.yaricap.toFixed(2) })));
console.log(JSON.stringify(bilgi));
for (let n = 0; n < Math.min(2, bilgi.length); n++) {
  await s.evaluate((n) => { const kp = window.ke.kapilar[n]; window.ke.oyuncu.isinla(kp.konum.x - 1.5, kp.konum.y + 3.5, window.ke.arazi); }, n);
  await s.waitForTimeout(3500); const px = await s.evaluate((n) => { const kp = window.ke.kapilar[n], v = kp.kutu.position.clone(); v.y -= 1.5; v.project(window.ke.kamera.kamera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, n); await s.mouse.click(px[0], px[1]); await s.waitForTimeout(700); // portala sol tık: seçer
  await s.mouse.move(900, 100); await s.evaluate(() => { const a = window.ke.arayuz().b.kok; a.style.visibility = 'hidden'; }); await s.screenshot({ path: `${k}/portal_halka_${n}.png` });
}
await s.evaluate(() => { const a = window.ke.arayuz().b.kok; a.style.visibility = ''; });
await s.evaluate(async () => { const { olumKutusuAc } = await import('/src/arayuz/davetPenceresi.ts'); await olumKutusuAc(document.body, () => {}); });
await s.waitForTimeout(600); await s.screenshot({ path: `${k}/olum_kutusu.png` });
await s.setViewportSize({ width: 900, height: 900 }); await s.waitForTimeout(400); await s.screenshot({ path: `${k}/olum_kutusu_dar.png` });
console.log(JSON.stringify(hata)); await s.close(); await t.close();
