// bold — girişten önce dünya indirilmez: giriş → karakter seçimi → oyuna girişte harita KARAKTERİN bölgesine göre yüklenir; F5 (kendiliğinden giriş) ve dünya kurulamazsa hata yazısı.
// Veritabanına yazmaz. Adres bilerek başka haritayla açılır (harita=moradon); varuna 21. bölgede (14th_oldmoradon) olmalı.
// Kullanım: KO_HESAP=varuna KO_SIFRE=... node scripts/boldGirisDunya.mjs [görüntü klasörü]   (Vite 5192, köprü ve sunucu açık)
import assert from 'node:assert/strict';
import { edgeAc, bekle } from './_bold.mjs';
const h = process.env.KO_HESAP, p = process.env.KO_SIFRE; if (!/^(varuna|tangaroa)$/.test(h ?? '') || !p) throw new Error('KO_HESAP=varuna|tangaroa ve KO_SIFRE gerekli');
const UC = process.env.KO_UC ?? 'http://localhost:5192', KLASOR = process.argv[2];
const e = await edgeAc({ en: 1280, boy: 720 });
const T0 = Date.now(); e.tarayici.on('disconnected', () => console.log('tarayıcı koptu', ((Date.now() - T0) / 1000).toFixed(1)));

async function sayfaAc() {
  const s = await e.ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
  const iz = { hatalar: [], istek: [], bayt: 0, gezinme: 0 };
  s.on('pageerror', (x) => iz.hatalar.push(x.message.slice(0, 160)));
  s.on('console', (m) => { if (m.type() === 'error') iz.hatalar.push('console: ' + m.text().slice(0, 160)); });
  s.on('crash', () => console.log('SAYFA ÇÖKTÜ; son istekler:', iz.istek.slice(-4).join(' '), '| hatalar:', JSON.stringify(iz.hatalar.slice(-4))));
  s.on('close', () => console.log('sayfa kapandı', ((Date.now() - T0) / 1000).toFixed(1)));
  s.on('response', (r) => { if (r.status() >= 400) iz.hatalar.push('HTTP ' + r.status() + ' ' + new URL(r.url()).pathname); });
  s.on('domcontentloaded', () => iz.gezinme++); // gerçek sayfa yüklemesi (framenavigated adres güncellemesini de sayar)
  s.on('requestfinished', async (r) => { const u = new URL(r.url()).pathname; iz.istek.push(u); iz.bayt += (await r.sizes().catch(() => ({ responseBodySize: 0 }))).responseBodySize; });
  return { s, iz };
}
const dunyaIstekleri = (iz) => iz.istek.filter((u) => (/^\/(harita|canavar|npc|silah|pelerin)\//.test(u) && u !== '/harita/bolgeler.json') || /^\/karakter\/.*\.glb$/.test(u));
const goruntu = async (s, ad) => { if (KLASOR) await s.screenshot({ path: `${KLASOR}/${ad}.png` }); };
const hazir = (s) => s.evaluate((ad) => !document.body.dataset.girisAcik && window.ke?.oyuncu?.ad === ad && !!window.ke?.benimBilgi && ![...document.body.children].some((d) => d.style.zIndex === '10000'), h).catch(() => false);
const bekleHazir = async (s) => { for (let i = 0; i < 900; i++) { if (await hazir(s)) return; await bekle(100); } throw new Error('oyuna girilemedi'); };
async function girisYap(s, sifre) {
  await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', sifre); await s.keyboard.press('Enter'); await bekle(1500); await s.dblclick('[data-sunucu]');
}
const tahtaBekle = async (s) => { await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 90000 }); await bekle(3000); };

async function girisSayfasi(sayfa) {
  const { s } = sayfa;
  await s.goto(`${UC}/?giris=1&sessiz&bolgeYonlendir&unut=1`); await s.evaluate(() => { sessionStorage.clear(); localStorage.clear(); });
  sayfa.iz.istek.length = 0; sayfa.iz.bayt = 0; sayfa.iz.gezinme = 0; sayfa.iz.hatalar.length = 0;
  const t0 = Date.now();
  await s.goto(`${UC}/?giris=1&sessiz&bolgeYonlendir&harita=moradon`);
  await s.waitForSelector('input[type=password]', { state: 'visible', timeout: 120000 });
  return (Date.now() - t0) / 1000;
}

