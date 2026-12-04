// Genel test turu 3: taht salonu (orijinal USKO seçim ekranı: üç tahta, ◀ ▶, boş tahtta tık/Enter = oluşturma, Exit onay sorar, Delete uyarı kutusu, ikinci Enter animasyonu atlar).
// Sunucu ve veritabanı KULLANMAZ: gerçek giriş ekranı sahte bağlantıyla açılır. Kendi görünmez Edge'ini açıp kapatır.
// Kullanım (client/ içinde, Vite açıkken): KO_URL=http://localhost:5192 KO_SONUC=<dosya.jsonl> [KO_KLASOR=<görüntü klasörü>] node scripts/genel3Taht.mjs
import { sonuc } from './_genel.mjs';
import { edgeAc, bekle } from './_bold.mjs';

const URL_ = process.env.KO_URL ?? 'http://localhost:5173', KLASOR = process.env.KO_KLASOR;
let kalan = 0;
const bak = (madde, tamam, kanit) => { if (!tamam) kalan++; sonuc(madde, tamam ? 'GEÇTİ' : 'KALDI', kanit); };

const { ctx, kapat } = await edgeAc({ en: 1280, boy: 720 });
const hatalar = [];
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 }); s.on('pageerror', (e) => hatalar.push(e.message.slice(0, 200)));
  await s.goto(`${URL_}/?giris=0&sessiz&harita=14th_oldmoradon`);
  await s.waitForFunction(() => window.ke?.oyuncu && !document.getElementById('yukleniyor'), null, { timeout: 180000 });
  await s.addStyleTag({ content: '.orijinal-arayuz > .ui-pencere { display: none !important }' }); // arkadaki oyunun pencerelerinde de btn_exit vb. var; giriş ekranınınkiler daha derindedir

  const d = () => s.evaluate(() => globalThis.keSahne.durum());
  const gorunen = (id) => s.evaluate((id) => [...document.querySelectorAll(`[data-id=${id}]`)].some((e) => e.offsetWidth > 0 && getComputedStyle(e).visibility !== 'hidden'), id);
  const tikla = (id) => s.locator(`[data-id=${id}]:visible`).last().click();
  const yaziVar = (desen) => s.evaluate((k) => [...document.querySelectorAll('.ui-yazi')].some((e) => e.offsetWidth > 0 && new RegExp(k).test(e.textContent)), desen.source);
  const bilgi = () => s.evaluate(() => [...document.querySelectorAll('.ui-yazi')].filter((e) => /^(Level :|Left click)/.test(e.textContent.trim()) && getComputedStyle(e).visibility !== 'hidden').map((e) => e.textContent.trim().replace(/\n/g, ' / '))[0] ?? '');
  const ortu = () => s.evaluate(() => [...document.body.children].some((e) => e.style.zIndex === '10000')); // yükleme ekranı
  const girisler = () => s.evaluate(() => window.__girisler.length);
  const girisBekle = async (ms = 15000) => { const t0 = Date.now(); await s.waitForFunction(() => window.__girisler.length > 0, null, { timeout: ms, polling: 20 }).catch(() => undefined); return (await girisler()) ? Date.now() - t0 : -1; };

  /** Giriş ekranını (varsa eskisini kapatıp) sahte bağlantıyla açar ve taht salonuna kadar ilerler. ulus: 1 Karus, 2 El Morad. */
  const ac = async (ulus = 2) => {
    await s.evaluate(async (ulus) => {
      if (window.__ekran) { window.__ekran.sunucuKarari = null; window.__ekran.kapat(); } // açık kalmış sunucu listesinin dinleyicisi yeni ekranın Enter'ını yutmasın
      const { GirisEkrani } = await import('/src/arayuz/girisEkrani.ts');
      const k = (ad, seviye, irk, sinif) => ({ ad, seviye, irk, sinif, yuz: 1, sac: 1, esyalar: [] });
      const bos = () => k('', 0, 0, 0);
      const yuvalar = ulus === 2 ? [k('TestOrta', 10, 12, 201), k('TestSol', 20, 13, 204), bos(), bos()] : [k('TestOrta', 10, 1, 101), k('TestSol', 20, 4, 104), bos(), bos()];
      window.__girisler = []; window.__girisHatasi = false;
      window.__ekran = new GirisEkrani({
        kok: document.getElementById('arayuz'),
        baglan: async (_h, _p, sec) => {
          const ad = await sec(yuvalar.map((y) => ({ ad: y.ad, seviye: y.seviye, sinif: y.sinif })), { ulus, olustur: async () => 0, yenile: async () => yuvalar });
          window.__girisler.push(ad);
          if (window.__girisHatasi) { window.__girisHatasi = false; throw new Error('sahte giris hatasi'); }
        },
      });
      await window.__ekran.ac();
    }, ulus);
    await girisYap();
  };
  const girisYap = async () => {
    await s.fill('input[autocomplete=username]', 'sahte'); await s.fill('input[type=password]', 'sahte'); await s.keyboard.press('Enter');
    await s.dblclick('[data-sunucu]');
    await s.locator('[data-id=btn_right]:visible').last().waitFor({ timeout: 60000 });
    await s.waitForFunction(() => globalThis.keSahne?.durum().klipler.slice(0, 2).every((k) => k), null, { timeout: 60000 });
    await s.mouse.move(100, 100); await bekle(1500);
  };
  const goruntu = (ad) => KLASOR ? s.screenshot({ path: `${KLASOR}/${ad}.png` }) : undefined;
  // Görünmez tarayıcı ara sıra oyundan bağımsız olarak saniyede 1 kareye düşüyor (boş sayfada da). O durumda animasyon adımları anlamsız kalır (kalkış 90 sn sürer): sonuç verilmez.
  const hizKontrol = async () => {
    const hiz = await s.evaluate(() => new Promise((c) => { let n = 0; const t0 = performance.now(); const g = () => { n++; const t = performance.now() - t0; if (t < 2000) requestAnimationFrame(g); else c(Math.round((1000 * n) / t)); }; requestAnimationFrame(g); }));
    if (hiz < 30) throw new Error(`ORTAM: tarayıcı saniyede ${hiz} kare veriyor; testi sonra yeniden çalıştır (oyun hatası sayılmaz)`);
  };
  await hizKontrol();

  // ---- ekran ve düğmeler (El Morad)
  await ac(2);
  let x = await d();
  bak('3a üç tahta: karakterler tahtlara dolar', x.irkler.join() === '12,13,0', `ırk [orta,sol,sağ]=${x.irkler} klip=${x.klipler.join()}`);
  const once = await bilgi(); await s.mouse.move(640, 430); await bekle(1200); const uzerinde = await bilgi(); x = await d(); await goruntu('t3_orta');
  bak('3b bilgi yalnız fare ortadaki karakterdeyken', once === '' && /TestOrta/.test(uzerinde) && /Level : 10/.test(uzerinde) && /Warrior/.test(uzerinde), `uzakta="${once}" üstünde="${uzerinde}"`);
  bak('3c hover: hazırlanma animasyonu + ışık', x.klipler[0] === 'sec_bekle' && x.bakis[0] > 0.8, `klip=${x.klipler[0]} bakis=${x.bakis[0].toFixed(2)}`);
  await s.mouse.move(100, 100); await bekle(1500); x = await d();
  bak('3c2 fare ayrılınca oturuşa döner', x.klipler[0] === 'sec_bos' && x.bakis[0] < 0.1, `klip=${x.klipler[0]} bakis=${x.bakis[0].toFixed(2)}`);
  await tikla('btn_left'); await bekle(1800); x = await d(); await s.mouse.move(640, 430); await bekle(300); let b = await bilgi(); await goruntu('t3_sol');
  bak('3d ◀ sol tahta', x.secili === 1 && x.aci < -0.3 && /TestSol/.test(b) && /Priest/.test(b), `seçili=${x.secili} açı=${x.aci.toFixed(2)} "${b}"`);
  await tikla('btn_right'); await bekle(1800); await tikla('btn_right'); await bekle(1800); x = await d(); await s.mouse.move(640, 430); await bekle(300); b = await bilgi(); await goruntu('t3_bos');
  bak('3e ▶ boş sağ tahta + ipucu', x.secili === 2 && x.aci > 0.3 && /Left click/.test(b), `seçili=${x.secili} açı=${x.aci.toFixed(2)} "${b}"`);
  bak('3f Create ve Back yok; Delete/Exit/oklar var', !(await gorunen('bt_back')) && !(await gorunen('btn_create')) && (await gorunen('btn_delete')) && (await gorunen('btn_exit')), 'düğme görünürlüğü');
  await s.keyboard.press('Enter'); await bekle(3000); const olustur1 = await gorunen('btn_create'); await goruntu('t3_olustur');
  if (olustur1) { await tikla('btn_cancel'); await bekle(2000); }
  bak('3g boş tahtta Enter → karakter oluşturma, Cancel → taht', olustur1 && !(await gorunen('btn_create')) && (await girisler()) === 0, `oluşturma açıldı=${olustur1}`);
  await s.mouse.click(640, 430); await bekle(3000); const olustur2 = await gorunen('btn_create');
  if (olustur2) { await tikla('btn_cancel'); await bekle(2000); }
  bak('3h boş tahtta ortaya tık → karakter oluşturma', olustur2, `oluşturma açıldı=${olustur2}`);
  await tikla('btn_left'); await bekle(1800); // seçili: sol (dolu)
  await tikla('btn_delete'); await bekle(1200); const silKutu = await yaziVar(/Character deletion has been disabled currently/); await goruntu('t3_sil');
  await s.keyboard.press('Enter'); await bekle(800); x = await d();
  bak('3i Delete → uyarı kutusu; Enter yalnız kutuyu kapatır', silKutu && !(await yaziVar(/Character deletion/)) && !x.kalkis && (await girisler()) === 0, `kutu=${silKutu} kalkış=${x.kalkis}`);
  await s.keyboard.press('Escape'); await bekle(1200); const soru = await yaziVar(/Are you sure you want to exit\?/);
  await s.keyboard.press('Enter'); await bekle(500); const hala = await yaziVar(/Are you sure/); x = await d();
  await tikla('btn_no'); await bekle(800);
  bak('3j Esc → onay sorusu; Enter cevaplamaz; No kapatır', soru && hala && !x.kalkis && !(await yaziVar(/Are you sure/)) && (await gorunen('btn_delete')), `soru=${soru} Enter sonrası açık=${hala}`);
  await tikla('btn_exit'); await bekle(1200); await tikla('btn_yes'); await bekle(1500);
  bak('3k Exit → Yes → giriş ekranı', await s.locator('input[type=password]:visible').count() > 0, 'şifre kutusu görünür');

  // ---- oyuna giriş ve atlama (iki ulus)
  await hizKontrol();
  let dogalSure = 0;
  for (const [ulus, ad] of [[1, 'Karus'], [2, 'El Morad']]) {
    await ac(ulus);
    await s.keyboard.press('Enter'); await s.waitForFunction(() => window.__girisler.length > 0, null, { timeout: 20000, polling: 20 }).catch(() => undefined);
    const t0 = await girisler();
    await ac(ulus); let bas = Date.now(); await s.keyboard.press('Enter'); await bekle(600); const klip = (await d()).klipler[0]; await goruntu(`t3_kalk_${ulus}`);
    await girisBekle(); dogalSure = Date.now() - bas;
    await bekle(1500); // kapat() sonrası yükleme ekranı kalmamalı
    bak(`3l ${ad}: Enter → kalkış → oyuna giriş`, t0 === 1 && klip === 'sec_kalk' && (await girisler()) === 1 && !(await ortu()), `klip=${klip} süre=${dogalSure} ms, örtü kaldı=${await ortu()}`);
    await ac(ulus); await s.keyboard.press('Enter'); await bekle(400); bas = Date.now(); await s.keyboard.press('Enter'); const atla = await girisBekle(); await bekle(1500);
    bak(`3m ${ad}: ikinci Enter animasyonu atlar`, atla >= 0 && atla < 700 && (await girisler()) === 1 && !(await ortu()), `ikinci Enter'dan girişe ${atla} ms (tam animasyon ${dogalSure} ms)`);
  }
  await ac(2); await s.mouse.dblclick(640, 430); const cift = await girisBekle();
  bak('3n çift tık: kalkar ve hemen girer', cift >= 0 && cift < 700, `${cift} ms`);

  // ---- kalkış sırasında araya giren işlemler
  await hizKontrol();
  await ac(2); await s.keyboard.press('Enter'); await bekle(300);
  await s.keyboard.press('ArrowRight'); await bekle(100); await s.keyboard.press('ArrowRight'); await bekle(100); await s.keyboard.press('Enter'); await bekle(2500);
  bak('3o kalkışta ▶ ▶ + Enter: atlar, oluşturma ekranı açmaz', (await girisler()) === 1 && !(await gorunen('btn_create')), `giriş=${await girisler()} oluşturma açık=${await gorunen('btn_create')}`);
  if (await gorunen('btn_create')) { await tikla('btn_cancel'); await bekle(1500); }

  const saglam = () => s.evaluate(() => ({ saydamlik: globalThis.keSahne.tuval.style.opacity || '1', klip: globalThis.keSahne.durum().klipler[0], kalkis: globalThis.keSahne.durum().kalkis }));
  await ac(2); await s.keyboard.press('Enter'); await bekle(200); await s.keyboard.press('Escape'); await s.locator('[data-id=btn_yes]:visible').last().click({ timeout: 3000 }).catch(() => undefined); await bekle(1500);
  const girisEkraninda = await s.locator('input[type=password]:visible').count() > 0 && (await girisler()) === 0;
  await girisYap(); await bekle(6000); // yarım kalan kalkış varsa bu sürede biter
  let g = await saglam(); const o1 = await ortu(); await goruntu('t3_vazgec_donus');
  bak('3p kalkışta Exit → Yes, sonra yeniden giriş: salon sağlam', girisEkraninda && g.saydamlik === '1' && g.klip === 'sec_bos' && !g.kalkis && !o1 && (await girisler()) === 0, `girişe döndü=${girisEkraninda} saydamlık=${g.saydamlik} klip=${g.klip} yükleme örtüsü=${o1}`);

  await s.evaluate(() => { for (const e of [...document.body.children]) if (e.style.zIndex === '10000') e.remove(); });
  await ac(2); await s.evaluate(() => { window.__girisHatasi = true; }); await s.keyboard.press('Enter');
  // hata kutusu GÖRÜNMEDEN Enter basılmaz (erken Enter kalkışı atlar, sıradaki Enter kutuya gider ve sunucu listesi açılmaz)
  const hataKutusu = s.locator('[data-id=btn_ok]:visible');
  await hataKutusu.last().waitFor({ timeout: 30000 }); await s.keyboard.press('Enter'); await s.waitForFunction(() => ![...document.querySelectorAll('[data-id=btn_ok]')].some((e) => e.offsetWidth > 0), null, { timeout: 10000 });
  await girisYap(); g = await saglam(); await goruntu('t3_hata_donus');
  bak('3q oyuna giriş hata verirse yeniden giriş: salon sağlam', g.saydamlik === '1' && g.klip === 'sec_bos' && !(await ortu()), `saydamlık=${g.saydamlik} klip=${g.klip}`);
} catch (e) { kalan++; console.log('HATA', e.message.slice(0, 600)); }
finally { await kapat(); }
console.log('sayfa hatası:', hatalar.length ? [...new Set(hatalar)].slice(0, 5).join(' ; ') : 'yok', '| KALAN', kalan);
process.exit(kalan ? 1 : 0);
