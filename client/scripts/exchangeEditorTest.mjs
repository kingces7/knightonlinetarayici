// Exchange Editor sayfası (görünmez Edge): yeni değişim ekle, eşya ipucu, kaydet, değiştir, sil, geçmişten geri al; uç nokta güvenliği; eski adres yönlendirmeleri.
// Test sunucusu kullanıcının geçmişine yazmasın diye ayrı dosyayla başlatılır (başlatılmadıysa test çalışmayı reddeder):
//   cd client && KE_DEGISIM_GECMIS=<geçici>/gecmis.jsonl npx vite --port 5194 --strictPort
//   sonra: node scripts/exchangeEditorTest.mjs [görüntü klasörü]
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5194';
const KLASOR = process.argv[2] ?? os.tmpdir();
const al = async (yol) => (await fetch(`${ADRES}/__degisim/${yol}`)).json();
const yolla = (yol, govde, basliklar = { 'Content-Type': 'application/json' }) => fetch(`${ADRES}/__degisim/${yol}`, { method: 'POST', headers: basliklar, body: JSON.stringify(govde) });

assert.equal((await al('gecmis')).length, 0, 'test sunucusu ayrı ve boş geçmiş dosyasıyla başlatılmalı (dosyanın başındaki komut)');
const once = (await al('liste')).kayitlar; // kullanıcının satırları: dokunulmaz

// güvenlik: yabancı kaynak, siteler arası istek, JSON olmayan gövde, var olmayan eşya, tam sayı olmayan değer
assert.equal((await yolla('kaydet', {}, { 'Content-Type': 'application/json', Origin: 'http://kotu.example' })).status, 403);
assert.equal((await yolla('kaydet', {}, { 'Content-Type': 'text/plain' })).status, 415);
assert.equal((await fetch(`${ADRES}/__degisim/liste`, { headers: { 'sec-fetch-site': 'cross-site' } })).status, 403);
for (const yeni of [{ istenen: 1, istenenAdet: 1, verilen: 379006000, verilenAdet: 1 }, { istenen: '379110000; DROP TABLE ITEM', istenenAdet: 1, verilen: 379006000, verilenAdet: 1 }])
  assert.equal((await yolla('kaydet', { no: 0, onceki: null, yeni })).status, 400);

