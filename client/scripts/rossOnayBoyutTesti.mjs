// Örs/yüzük Yes/No onay kutusu orijinal boyutta (zoom 1), öteki onay kutuları (klan, takas...) 1,3 kat (görünmez Edge, çevrimdışı).
//   node scripts/rossOnayBoyutTesti.mjs <ekran-klasoru>   (Vite 5193'te açık olmalı)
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
  s.setDefaultTimeout(60_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120_000 }); await bekle(3000);
  const kutu = () => s.evaluate(() => { const y = document.querySelector('[data-id=btn_yes]'); const p = y?.closest('.ui-pencere'); if (!p) return null; const r = p.getBoundingClientRect(); return { zoom: getComputedStyle(p).zoom, en: Math.round(r.width), boy: Math.round(r.height), orta: [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)] }; });

  // 1) örs: pencereyi aç, kendi onay kutusunu iste (OK'e basınca açılan kutunun aynısı)
  await s.evaluate(() => window.ke.arayuz().orsAc());
  await s.waitForSelector('[data-ors="1"] [data-id=upgrade_1]');
  await s.evaluate(() => window.ke.arayuz().orsPencere.k.onayla('The item might be destroyed while performing the upgrade.  Will you continue? ', () => {}));
  await s.waitForSelector('[data-id=btn_yes]'); await bekle(500);
  const o = await kutu();
  assert.equal(o.zoom, '1', JSON.stringify(o));
  assert.ok(o.en > 300 && o.en < 345, `örs onay kutusu orijinal genişlikte olmalı: ${JSON.stringify(o)}`);
  assert.ok(Math.abs(o.orta[0] - 800) <= 1 && Math.abs(o.orta[1] - 450) <= 1, `ekranın ortasında olmalı: ${JSON.stringify(o)}`);
  await s.screenshot({ path: `${KLASOR}/onay-ors-1-1.png` });
  gecti(`örs onay kutusu zoom ${o.zoom}, ${o.en}x${o.boy}, ekranın tam ortasında ${o.orta}`);
  await s.keyboard.press('Escape'); await bekle(300);
  assert.equal(await kutu(), null);

  // 2) öteki onay kutuları (varsayılan) 1,3 kat kalır
  await s.evaluate(async () => { const m = await import('/src/arayuz/davetPenceresi.ts'); void m.onayKutusu(document.body, 'Do you want to quit the Knights?', 'Yes', 'No', () => {}); });
  await s.waitForSelector('[data-id=btn_yes]'); await bekle(500);
  const d = await kutu();
  assert.equal(d.zoom, '1.3', JSON.stringify(d));
  assert.ok(Math.abs(d.en - o.en * 1.3) <= 2, `varsayılan 1,3 kat olmalı: ${JSON.stringify(d)} / ${JSON.stringify(o)}`);
  await s.screenshot({ path: `${KLASOR}/onay-klan-1-3.png` });
  gecti(`varsayılan onay kutusu zoom ${d.zoom}, ${d.en}x${d.boy} (örsün ${o.en}x${o.boy} kutusunun 1,3 katı)`);
  await s.keyboard.press('Escape'); await bekle(300);
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
