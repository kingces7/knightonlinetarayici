// Numpad Enter (klavyenin en sağındaki Enter; code=NumpadEnter) normal Enter gibi sohbet kutusunu açar ve yazıyı gönderir (görünmez Edge, çevrimdışı).
//   node scripts/rossNumpadEnterTesti.mjs   (Vite 5193'te açık olmalı)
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
  const odak = () => s.evaluate(() => { const a = document.activeElement, g = window.ke.arayuz().sohbetGiris; return { sohbet: a === g, etiket: a?.tagName }; });
  assert.equal((await odak()).sohbet, false, 'başlangıçta sohbet kutusu odakta');
  for (const tus of ['Enter', 'NumpadEnter']) {
    await s.keyboard.press(tus); await bekle(200);
    assert.equal((await odak()).sohbet, true, `${tus}: sohbet kutusu açılmadı`);
    await s.keyboard.type(`merhaba ${tus}`);
    await s.keyboard.press('NumpadEnter'); await bekle(300); // yazıyı da numpad Enter gönderir
    assert.equal((await odak()).sohbet, false, `${tus}: gönderince kutu kapanmalı`);
    assert.equal(await s.evaluate(() => window.ke.arayuz().sohbetGiris.value), '', `${tus}: kutu boşalmalı`);
    gecti(`${tus} sohbet kutusunu açar; numpad Enter yazıyı gönderir`);
  }
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