const { ctx, kapat } = await edgeAc({ en: 1500, boy: 800 });
const hatalar = [];
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1500, height: 800 });
  s.on('response', (y) => { if (y.status() >= 400) hatalar.push(`${y.status()} ${y.url()}`); });
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('console', (m) => { if (m.type() === 'error') hatalar.push(m.text()); });
  s.on('dialog', (d) => { if (d.type() === 'alert') hatalar.push(`uyarı penceresi: ${d.message()}`); void d.accept(); });
  // eski adresler yeni sayfaya gider, sorgu korunur
  await s.goto(`${ADRES}/ganimet.html?x=1`); await s.waitForURL(`${ADRES}/drop-editor.html?x=1`, { timeout: 60000 });
  assert.match(await (await fetch(`${ADRES}/duzenleyici.html`)).text(), /map-editor[.]html/);

  await s.goto(`${ADRES}/exchange-editor.html`);
  await s.locator('#yeni').waitFor({ timeout: 60000 });
  assert.equal(await s.title(), 'KnightEmpire — Exchange Editor');
  const sayi = () => s.locator('#detay table tr').count();
  // başlıktaki "Değişiklikleri kaydet": bekleyen yokken pasif; eksik satır varken hiçbir şey yazmadan uyarır
  const ust = s.locator('#kaydetDugme'), durum = () => s.locator('#kayitDurumu').innerText();
  const kayitli = () => s.waitForFunction(() => document.getElementById('kaydetDugme').disabled && document.getElementById('kayitDurumu').textContent === 'Kayıtlı', null, { timeout: 30000 });
  assert.ok(await ust.isDisabled()); assert.equal(await durum(), 'Kayıtlı');
  await s.locator('#yeni').click();
  const satir = s.locator('#detay table tr').last(), kaydet = satir.locator('button.kaydet');
  assert.ok(await kaydet.isDisabled(), 'eşyasız satır kaydedilebiliyor');
  assert.equal(await ust.getAttribute('class'), 'kirli'); assert.match(await durum(), /Kaydedilmemiş/);
  await ust.click(); await s.waitForTimeout(300);
  assert.match(hatalar.pop() ?? '', /Eksik ya da hatalı satır/);
  const sec = async (taraf, aranan) => {
    await satir.locator('button', { hasText: /Eşya seç|Değiştir/ }).nth(taraf).click();
    await s.locator('#pencere input.esya-ara').fill(aranan);
    await s.locator('#pencere .sonuclar .satir').first().waitFor({ timeout: 30000 }); await s.waitForTimeout(500);
    await s.locator('#pencere .sonuclar .satir').first().click();
  };
  await sec(0, '379110000'); // Bronze Coin: yığılmaz
  assert.match(await satir.innerText(), /Bronze Coin[\s\S]*yığılmaz/);
  // iki satırdayken de aynı eşya iki tarafta olamaz
  await sec(1, '379110000');
  assert.ok(await kaydet.isDisabled()); assert.match(await satir.innerText(), /aynı eşya olamaz/);
  await satir.locator('button', { hasText: 'Değiştir' }).nth(1).click();
  await s.locator('#pencere input.esya-ara').fill('379006000');
  await s.locator('#pencere .sonuclar .satir').first().waitFor({ timeout: 30000 }); await s.waitForTimeout(500);
  await s.locator('#pencere .sonuclar .satir .esya .ikon').first().hover(); await s.locator('#pencere #ipucu .esya-bilgi').waitFor({ timeout: 15000 });
  await s.locator('#pencere .sonuclar .satir').first().click();
  const adet = satir.locator('input[type=number]').first();
  await adet.fill('29'); assert.ok(await kaydet.isDisabled(), 'yığılmayan eşyada 29 adet kabul edildi');
  await adet.fill('10'); await s.keyboard.press('Control+s');
  await s.locator('.kutu.tamam').waitFor({ timeout: 30000 }); await kayitli();
  const yeni = (await al('liste')).kayitlar.filter((k) => !once.some((o) => o.no === k.no));
  assert.equal(yeni.length, 1);
  assert.deepEqual([yeni[0].istenen, yeni[0].istenenAdet, yeni[0].verilen, yeni[0].verilenAdet], [379110000, 10, 379006000, 1]);
  await s.locator('#detay table .esya .ikon').last().hover(); await s.locator('#ipucu .esya-bilgi').waitFor({ timeout: 15000 });
  await s.screenshot({ path: path.join(KLASOR, 'exchange-editor.png') });

  const kendi = () => s.locator('#detay table tr').last();
  await kendi().locator('input[type=number]').nth(1).fill('3'); await kendi().locator('button.kaydet').click();
  await s.waitForFunction(() => [...document.querySelectorAll('#detay table button.kaydet')].every((d) => d.disabled), null, { timeout: 30000 });
  assert.equal((await al('liste')).kayitlar.at(-1).verilenAdet, 3);
  const dolu = await sayi();
  await kendi().locator('button', { hasText: 'Sil' }).click();
  await s.waitForFunction((n) => document.querySelectorAll('#detay table tr').length === n - 1, dolu, { timeout: 30000 });
  assert.deepEqual((await al('liste')).kayitlar, once);

  // geçmiş: en yeniden eskiye üç geri alma (silme, değiştirme, ekleme) sonunda liste eski hâline döner
  await s.locator('#gecmisDugme').click();
  await s.locator('#pencere .satir').nth(2).waitFor({ timeout: 30000 });
  await s.screenshot({ path: path.join(KLASOR, 'exchange-editor-gecmis.png') });
  for (let i = 0; i < 3; i++) {
    const yenilendi = s.waitForResponse((r) => r.url().endsWith('/__degisim/gecmis'), { timeout: 30000 });
    await s.locator('#pencere .satir button', { hasText: 'Geri al' }).nth(i * 2).click();
    await yenilendi; await s.waitForTimeout(500);
  }
  assert.deepEqual((await al('liste')).kayitlar, once);
  // başlıktaki düğme iki bekleyen satırı tek seferde yazar (deneme satırları finally'de silinir)
  await s.locator('#pencere button', { hasText: 'Kapat' }).click();
  for (const n of ['2', '3']) {
    await s.locator('#yeni').click(); await sec(0, '379110000'); await sec(1, '379006000');
    await satir.locator('input[type=number]').first().fill('10'); await satir.locator('input[type=number]').nth(1).fill(n);
  }
  await ust.click(); await kayitli();
  assert.deepEqual((await al('liste')).kayitlar.slice(once.length).map((k) => k.verilenAdet), [2, 3]);
  assert.deepEqual(hatalar, []);
  console.log(`GECTI; görüntüler: ${KLASOR}`);
} finally {
  await kapat();
  // Test yarıda kalsa da deneme satırı kalmasın
  for (const { no, ...d } of (await al('liste')).kayitlar) if (!once.some((o) => o.no === no)) await yolla('kaydet', { no, onceki: d, yeni: null });
}
