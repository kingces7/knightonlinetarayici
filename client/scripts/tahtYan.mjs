// Geliştirme aracı: her ırk × 3 tahta TAM KARE (ayaklar görünüyor mu). Giysi: tam set. SAHNE_AYAR'ı adresten ezmek için ky/by/yan (taht-test.html). node scripts/tahtYan.mjs <klasör> <dosyaAdı> [ek sorgu: ky=0.9&yan=0.5]
import { chromium } from 'playwright-core';
const [klasor, ad = 'yan', ek = ''] = process.argv.slice(2);
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0] ?? await t.newContext(); const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
const log = []; s.on('pageerror', (e) => log.push('HATA ' + e.message));
const rows = [];
for (const irk of [1, 2, 3, 4, 11, 12, 13]) {
  const ulus = irk < 10 ? 'ka' : 'el'; const imgs = [];
  for (const sec of [0, 1, 2]) {
    await s.goto(`http://localhost:5173/taht-test.html?ulus=${ulus}&t=${irk}:20300300.20100100.20100200.20100400.20100500,${irk}:20300300.20100100.20100200.20100400.20100500,${irk}:20300300.20100100.20100200.20100400.20100500&sec=${sec}&olcek=1${ek ? '&' + ek : ''}`);
    await s.waitForFunction(() => window.hazir); await s.waitForFunction(() => window.gs.durum().klipler.every((k) => k), null, { timeout: 40000 }); await s.waitForTimeout(2800);
    imgs.push((await s.screenshot()).toString('base64'));
  }
  rows.push(imgs);
}
await s.setViewportSize({ width: 1300, height: 7 * 245 });
await s.setContent(`<style>body{margin:0;background:#400}div{display:flex}img{width:430px;height:242px;margin:0 2px 3px 0}</style>${rows.map((r) => `<div>${r.map((b) => `<img src="data:image/png;base64,${b}">`).join('')}</div>`).join('')}`);
await s.screenshot({ path: `${klasor}/${ad}.png` });
console.log(log.join('\n') || 'hata yok'); await s.close(); await t.close();
