// Drop Editor eşya grupları (görünmez Edge): "Özel eşya grupları" listesi, satırdan grubu açma, ad değiştirme, yeni grup oluştururken ad.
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
const yazilan = [];
const yanit = (yol, p, govde) => {
  if (yol === 'liste') return [];
  if (yol === 'ozel-gruplar') return Object.entries(gruplar).filter(([, g]) => g.ad).map(([no, g]) => ({ no: Number(no), ad: g.ad, adet: new Set(g.icerik).size, kullanan: g.kullanan }));
  if (yol === 'grup') { const no = Number(p.get('no')), g = gruplar[no]; return { no, ...g, salt: false, esyalar: { [E1]: esya(E1, 'Iron Bow'), [E2]: esya(E2, 'Short Sword') } }; }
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
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', String(e.message).slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await bekle(100); await kapat(); }
