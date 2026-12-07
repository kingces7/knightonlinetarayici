// "Traveller" editörü (görünmez Edge): yeni ad, her eşyada yazılabilir alış/satış fiyatı, adet × fiyat toplamı, kaydetme ve fiyatı geri alma.
// /__degisim ve /__ganimet istekleri tarayıcıda taklit edilir: veritabanına ve geçmiş dosyalarına HİÇ dokunmaz.
//   node scripts/rossTravellerTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();

const esya = (no, ad, yigin = true) => ({ no, ad, simge: '', tur: 0, arti: 0, bilgi: '', uyari: [], yigin });
const E1 = 379110000, E2 = 379006000, E3 = 379048000;
const esyalar = { [E1]: esya(E1, 'Bronze Coin', false), [E2]: esya(E2, 'Scroll A'), [E3]: esya(E3, 'Scroll B') };
const kayitlar = [{ no: 1, istenen: E1, istenenAdet: 10, verilen: E2, verilenAdet: 3 }, { no: 2, istenen: E1, istenenAdet: 2, verilen: E3, verilenAdet: 1 }];
const fiyat = { [E1]: { alis: 600, satis: 100, kural: '' }, [E2]: { alis: 1000, satis: 166, kural: '' }, [E3]: { alis: 50, satis: 40, kural: 'npc' } };
const gecmis = [], istekler = [], aramalar = [];
const yanit = (kok, yol, p, govde) => {
  if (kok === 'degisim') {
    if (yol === 'liste') return { kayitlar, esyalar };
    if (yol === 'gecmis') return [];
    if (yol === 'esya-ara') { aramalar.push(p.get('turler')); return { toplam: 2, sonuc: [esyalar[E2], esyalar[E3]] }; }
    if (yol === 'kaydet') { istekler.push([yol, govde]); Object.assign(kayitlar.find((k) => k.no === govde.no), govde.yeni); return {}; }
  } else {
    if (yol === 'fiyatlar') return Object.fromEntries(p.get('nolar').split(',').map((n) => [n, fiyat[n]]));
    if (yol === 'gecmis') return gecmis;
    if (yol === 'fiyat') {
      istekler.push([yol, govde]);
      const f = fiyat[govde.esya];
      gecmis.unshift({ no: `g${gecmis.length}`, zaman: new Date().toISOString(), tur: 'fiyat', esya: govde.esya, esyaAdi: esyalar[govde.esya].ad, geriAlma: false, once: `alış ${f.alis} Coin`, sonra: `alış ${govde.yeni} Coin`, eski: f.alis });
      fiyat[govde.esya] = { alis: govde.yeni, satis: f.kural === 'npc' ? f.satis : Math.floor(govde.yeni / 6), kural: f.kural };
      return { fiyat: fiyat[govde.esya] };
    }
    if (yol === 'satis-fiyati') { istekler.push([yol, govde]); fiyat[govde.esya] = { ...fiyat[govde.esya], satis: govde.yeni, kural: 'npc' }; return { fiyat: fiyat[govde.esya] }; }
    if (yol === 'geri-al') { istekler.push([yol, govde]); const k = gecmis.find((x) => x.no === govde.no); fiyat[k.esya] = { alis: k.eski, satis: Math.floor(k.eski / 6), kural: '' }; return { kayit: {} }; }
  }
  throw new Error(`beklenmeyen istek: ${kok}/${yol}`);
};

