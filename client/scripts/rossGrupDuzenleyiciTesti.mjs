// Drop Editor eşya grupları (görünmez Edge): "Özel eşya grupları" listesi, satırdan grubu açma, ad değiştirme, yeni grup oluştururken ad,
// grup penceresinde ve canavar sayfasında gerçek düşme yüzdesi, yazılabilir grup yüzdesi / pay / fiyat.
// /__ganimet istekleri tarayıcıda taklit edilir: veritabanına ve ganimet-duzenlemeleri dosyalarına HİÇ dokunmaz.
//   node scripts/rossGrupDuzenleyiciTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();

const esya = (no, ad) => ({ no, ad, simge: '', tur: 0, arti: 0, bilgi: '', uyari: [] });
const E1 = 120050000, E2 = 120050001;
const gruplar = {
  140: { ad: 'stone of life', icerik: [E1, E1, E1, E2], kullanan: [{ sid: 350, ad: 'Gavolt' }, { sid: 351, ad: 'Giant gavolt' }] },
  20002: { ad: 'FP SETS', icerik: [], kullanan: [] },
};
const yazilan = [], istekler = [];
const yuvalar = (...dolu) => Array.from({ length: 12 }, (_, i) => dolu[i] ?? { no: 0, oran: 0 });
const canavarlar = { 350: yuvalar({ no: 140, oran: 2900 }), 351: yuvalar({ no: 140, oran: 500 }, { no: 140, oran: 500 }) };
const fiyat = { [E1]: { alis: 100, satis: 16, kural: '' }, [E2]: { alis: 600, satis: 100, kural: '' } };
const yanit = (yol, p, govde) => {
  if (yol === 'liste') return [{ sid: 350, ad: 'Gavolt', seviye: 30, saha: [{ bolge: 1, ad: 'Moradon', adet: 10 }] }];
  if (yol === 'fiyatlar') return Object.fromEntries(p.get('nolar').split(',').map((n) => [n, fiyat[n]]));
  if (yol === 'canavar') { const sid = Number(p.get('sid')); return { sid, ad: sid === 350 ? 'Gavolt' : 'Giant gavolt', seviye: 30, sIndex: sid, yuvalar: canavarlar[sid], satir: 1, zarlar: [], paylasan: [], esyalar: {}, gruplar: { 140: gruplar[140].icerik }, grupAdlari: { 140: gruplar[140].ad }, gorunumEksik: [], fiyatlar: {} }; }
  if (yol === 'dusus') { istekler.push([yol, govde]); canavarlar[govde.sid] = govde.yeni; return { kayit: {} }; }
  if (yol === 'fiyat') { istekler.push([yol, govde]); fiyat[govde.esya] = { alis: govde.yeni, satis: Math.floor(govde.yeni / 6), kural: '' }; return { fiyat: fiyat[govde.esya] }; }
  if (yol === 'ozel-gruplar') return Object.entries(gruplar).filter(([, g]) => g.ad).map(([no, g]) => ({ no: Number(no), ad: g.ad, adet: new Set(g.icerik).size, kullanan: g.kullanan }));
  if (yol === 'gruplar') return Object.entries(gruplar).map(([no, g]) => ({ no: Number(no), ad: g.ad, adet: g.icerik.length, ornek: g.icerik.length ? 'Iron Bow' : '' }));
  if (yol === 'grup') {const no = Number(p.get('no')), g = gruplar[no]; return { no, ...g, salt: false, esyalar: { [E1]: esya(E1, 'Iron Bow'), [E2]: esya(E2, 'Short Sword') } }; }
  if (yol === 'grup-kaydet') {
    yazilan.push(govde);
    const no = govde.no || 20004;
    gruplar[no] = { ad: govde.yeni.ad, icerik: govde.yeni.icerik, kullanan: gruplar[no]?.kullanan ?? [] };
    return { no, kayit: {} };
  }
  throw new Error(`beklenmeyen istek: ${yol}`);
};