try {
  // A — elle giriş: yanlış şifre, doğru şifre, geri dön, yeniden giriş, oyuna gir
  const a = await sayfaAc();
  const girisSn = await girisSayfasi(a); await bekle(5000);
  console.log(`giriş penceresi ${girisSn.toFixed(1)} sn; giriş ekranında inen ${(a.iz.bayt / 1048576).toFixed(1)} MB`);
  assert.deepEqual(dunyaIstekleri(a.iz), [], 'girişten önce dünya dosyası istendi');
  await girisYap(a.s, `${p}x`); await bekle(2500); await a.s.keyboard.press('Enter'); await bekle(800);
  assert.ok(await a.s.locator('input[type=password]').isVisible(), 'yanlış şifreden sonra giriş penceresi yok');
  assert.deepEqual(dunyaIstekleri(a.iz), [], 'yanlış şifrede dünya yüklendi');
  await girisYap(a.s, p); await tahtaBekle(a.s); await goruntu(a.s, 'a_taht');
  await a.s.locator('[data-id=btn_exit]').last().click(); await bekle(800); await a.s.locator('[data-id=btn_yes]').last().click(); await bekle(2000); await goruntu(a.s, 'a_geri');
  assert.ok(await a.s.locator('input[type=password]').isVisible(), 'geri dönünce giriş penceresi yok');
  await girisYap(a.s, p); await tahtaBekle(a.s);
  assert.deepEqual(dunyaIstekleri(a.iz).filter((u) => u.startsWith('/harita/')), [], 'karakter seçilmeden harita yüklendi');
  console.log(`seçim ekranına kadar toplam ${(a.iz.bayt / 1048576).toFixed(1)} MB`);
  const t1 = Date.now(); await a.s.keyboard.press('Enter');
  let ortuYok = 0, kare = 0;
  for (let i = 0; i < 900 && !(await hazir(a.s)); i++) {
    const d = await a.s.evaluate(() => ({ giris: !!document.body.dataset.girisAcik, ortu: [...document.body.children].filter((x) => x.style.zIndex === '10000').length }));
    if (d.ortu > 0 && i % 12 === 0 && kare < 8) await goruntu(a.s, `a_yukleme${kare++}`);
    if (d.giris && !d.ortu && i > 40) ortuYok++; // kalkış animasyonundan sonra seçim ekranı yeniden görünmemeli
    await bekle(100);
  }
  await bekleHazir(a.s); await bekle(1500); await goruntu(a.s, 'a_oyunda');
  const oyun = await a.s.evaluate(() => ({ harita: new URL(location.href).searchParams.get('harita'), durum: window.ke.sunucuDurumu(), konum: window.ke.oyuncu.konum.toArray().map(Math.round) }));
  console.log(`Start → oyunda ${((Date.now() - t1) / 1000).toFixed(1)} sn; toplam ${(a.iz.bayt / 1048576).toFixed(1)} MB; yükleme örtüsüz örnek ${ortuYok};`, JSON.stringify(oyun));
  assert.equal(oyun.harita, '14th_oldmoradon', 'harita karakterin bölgesine göre seçilmedi');
  assert.ok(a.iz.istek.some((u) => u.startsWith('/harita/14th_oldmoradon/')) && !a.iz.istek.some((u) => u.startsWith('/harita/moradon/')), 'yanlış harita indirildi');
  assert.equal(a.iz.gezinme, 1, 'sayfa yeniden yüklendi');
  console.log('A sayfa hataları:', JSON.stringify(a.iz.hatalar));

  // B — F5: kendiliğinden giriş (eski sıra: önce dünya)
  a.iz.istek.length = 0; a.iz.hatalar.length = 0; const t2 = Date.now();
  await a.s.reload(); await bekle(1000); await bekleHazir(a.s);
  console.log(`F5 → oyunda ${((Date.now() - t2) / 1000).toFixed(1)} sn; B sayfa hataları: ${JSON.stringify(a.iz.hatalar)}`);
  await a.s.evaluate(() => window.ke.sunucudanAyril()); await bekle(2500); await a.s.close();

  // C — dünya kurulamazsa: hata yazısı ekranda kalır, oyuna girilmez
  const c = await sayfaAc();
  await c.s.route('**/harita/14th_oldmoradon/**', (r) => r.fulfill({ status: 404, body: 'yok' }));
  await girisSayfasi(c); await girisYap(c.s, p); await tahtaBekle(c.s); await c.s.keyboard.press('Enter'); await bekle(15000); await goruntu(c.s, 'c_hata');
  const yazi = await c.s.evaluate(() => [...document.body.children].filter((x) => x.style.zIndex === '10000').map((x) => x.innerText.trim()).join(' | '));
  console.log('C yükleme ekranı yazısı:', yazi);
  assert.match(yazi, /Error:/, 'dünya kurulamadı ama hata görünmüyor');
  await c.s.close();

  // D — çevrimdışı (giris=0): değişmedi
  const d = await sayfaAc(); await d.s.goto(`${UC}/?giris=0&sessiz`);
  await d.s.waitForFunction(() => window.ke?.oyuncu && !document.getElementById('yukleniyor'), null, { timeout: 120000 });
  await bekle(1500); console.log('D çevrimdışı açıldı; sayfa hataları:', JSON.stringify(d.iz.hatalar));
  console.log('BİTTİ');
} finally { await e.kapat(); }
