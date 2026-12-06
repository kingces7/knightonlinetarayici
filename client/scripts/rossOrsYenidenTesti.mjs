// Örs penceresi açıkken örse yeniden sağ tık = sunucu yine pencere açma paketini yollar → seçim penceresi yeniden açılır (görünmez Edge, çevrimdışı).
// main.ts'teki sağ tık kapısı (`npcPencereAcik() && !orsAcik()`) gerçek örs NPC'si ister (sunucu); burada yalnız onun dayandığı iki şey sınanır:
// orsAcik() gerçekten "örs penceresi açık" mı, ve açıkken orsAc() (sunucunun cevabı) seçim penceresini yeniden getiriyor mu.
//   node scripts/rossOrsYenidenTesti.mjs   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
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
  const durum = () => s.evaluate(() => ({
    acik: window.ke.arayuz().orsAcik(), npc: window.ke.arayuz().npcPencereAcik(),
    secim: !!document.querySelector('[data-ors="1"] [data-id=upgrade_1]'), esya: !!document.querySelector('[data-ors="1"] [data-id=a_slot_0]'),
  }));
  assert.deepEqual(await durum(), { acik: false, npc: false, secim: false, esya: false });
  await s.evaluate(() => window.ke.arayuz().orsAc());
  await s.waitForSelector('[data-ors="1"] [data-id=upgrade_1]');
  let d = await durum(); assert.ok(d.acik && d.npc && d.secim && !d.esya, JSON.stringify(d));
  gecti('örs açılınca orsAcik() ve npcPencereAcik() true, seçim penceresi görünür');

  await s.locator('[data-ors="1"] [data-id=upgrade_1]').click();
  await s.waitForSelector('[data-ors="1"] [data-id=a_slot_0]'); await bekle(500);
  d = await durum(); assert.ok(d.acik && d.esya && !d.secim, JSON.stringify(d));
  gecti('Item Upgrade seçilince eşya penceresi açık (orsAcik hâlâ true)');

  await s.evaluate(() => window.ke.arayuz().orsAc()); // sunucunun ikinci sağ tıka cevabı
  await s.waitForSelector('[data-ors="1"] [data-id=upgrade_1]'); await bekle(700);
  d = await durum(); assert.ok(d.acik && d.secim && !d.esya, JSON.stringify(d));
  assert.equal(await s.locator('[data-ors="1"]').count(), 1, 'tek örs penceresi olmalı');
  await s.screenshot({ path: process.argv[2] ? `${process.argv[2]}/ors-yeniden-secim.png` : 'ors-yeniden-secim.png' });
  gecti('eşya penceresi açıkken orsAc(): eşya penceresi gitti, seçim penceresi yeniden açıldı (tek pencere)');

  await s.locator('[data-ors="1"] [data-id=btn_close]').click(); await bekle(500);
  assert.equal(await s.evaluate(() => window.ke.arayuz().orsAcik()), false);
  gecti('kapatınca orsAcik() false');
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
