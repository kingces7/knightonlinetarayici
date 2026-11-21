// Geliştirme aracı: tahtMatris.mjs çıktılarını (m_<giysi>_irk<N>_t<0-2>.png) ırk başına tek görüntüde birleştirir: node scripts/tahtKolaj.mjs <klasör> <giysi,giysi> <irk,irk>
import { chromium } from 'playwright-core'; import fs from 'node:fs';
const [klasor, giysiler = 'ciplak,tam', irkler = '1,2,3,4,11,12,13'] = process.argv.slice(2);
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0]; const s = await ctx.newPage();
for (const irk of irkler.split(',')) {
  const satir = giysiler.split(',').map((g) => [0, 1, 2].map((k) => { const f = `${klasor}/m_${g}_irk${irk}_t${k}.png`; return fs.existsSync(f) ? `<img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">` : '<i></i>'; }).join('')).map((r) => `<div>${r}</div>`).join('');
  await s.setViewportSize({ width: 1300, height: 330 * giysiler.split(',').length });
  await s.setContent(`<style>body{margin:0;background:#222}div{display:flex}img{width:430px;height:322px;margin:4px 0 0 4px}</style>${satir}`);
  await s.screenshot({ path: `${klasor}/kolaj_irk${irk}.png` });
}
await s.close(); await t.close();