const { ctx, kapat } = await edgeAc({ en: 1400, boy: 900 });
const hatalar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1400, height: 900 });
  s.setDefaultTimeout(60_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('dialog', (d) => { hatalar.push(`uyarı penceresi: ${d.message()}`); void d.dismiss(); });
  await s.route('**/__ganimet/**', (r) => {
    const u = new URL(r.request().url()), yol = u.pathname.split('/__ganimet/')[1];
    try { return r.fulfill({ json: yanit(yol, u.searchParams, r.request().postDataJSON()) }); }
    catch (e) { return r.fulfill({ status: 500, json: { hata: e.message } }); }
  });
  await s.goto(`${ADRES}/drop-editor.html`);
  await s.click('#ozelGrupDugme');
  await s.waitForSelector('#pencere .ozel-grup');
  const satirlar = await s.locator('#pencere .ozel-grup').allInnerTexts();
  assert.equal(satirlar.length, 2);
  assert.match(satirlar[0], /stone of life\s+Grup 140 · 2 eşya\s+Kullanan 2 canavar: Gavolt #350, Giant gavolt #351/);
  assert.match(satirlar[1], /FP SETS\s+Grup 20002 · 0 eşya\s+Hiçbir canavarın drop listesinde değil/);
  await s.screenshot({ path: path.join(KLASOR, 'grup-listesi.png') });
  gecti('liste: ad, numara, eşya sayısı, kullanan canavarlar');

  // satırdan grubu aç, adını değiştir, kaydet (canavar seçili değilken)
  await s.locator('#pencere .ozel-grup').first().click();
  const ad = s.locator('#pencere input[placeholder="Grubun adı"]');
  await ad.waitFor();
  assert.equal(await ad.inputValue(), 'stone of life');
  await ad.fill('Yaşam taşları');
  await s.click('#grupKaydet');
  await s.waitForFunction(() => document.querySelector('#pencere').textContent.includes('Kaydedildi'));
  assert.deepEqual(yazilan.at(-1), { no: 140, onceki: { ad: 'stone of life', icerik: gruplar[140].icerik }, yeni: { ad: 'Yaşam taşları', icerik: gruplar[140].icerik } });
  gecti('satırdan grup açıldı, ad değiştirildi (canavar seçmeden hata yok)');

  // listeden yeni grup: ad oluştururken verilir
  await s.click('#pencere button.sag');
  await s.click('#ozelGrupDugme');
  await s.click('#pencere button:has-text("+ Yeni eşya grubu")');
  await s.fill('#pencere input[placeholder^="Grubun adı ("]', 'Deneme grubu');
  await s.click('#pencere button:has-text("Grubu oluştur")');
  await s.waitForFunction(() => document.querySelector('#pencere strong').textContent === 'Eşya grubu 20004');
  assert.deepEqual(yazilan.at(-1), { no: 0, onceki: null, yeni: { ad: 'Deneme grubu', icerik: [] } });
  await s.click('#pencere button.sag');
  await s.click('#ozelGrupDugme');
  await s.waitForSelector('#pencere .ozel-grup:has-text("Deneme grubu")');
  assert.match((await s.locator('#pencere .ozel-grup').allInnerTexts()).join('\n'), /Yaşam taşları/);
  gecti('yeni grup adıyla oluşturuldu ve listede');

  // grup penceresi: canavar seçimi, grubun yüzdesi, eşya başına gerçek yüzde
  const kutular = () => s.locator('#pencere .bilgi-kutulari').allInnerTexts();
  await s.locator('#pencere .ozel-grup', { hasText: 'Yaşam taşları' }).click();
  const yuzde = s.locator('#pencere .grup-oran input.kisa');
  await yuzde.first().waitFor();
  assert.equal(await yuzde.count(), 1); assert.equal(await yuzde.inputValue(), '29');
  assert.match((await kutular())[0], /gruptan %75,0\s+düşme %21,8 · ortalama 4,6 kesimde bir/);
  assert.match((await kutular())[1], /gruptan %25,0\s+düşme %7,25 · ortalama 14 kesimde bir/);
  assert.match(await s.locator('#pencere .grup-oran').innerText(), /100 kesimde ortalama 29 eşya/);
  assert.ok(await s.locator('#oranKaydet').isDisabled());
  await yuzde.fill('10');
  assert.match((await kutular())[0], /düşme %7,5 · ortalama 13 kesimde bir/);
  await s.screenshot({ path: path.join(KLASOR, 'grup-penceresi.png') });
  await s.click('#oranKaydet');
  await s.waitForFunction(() => document.querySelector('#pencere').textContent.includes('Kaydedildi'));
  assert.deepEqual(istekler.at(-1), ['dusus', { sid: 350, onceki: yuvalar({ no: 140, oran: 2900 }), yeni: yuvalar({ no: 140, oran: 1000 }) }]);
  gecti('gerçek düşme yüzdesi; grubun yüzdesi yazılıp kaydedildi');

  await s.locator('#pencere input.pay').nth(1).fill('3'); await s.locator('#pencere input.pay').nth(1).press('Tab');
  assert.match((await kutular())[1], /gruptan %50,0\s+düşme %5 · ortalama 20 kesimde bir/);
  await s.click('#grupKaydet');
  await s.waitForFunction(() => document.querySelector('#grupKaydet').disabled);
  assert.deepEqual(yazilan.at(-1).yeni.icerik, [E1, E1, E1, E2, E2, E2]);
  gecti('pay yazıldı, yüzdeler yenilendi, grup kaydedildi');

  await s.locator('#pencere .grup-satiri input.alis').first().fill('500');
  await s.locator('#pencere .grup-satiri button.alisKaydet').first().click();
  await s.waitForFunction(() => document.querySelector('#pencere').textContent.includes('alış fiyatı kaydedildi'));
  assert.deepEqual(istekler.at(-1), ['fiyat', { sid: 0, esya: E1, onceki: 100, yeni: 500 }]);
  assert.equal(await s.locator('#pencere .grup-satiri input.alis').first().inputValue(), '500');
  gecti('alış fiyatı grup penceresinden kaydedildi');

  await s.selectOption('#pencere select.hedef', '351');
  await s.waitForFunction(() => document.querySelectorAll('#pencere .grup-oran input.kisa').length === 2);
  assert.match((await kutular())[0], /düşme %5 · ortalama 20 kesimde bir/);
  gecti('başka canavar: iki yuvanın toplamı');

  // canavar sayfasındaki grup bölümü
  await s.click('#pencere button.sag');
  await s.locator('#liste .satir').first().click();
  await s.locator('#detay details summary', { hasText: 'Eşya grubu 140' }).click();
  await s.waitForSelector('#detay .grup-esyasi input.alis');
  const sayfa = () => s.locator('#detay .grup-esyasi .bilgi-kutulari').first().innerText();
  assert.match(await sayfa(), /grup içinde %50,0\s+düşme %5 · ortalama 20 kesimde bir/);
  await s.locator('#dususTablosu td.tek input').first().fill('40');
  assert.match(await sayfa(), /düşme %20 · ortalama 5 kesimde bir/);
  gecti('canavar sayfasında da gerçek yüzde, yazarken yenileniyor');

  // "+ Grup ekle": adlı gruplar üstte, yüzdesiyle canavara eklenir ve sayfadaki Kaydet ile yazılır
  gruplar[20003] = { ad: 'warrior sets', icerik: [E2, E2], kullanan: [] };
  await s.click('#detay button:has-text("+ Grup ekle")');
  await s.waitForSelector('#pencere .ozel-ekle');
  const ozel = (adi) => s.locator('#pencere .ozel-ekle', { hasText: adi });
  assert.equal(await s.locator('#pencere .ozel-ekle').count(), 4);
  for (const [adi, yazi, kapali] of [['Yaşam taşları', 'Listede var', true], ['FP SETS', 'Boş grup', true], ['warrior sets', 'Ekle', false]]) {
    assert.equal(await ozel(adi).locator('button.ana').innerText(), yazi);
    assert.equal(await ozel(adi).locator('button.ana').isDisabled(), kapali);
  }
  await ozel('warrior sets').locator('input').fill('abc');
  await ozel('warrior sets').locator('button.ana').click(); await bekle(200);
  assert.ok(await s.locator('#pencere').evaluate((p) => p.open), 'hatalı yüzdeyle eklendi');
  await ozel('warrior sets').locator('input').fill('7,5');
  await s.screenshot({ path: path.join(KLASOR, 'grup-ekle.png') });
  await ozel('warrior sets').locator('button.ana').click();
  await s.waitForSelector('#detay details summary:has-text("warrior sets")');
  assert.equal(await s.locator('#dususTablosu td.tek input').nth(1).inputValue(), '7,5');
  await s.click('#dususKaydet');
  await s.waitForFunction(() => document.querySelector('#dususKaydet')?.disabled);
  assert.deepEqual(istekler.at(-1), ['dusus', { sid: 350, onceki: yuvalar({ no: 140, oran: 1000 }), yeni: yuvalar({ no: 140, oran: 4000 }, { no: 20003, oran: 750 }) }]);
  gecti('+ Grup ekle: adlı grup yüzdesiyle canavara eklendi ve kaydedildi');
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', String(e.message).slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await bekle(100); await kapat(); }
