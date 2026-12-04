// Ganimet düzenleyici sayfası (görünmez Edge): canavar seç, eşya/zar ekle, kaydet, kopyala, geçmişten geri al.
// Yazma yalnız sahada olmayan, düşüşü olmayan iki canavarda yapılır ve sonunda geri alınır.
//   cd client && npx vite --port 5194 --strictPort   sonra: node scripts/ganimetDuzenleyiciTesti.mjs [görüntü klasörü]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { edgeAc } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5194';
const KLASOR = process.argv[2] ?? os.tmpdir();
const GECMIS = path.resolve(import.meta.dirname, '../../ganimet-duzenlemeleri/gecmis.jsonl');
const gecmisOnce = fs.existsSync(GECMIS) ? fs.readFileSync(GECMIS) : null;

const al = async (yol) => (await fetch(`${ADRES}/__ganimet/${yol}`)).json();
const yolla = async (yol, govde) => (await fetch(`${ADRES}/__ganimet/${yol}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(govde) })).json();

const bosCanavarlar = [];
for (const c of (await al('liste')).filter((c) => !c.saha.length).reverse()) {
  const d = await al(`canavar?sid=${c.sid}`);
  if (d.yuvalar === null && d.zar === null && d.sIndex > 0 && !d.paylasan.length) bosCanavarlar.push(c.sid);
  if (bosCanavarlar.length === 2) break;
}
const [A, B] = bosCanavarlar;
assert.ok(B, 'iki deneme canavarı bulunamadı');

const { ctx, kapat } = await edgeAc({ en: 1500, boy: 900 });
const hatalar = [];
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1500, height: 900 });
  s.on('response', (y) => { if (y.status() >= 400) hatalar.push(`${y.status()} ${y.url()}`); });
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('console', (m) => { if (m.type() === 'error') hatalar.push(m.text()); });
  s.on('dialog', (d) => { if (d.type() === 'alert') hatalar.push(`uyarı penceresi: ${d.message()}`); void d.accept(); });
  await s.goto(`${ADRES}/ganimet.html`);
  await s.locator('#liste .satir').first().waitFor({ timeout: 60000 });
  const sec = async (sid) => { await s.fill('#ara', String(sid)); await s.locator('#liste .satir', { hasText: `#${sid} ` }).first().click(); await s.locator('#detay h2', { hasText: `#${sid} ` }).waitFor({ timeout: 30000 }); };
  const dugme = (ad) => s.locator('#detay button', { hasText: ad }).first();
  const esyaSec = async (aranan, arti) => {
    await s.locator('#pencere input').first().fill(aranan);
    if (arti !== undefined) await s.locator('#pencere select').selectOption(String(arti));
    await s.locator('#pencere .sonuclar .satir').first().waitFor({ timeout: 30000 });
  };

  await sec(550);
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-werewolf.png') });
  await dugme('+ Eşya ekle').click(); await esyaSec('stiletto', 8);
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-esya-secici.png') });
  await s.locator('#pencere button', { hasText: 'Kapat' }).click();

  await s.uncheck('#sahada'); await sec(A);
  await dugme('+ Eşya ekle').click(); await esyaSec('upgrade scroll');
  await s.locator('#pencere .sonuclar .satir').first().click();
  const yuzde = s.locator('#detay table input.kisa').first();
  await yuzde.fill('abc'); assert.ok(await s.locator('#dususKaydet').isDisabled(), 'geçersiz yüzdede Kaydet açık kaldı');
  await yuzde.fill('2,5'); await s.locator('#dususKaydet').click();
  await s.locator('.kutu.tamam').waitFor({ timeout: 30000 });
  assert.equal((await al(`canavar?sid=${A}`)).yuvalar[0].oran, 250);

  await dugme('+ Zar düşüşü ekle').click();
  await s.locator('#detay input[type=number]').fill('5');
  await dugme('+ Ödül ekle').click(); await esyaSec('stiletto', 6);
  await s.locator('#pencere .sonuclar .satir').first().click();
  await s.locator('#zarKaydet').click();
  await s.waitForFunction(() => !!document.querySelector('.kutu.tamam') && document.getElementById('zarKaydet')?.disabled, null, { timeout: 30000 });
  assert.equal((await al(`canavar?sid=${A}`)).zar.esik, 5);

  await dugme('+ Grup ekle').click();
  await s.locator('#pencere .sonuclar .satir').first().click();
  await s.locator('#detay details summary').first().waitFor({ timeout: 30000 });
  await s.locator('#detay details summary').first().click();
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-duzenleme.png') });
  await dugme('Vazgeç').click();

  await dugme('Başka canavara kopyala').click();
  await s.locator('#pencere input').first().fill(String(B));
  await s.locator('#pencere button', { hasText: 'Kopyala' }).click();
  await s.locator('#detay h2', { hasText: `#${B} ` }).waitFor({ timeout: 30000 });
  const [a, b] = [await al(`canavar?sid=${A}`), await al(`canavar?sid=${B}`)];
  assert.deepEqual([b.yuvalar, b.zar], [a.yuvalar, a.zar], 'kopya farklı');

  await s.locator('#gecmisDugme').click();
  await s.locator('#pencere .satir').nth(3).waitFor({ timeout: 30000 });
  await s.screenshot({ path: path.join(KLASOR, 'ganimet-gecmis.png') });
  // En yeniden eskiye dört kayıt: her geri alma üste yeni satır ekler, sıradaki asıl kayıt iki satır aşağı kayar.
  for (let i = 0; i < 4; i++) {
    const once = (await al('gecmis')).length;
    await s.locator('#pencere .satir button', { hasText: 'Geri al' }).nth(i * 2).click();
    await s.waitForFunction((n) => document.querySelectorAll('#pencere .satir').length > n, once, { timeout: 30000 });
  }
  for (const sid of [A, B]) { const d = await al(`canavar?sid=${sid}`); assert.deepEqual([d.yuvalar, d.zar], [null, null], `${sid} eski hâline dönmedi`); }
  assert.deepEqual(hatalar, []);
  console.log(`GECTI (deneme canavarları ${A}, ${B}); görüntüler: ${KLASOR}`);
} finally {
  await kapat();
  // Test yarıda kalsa da deneme canavarlarında satır kalmasın
  for (const sid of [A, B]) {
    const d = await al(`canavar?sid=${sid}`);
    if (d.zar) await yolla('zar', { sid, onceki: d.zar, yeni: null });
    if (d.yuvalar) { for (const k of (await al('gecmis')).filter((k) => k.sid === sid && k.tur === 'dusus' && k.once === 'yok')) { await yolla('geri-al', { no: k.no }); break; } }
  }
  if (gecmisOnce) fs.writeFileSync(GECMIS, gecmisOnce); else fs.rmSync(path.dirname(GECMIS), { recursive: true, force: true });
}
