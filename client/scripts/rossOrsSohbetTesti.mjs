// Yükseltme (örs) yazıları sohbete düşmez, Information'da kalır (görünmez Edge, çevrimdışı).
//   node scripts/rossOrsSohbetTesti.mjs   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
// main.ts sohbetSunucudan'daki süzgeçle AYNI düzenli ifade; sunucudaki gerçek GM satırı (ItemUpgradeSystem.cpp 1244 / 1282)
const GM_SATIRI = /^Item Upgrade (Succesfully|Failed) :/;
assert.ok(GM_SATIRI.test('Item Upgrade Failed : (+0 -> +1) SuccesRate : 5000 ScrollID : 379221000 , 0 '));
assert.ok(GM_SATIRI.test('Item Upgrade Succesfully : (+0 -> +1) SuccesRate : 5000 ScrollID : 379221000 , 0 '));
assert.ok(!GM_SATIRI.test('Hello, item upgrade failed : something'));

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
  const oku = () => s.evaluate(() => {
    const a = window.ke.arayuz();
    return { sohbet: a.sohbetListe.kanallar.get('sohbet').el.innerText, bilgi: a.bilgiListe.kanallar.get('bilgi').el.innerText };
  });
  const sonuc = (kod, metin) => s.evaluate(([kod, metin]) => window.ke.arayuz().orsSonucu({ basarili: kod === 1, kod, metin, yuva: -1, yeni: null }), [kod, metin]);

  await sonuc(1, 'Item upgrade succeeded.');
  await sonuc(0, 'Item upgrade failed.');
  await sonuc(5, 'Cannot perform item upgrade.'); // ret
  let r = await oku();
  for (const m of ['Item upgrade succeeded.', 'Item upgrade failed.', 'Cannot perform item upgrade.']) {
    assert.ok(r.bilgi.includes(m), `Information'da yok: ${m}`);
    assert.ok(!r.sohbet.includes(m), `sohbette görünüyor: ${m}`);
  }
  gecti('başarı, yanma ve ret iletisi Information\'da; sohbette yok');

  const ben = await s.evaluate(() => window.ke.oyuncu.ad);
  await s.evaluate((ad) => { const a = window.ke.arayuz(); a.orsDuyurusu(ad, 120110000, true); a.orsDuyurusu('BaskaOyuncu', 120110000, false); }, ben);
  r = await oku();
  assert.ok(r.bilgi.includes(`${ben} has succeeded to upgrade`), 'kendi duyurum Information\'da değil');
  assert.ok(!r.sohbet.includes(`${ben} has succeeded`), 'kendi duyurum sohbette');
  assert.ok(r.sohbet.includes('BaskaOyuncu has failed to upgrade'), 'başkasının duyurusu sohbette değil (orijinal davranış)');
  assert.ok(!r.bilgi.includes('BaskaOyuncu has failed'), 'başkasının duyurusu Information\'a da düştü');
  gecti('kendi duyurum Information\'da; başkasınınki sohbette kalır');
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
