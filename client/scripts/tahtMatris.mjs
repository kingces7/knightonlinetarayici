// Geliştirme aracı: giriş yapmadan (taht-test.html) tüm ırklar × 3 tahta × giysi senaryosu görüntüsü. Kullanım: node scripts/tahtMatris.mjs <klasör> [irk,irk,..] [giysi: ciplak|tam|admin]
import { chromium } from 'playwright-core';
const klasor = process.argv[2] ?? '.'; const irkler = (process.argv[3] ?? '1,2,3,4,11,12,13').split(',').map(Number); const giysi = process.argv[4] ?? 'tam';
const G = { ciplak: '0.0.0.0.0', tam: '20500300.20200100.20200200.20200400.20200500', admin: '0.0.20600200.0.0' };
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0] ?? await t.newContext(); const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
const log = []; s.on('pageerror', (e) => log.push('HATA ' + e.message)); s.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') log.push(m.type() + ' ' + m.text().slice(0, 160)); });
for (const irk of irkler) {
  const ulus = irk < 10 ? 'ka' : 'el';
  const tt = [0, 1, 2].map(() => `${irk}:${G[giysi]}`).join(',');
  for (const sec of [0, 1, 2]) {
    await s.goto(`http://localhost:5173/taht-test.html?ulus=${ulus}&t=${tt}&sec=${sec}&olcek=1.5`); await s.waitForFunction(() => window.hazir, null, { timeout: 60000 });
    await s.waitForFunction(() => window.gs.durum().klipler.every((k) => k), null, { timeout: 30000 }).catch(() => log.push(`model yüklenmedi irk${irk}`));
    await s.waitForTimeout(3500);
    await s.screenshot({ path: `${klasor}/m_${giysi}_irk${irk}_t${sec}.png`, clip: { x: 320, y: 160, width: 640, height: 480 } });
  }
}
console.log(log.join('\n') || 'hata yok'); await s.close(); await t.close();
