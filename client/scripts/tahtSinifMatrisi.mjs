// Geliştirme aracı: her (ırk, sınıf grubu) × 3 tahta × {çıplak, sınıfına uygun tam zırh, eldivensiz} görüntüsü + o sınıfın zırhı için giyim dizinindeki kapsam.
// Kullanım: node scripts/tahtSinifMatrisi.mjs <klasör> [irk:grup,irk:grup …]  → <klasör>/s_irk<N>_<g>.png
import { chromium } from 'playwright-core';
const klasor = process.argv[2];
const hepsi = ['1:w', '2:r', '2:p', '3:m', '4:p', '11:w', '12:w', '12:r', '12:m', '12:p', '13:w', '13:r', '13:m', '13:p'];
const liste = (process.argv[3] ? process.argv[3].split(',') : hepsi).map((x) => x.split(':'));
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0] ?? await t.newContext(); const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
const log = []; s.on('pageerror', (e) => log.push('HATA ' + e.message));
const SINIF = { w: 1, r: 2, m: 3, p: 4 };
for (const [irkS, g] of liste) {
  const irk = Number(irkS), ulus = irk < 10 ? 'ka' : 'el';
  await s.goto(`http://localhost:5173/taht-test.html?ulus=${ulus}&t=${irk}:0.0.0.0.0:${g},${irk}:0.0.0.0.0:${g},${irk}:0.0.0.0.0:${g}&sec=0&olcek=1`); await s.waitForFunction(() => window.hazir); await s.waitForFunction(() => window.gs.durum().klipler.every((k) => k), null, { timeout: 40000 }); await s.waitForTimeout(1200);
  const set = await s.evaluate(async ([irk, sinif]) => {
    const tum = await (await fetch('/esya/tum.json')).json(); const d = await (await fetch('/giyim/dizin.json')).json(); const ok = new Set(d[String(irk)] ?? []);
    const adaylar = (yuva) => tum.filter((e) => e.tur === 'zirh' && e.yuva === yuva && e.kaynak && ok.has(e.kaynak) && e.sinif === sinif && e.no % 1000 === 0);
    const sec = (yuva) => { const a = adaylar(yuva); return a.length ? a[Math.floor(a.length / 2)].kaynak : 0; }; // ortadaki (orta seviye) eşya
    return { kaynak: { bas: sec(7), govde: sec(5), bacak: sec(6), el: sec(8), ayak: sec(9) }, adet: { bas: adaylar(7).length, govde: adaylar(5).length, bacak: adaylar(6).length, el: adaylar(8).length, ayak: adaylar(9).length } };
  }, [irk, SINIF[g]]);
  const sifir = { bas: 0, govde: 0, bacak: 0, el: 0, ayak: 0 };
  const kombi = [['çıplak', sifir], ['sınıf zırhı (tam set)', set.kaynak], ['eldivensiz', { ...set.kaynak, el: 0 }]];
  const kareler = {};
  for (const sec of [0, 1, 2]) {
    await s.evaluate((sec) => window.gs.tahtaGit(sec), sec); await s.waitForTimeout(2200);
    for (const [ad, k] of kombi) { await s.evaluate(([irk, g, k]) => window.gs.tahtlariAyarla([0, 1, 2].map(() => ({ irk, grup: g, kaynaklar: k }))), [irk, g, k]); await s.waitForTimeout(1500); (kareler[ad] ??= []).push((await s.screenshot({ clip: { x: 290, y: 130, width: 700, height: 500 } })).toString('base64')); }
  }
  const html = kombi.map(([ad]) => `<div class="r"><b>${ad}</b>${kareler[ad].map((b) => `<img src="data:image/png;base64,${b}">`).join('')}</div>`).join('');
  await s.setViewportSize({ width: 1290, height: 3 * 310 }); await s.setContent(`<style>body{margin:0;background:#222;color:#fc6;font:12px Arial}.r{display:flex;position:relative}b{position:absolute;left:6px;top:3px;z-index:2;text-shadow:0 0 3px #000}img{width:428px;height:306px;margin:0 2px 2px 0}</style>${html}`);
  await s.screenshot({ path: `${klasor}/s_irk${irk}_${g}.png` }); await s.setViewportSize({ width: 1280, height: 720 });
  console.log(`irk ${irk} sınıf ${g}: bu sınıfa ait zırh sayısı (giyim dizininde) ${JSON.stringify(set.adet)}; seçilen kaynaklar ${JSON.stringify(set.kaynak)}`);
}
console.log(log.join('\n') || 'hata yok'); await s.close(); await t.close();
