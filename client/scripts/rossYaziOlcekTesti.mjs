// Pencere yazı boyutu çarpanı tek yerde (:root --yazi-olcek): varsayılan b × 4/3 (orijinal; sığmayan etiket ayrıca küçülür), değişkeni değiştirince bütün .uif yazıları birlikte ölçeklenir (görünmez Edge, çevrimdışı).
//   node scripts/rossYaziOlcekTesti.mjs   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const { ctx, kapat } = await edgeAc({ en: 1600, boy: 900 });
const hatalar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120_000 }); await bekle(3000);
  await s.evaluate(() => { const a = window.ke.arayuz(); a.ac('durum', true); a.ac('envanter', true); }); await bekle(1000);
  // her .uif yazısı: satır içi stilde b (calc(<b>px * var(--yazi-olcek)[ * <sığdırma oranı>])) ve gerçek (computed) boyut
  const ol = () => s.evaluate(() => [...document.querySelectorAll('.ui-yazi')].map((e) => {
    const m = /calc\(([\d.]+)px \* var\(--yazi-olcek\)(?: \* ([\d.]+))?\)/.exec(e.getAttribute('style') ?? ''); return m ? { b: +m[1], f: m[2] ? +m[2] : 1, px: parseFloat(getComputedStyle(e).fontSize) } : null;
  }).filter(Boolean));
  const r1 = await ol();
  await s.evaluate(() => document.documentElement.style.setProperty('--yazi-olcek', '1.15'));
  const r2 = await ol();
  assert.equal(r1.length, r2.length);
  // !important kuralıyla boyutu sabitlenmiş yazılar (.ui-adet: eşya adedi 12 px) değişkene uymaz; geri kalan hepsi uymalı
  const uyan = r1.map((x, i) => ({ b: x.b, f: x.f, p1: x.px, p2: r2[i].px })).filter((x) => x.p1 !== x.p2);
  assert.ok(r1.length > 50 && uyan.length >= r1.length * 0.9, `UIF yazısı ${r1.length}, değişkene uyan ${uyan.length}`);
  for (const x of uyan) {
    assert.ok(Math.abs(x.p1 - x.b * 4 / 3 * x.f) < 0.02, `b=${x.b}: varsayılan ${x.p1}px (beklenen ${(x.b * 4 / 3 * x.f).toFixed(2)})`);
    assert.ok(Math.abs(x.p2 - x.b * 1.15 * x.f) < 0.02, `b=${x.b}: 1,15 ile ${x.p2}px`);
  }
  gecti(`${uyan.length}/${r1.length} yazıda varsayılan b × 4/3 px; değişkeni 1,15 yapınca hepsi b × 1,15 px (sığdırma oranı f ayrıca çarpılır) (kalanı .ui-adet gibi !important kurallar)`);
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
