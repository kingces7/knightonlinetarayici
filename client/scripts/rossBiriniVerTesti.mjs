// Drop Editor "Tek seferde birini ver" (görünmez Edge): eşya satırlarını işaretleme, tek grup yuvasında birleşme, geri açılma, ayırma.
// /__ganimet istekleri tarayıcıda taklit edilir: veritabanına ve ganimet-duzenlemeleri dosyalarına HİÇ dokunmaz.
//   node scripts/rossBiriniVerTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();

const A = 120050000, B = 120050001, C = 120050002, OK = 391010000;
const esya = (no, ad) => ({ no, ad, simge: '', tur: 0, arti: 0, bilgi: '', uyari: [] });
const esyalar = { [A]: esya(A, 'Iron Bow'), [B]: esya(B, 'Short Sword'), [C]: esya(C, 'Wirihon'), [OK]: esya(OK, 'Arrow') };
const gruplar = { 20000: { ad: 'FP SETS', icerik: [C] } };
const yuvalar = (...dolu) => Array.from({ length: 12 }, (_, i) => dolu[i] ?? { no: 0, oran: 0 });
let liste = yuvalar({ no: A, oran: 200 }, { no: C, oran: 500 }, { no: B, oran: 100 }, { no: OK, oran: 1000 });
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
  if (yol === 'ozel-gruplar') return Object.entries(gruplar).map(([no, g]) => ({ no: Number(no), ad: g.ad, adet: 1, kullanan: [] }));
  if (yol === 'grup') { const no = Number(p.get('no')); return { no, ...gruplar[no], salt: false, esyalar, kullanan: [] }; }
  if (yol === 'grup-kaydet') { yazilan.push([yol, govde]); const no = 20001 + Object.keys(gruplar).length - 1; gruplar[no] = govde.yeni; return { no, kayit: {} }; }
  if (yol === 'dusus') { assert.deepEqual(govde.onceki, liste); assert.equal(govde.yeni.length, 12); yazilan.push([yol, govde.yeni]); liste = govde.yeni; return { kayit: {} }; }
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
    catch (e) { hatalar.push(e.message); return r.fulfill({ status: 500, json: { hata: e.message } }); }
  });
  await s.goto(`${ADRES}/drop-editor.html`);
  await s.locator('#liste .satir').first().click();
  const satir = (ad) => s.locator('#dususTablosu tr', { hasText: ad }), isaret = (ad) => satir(ad).locator('button.birini');
  const baslik = () => s.locator('#dususTablosu th').first().innerText(), ozet = () => s.locator('.birini-ozeti').innerText();
  const kaydet = async () => { await s.click('#dususKaydet'); await s.waitForFunction(() => document.querySelector('#dususKaydet')?.disabled && document.querySelector('.kutu.tamam')); };
  await isaret('Iron Bow').waitFor();
  assert.equal(await s.locator('#dususTablosu button.birini').count(), 4);
  assert.ok(await isaret('Arrow').isDisabled(), 'ok işaretlenebiliyor');
  assert.ok(await s.locator('.birini-ozeti').isHidden());
  assert.match(await baslik(), /4\/12/);

  await isaret('Iron Bow').click();
  assert.match(await ozet(), /En az iki eşya/);
  await isaret('Short Sword').click();
  assert.match(await ozet(), /Birini ver: Iron Bow %2, Short Sword %1 → toplam %3$/);
  assert.match(await baslik(), /3\/12/);
  await s.screenshot({ path: path.join(KLASOR, 'birini-ver.png') });
  gecti('işaretleme: özet, yuva sayısı; ok işaretlenemiyor');

  await kaydet();
  assert.deepEqual(yazilan, [['grup-kaydet', { no: 0, onceki: null, yeni: { ad: 'Birini ver: Iron Bow, Short Sword', icerik: [A, A, B] } }], ['dusus', yuvalar({ no: 20001, oran: 300 }, { no: C, oran: 500 }, { no: OK, oran: 1000 })]]);
  // yeniden okununca yine eşya eşya, kendi yüzdesiyle ve işaretli
  assert.equal(await satir('Iron Bow').locator('input.kisa').inputValue(), '2');
  assert.equal(await satir('Short Sword').locator('input.kisa').inputValue(), '1');
  assert.equal(await isaret('Short Sword').getAttribute('aria-pressed'), 'true');
  assert.equal(await s.locator('#dususTablosu button.grup-dugme').count(), 0, 'birleşik grup ayrıca grup satırı olarak görünüyor');
  assert.ok(await s.locator('#dususKaydet').isDisabled());
  gecti('kaydedince tek grup yuvası (%3, paylar 2:1); sayfada yine ayrı satırlar');

  yazilan.length = 0;
  await satir('Wirihon').locator('input.kisa').fill('7');
  await kaydet();
  assert.deepEqual(yazilan, [['dusus', yuvalar({ no: 20001, oran: 300 }, { no: C, oran: 700 }, { no: OK, oran: 1000 })]]);
  gecti('başka satır değişince grup yeniden açılmadı');

  yazilan.length = 0;
  await isaret('Short Sword').click();
  assert.match(await baslik(), /4\/12/);
  await kaydet();
  assert.deepEqual(yazilan, [['dusus', yuvalar({ no: A, oran: 200 }, { no: B, oran: 100 }, { no: C, oran: 700 }, { no: OK, oran: 1000 })]]);
  assert.ok(await s.locator('.birini-ozeti').isHidden());
  gecti('işaret kaldırılınca yine ayrı yuvalar');

  yazilan.length = 0;
  await isaret('Iron Bow').click(); await isaret('Short Sword').click();
  await kaydet();
  assert.deepEqual(yazilan, [['dusus', yuvalar({ no: 20001, oran: 300 }, { no: C, oran: 700 }, { no: OK, oran: 1000 })]]);
  gecti('aynı içerik: var olan grup kullanıldı');

  await s.click('#ozelGrupDugme');
  await s.waitForSelector('#pencere .ozel-grup');
  assert.deepEqual((await s.locator('#pencere .ozel-grup strong').allInnerTexts()), ['FP SETS']);
  await s.click('#pencere button.sag');
  await s.click('#detay button:has-text("+ Grup ekle")');
  await s.waitForSelector('#pencere .ozel-ekle');
  assert.deepEqual((await s.locator('#pencere .ozel-ekle strong').allInnerTexts()), ['FP SETS']);
  gecti('"Birini ver" grupları adlı grup listelerinde görünmüyor');
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', String(e.message).slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await bekle(100); await kapat(); }
