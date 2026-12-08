// Editör çatısında "Oyunda uygula" (görünmez Edge): kaydedilmemiş sekmeye geçip uyarma, onay, engel sorusu, sonuç.
// /__oyunda-uygula istekleri taklit edilir ve taklit edilmeyen her POST kesilir: sunucu yeniden BAŞLAMAZ, veritabanına yazılmaz.
// Gerçek uca yalnız bir kez GET atılır (salt okuma).   node scripts/rossOyundaUygulaTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();

const A = 120050000, B = 120050001;
const esya = (no, ad) => ({ no, ad, simge: '', tur: 0, arti: 0, bilgi: '', uyari: [] });
const esyalar = { [A]: esya(A, 'Iron Bow'), [B]: esya(B, 'Short Sword') };
const grup = { ad: 'FP SETS', icerik: [B] };
let yuvalar = Array.from({ length: 12 }, (_, i) => (i ? { no: 0, oran: 0 } : { no: A, oran: 200 }));
const ganimet = (yol, p, govde) => {
  if (yol === 'liste') return [{ sid: 350, ad: 'Gavolt', seviye: 30, saha: [{ bolge: 1, ad: 'Moradon', adet: 10 }] }];
  if (yol === 'coin') return { money: 200, sonraki: { 5: 215, 10: 230 } };
  if (yol === 'canavar') return { sid: 350, ad: 'Gavolt', seviye: 30, sIndex: 350, yuvalar: structuredClone(yuvalar), satir: 1, zarlar: [], paylasan: [], esyalar, gruplar: {}, grupAdlari: {}, gorunumEksik: [], fiyatlar: {} };
  if (yol === 'fiyatlar') return Object.fromEntries(p.get('nolar').split(',').map((n) => [n, { alis: 100, satis: 16, kural: '' }]));
  if (yol === 'ozel-gruplar') return [{ no: 20000, ad: grup.ad, adet: 1, kullanan: [] }];
  if (yol === 'grup') return { no: 20000, ...grup, salt: false, esyalar, kullanan: [] };
  if (yol === 'grup-kaydet') { Object.assign(grup, govde.yeni); return { no: 20000, kayit: {} }; }
  if (yol === 'dusus') { yuvalar = govde.yeni; return { kayit: {} }; }
  throw new Error(`beklenmeyen istek: ${yol}`);
};
const DURUM = { haritalar: [{ harita: 'karus2004', npc: 1, canavar: 3, tur: 0, duvar: false, uyarilar: [] }], esya: 2, oyundakiler: ['Ali', 'Veli'], botlar: true, mesgul: false };

