// Davet pencereleri (parti ve takas isteği; görünmez Edge, çevrimdışı): resmî 1298 mesaj kutusu, ekranın ortasında, büyütülmüş, geri sayım yok,
// cevaplanana kadar açık; Accept/Decline/Enter/Esc; ikinci davet birinciyi reddeder. HİÇBİR ŞEY YAZMAZ.
//   node scripts/rossDavetTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();
const { ctx, kapat } = await edgeAc({ en: 1600, boy: 900 });
const hatalar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  const goruntu = (ad) => s.screenshot({ path: path.join(KLASOR, ad), timeout: 30_000 }).catch((e) => console.warn('görüntü alınamadı:', ad, e.message.split('\n')[0]));
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120_000 }); await bekle(3000);

  // parti isteği: main.ts'teki çağrının aynısı
  const partiDavet = () => s.evaluate(async () => { const { davetGoster } = await import('/src/arayuz/davetPenceresi.ts'); window.__s = []; await davetGoster(document.body, { baslik: '', mesaj: 'Misafir has invited you to join the party. Will you join?', sonuc: (x) => window.__s.push(x) }); });
  const sonuc = () => s.evaluate(() => window.__s);
  const bul = (metin) => s.evaluate((m) => {
    const e = [...document.querySelectorAll('.ui-pencere')].find((x) => x.innerText.includes(m));
    if (!e) return null;
    const b = e.getBoundingClientRect(), d = (id) => { const k = e.querySelector(`[data-id="${id}"]`)?.getBoundingClientRect(); return k && [k.x + k.width / 2, k.y + k.height / 2]; };
    return { sol: b.left, ust: b.top, en: b.width, boy: b.height, evet: d('btn_yes'), hayir: d('btn_no'), metin: e.innerText, en0: innerWidth, boy0: innerHeight };
  }, metin);
  const ortada = (k, ad) => {
    assert.ok(Math.abs(k.sol + k.en / 2 - k.en0 / 2) <= 2 && Math.abs(k.ust + k.boy / 2 - k.boy0 / 2) <= 2, `${ad}: ortada değil ${JSON.stringify(k)}`);
    assert.ok(k.en > 327 * 1.2 && k.en < 327 * 1.5, `${ad}: boyut ${k.en}`); // eski pencere 327 px'ti; "biraz daha büyük"
    assert.ok(!/\(\d+s\)/.test(k.metin), `${ad}: geri sayım yazısı var: ${k.metin}`);
  };

  // 1) parti isteği
  await partiDavet(); await bekle(900);
  let k = await bul('invited you to join the party');
  ortada(k, 'parti'); await goruntu('davet-parti.png');
  gecti(`parti isteği: ortada (${Math.round(k.en)}x${Math.round(k.boy)}), geri sayım yok`);
  // 2) takas isteği ve bekleme penceresi
  await s.evaluate(() => window.ke.arayuz().takasIstegi('Misafir')); await bekle(900);
  k = await bul('request for a trade from Misafir'); ortada(k, 'takas isteği'); await goruntu('davet-takas.png');
  assert.deepEqual(await sonuc(), [false], 'ikinci davet birinciyi reddetmeli');
  assert.equal((await s.evaluate(() => [...document.querySelectorAll('.ui-pencere')].filter((x) => x.innerText.includes('invited you') || x.innerText.includes('request for a trade')).length)), 1, 'tek pencere');
  await s.evaluate(() => window.ke.arayuz().takasBekle('Misafir')); await bekle(900);
  k = await bul('Please wait for a reply'); ortada(k, 'takas bekleme'); await goruntu('davet-takas-bekle.png');
  gecti('takas isteği ve bekleme penceresi de ortada; ikinci davet birinciyi reddeder, tek pencere');

  // 3) süre sınırı yok: 33 sn sonra da açık ve cevapsız
  await partiDavet(); await bekle(33_000);
  k = await bul('invited you to join the party'); assert.ok(k, '33 sn sonra pencere kapanmış'); assert.deepEqual(await sonuc(), [], '33 sn sonra kendiliğinden cevap verilmiş');
  ortada(k, '33 sn sonra'); gecti('33 sn sonra pencere hâlâ açık, cevap verilmemiş (süre sınırı yok)');

  // 4) düğmeler: gerçek fare tıklaması
  await s.mouse.click(...k.evet); await bekle(300);
  assert.deepEqual(await sonuc(), [true]); assert.equal(await bul('invited you'), null);
  await partiDavet(); await bekle(500); k = await bul('invited you'); await s.mouse.click(...k.hayir); await bekle(300);
  assert.deepEqual(await sonuc(), [false]); assert.equal(await bul('invited you'), null);
  await partiDavet(); await bekle(300); await s.keyboard.press('Enter'); await bekle(300); assert.deepEqual(await sonuc(), [true]);
  await partiDavet(); await bekle(300); await s.keyboard.press('Escape'); await bekle(300); assert.deepEqual(await sonuc(), [false]);
  gecti('Accept / Decline tıklaması, Enter kabul, Esc ret');

  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
