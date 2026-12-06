// Item Editor'ün yazan tarafı (görünmez Edge): sütun düzenleme, riskli onay, aile, fiyat, yeni eşya, bekleyenler, geçmiş, Uygula.
// VERİTABANINA YAZMAZ: yazmalar geçici bekleyen dosyasına gider; "Uygula" isteği tarayıcıda taklit edilir (gerçeği DB'ye yazar ve GameServer'ı yeniden başlatır).
//   cd client && KE_ESYA_BEKLEYEN=<geçici>/b.json KE_ESYA_GECMIS=<geçici>/g.jsonl npx vite --port 5193 --strictPort
//   sonra aynı iki değişkenle: node scripts/rossEsyaYazTesti.mjs [görüntü klasörü]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';
import { sqlSorgu } from '../../araclar/tarama/sql.ts';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();
const GECMIS = process.env.KE_ESYA_GECMIS;
assert.ok(GECMIS && process.env.KE_ESYA_BEKLEYEN, 'KE_ESYA_BEKLEYEN ve KE_ESYA_GECMIS test sunucusuna verilen geçici dosyalar olmalı');
const al = async (yol) => (await fetch(`${ADRES}/__esya/${yol}`)).json();

const KUPE = 310110000, MIZRAK = Number(sqlSorgu('SELECT MIN(Num) FROM ITEM WHERE Num / 1000 = 156210')[0][0]); // Raptor ailesinin ilk numarası
const db = () => JSON.stringify([
  sqlSorgu(`SELECT Num, strName, Weight, Kind, BuyPrice, SellNpcType, SellNpcPrice FROM ITEM WHERE Num / 1000 IN (${Math.floor(KUPE / 1000)}, ${Math.floor(MIZRAK / 1000)}) ORDER BY Num`),
  sqlSorgu('SELECT COUNT(*) FROM ITEM'),
]);
const dbOnce = db();

// Sunucu gerçekten GEÇİCİ dosyaları mı kullanıyor? Önce bunu kanıtla; değilse hiçbir yazma isteği yollanmadan çık.
const kupeAgirlik = Number((await al(`esya?no=${KUPE}`)).bolumler.flatMap((b) => b.alanlar).find(([a]) => a === 'Weight')[1]);
fs.writeFileSync(GECMIS, JSON.stringify({ no: 'ross-deneme', zaman: new Date().toISOString(), ogeler: [{ esya: KUPE, ad: 'Ruby Earring', tur: 'degisiklik', alanlar: { Weight: { once: kupeAgirlik + 7, sonra: kupeAgirlik } } }] }) + '\n');
assert.equal((await al('gecmis')).kayitlar[0]?.no, 'ross-deneme', 'sunucu geçici geçmiş dosyasını kullanmıyor: test durdu');
assert.equal((await al('bekleyen')).ogeler.length, 0, 'geçici bekleyen dosyası boş olmalı');

