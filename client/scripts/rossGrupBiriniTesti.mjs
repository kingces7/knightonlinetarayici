// Drop Editor: eşya grubunda "Tek seferde birini ver" (görünmez Edge): eşya ayırma/geri koyma, bütün grubu açma/toplama, 12 yuva sınırı.
// /__ganimet istekleri tarayıcıda taklit edilir: veritabanına ve ganimet-duzenlemeleri dosyalarına HİÇ dokunmaz.
//   node scripts/rossGrupBiriniTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();

const A = 120050000, B = 120050001, C = 120050002, D = 120050003;
const esya = (no, ad) => ({ no, ad, simge: '', tur: 0, arti: 0, bilgi: '', uyari: [] });
const esyalar = { [A]: esya(A, 'Iron Bow'), [B]: esya(B, 'Short Sword'), [C]: esya(C, 'Wirihon'), [D]: esya(D, 'Raptor') };
const BUYUK = Array.from({ length: 40 }, (_, i) => 130000000 + i);
for (const n of BUYUK) esyalar[n] = esya(n, `Takı ${n - 130000000}`);
const gruplar = { 20001: { ad: 'abyss +6 takı', icerik: BUYUK }, 20002: { ad: 'FP SETS', icerik: [B, C, D, D] } };
const yuvalar = (...dolu) => Array.from({ length: 12 }, (_, i) => dolu[i] ?? { no: 0, oran: 0 });
const ILK = yuvalar({ no: 20002, oran: 1000 }, { no: A, oran: 200 });
let liste = ILK;
const yazilan = [];
const yanit = (yol, p, govde) => {
  if (yol === 'liste') return [{ sid: 350, ad: 'Gavolt', seviye: 30, saha: [{ bolge: 1, ad: 'Moradon', adet: 10 }] }];
  if (yol === 'coin') return { money: 200, sonraki: { 5: 215, 10: 230 } };
  if (yol === 'canavar') {
    const g = liste.filter((y) => y.no && y.no < 1e8).map((y) => y.no);
    return { sid: 350, ad: 'Gavolt', seviye: 30, sIndex: 350, yuvalar: structuredClone(liste), satir: 1, zarlar: [], paylasan: [], esyalar, gruplar: Object.fromEntries(g.map((n) => [n, gruplar[n].icerik])), grupAdlari: Object.fromEntries(g.map((n) => [n, gruplar[n].ad])), gorunumEksik: [], fiyatlar: {} };
  }
  if (yol === 'fiyatlar') return Object.fromEntries(p.get('nolar').split(',').map((n) => [n, { alis: 100, satis: 16, kural: '' }]));
  if (yol === 'gruplar') return Object.entries(gruplar).map(([no, g]) => ({ no: Number(no), ad: g.ad, adet: g.icerik.length, ornek: '' }));
  if (yol === 'ozel-gruplar') return Object.entries(gruplar).map(([no, g]) => ({ no: Number(no), ad: g.ad, adet: g.icerik.length, kullanan: [] }));
  if (yol === 'grup') { const no = Number(p.get('no')); return { no, ...gruplar[no], salt: false, esyalar, kullanan: [{ sid: 350, ad: 'Gavolt' }] }; }
  if (yol === 'grup-kaydet') { assert.equal(govde.no, 0, 'var olan grup değiştirildi'); yazilan.push([yol, govde.yeni]); const no = Math.max(...Object.keys(gruplar).map(Number)) + 1; gruplar[no] = govde.yeni; return { no, kayit: {} }; }
  if (yol === 'dusus') { assert.deepEqual(govde.onceki, liste); yazilan.push([yol, govde.yeni]); liste = govde.yeni; return { kayit: {} }; }
  throw new Error(`beklenmeyen istek: ${yol}`);
};

