// Ganimet düzenleyici sayfası (görünmez Edge): canavar seç, eşya ve birden çok zar ekle, katla, eşya ipucu, kaydet, kopyala, geçmişten geri al.
// Yazma yalnız sahada olmayan, düşüşü olmayan iki canavarda yapılır ve sonunda geri alınır.
// Test sunucusu kullanıcının geçmişine yazmasın diye ayrı dosyalarla başlatılır (başlatılmadıysa test çalışmayı reddeder):
//   cd client && KE_GANIMET_GECMIS=<geçici>/gecmis.jsonl KE_GANIMET_GRUPLAR=<geçici>/grup-adlari.json npx vite --port 5194 --strictPort
//   sonra: node scripts/ganimetDuzenleyiciTesti.mjs [görüntü klasörü]
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5194';
const KLASOR = process.argv[2] ?? os.tmpdir();

const al = async (yol) => (await fetch(`${ADRES}/__ganimet/${yol}`)).json();
const yolla = async (yol, govde) => (await fetch(`${ADRES}/__ganimet/${yol}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) })).json();

assert.equal((await al('gecmis')).length, 0, 'test sunucusu ayrı ve boş geçmiş dosyasıyla başlatılmalı (dosyanın başındaki komut)');

const bosCanavarlar = [];
for (const c of (await al('liste')).filter((c) => !c.saha.length).reverse()) {
  const d = await al(`canavar?sid=${c.sid}`);
  if (d.yuvalar === null && !d.zarlar.length && d.sIndex > 0 && !d.paylasan.length) bosCanavarlar.push(c.sid);
  if (bosCanavarlar.length === 2) break;
}
const [A, B] = bosCanavarlar;
let grupNo = 0;
assert.ok(B, 'iki deneme canavarı bulunamadı');

const { ctx, kapat } = await edgeAc({ en: 1500, boy: 900 });
const hatalar = [];
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1500, height: 900 });
  s.on('response', (y) => { if (y.status() >= 400) hatalar.push(`${y.status()} ${y.url()}`); });
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('console', (m) => { if (m.type() === 'error') hatalar.push(m.text()); });
  let reddet = false, sonSoru = '';
  s.on('dialog', (d) => { if (d.type() === 'alert') hatalar.push(`uyarı penceresi: ${d.message()}`); sonSoru = d.message(); void (reddet ? d.dismiss() : d.accept()); });
  await s.goto(`${ADRES}/drop-editor.html`);
  await s.locator('#liste .satir').first().waitFor({ timeout: 60000 });
  const sec = async (sid) => { await s.fill('#ara', String(sid)); await s.locator('#liste .satir', { hasText: `#${sid} ` }).first().click(); await s.locator('#detay h2', { hasText: `#${sid} ` }).waitFor({ timeout: 30000 }); };
  const dugme = (ad) => s.locator('#detay button', { hasText: ad }).first();
  const esyaSec = async (aranan, arti) => {
    await s.locator('#pencere input').first().fill(aranan);
    if (arti !== undefined) await s.locator('#pencere select').selectOption(String(arti));
    await s.locator('#pencere .sonuclar .satir').first().waitFor({ timeout: 30000 });
  };

  // 3B önizleme: model yüklenir; canavar değiştikçe ekran kartı belleği birikmez
  const modelBekle = async (sid) => { const { model } = await al(`canavar?sid=${sid}`); await s.locator(`#onizleme[data-model="${model}"]`).waitFor({ timeout: 60000 }); await s.waitForTimeout(700); };
  const bellek = () => s.evaluate(() => window.keOnizleme.bellek());
  await sec(750); await modelBekle(750);
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-worm.png') });
  await sec(550); await modelBekle(550);
  const ilk = await bellek();
  for (const sid of [750, 2452, 501, 550]) { await sec(sid); await modelBekle(sid); }
  const sonra = await bellek();
  assert.ok(sonra.geometries <= ilk.geometries && sonra.textures <= ilk.textures, `önizleme belleği birikiyor: ${JSON.stringify(ilk)} -> ${JSON.stringify(sonra)}`);
  // önizleme: dönmez (yüzü kameraya), arka planı canavarın bölgesinden; listede küçük resimler
  const aci = () => s.evaluate(() => window.keOnizleme.s.eksen.rotation.y);
  const aci1 = await aci(); await s.waitForTimeout(1200); assert.equal(await aci(), aci1, 'önizleme dönüyor'); assert.equal(aci1, Math.PI, 'yüzü kameraya bakmıyor');
  assert.match(await s.locator('#onizleme').evaluate((e) => e.style.backgroundImage), /ganimet[/]bolge[/]21.jpg/);
  assert.equal((await fetch(`${ADRES}/ganimet/bolge/21.jpg`)).headers.get('content-type'), 'image/jpeg', 'arka plan dosyası yok (scripts/ganimetArkaplan.mjs)');
  await s.fill('#ara', ''); await s.waitForFunction(() => document.querySelector('#liste img.kucuk-resim')?.src.startsWith('data:image/png'), null, { timeout: 60000 });
  assert.equal(Math.round((await s.locator('#liste img.kucuk-resim').first().boundingBox()).width), 64);
  await s.waitForTimeout(2500);
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-werewolf.png') });
  await sec(550);
  // ipucu yalnız simgede
  await s.locator('#detay table .esya > div').first().hover(); await s.waitForTimeout(300); assert.ok(!(await s.locator('#ipucu').isVisible()), 'ipucu yazının üzerinde açıldı');
  await s.locator('#detay table .esya .ikon').first().hover(); await s.locator('#ipucu .esya-bilgi').waitFor();
  await dugme('+ Eşya ekle').click(); await esyaSec('stiletto', 8);
  await s.locator('#pencere .sonuclar .satir .esya .ikon').first().hover();
  await s.locator('#pencere #ipucu .esya-bilgi').waitFor({ timeout: 15000 });
  assert.match(await s.locator('#ipucu .baslik').innerText(), /Stiletto.*[+]8/, 'seçicide eşya ipucu yok');
  assert.ok((await s.locator('#pencere img.ikon').first().boundingBox()).width >= 64, 'simge küçük');
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-esya-secici.png') });
  await s.locator('#pencere button', { hasText: 'Kapat' }).click();

  // eşya grubu: aç (adla), arayıp ekle, payını artır, çıkar, kaydet, canavara ekle (taslak)
  await s.uncheck('#sahada'); await sec(A);
  await dugme('+ Eşya grubu ekle').click(); await s.locator('#pencere input').first().fill('Deneme grubu çğış'); await s.locator('#pencere button', { hasText: 'Grubu oluştur' }).click();
  await s.locator('#pencere input.esya-ara').waitFor({ timeout: 30000 });
  grupNo = Number(/Eşya grubu (\d+)/.exec(await s.locator('#pencere strong').first().innerText())[1]);
  const ara = async (q) => { await s.fill('#pencere input.esya-ara', q); await s.locator('#pencere .sonuclar:not(.grup-icerik) .satir').first().waitFor({ timeout: 30000 }); await s.waitForTimeout(500); };
  await ara('upgrade scroll'); await s.locator('#pencere .sonuclar:not(.grup-icerik) .satir').first().click();
  await ara('stiletto'); await s.locator('#pencere .sonuclar:not(.grup-icerik) .satir').first().click();
  await s.locator('#pencere .grup-satiri button', { hasText: '+1' }).first().click();
  await s.locator('#pencere .grup-satiri button', { hasText: 'Çıkar' }).nth(1).click();
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-grup.png') });
  // kaydedilmemiş grup değişikliği sorulmadan kaybolmaz
  reddet = true; await s.locator('#pencere button', { hasText: 'Kapat' }).click(); await s.waitForTimeout(300); reddet = false;
  assert.match(sonSoru, /kaydedilmedi/); assert.ok(await s.locator('#grupKaydet').isVisible(), 'kaydedilmemiş grup penceresi kapandı');
  await s.locator('#grupKaydet').click(); await s.locator('#pencere small', { hasText: 'Kaydedildi' }).waitFor({ timeout: 30000 });
  const g = await al(`grup?no=${grupNo}`);
  assert.deepEqual([g.ad, g.icerik.length, new Set(g.icerik).size], ['Deneme grubu çğış', 2, 1]);
  await s.locator('#pencere button', { hasText: 'düşüşlerine ekle' }).click();
  await s.locator('#detay summary', { hasText: 'Deneme grubu' }).waitFor({ timeout: 30000 });
  await dugme('Vazgeç').click();
  await dugme('+ Eşya ekle').click(); await esyaSec('upgrade scroll');
  await s.locator('#pencere .sonuclar .satir').first().click();
  const yuzde = s.locator('#detay table input.kisa').first();
  await yuzde.fill('abc'); assert.ok(await s.locator('#dususKaydet').isDisabled(), 'geçersiz yüzdede Kaydet açık kaldı');
  await yuzde.fill('2,5'); await s.locator('#dususKaydet').click();
  await s.locator('.kutu.tamam').waitFor({ timeout: 30000 });
  assert.equal((await al(`canavar?sid=${A}`)).yuvalar[0].oran, 250);

  const zarlar = async (sid) => (await al(`canavar?sid=${sid}`)).zarlar;
  const sonZar = s.locator('#detay details.katlanir details.katlanir').last();
  const zarKaydet = async () => { await s.locator('#zarKaydet').click(); await s.waitForFunction(() => !!document.querySelector('.kutu.tamam') && document.getElementById('zarKaydet')?.disabled, null, { timeout: 30000 }); };
  const zarEkle = async (esik, arti) => {
    await dugme('+ Zar düşüşü ekle').click();
    assert.ok(await s.locator('#zarKaydet').isDisabled(), 'ödülsüz zar kaydedilebiliyor');
    await sonZar.locator('input[type=number]').fill(String(esik));
    await sonZar.locator('button', { hasText: '+ Ödül ekle' }).click(); await esyaSec('stiletto', arti);
    await s.locator('#pencere .sonuclar .satir').first().click();
    await zarKaydet();
  };
  await zarEkle(5, 6); await zarEkle(20, 5);
  assert.deepEqual((await zarlar(A)).map((z) => [z.sira, z.esik]), [[1, 5], [2, 20]]);
  // katlama: bölüm ve tek zar ayrı ayrı daralıp açılır; yeniden çizimde durum korunur
  const ekleDugmesi = dugme('+ Zar düşüşü ekle'), bolumBasligi = s.locator('#detay details.katlanir > summary').first();
  await bolumBasligi.click(); assert.ok(!(await ekleDugmesi.isVisible()), 'zar bölümü daralmadı');
  await dugme('+ Eşya ekle').click(); await esyaSec('upgrade scroll'); await s.locator('#pencere .sonuclar .satir').first().click();
  assert.ok(!(await ekleDugmesi.isVisible()), 'yeniden çizimde daraltılmış bölüm açıldı');
  await bolumBasligi.click(); await ekleDugmesi.waitFor();
  await dugme('Vazgeç').click();
  await sonZar.locator('summary').click(); assert.ok(!(await sonZar.locator('input[type=number]').isVisible()), 'zar satırı daralmadı');
  await sonZar.locator('summary').click(); await sonZar.locator('input[type=number]').waitFor();
  await sonZar.locator('.esya .ikon').first().hover(); await s.locator('#ipucu .esya-bilgi').waitFor({ timeout: 15000 });
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-zar-ipucu.png') });
  await dugme('+ Grup ekle').click();
  await s.locator('#pencere .sonuclar .satir').first().click();
  await s.locator('#detay details:not(.katlanir) summary').first().waitFor({ timeout: 30000 });
  await s.locator('#detay details:not(.katlanir) summary').first().click();
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-duzenleme.png') });
  await dugme('Vazgeç').click();

  await dugme('Başka canavara kopyala').click();
  await s.locator('#pencere input').first().fill(String(B));
  await s.locator('#pencere button', { hasText: 'Kopyala' }).click();
  await s.locator('#detay h2', { hasText: `#${B} ` }).waitFor({ timeout: 30000 });
  const [a, b] = [await al(`canavar?sid=${A}`), await al(`canavar?sid=${B}`)];
  assert.deepEqual([b.yuvalar, b.zarlar], [a.yuvalar, a.zarlar], 'kopya farklı');

  await s.locator('#gecmisDugme').click();
  await s.locator('#pencere .satir').nth(4).waitFor({ timeout: 30000 });
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-gecmis.png') });
  // En yeniden eskiye beş kayıt: her geri alma üste yeni satır ekler, sıradaki asıl kayıt iki satır aşağı kayar.
  for (let i = 0; i < 5; i++) {
    // geri alma bitince sayfa geçmişi yeniden ister (satır sayısı liste sınırında büyümeyebilir)
    const yenilendi = s.waitForResponse((r) => r.url().endsWith('/__ganimet/gecmis'), { timeout: 30000 });
    await s.locator('#pencere .satir button', { hasText: 'Geri al' }).nth(i * 2).click();
    await yenilendi; await s.waitForTimeout(500);
  }
  for (const sid of [A, B]) { const d = await al(`canavar?sid=${sid}`); assert.deepEqual([d.yuvalar, d.zarlar], [null, []], `${sid} eski hâline dönmedi`); }
  assert.deepEqual(hatalar, []);
  console.log(`GECTI (deneme canavarları ${A}, ${B}); görüntüler: ${KLASOR}`);
} finally {
  await kapat();
  // Test yarıda kalsa da deneme canavarlarında satır kalmasın
  for (const sid of [A, B]) {
    const d = await al(`canavar?sid=${sid}`);
    if (d.zarlar.length) await yolla('zar', { sid, onceki: d.zarlar, yeni: [] });
    if (d.yuvalar) { for (const k of (await al('gecmis')).filter((k) => k.sid === sid && k.tur === 'dusus' && k.once === 'yok')) { await yolla('geri-al', { no: k.no }); break; } }
  }
  // deneme grubu: kayıtları en yeniden geri alınır (sonuncusu grubu siler)
  if (grupNo) for (const k of (await al('gecmis')).filter((k) => k.tur === 'grup' && k.sid === grupNo && !k.geriAlma)) await yolla('geri-al', { no: k.no });
}
