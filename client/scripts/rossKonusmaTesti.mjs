// Geliştirme aracı (ross): Scout Chief (44479) ve Hemes (45034) konuşmalarını diyalog penceresinde açar. Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(3000);
for (const [ad, no, dosya] of [['[White Shadow] Scout Chief', 44479, 'scout'], ['[Peddler]Hemes', 45034, 'hemes']]) {
  await s.evaluate(([ad, no]) => window.ke.arayuz().diyalogGoster(ad, no, []), [ad, no]); await s.waitForTimeout(1500);
  console.log(dosya, JSON.stringify(await s.evaluate(() => [...document.querySelectorAll('.ui-pencere:not(.kapali)')].map((e) => e.innerText).join('|').slice(0, 200))));
  await s.screenshot({ path: `${k}/b_${dosya}.png`, clip: { x: 560, y: 220, width: 480, height: 360 } }); await s.evaluate(() => window.ke.arayuz().diyalogKapat());
}
await s.close(); await t.close();
