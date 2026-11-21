// Geliştirme aracı: her ırk × 3 tahta × giysi kombinasyonu (çıplak, tam set, yalnız bacak/ayak/gövde+baş, eldivensiz, admin ve kingces gerçek ekipmanı) görüntüsü (taht-test.html).
// Kullanım: node scripts/tahtGiysiMatrisi.mjs <klasör> [irk,irk]  → <klasör>/g_irk<N>_<A|B>.png (A: ilk 4 kombinasyon, B: kalan)
import { chromium } from 'playwright-core';
const klasor = process.argv[2]; const irkler = (process.argv[3] ?? '1,2,3,4,11,12,13').split(',').map(Number);
const t = await chromium.connectOverCDP('http://127.0.0.1:9333'); const ctx = t.contexts()[0] ?? await t.newContext(); const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
const log = []; s.on('pageerror', (e) => log.push('HATA ' + e.message));
for (const irk of irkler) {
  const ulus = irk < 10 ? 'ka' : 'el';
  await s.goto(`http://localhost:5173/taht-test.html?ulus=${ulus}&t=${irk}:0.0.0.0.0,${irk}:0.0.0.0.0,${irk}:0.0.0.0.0&sec=0&olcek=1.5`); await s.waitForFunction(() => window.hazir); await s.waitForFunction(() => window.gs.durum().klipler.every((k) => k), null, { timeout: 40000 }); await s.waitForTimeout(1500);
  const sonuc = await s.evaluate(async (irk) => { // ırka uygun tam set: her yuva için bu ırkın giyim dizininde olan ilk savaşçı zırhı
    const tum = await (await fetch('/esya/tum.json')).json(); const d = await (await fetch('/giyim/dizin.json')).json(); const ok = new Set(d[String(irk)] ?? []);
    const bul = (yuva) => tum.find((e) => e.tur === 'zirh' && e.yuva === yuva && e.kaynak && ok.has(e.kaynak) && e.no % 1000 === 0 && e.sinif === 1)?.kaynak ?? 0;
    const tam = { bas: bul(7), govde: bul(5), bacak: bul(6), el: bul(8), ayak: bul(9) };
    const var_ = (k) => (ok.has(k) ? k : 0);
    return { tam, admin: { bas: 0, govde: 0, bacak: var_(20600200), el: 0, ayak: 0 }, kingces: { bas: 0, govde: 0, bacak: 0, el: var_(20100400), ayak: var_(20100500) } };
  }, irk);
  const { tam } = sonuc; const sifir = { bas: 0, govde: 0, bacak: 0, el: 0, ayak: 0 };
  const kombi = [['cıplak', sifir], ['tam set', tam], ['yalnız bacak', { ...sifir, bacak: tam.bacak }], ['yalnız ayak', { ...sifir, ayak: tam.ayak }], ['eldivensiz', { ...tam, el: 0 }], ['gövde+baş', { ...sifir, govde: tam.govde, bas: tam.bas }], ['admin gerçek (bacak 20600200)', sonuc.admin], ['kingces gerçek (eldiven+ayak)', sonuc.kingces]];
  const kareler = {}; // kombi -> [3 görüntü]
  for (const sec of [0, 1, 2]) {
    await s.evaluate((sec) => window.gs.tahtaGit(sec), sec); await s.waitForTimeout(2200);
    for (const [ad, k] of kombi) {
      await s.evaluate(([irk, k]) => window.gs.tahtlariAyarla([0, 1, 2].map(() => ({ irk, kaynaklar: k }))), [irk, k]); await s.waitForTimeout(1300);
      (kareler[ad] ??= []).push((await s.screenshot({ clip: { x: 340, y: 150, width: 600, height: 450 } })).toString('base64'));
    }
  }
  for (const [parca, aralik] of [['A', [0, 4]], ['B', [4, 8]]]) {
    const satirlar = kombi.slice(...aralik).map(([ad]) => `<div class="r"><b>${ad}</b>${kareler[ad].map((b) => `<img src="data:image/png;base64,${b}">`).join('')}</div>`).join('');
    await s.setViewportSize({ width: 1300, height: 4 * 300 + 8 }); await s.setContent(`<style>body{margin:0;background:#222;color:#fc6;font:12px Arial}.r{display:flex;position:relative}b{position:absolute;left:6px;top:3px;z-index:2;text-shadow:0 0 3px #000}img{width:400px;height:300px;margin:0 2px 2px 0}</style>${satirlar}`);
    await s.screenshot({ path: `${klasor}/g_irk${irk}_${parca}.png` });
  }
  await s.setViewportSize({ width: 1280, height: 720 });
  console.log('irk', irk, 'tam set kaynakları', JSON.stringify(tam));
}
console.log(log.join('\n') || 'hata yok'); await s.close(); await t.close();