const { ctx, kapat } = await edgeAc({ en: 1400, boy: 860 });
const hatalar = [], kesilen = [], uygulaIstekleri = [], sorular = [], yanitlar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  // gerçek uç: yalnız GET
  const g = await (await fetch(`${ADRES}/__oyunda-uygula`)).json();
  assert.ok(Array.isArray(g.haritalar) && Number.isInteger(g.esya) && Array.isArray(g.oyundakiler) && typeof g.botlar === 'boolean', JSON.stringify(g).slice(0, 300));
  console.log(`  gerçek durum: bekleyen harita ${g.haritalar.map((h) => h.harita).join(', ') || 'yok'}, eşya ${g.esya}, oyunda ${g.oyundakiler.length}, bot ${g.botlar}`);
  gecti('gerçek uç (salt okuma) beklenen alanları veriyor');

  const s = await ctx.newPage(); await s.setViewportSize({ width: 1400, height: 860 });
  s.setDefaultTimeout(60_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('dialog', (d) => { sorular.push(d.message()); void (yanitlar.shift() ? d.accept() : d.dismiss()); });
  await s.route('**/*', (r) => { if (r.request().method() === 'GET') return r.fallback(); kesilen.push(r.request().url()); return r.abort(); });
  await s.route('**/__ganimet/**', (r) => {
    const u = new URL(r.request().url()), yol = u.pathname.split('/__ganimet/')[1];
    try { return r.fulfill({ json: ganimet(yol, u.searchParams, r.request().postDataJSON()) }); }
    catch (e) { hatalar.push(e.message); return r.fulfill({ status: 500, json: { hata: e.message } }); }
  });
  await s.route('**/__degisim/**', (r) => r.fulfill({ json: { kayitlar: [], esyalar: {} } }));
  await s.route('**/__oyunda-uygula', (r) => {
    if (r.request().method() === 'GET') { uygulaIstekleri.push('GET'); return r.fulfill({ json: DURUM }); }
    const govde = r.request().postDataJSON(); uygulaIstekleri.push(govde);
    return r.fulfill({ json: govde.zorla ? { tamam: true, ozet: 'Oyunda uygulandı: oyun sunucusu yeniden başladı.', kayit: '(deneme kaydı)', engel: [] } : { tamam: false, ozet: 'x', kayit: '', engel: ['Veli'] } });
  });

  await s.goto(`${ADRES}/editor.html#drop`);
  const drop = s.frameLocator('iframe[name=drop]');
  const secili = () => s.locator('nav button.secili').getAttribute('data-sekme');
  const kutu = () => s.locator('#uyari').innerText();
  const uyariBitti = () => s.waitForFunction(() => !document.querySelector('#uyari').textContent);
  await drop.locator('#liste .satir').first().click();
  await drop.locator('#dususTablosu input.kisa').first().fill('3');
  await s.click('button[data-sekme=exchange]');
  await s.frameLocator('iframe[name=exchange]').locator('#kaydetDugme').waitFor();
  await s.click('#oyundaUygula');
  assert.equal(await secili(), 'drop');
  assert.match(await drop.locator('#kaydetDugme').getAttribute('class'), /ke-uyari/);
  assert.match(await kutu(), /^Drop Editor: kaydedilmemiş değişiklik var/);
  assert.deepEqual(uygulaIstekleri, []);
  await s.screenshot({ path: path.join(KLASOR, 'oyunda-uygula-uyari.png') });
  gecti('kaydedilmemiş sekmeye geçti, kaydet düğmesi uyarıyor, hiçbir istek gitmedi');

  await drop.locator('#kaydetDugme').click();
  await uyariBitti();
  assert.doesNotMatch(await drop.locator('#kaydetDugme').getAttribute('class') ?? '', /ke-uyari/);
  gecti('kaydedince uyarı kalktı');

  await drop.locator('#ozelGrupDugme').click();
  await drop.locator('#pencere .ozel-grup').click();
  await drop.locator('#pencere input').first().fill('FP SETS 2');
  await s.click('button[data-sekme=exchange]');
  await s.click('#oyundaUygula');
  assert.equal(await secili(), 'drop');
  assert.match(await drop.locator('#grupKaydet').getAttribute('class'), /ke-uyari/);
  await drop.locator('#grupKaydet').click();
  await uyariBitti();
  await drop.locator('#pencere button.sag').click();
  gecti('açık grup penceresindeki taslak da yakalandı');

  // bütün sekmeler açıkken temiz editör "kaydedilmemiş" sayılmamalı (yoksa hiç uygulanamazdı)
  await s.click('button[data-sekme=item]');
  await s.frameLocator('iframe[name=item]').locator('#bekleyenDugme').waitFor();
  await s.click('button[data-sekme=skill]');
  await s.frameLocator('iframe[name=skill]').locator('#kaydetDugme').waitFor();
  await s.click('button[data-sekme=map]');
  await s.frameLocator('iframe[name=map]').locator('.dz-dugme', { hasText: 'Oyuna uygula' }).waitFor();
  await bekle(2000);
  await s.click('#oyundaUygula'); // onayda İptal
  await s.waitForFunction(() => !document.querySelector('#oyundaUygula').disabled);
  assert.equal(await kutu(), '');
  assert.deepEqual(uygulaIstekleri, ['GET']);
  assert.match(sorular.at(-1), /Harita karus2004: 1 NPC, 3 canavar[\s\S]*2 bekleyen eşya[\s\S]*herkes oyundan atılacak[\s\S]*2 karakter: Ali, Veli[\s\S]*Botlar/);
  gecti('beş sekme temizken onay soruldu; İptal deyince hiçbir şey başlamadı');

  yanitlar.push(true, true);
  await s.click('#oyundaUygula');
  await s.waitForFunction(() => /yeniden başladı/.test(document.querySelector('dialog h3')?.textContent ?? ''));
  assert.deepEqual(uygulaIstekleri, ['GET', 'GET', { zorla: false }, { zorla: true }]);
  assert.match(sorular.at(-1), /doğrulanamadı: Veli[\s\S]*kaybolabilir/);
  await s.screenshot({ path: path.join(KLASOR, 'oyunda-uygula-sonuc.png') });
  await s.click('dialog button');
  gecti('onay → engel sorusu → zorla; sonuç penceresi');
  assert.deepEqual(kesilen, []);
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', String(e.message).slice(0, 900), JSON.stringify({ hatalar: hatalar.slice(0, 3), kesilen, uygulaIstekleri })); process.exitCode = 1; }
finally { await bekle(100); await kapat(); }