const { ctx, kapat } = await edgeAc({ en: 1500, boy: 900 });
const hatalar = [], gonderilen = [], uyarilar = [], uygulamalar = [];
let cevap = true, adim = 0, sayfa;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  // gerçek /uygula'ya HİÇ ulaşılmaz
  await ctx.route('**/__esya/uygula', async (r) => { uygulamalar.push(r.request().postDataJSON()); await bekle(1500); await r.fulfill({ json: { tamam: true, ozet: 'Uygulandı (taklit).', kayit: '----- taklit kayıt -----\nTAKLIT' } }); });
  const s = await ctx.newPage(); sayfa = s; await s.setViewportSize({ width: 1500, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('request', (i) => { if (i.method() === 'POST') gonderilen.push({ yol: new URL(i.url()).pathname.replace('/__esya/', ''), govde: i.postDataJSON() }); });
  s.on('dialog', (d) => { uyarilar.push(d.message()); if (d.type() === 'beforeunload' || cevap) void d.accept(); else void d.dismiss(); });
  const goruntu = (ad) => s.screenshot({ path: path.join(KLASOR, ad), timeout: 30_000 }).catch((e) => console.warn('görüntü alınamadı:', ad, e.message.split('\n')[0]));
  const alan = (a) => s.locator(`#pencere input[data-sutun="${a}"]`);
  const satirSinifi = (a) => alan(a).evaluate((i) => i.closest('tr').className);
  const mesaj = (metin) => s.locator('#pencere .kutu.tamam', { hasText: metin }).waitFor();
  const dugme = (kap, ad) => s.locator(`${kap} button`, { hasText: ad }).first();
  const sonPost = (yol) => gonderilen.filter((g) => g.yol === yol).at(-1)?.govde;
  const sayacYazisi = (m) => s.locator('#bekleyenDugme', { hasText: m }).waitFor();
  const pencereAcik = () => s.evaluate(() => document.getElementById('pencere').open);
  const yeniden = async (is) => {
    await s.evaluate(() => { document.querySelector('#pencere .islem').dataset.eski = '1'; });
    await is();
    await s.locator('#pencere .islem:not([data-eski])').waitFor();
  };
  const kaydet = () => yeniden(() => s.click('#esyaKaydet'));
  const ac = async (no) => {
    await s.fill('#ara', String(no)); await s.press('#ara', 'Enter');
    await s.locator('#pencere[open] .pencere-sag strong', { hasText: String(no) }).waitFor();
  };

  await s.goto(`${ADRES}/item-editor.html`);
  await s.locator('#liste > .satir').first().waitFor();
  assert.equal(await s.textContent('#bekleyenDugme'), 'Bekleyenler');

  // 1) sütun düzenleme
  await ac(KUPE);
  assert.ok(await alan('Weight').isVisible() && await s.locator('#esyaKaydet').isDisabled());
  assert.ok(await s.locator('#pencere tr', { hasText: 'Kind' }).first().locator('.uyari').count(), 'riskli işareti');
  await alan('Weight').fill(String(kupeAgirlik + 1));
  assert.equal(await satirSinifi('Weight'), 'degisti');
  cevap = false;
  await s.locator('#pencere .artilar button', { hasText: /^\+1$/ }).click();
  assert.match(uyarilar.at(-1), /Kaydedilmemiş/);
  await s.keyboard.press('Escape');
  assert.ok(await pencereAcik(), 'vazgeçince pencere açık kalmalı');
  assert.equal(await alan('Weight').inputValue(), String(kupeAgirlik + 1));
  cevap = true;
  gecti('değişiklik işaretlenir; başka numaraya geçmek ve kapatmak sorar');
  await yeniden(() => s.keyboard.press('Control+s'));
  await mesaj('Kaydedildi (1 eşya');
  assert.deepEqual(sonPost('degistir'), { no: KUPE, alanlar: { Weight: String(kupeAgirlik + 1) }, aile: false, riskOnay: false });
  assert.equal(await satirSinifi('Weight'), 'bekliyor');
  assert.equal(await alan('Weight').inputValue(), String(kupeAgirlik + 1));
  await sayacYazisi('Bekleyenler (1)');
  gecti('Ctrl+S yalnız değişen sütunu yollar; bekleyen işaretli, sayaç 1');

  // 2) riskli sütun onay ister
  const tur = await alan('Kind').inputValue(), onceki = gonderilen.length;
  await alan('Kind').fill('93');
  cevap = false;
  await s.click('#esyaKaydet');
  assert.match(uyarilar.at(-1), /Kind: riskli/);
  assert.equal(gonderilen.length, onceki, 'onay verilmeden istek gitmemeli');
  cevap = true;
  await kaydet();
  assert.equal(sonPost('degistir').riskOnay, true);
  await alan('Kind').fill(tur); await kaydet();
  assert.equal(await satirSinifi('Kind'), '', 'veritabanı değerine dönen sütun bekleyenden düşer');
  gecti('riskli sütun: onaysız istek gitmez, onayla riskOnay; eski değere dönünce işaret kalkar');

  // 3) sunucu hatası olduğu gibi, yazılan değer kaybolmaz
  await alan('Weight').fill('abc'); await s.click('#esyaKaydet');
  await bekle(1500);
  assert.match(uyarilar.at(-1), /tam sayı/);
  assert.equal(await alan('Weight').inputValue(), 'abc');
  await yeniden(() => s.click('#esyaVazgec'));
  await alan('strName').fill('Küpeş'); await s.click('#esyaKaydet'); await bekle(1500);
  assert.match(uyarilar.at(-1), /saklanamaz/);
  await yeniden(() => s.click('#esyaVazgec'));
  gecti('hatalı değerde Türkçe sunucu iletisi; Vazgeç geri alır');

  // 4) aileye ad: her üye kendi (+N) ekini korur
  await alan('strName').fill('Test Küpe');
  await s.check('#aileyeUygula'); await kaydet();
  assert.equal(sonPost('degistir').aile, true);
  const yediler = (await al('bekleyen')).ogeler.find((o) => o.no === KUPE + 7);
  assert.match(String(yediler.alanlar.find((a) => a[0] === 'strName')[2]), /^Test Küpe\(\+7\)$/);
  gecti(`ailenin hepsine ad: +7 → ${yediler.alanlar.find((a) => a[0] === 'strName')[2]}`);
  await goruntu('esya-duzenle.png');

  // 5) fiyat penceresi
  const alisIlk = await alan('BuyPrice').inputValue();
  await s.click('#fiyatDugme');
  assert.equal(await s.inputValue('#fiyatAlis'), alisIlk);
  assert.ok(await s.locator('#satisOtomatik').isChecked() && await s.locator('#fiyatSatis').isDisabled());
  await s.fill('#fiyatAlis', '3000'); await s.check('#satisSabit'); await s.fill('#fiyatSatis', '500');
  assert.match(await s.textContent('#alt'), /3\.000 coine alır, 500 coine satar/);
  await goruntu('esya-fiyat.png');
  await yeniden(() => s.click('#fiyatKaydet'));
  await mesaj('Fiyat kaydedildi');
  assert.deepEqual(sonPost('degistir').alanlar, { BuyPrice: '3000', SellNpcType: '1', SellNpcPrice: '500' });
  assert.match(await s.textContent('#pencere .fiyat-satiri'), /bekleyen: Alış 3\.000 · Satış 500/);
  await s.click('#fiyatDugme');
  assert.equal(await s.inputValue('#fiyatSatis'), '500');
  await s.check('#satisOtomatik'); await yeniden(() => s.click('#fiyatKaydet'));
  assert.deepEqual(sonPost('degistir').alanlar, { SellNpcType: '0', SellNpcPrice: '0' });
  assert.match(await s.textContent('#pencere .fiyat-satiri'), /bekleyen: Alış 3\.000 · Satış 500$/);
  gecti('fiyat: sabit satış üç sütun, otomatiğe dönüş iki sütun; bekleyen fiyat yazılır');
  await s.keyboard.press('Escape');
  assert.equal(await pencereAcik(), false);

  // 6) kullanma etkili eşya kopyalanamaz
  const iksir = Number(sqlSorgu('SELECT TOP 1 m.UseItem FROM MAGIC m JOIN ITEM i ON i.Num = m.UseItem WHERE m.UseItem BETWEEN 100000000 AND 899999999 ORDER BY m.UseItem')[0][0]);
  await ac(iksir);
  await s.click('#kopyaDugme'); await bekle(1500);
  assert.match(uyarilar.at(-1), /kopyalanamaz/);
  assert.equal(await s.evaluate(() => document.getElementById('alt').open), false);
  await s.keyboard.press('Escape');
  gecti(`kopyalanamayan eşya (${iksir}): sunucu iletisi, pencere açılmaz`);

  // 7) yeni eşya
  await ac(MIZRAK);
  await s.click('#kopyaDugme');
  await s.locator('#alt[open] #kopyaNo').waitFor();
  const oneri = await s.inputValue('#kopyaNo');
  assert.match(oneri, /^156\d{6}$/);
  await s.fill('#kopyaAd', 'Deneme Raptor');
  await goruntu('esya-kopya.png');
  await s.click('#kopyaYap');
  await s.locator('#pencere[open] .bekleyen-kutusu', { hasText: 'Henüz uygulanmamış' }).waitFor();
  assert.deepEqual(sonPost('yeni'), { kaynak: MIZRAK, no: oneri, ad: 'Deneme Raptor', aile: false });
  assert.equal(await alan('strName').inputValue(), 'Deneme Raptor');
  assert.equal(await s.locator('#kopyaDugme').count(), 0, 'uygulanmamış kopya yeniden kopyalanmaz');
  await alan('Weight').fill('99'); await kaydet();
  assert.equal(await alan('Weight').inputValue(), '99');
  gecti(`yeni eşya ${oneri}: açılır, düzenlenir`);
  await goruntu('esya-yeni.png');
  await s.keyboard.press('Escape');
  await ac(MIZRAK);
  await s.click('#kopyaDugme'); await s.locator('#alt[open] #kopyaAile').check();
  assert.ok(await s.locator('#kopyaNo').isDisabled());
  await s.click('#kopyaYap');
  await mesaj('yeni eşya bekleyenlere eklendi');
  assert.equal('no' in sonPost('yeni'), false, 'aile kopyasında numara gönderilmez');
  assert.equal(sonPost('yeni').aile, true);
  gecti(`aile kopyası: ${(await s.textContent('#pencere .kutu.tamam')).split(' bekleyenlere')[0]}`);
  await s.keyboard.press('Escape');

  // 8) bekleyenler
  await s.click('#bekleyenDugme');
  await s.locator('#pencere[open] .kayit').first().waitFor();
  const adet = await s.locator('#pencere .kayit').count();
  await sayacYazisi(`Bekleyenler (${adet})`);
  const yeniSatiri = s.locator('#pencere .kayit', { hasText: `· ${oneri}` }).first();
  assert.match(await yeniSatiri.innerText(), new RegExp(`yeni eşya \\(kaynak ${MIZRAK}\\)[\\s\\S]*Weight: \\d+ → 99`));
  await goruntu('esya-bekleyen.png');
  await yeniSatiri.locator('button.geri-cek').click();
  await sayacYazisi(`Bekleyenler (${adet - 1})`);
  assert.equal(await s.locator('#pencere .kayit', { hasText: `· ${oneri}` }).count(), 0);
  await s.locator('#pencere .kayit', { hasText: 'yeni eşya' }).first().locator('button.ac').click();
  await s.locator('#pencere[open] .bekleyen-kutusu', { hasText: 'Henüz uygulanmamış' }).waitFor();
  await s.keyboard.press('Escape');
  await s.click('#bekleyenDugme');
  await s.click('#hepsiniGeriCek');
  await s.locator('#pencere', { hasText: 'Bekleyen değişiklik yok.' }).waitFor();
  await sayacYazisi(/^Bekleyenler$/);
  assert.equal(await s.locator('#uygulaDugme').count(), 0);
  gecti(`bekleyenler: ${adet} satır, tek tek ve hepsi geri çekilir, yeni eşya açılır`);
  await s.keyboard.press('Escape');

  // 9) geçmiş → geri al
  await s.click('#gecmisDugme');
  await s.locator('#pencere[open] .kayit', { hasText: `Weight: ${kupeAgirlik + 7} → ${kupeAgirlik}` }).waitFor();
  await s.locator('#pencere button.geri-al').first().click();
  await mesaj('bekleyenlere eklendi');
  assert.deepEqual(sonPost('geri-al'), { no: 'ross-deneme' });
  assert.match(await s.locator('#pencere .kayit').first().innerText(), new RegExp(`Weight: ${kupeAgirlik} → ${kupeAgirlik + 7}`));
  gecti('geçmişten geri al: tersi bekleyenlere eklenir');
  await s.click('#hepsiniGeriCek'); // gerçek bekleyen boş: taklit kaçsa bile sunucuda uygulanacak bir şey yok
  await sayacYazisi(/^Bekleyenler$/);
  await s.keyboard.press('Escape');
  assert.equal((await al('bekleyen')).ogeler.length, 0);

  // 10) Uygula (bekleyen listesi ve uygulama taklit)
  await s.route('**/__esya/bekleyen', (r) => r.fulfill({ json: { ogeler: [{ no: KUPE, ad: 'Ruby Earring', tur: 'degisiklik', alanlar: [['Weight', kupeAgirlik, kupeAgirlik + 1]] }], kuralDosyasi: false, oyundakiler: ['Deneme'], mesgul: false } }));
  await s.click('#bekleyenDugme');
  await s.locator('#pencere .kutu', { hasText: 'Oyunda 1 kişi var: Deneme' }).waitFor();
  cevap = false;
  await s.click('#uygulaDugme'); await bekle(500);
  assert.match(uyarilar.at(-1), /oyun sunucusu yeniden başlatılacak[\s\S]*Deneme[\s\S]*oyundan atar/);
  assert.equal(uygulamalar.length, 0, 'onaylanmadan uygulanmamalı');
  cevap = true;
  await s.click('#uygulaDugme');
  await s.locator('#alt[open]', { hasText: 'Uygulanıyor' }).waitFor();
  assert.equal(await s.locator('#alt button').count(), 0, 'uygulama sürerken kapatma düğmesi olmamalı');
  await s.keyboard.press('Escape');
  assert.equal(await s.evaluate(() => document.getElementById('alt').open), true);
  await s.locator('#alt pre', { hasText: 'TAKLIT' }).waitFor();
  assert.deepEqual(uygulamalar, [{ oyunculariOnayla: true }]);
  await goruntu('esya-uygula.png');
  await Promise.all([s.waitForEvent('load'), dugme('#alt', 'Kapat').click()]);
  await s.locator('#liste > .satir').first().waitFor();
  gecti('Uygula: oyuncu uyarısı, onay, kilitli bekleme, kayıt; kapatınca sayfa yenilenir');

  assert.equal(db(), dbOnce, 'veritabanı değişmemeli');
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; veritabanı değişmedi, sayfa hatası yok`);
} catch (e) { await sayfa?.screenshot({ path: path.join(KLASOR, 'esya-hata.png'), timeout: 20_000 }).catch(() => {}); console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3)), JSON.stringify(uyarilar.slice(-3))); process.exitCode = 1; }
finally { await kapat(); }