const { ctx, kapat } = await edgeAc({ en: 1500, boy: 900 });
const hatalar = [], sorular = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1500, height: 900 });
  s.setDefaultTimeout(60_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('dialog', (d) => { if (d.type() === 'confirm') { sorular.push(d.message()); void d.accept(); } else { hatalar.push(`uyarı penceresi: ${d.message()}`); void d.dismiss(); } });
  await s.route(/\/__(degisim|ganimet)\//, (r) => {
    const u = new URL(r.request().url()), [, kok, yol] = u.pathname.match(/\/__(degisim|ganimet)\/(.*)/);
    try { return r.fulfill({ json: yanit(kok, yol, u.searchParams, r.request().postDataJSON()) }); }
    catch (e) { return r.fulfill({ status: 500, json: { hata: e.message } }); }
  });

  await s.goto(`${ADRES}/editor.html`);
  assert.equal(await s.locator('nav button[data-sekme="exchange"]').innerText(), 'Traveller');
  await s.goto(`${ADRES}/exchange-editor.html`);
  const satir = (n) => s.locator('#detay table tr').nth(n);
  await satir(1).locator('input.alis').first().waitFor();
  assert.equal(await s.title(), 'KnightEmpire — Traveller');
  assert.equal(await s.locator('header h1').innerText(), 'KnightEmpire — Traveller');
  const toplam = async (n, taraf) => (await satir(n).locator(`.toplam.${taraf}`).innerText()).replace(/\n+/g, ' | ');
  const alis = (n, i) => satir(n).locator('input.alis').nth(i), satis = (n, i) => satir(n).locator('input.satis').nth(i);
  assert.equal(await s.locator('#detay input.alis').count(), 4); assert.equal(await s.locator('#detay input.satis').count(), 4);
  assert.equal(await toplam(1, 'istenen'), 'Toplam alış: 6.000 | Toplam satış: 1.000');
  assert.equal(await toplam(1, 'verilen'), 'Toplam alış: 3.000 | Toplam satış: 498');
  assert.equal(await toplam(2, 'verilen'), 'Toplam alış: 50 | Toplam satış: 40');
  await s.screenshot({ path: path.join(KLASOR, 'traveller.png') });
  gecti('ad "Traveller"; her eşyada alış/satış fiyatı ve adet × fiyat toplamı');

  await satir(1).locator('input[type=number]').first().fill('5');
  assert.equal(await toplam(1, 'istenen'), 'Toplam alış: 3.000 | Toplam satış: 500');
  await satir(1).locator('button', { hasText: 'Vazgeç' }).click();
  assert.equal(await toplam(1, 'istenen'), 'Toplam alış: 6.000 | Toplam satış: 1.000');
  gecti('adet yazılınca toplam yenileniyor');

  // aynı eşya iki satırda: yazılan fiyat öbürüne de yansır; otomatik satış yeni alıştan hesaplanır
  await alis(1, 0).fill('1200');
  assert.equal(await alis(2, 0).inputValue(), '1200');
  assert.equal(await toplam(1, 'istenen'), 'Toplam alış: 12.000 | Toplam satış: 2.000 | (fiyat kaydedilmedi)');
  assert.equal(await toplam(2, 'istenen'), 'Toplam alış: 2.400 | Toplam satış: 400 | (fiyat kaydedilmedi)');
  assert.equal(await s.locator('#kaydetDugme').isDisabled(), false);
  assert.equal(await s.evaluate(() => document.activeElement.value), '1200', 'yazılan kutu odağı kaybetti');
  await satir(1).locator('button.alisKaydet').first().click();
  await s.waitForSelector('.kutu.tamam');
  assert.deepEqual(istekler.at(-1), ['fiyat', { sid: 0, esya: E1, onceki: 600, yeni: 1200 }]);
  assert.equal(await toplam(2, 'istenen'), 'Toplam alış: 2.400 | Toplam satış: 400');
  assert.ok(await s.locator('#kaydetDugme').isDisabled());
  gecti('fiyat satırdan kaydedildi (Drop Editor ile aynı uç), aynı eşyanın öbür satırı da yenilendi');

  // başlıktaki düğme: satır ve fiyat taslakları birlikte, fiyat için onayla
  await satis(2, 1).fill('45');
  await satir(1).locator('input[type=number]').nth(1).fill('4');
  await s.click('#kaydetDugme');
  await s.waitForFunction(() => document.getElementById('kaydetDugme').disabled && document.getElementById('kayitDurumu').textContent === 'Kayıtlı');
  assert.match(sorular.at(-1), /Scroll B satış: 40 → 45/);
  assert.deepEqual(istekler.slice(-2), [['satis-fiyati', { sid: 0, esya: E3, onceki: 40, yeni: 45 }], ['kaydet', { no: 1, onceki: { istenen: E1, istenenAdet: 10, verilen: E2, verilenAdet: 3 }, yeni: { istenen: E1, istenenAdet: 10, verilen: E2, verilenAdet: 4 } }]]);
  assert.match(await s.locator('.kutu.tamam').innerText(), /Scroll B satış fiyatı kaydedildi/);
  assert.equal(await toplam(2, 'verilen'), 'Toplam alış: 50 | Toplam satış: 45');
  gecti('başlıktaki "Değişiklikleri kaydet": fiyat (onaylı) ve liste satırı');

  await s.click('#gecmisDugme');
  await s.waitForSelector('#pencere .fiyat-kaydi');
  assert.match(await s.locator('#pencere .fiyat-kaydi').innerText(), /Bronze Coin[\s\S]*Önce: alış 600 Coin · Sonra: alış 1200 Coin/);
  await s.screenshot({ path: path.join(KLASOR, 'traveller-gecmis.png') });
  await s.locator('#pencere .fiyat-kaydi button').click();
  await s.waitForFunction(() => document.querySelector('#detay input.alis').value === '600');
  assert.deepEqual(istekler.at(-1), ['geri-al', { no: 'g0' }]);
  assert.equal(await toplam(1, 'istenen'), 'Toplam alış: 6.000 | Toplam satış: 1.000');
  gecti('geçmişte fiyat kayıtları; geri al fiyatı ve toplamı eski hâline döndürdü');
  // eşya aramasındaki tür düğmeleri (Drop Editor ile ortak): tikli türler isteğe gider, seçim sayfa yenilenince de durur
  await s.click('#pencere button.sag');
  await s.evaluate(() => localStorage.removeItem('ke.editor.turler'));
  const aramaAc = async () => { await satir(1).locator('button', { hasText: 'Değiştir' }).first().click(); await s.waitForSelector('#pencere[open] input.esya-ara'); };
  const tur = (ad) => s.locator('#pencere .tur-dugmeleri button', { hasText: ad });
  const aranan = async (beklenen) => { for (let i = 0; i < 50 && aramalar.at(-1) !== beklenen; i++) await bekle(100); assert.equal(aramalar.at(-1), beklenen); };
  await aramaAc();
  assert.deepEqual(await s.locator('#pencere .tur-dugmeleri button').allInnerTexts(), ['Rare item', 'Magic item', 'Upgrade item', 'Unique item']);
  assert.equal(await s.locator('#pencere input[type=checkbox]').count(), 0);
  await s.fill('#pencere input.esya-ara', 'scroll'); await aranan('');
  await tur('Magic item').click(); await aranan('1');
  await tur('Rare item').click(); await aranan('2,1');
  await tur('Upgrade item').click(); await aranan('2,1,5,11,12');
  await tur('Magic item').click(); await aranan('2,5,11,12');
  assert.equal(await tur('Rare item').innerText(), '✓ Rare item');
  assert.equal(await tur('Rare item').getAttribute('aria-pressed'), 'true');
  assert.equal(await tur('Magic item').innerText(), 'Magic item');
  await s.locator('#pencere .sonuclar .satir').first().waitFor();
  await s.screenshot({ path: path.join(KLASOR, 'tur-dugmeleri.png') });
  await s.reload(); await satir(1).locator('input.alis').first().waitFor();
  await aramaAc();
  assert.deepEqual(await s.locator('#pencere .tur-dugmeleri button[aria-pressed=true]').allInnerTexts(), ['✓ Rare item', '✓ Upgrade item']);
  await tur('Unique item').click(); await s.fill('#pencere input.esya-ara', 'scroll b'); await aranan('2,5,11,12,4');
  await s.evaluate(() => localStorage.removeItem('ke.editor.turler'));
  gecti('tür düğmeleri: sıra, tik, isteğe giden türler, hatırlama');
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', String(e.message).slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await bekle(100); await kapat(); }
