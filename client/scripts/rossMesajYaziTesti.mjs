// Sohbet ve Information yazı boyu orijinal Option.ini'deki gibi 10 nokta = 13,33 px (görünmez Edge, çevrimdışı); ekran görüntüsü: satırlar kutuya sığıyor mu.
//   node scripts/rossMesajYaziTesti.mjs <ekran-klasoru>   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? '.';
mkdirSync(KLASOR, { recursive: true });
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
  await s.evaluate(() => {
    const a = window.ke.arayuz();
    for (let i = 0; i < 6; i++) a.sohbetYaz(`[Normal] Oyuncu${i}: Merhaba bu bir deneme sohbet satırı, orijinal yazı boyu 13,33 piksel. Satır ${i}`, '#ffffff');
    for (let i = 0; i < 6; i++) a.bilgiMesaji(`Information satırı ${i}: Item upgrade succeeded. Experience Points 12345 / 67890`, 'bilgi');
  });
  await bekle(500);
  const px = await s.evaluate(() => { const a = window.ke.arayuz(); const f = (l, k) => parseFloat(getComputedStyle(l.kanallar.get(k).el).fontSize); return { sohbet: f(a.sohbetListe, 'sohbet'), bilgi: f(a.bilgiListe, 'bilgi') }; });
  assert.ok(Math.abs(px.sohbet - 40 / 3) < 0.01 && Math.abs(px.bilgi - 40 / 3) < 0.01, JSON.stringify(px));
  gecti(`sohbet ${px.sohbet.toFixed(2)} px, Information ${px.bilgi.toFixed(2)} px (orijinal 10 pt)`);
  await s.screenshot({ path: `${KLASOR}/mesaj-yazi.png`, clip: { x: 0, y: 660, width: 1600, height: 190 } });
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