const { ctx, kapat } = await edgeAc({ en: 1400, boy: 900 });
const hatalar = [], uyarilar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1400, height: 900 });
  s.setDefaultTimeout(60_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('dialog', (d) => { uyarilar.push(d.message()); void d.dismiss(); });
  await s.route('**/__ganimet/**', (r) => {
    const u = new URL(r.request().url()), yol = u.pathname.split('/__ganimet/')[1];
    try { return r.fulfill({ json: yanit(yol, u.searchParams, r.request().postDataJSON()) }); }
    catch (e) { hatalar.push(e.message); return r.fulfill({ status: 500, json: { hata: e.message } }); }
  });
  await s.goto(`${ADRES}/drop-editor.html`);
  await s.locator('#liste .satir').first().click();
  const tablo = s.locator('#dususTablosu');
  const grupSatiri = () => tablo.locator('tr', { has: s.locator('button.grup-dugme') }).first(), grupDugmesi = () => grupSatiri().locator('button.birini');
  const satir = (ad) => tablo.locator('tr', { hasNot: s.locator('button.grup-dugme'), hasText: ad });
  const yuzde = (kap) => kap.locator('td.tek input').inputValue();
  const baslik = () => s.locator('#dususTablosu th').first().innerText();
  const grupAdi = () => grupSatiri().locator('button.grup-dugme'), ozetYazisi = () => grupAdi().innerText();
  const penceredeAyir = async (ad) => { await grupAdi().click(); await s.locator('#pencere .grup-satiri', { hasText: ad }).locator('button.birini').click(); };
  const kaydet = async () => { await s.click('#dususKaydet'); await s.waitForFunction(() => document.querySelector('#dususKaydet')?.disabled && document.querySelector('.kutu.tamam')); };

  await grupDugmesi().waitFor();
  assert.equal(await grupDugmesi().getAttribute('aria-pressed'), 'true');
  await grupAdi().click();
  await s.locator('#pencere .grup-satiri').first().waitFor();
  assert.equal(await s.locator('#pencere .grup-satiri button.birini[aria-pressed=true]').count(), 3);
  gecti('grubun yanında ve penceredeki her eşyada açık düğme');
  await s.click('#pencere button.sag');

  await penceredeAyir('Raptor');
  await satir('Raptor').waitFor();
  assert.match(await ozetYazisi(), /^FP SETS\s+2 eşya · 1 ayrıldı$/);
  assert.ok(await grupAdi().isDisabled(), 'yazılmamış kopyanın penceresi açılabiliyor');
  assert.deepEqual([await yuzde(grupSatiri()), await yuzde(satir('Raptor'))], ['5', '5']);
  assert.match(await baslik(), /3\/12/);
  assert.equal(await satir('Raptor').locator('button.birini').getAttribute('aria-pressed'), 'false');
  await s.screenshot({ path: path.join(KLASOR, 'grup-esya-ayrildi.png') });
  await kaydet();
  assert.deepEqual(yazilan, [['grup-kaydet', { ad: 'Ayrık 20002: FP SETS', icerik: [B, C] }], ['dusus', yuvalar({ no: 20003, oran: 500 }, { no: A, oran: 200 }, { no: D, oran: 500 })]]);
  assert.deepEqual(gruplar[20002].icerik, [B, C, D, D]);
  gecti('eşya ayrıldı: kalanlar yeni kopyada, oranlar korundu, asıl grup değişmedi');

  yazilan.length = 0;
  assert.match(await ozetYazisi(), /^FP SETS\s+2 eşya · 1 ayrıldı$/);
  assert.ok(await grupAdi().isEnabled());
  await satir('Raptor').locator('button.birini').click();
  assert.equal(await satir('Raptor').count(), 0);
  assert.equal(await yuzde(grupSatiri()), '10');
  await kaydet();
  assert.deepEqual(yazilan, [['dusus', ILK]]);
  gecti('satırdaki düğmeyle geri döndü: yine asıl grup ve eski oran');

  yazilan.length = 0;
  await grupDugmesi().click();
  await s.locator('.acilan-grup').waitFor();
  assert.deepEqual([await yuzde(satir('Short Sword')), await yuzde(satir('Wirihon')), await yuzde(satir('Raptor'))], ['2,5', '2,5', '5']);
  assert.match(await baslik(), /4\/12/);
  await s.screenshot({ path: path.join(KLASOR, 'grup-acildi.png') });
  await s.locator('.acilan-grup button').click();
  assert.equal(await yuzde(grupSatiri()), '10');
  assert.ok(await s.locator('#dususKaydet').isDisabled(), 'açıp toplayınca değişiklik kaldı');
  await grupDugmesi().click();
  await s.locator('.acilan-grup').waitFor();
  await kaydet();
  assert.deepEqual(yazilan, [['dusus', yuvalar({ no: B, oran: 250 }, { no: C, oran: 250 }, { no: D, oran: 500 }, { no: A, oran: 200 })]]);
  assert.equal(await s.locator('.acilan-grup').count(), 0);
  gecti('bütün grup ayrı satırlara açıldı, geri toplandı, kaydedildi');

  yazilan.length = 0;
  liste = yuvalar({ no: 20001, oran: 400 });
  await s.reload();
  await s.locator('#liste .satir').first().click();
  await grupDugmesi().click();
  await bekle(500);
  assert.match(uyarilar.at(-1) ?? '', /40 farklı eşya var.*en çok 12/);
  assert.ok(await s.locator('#dususKaydet').isDisabled());
  gecti('40 eşyalık grubu tümden açmak reddedildi, açıklamayla');

  await penceredeAyir('Takı 7');
  await satir('Takı 7').waitFor();
  assert.ok(await s.locator('#pencere').isHidden());
  assert.deepEqual([await yuzde(grupSatiri()), await yuzde(satir('Takı 7'))], ['3,9', '0,1']);
  await kaydet();
  assert.equal(yazilan[0][1].icerik.length, 39);
  assert.deepEqual(yazilan[1][1].slice(0, 2).map((y) => y.oran), [390, 10]);
  await s.click('#ozelGrupDugme');
  await s.waitForSelector('#pencere .ozel-grup');
  assert.deepEqual(await s.locator('#pencere .ozel-grup strong').allInnerTexts(), ['abyss +6 takı', 'FP SETS']);
  gecti('grup penceresindeki düğme de ayırıyor; kopyalar özel grup listesinde görünmüyor');
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', String(e.stack).match(/Testi\.mjs:\d+/)?.[0], String(e.message).slice(0, 900), JSON.stringify(e.actual), JSON.stringify(e.expected), JSON.stringify({ hatalar: hatalar.slice(0, 3), uyarilar: uyarilar.slice(-3) })); process.exitCode = 1; }
finally { await bekle(100); await kapat(); }
