// Item Editor (/item-editor.html, görünmez Edge), salt okunur adım: liste, arama, tür ve "elde edilebilir" süzgeci, sayfalar, eşya penceresi
// (aile / + / çeşit, oyun ipucu, sütun bölümleri), "ID kopyala", numarayla açma. HİÇBİR ŞEY YAZMAZ (yalnız GET istekleri; pano taklit edilir).
//   cd client && npx vite --port 5193 --strictPort   sonra: node scripts/rossEsyaEditorTesti.mjs [görüntü klasörü]
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();
const { ctx, kapat } = await edgeAc({ en: 1500, boy: 900 });
const hatalar = [], yazanlar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  await ctx.addInitScript(() => { window.__pano = []; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__pano.push(t); } } }); });
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1500, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('request', (i) => { if (i.method() !== 'GET') yazanlar.push(`${i.method()} ${i.url()}`); });
  const uyarilar = []; s.on('dialog', (d) => { uyarilar.push(d.message()); void d.dismiss(); });
  const goruntu = (ad) => s.screenshot({ path: path.join(KLASOR, ad), timeout: 30_000 }).catch((e) => console.warn('görüntü alınamadı:', ad, e.message.split('\n')[0]));
  const satirlar = s.locator('#liste > .satir');
  const sayac = async () => Number((await s.textContent('#sayac')).split(' ')[0].replaceAll('.', ''));
  const pencereAcik = () => s.evaluate(() => document.getElementById('pencere').open);

  await s.goto(`${ADRES}/item-editor.html`);
  await satirlar.first().waitFor();
  const toplam = await sayac();
  assert.ok(toplam > 3000, `liste: ${toplam}`);
  assert.equal(await satirlar.count(), 100);
  assert.ok((await s.locator('#sayfalar button').count()) > 2);
  gecti(`liste: ${toplam} eşya, sayfada 100`);
  const ilkAd = await satirlar.first().innerText();
  await s.locator('#sayfalar button', { hasText: /^2$/ }).click();
  assert.notEqual(await satirlar.first().innerText(), ilkAd);
  await s.waitForFunction(() => [...document.querySelectorAll('#liste img')].every((i) => i.complete));
  assert.equal(await s.evaluate(() => [...document.querySelectorAll('#liste img')].filter((i) => !i.naturalWidth).length), 0, 'yüklenemeyen simge');
  gecti('2. sayfa; bütün simgeler yüklendi');
  await goruntu('esya-liste.png');

  await s.click('#elde');
  const elde = await sayac();
  assert.ok(elde > 0 && elde < toplam, `elde: ${elde}`);
  assert.equal(await s.getAttribute('#elde', 'aria-pressed'), 'true');
  await s.click('#elde');
  assert.equal(await sayac(), toplam);
  gecti(`"Oyunda elde edilebilir": ${elde}, kapatınca hepsi`);

  const secenekler = await s.locator('#tur option').allTextContents();
  assert.ok(secenekler.some((x) => /^Earring \(\d+\)$/.test(x)) && secenekler.some((x) => /^Diğer \(\d+\)$/.test(x)), secenekler.join(', '));
  assert.equal(secenekler.slice(1).reduce((t, x) => t + Number(/\((\d+)\)/.exec(x)[1]), 0), toplam, 'tür sayıları toplamı tutmuyor');
  await s.selectOption('#tur', '91');
  const kupe = await sayac();
  assert.ok(kupe > 10 && kupe < 100);
  await s.fill('#ara', 'ruby');
  const ruby = satirlar.filter({ hasText: 'Ruby Earring' });
  assert.equal(await ruby.count(), 1, 'aynı ad tek satır olmalı');
  gecti(`tür süzgeci (Earring ${kupe}) + ad araması`);

  // ipucu: listede simgenin üzerinde
  await ruby.locator('img.ikon').hover();
  await s.locator('.ipucu:not(.durgun) .esya-bilgi').waitFor();
  gecti('simgenin üzerinde oyun ipucu');

  await ruby.locator('button.kopyala').click();
  assert.equal(await pencereAcik(), false, 'ID kopyala pencereyi açmamalı');
  const [temsilci] = await s.evaluate(() => window.__pano);
  assert.match(temsilci, /^310\d{6}$/);
  gecti(`ID kopyala: ${temsilci}`);

  await ruby.click();
  await s.locator('#pencere[open] .artilar button').first().waitFor();
  await s.locator('#pencere .pencere-sag details').first().waitFor();
  const aileler = await s.locator('#pencere .aileler button').allTextContents();
  assert.ok(aileler.some((a) => a.includes('310110')), aileler.join(', '));
  await s.locator('#pencere .aileler button', { hasText: '310110' }).click();
  const artilar = await s.locator('#pencere .artilar button').allTextContents();
  assert.ok(artilar.includes('+0') && artilar.includes('+7'), artilar.join(' '));
  await s.locator('#pencere .artilar button', { hasText: /^\+7$/ }).click();
  const cesit = s.locator('#pencere .cesitler .satir');
  const cesitSayisi = await cesit.count();
  assert.ok(cesitSayisi >= 2, `+7 çeşit sayısı ${cesitSayisi}`);
  const ipucuAdi = () => s.locator('#pencere .ipucu.durgun .esya-bilgi > div').first().textContent();
  assert.equal(await ipucuAdi(), 'Ruby Earring(+7)');
  gecti(`pencere: ${aileler.length} aile, ${artilar.join(' ')}; +7'de ${cesitSayisi} çeşit`);

  const ikinci = cesit.nth(1), no = await ikinci.getAttribute('data-no'), onceki = await s.locator('#pencere .ipucu.durgun').innerText();
  await ikinci.click();
  await s.locator('#pencere .pencere-sag strong', { hasText: no }).waitFor();
  assert.notEqual(await s.locator('#pencere .ipucu.durgun').innerText(), onceki, 'ipucu seçilen çeşide geçmedi');
  assert.match(await s.locator('#pencere .cesitler .satir.secili').getAttribute('data-no'), new RegExp(no));
  gecti(`çeşit seçimi: ${no}, ipucu değişti`);
  await goruntu('esya-pencere.png');

  const bolumler = await s.locator('#pencere .pencere-sag details').evaluateAll((l) => l.map((d) => [d.querySelector('h3').textContent, d.open]));
  assert.deepEqual(bolumler.filter((b) => b[1]).map((b) => b[0]), ['Genel', 'Fiyat']);
  assert.match(await s.textContent('#pencere .fiyat-satiri'), /Alış: [\d.]+ · Satış: [\d.]+/);
  const num = await s.locator('#pencere .pencere-sag tr', { has: s.locator('td', { hasText: /^Num$/ }) }).locator('td').nth(1).textContent();
  assert.equal(num, no);
  await s.locator('#pencere .pencere-sag summary', { hasText: 'Bonus' }).click();
  await cesit.first().click();
  await s.locator('#pencere .pencere-sag strong', { hasText: await cesit.first().getAttribute('data-no') }).waitFor();
  assert.equal(await s.locator('#pencere .pencere-sag details', { hasText: 'Bonus' }).first().evaluate((d) => d.open), true, 'açık bölüm unutuldu');
  assert.equal(await s.locator('#pencere button', { hasText: /Kaydet|Uygula/ }).count(), 0, 'salt okunur adımda kaydetme düğmesi olmamalı');
  assert.equal(await s.locator('#pencere input, #pencere textarea').count(), 0);
  gecti('bölümler salt okunur; Genel ve Fiyat açık, açılan bölüm hatırlanır');

  await s.locator('#pencere .pencere-sag .dugmeler button.kopyala').click();
  assert.equal(await s.evaluate(() => window.__pano.at(-1)), await cesit.first().getAttribute('data-no'));
  await s.keyboard.press('Escape');
  assert.equal(await pencereAcik(), false);
  gecti('pencerede ID kopyala; Esc kapatır');

  // tam numarayla açma (liste yalnız temsilciyi bilir)
  await s.selectOption('#tur', '');
  await s.fill('#ara', '310110010');
  await s.locator('#pencere[open] .pencere-sag strong', { hasText: '310110010' }).waitFor();
  assert.equal(await ipucuAdi(), 'Ruby Earring');
  gecti('9 haneli numara: pencere o numarayla açılır');
  await goruntu('esya-numara.png');
  await s.keyboard.press('Escape');
  await s.locator('#liste button', { hasText: '310110010 numarasını aç' }).click(); // temsilci olmayan numara: liste yerine açma düğmesi
  await s.locator('#pencere[open]').waitFor();
  await s.keyboard.press('Escape');
  await s.fill('#ara', '999999999');
  await s.waitForFunction(() => /eşya tablosunda yok/.test(document.getElementById('sayac').textContent));
  assert.equal(await pencereAcik(), false);
  assert.deepEqual(uyarilar, []);
  gecti('olmayan numara: uyarı kutusu yok, satırda yazar');

  // Reverse gibi ikinci aile ayrı tıklanır
  await s.fill('#ara', 'raptor');
  await satirlar.filter({ hasText: /^Raptor\b|\nRaptor\b/ }).first().click().catch(() => satirlar.first().click());
  await s.locator('#pencere[open] .aileler button').first().waitFor();
  const raptor = await s.locator('#pencere .aileler button').allTextContents();
  if (raptor.length > 1) {
    const kutu = () => s.locator('#pencere .aileler button').nth(1).boundingBox();
    const once = await kutu();
    await s.locator('#pencere .aileler button').nth(1).click();
    await s.locator('#pencere .aileler button.secili', { hasText: raptor[1] }).waitFor();
    await s.locator('#pencere .pencere-sag details').first().waitFor();
    assert.deepEqual(await kutu(), once, 'aile değişince pencere kaydı');
  }
  gecti(`ikinci aile: ${raptor.join(' | ')}`);
  await goruntu('esya-aile.png');
  await s.keyboard.press('Escape');

  // dar pencere
  await s.setViewportSize({ width: 700, height: 800 });
  await bekle(300);
  assert.equal(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, 'dar ekranda yatay taşma');
  gecti('dar ekranda taşma yok');

  assert.deepEqual(yazanlar, [], 'yazan istek');
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası ve yazan istek yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
