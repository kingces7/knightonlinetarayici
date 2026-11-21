// Geliştirme aracı: her ırk için oturma (sec_bekle), hover ve kalkış (sec_kalk) animasyonunu kare kare örnekleyip tek görüntüde birleştirir. node scripts/tahtAnim.mjs <klasör> [irk,irk] [giysi]
import { chromium } from 'playwright-core'; import fs from 'node:fs';
const klasor = process.argv[2]; const irkler = (process.argv[3] ?? '1,2,3,4,11,12,13').split(',').map(Number); const giysi = process.argv[4] ?? 'tam';
const G = { ciplak: '0.0.0.0.0', tam: '20500300.20500100.20500200.20500400.20500500', ciplak2: '0.0.0.0.0' };
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0] ?? await t.newContext(); const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
const log = []; s.on('pageerror', (e) => log.push('HATA ' + e.message));
const kareler = [['sec_bekle', 0], ['sec_bekle', 0.25], ['sec_bekle', 0.5], ['sec_bekle', 0.75], ['hover', 0], ['sec_kalk', 0], ['sec_kalk', 0.2], ['sec_kalk', 0.4], ['sec_kalk', 0.6], ['sec_kalk', 0.8], ['sec_kalk', 1]];
for (const irk of irkler) {
  const ulus = irk < 10 ? 'ka' : 'el'; const imgs = [];
  await s.goto(`http://localhost:5173/taht-test.html?ulus=${ulus}&t=${irk}:${G[giysi]},-,-&sec=0&olcek=1.5`); await s.waitForFunction(() => window.hazir); await s.waitForFunction(() => window.gs.durum().klipler[0]); await s.waitForTimeout(2500);
  for (const [klip, z] of kareler) {
    if (klip === 'hover') { await s.evaluate(() => { window.ornekle('sec_bekle', 0, 1); }); } else await s.evaluate(([k, zz]) => window.ornekle(k, zz), [klip, z]);
    await s.waitForTimeout(350);
    imgs.push((await s.screenshot({ clip: { x: 440, y: 170, width: 400, height: 400 } })).toString('base64'));
  }
  await s.setViewportSize({ width: 1310, height: 985 });
  await s.setContent(`<style>body{margin:0;background:#222}div{display:flex;flex-wrap:wrap}img{width:320px;height:320px;margin:2px}</style><div>${imgs.map((b) => `<img src="data:image/png;base64,${b}">`).join('')}</div>`);
  await s.screenshot({ path: `${klasor}/anim_${giysi}_irk${irk}.png` }); await s.setViewportSize({ width: 1280, height: 720 });
}
console.log(log.join('\n') || 'hata yok'); await s.close(); await t.close();
