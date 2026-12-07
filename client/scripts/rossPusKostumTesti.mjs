// Power Up Store penceresi ve envanterin kostüm yuvaları (çevrimdışı, görünmez Edge; sunucuya ve veritabanına dokunmaz).
//   node scripts/rossPusKostumTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();
const KANAT = 810178000, ELDIVEN = 502573000, KASK = 508013318, OMUZ = 508011441, PARSOMEN = 379016000;

const { ctx, kapat } = await edgeAc({ en: 1600, boy: 900 });
const hatalar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120_000 }); await bekle(3000);

  // ---- mağaza: 6 kategori, ilkinde 12 ürün (2 sayfa)
  await s.evaluate(([kask, omuz, eldiven, parsomen]) => {
    const adlar = ['Power UP Scrolls', 'Transformation Scrolls', 'Specials (TL ONLY)', 'Extras', 'TL To Knight Cash', 'Ekipman'];
    const veri = {
      kategoriler: adlar.map((ad, i) => ({ kimlik: i + 1, ad, acik: true })),
      urunler: [...Array.from({ length: 12 }, (_, i) => ({ kimlik: i, no: parsomen, kategori: 1, adet: i + 1, fiyat: i === 0 ? 0 : i === 2 ? 5000 : 100, tl: false })),
        ...[kask, omuz, eldiven].map((no, i) => ({ kimlik: 100 + i, no, kategori: 6, adet: 1, fiyat: 0, tl: false })), { kimlik: 200, no: parsomen, kategori: 5, adet: 1000, fiyat: 10, tl: true }],
      cash: 1500, tl: 25,
    };
    window.ke.pusDeneme = veri; window.ke.alimlar = [];
    window.ke.arayuz().b.pus = () => veri;
    window.ke.arayuz().b.pusSatinAl = (...a) => window.ke.alimlar.push(a);
  }, [KASK, OMUZ, ELDIVEN, PARSOMEN]);
  await s.evaluate(() => window.ke.arayuz().genel.ac('re_powerupstore')); await bekle(1500);
  const magaza = () => s.evaluate(() => {
    const p = window.ke.arayuz().genel.pencere('re_powerupstore');
    const gorunur = (e) => e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none';
    const kartlar = [...p.el.querySelectorAll('[data-id^="items"] > [data-id^="item"]')].filter(gorunur);
    return {
      sekmeler: [...p.el.querySelectorAll('[data-id^="btn_tab"]')].filter(gorunur).map((t) => t.querySelector('[data-id=txt]').textContent),
      kartlar: kartlar.map((k) => ({ ad: k.querySelector('[data-id=item_name]').textContent, adet: k.querySelector('[data-id=item_quantitiy]').textContent, yazi: [...k.querySelectorAll('.ui-yazi, .pus-yakinda')].filter(gorunur).map((y) => y.textContent.trim()), dugme: [...k.querySelectorAll('[data-id^="btn_"]')].filter(gorunur).length, simge: k.querySelector('[data-id=item_icon]').style.backgroundImage })),
      sayfa: p.el.querySelector('[data-id=txt_page]').textContent,
      sag: p.el.querySelector('[data-id=btn_tab6]').getBoundingClientRect().right - p.el.querySelector('[data-id=btn_tab1]').getBoundingClientRect().left,
    };
  });
  let m = await magaza();
  assert.deepEqual(m.sekmeler, ['Power UP Scrolls', 'Transformation Scrolls', 'Specials (TL ONLY)', 'Extras', 'TL To Knight Cash', 'Ekipman']);
  assert.equal(m.kartlar.length, 9); assert.equal(m.sayfa, '1 / 2');
  assert.ok(m.kartlar.every((k) => k.simge.includes('url(')));
  assert.ok(m.kartlar[0].dugme === 0 && m.kartlar[0].yazi.includes('Fiyat yakında') && !/Price|Cash/i.test(m.kartlar[0].yazi.join(' ')), `fiyatsız kart: ${JSON.stringify(m.kartlar[0])}`);
  assert.ok(m.kartlar[1].dugme === 1 && m.kartlar[1].yazi.includes('100 Cash') && !m.kartlar[1].yazi.includes('Fiyat yakında'), `fiyatlı kart: ${JSON.stringify(m.kartlar[1])}`);
  await s.screenshot({ path: path.join(KLASOR, 'pus-1.png') });
  const tikla = (ifade) => s.evaluateHandle(ifade).then((h) => h.asElement().click());
  await tikla(() => window.ke.arayuz().genel.pencere('re_powerupstore').bul('btn_next')[0]); await bekle(300);
  m = await magaza(); assert.equal(m.sayfa, '2 / 2'); assert.deepEqual(m.kartlar.map((k) => k.adet), ['10', '11', '12']);
  await tikla(() => window.ke.arayuz().genel.pencere('re_powerupstore').bul('btn_tab6')[0]); await bekle(300);
  m = await magaza(); assert.equal(m.sayfa, '1 / 1'); assert.equal(m.kartlar.length, 3);
  assert.match(m.kartlar[0].ad, /Valkyrie/);
  assert.ok(await s.evaluate(() => { const p = window.ke.arayuz().genel.pencere('re_powerupstore'); return !p.el.innerText.includes('Refund') && p.bul('btn_refund').every((d) => !d.getClientRects().length); }), 'iade düğmesi görünüyor');
  await s.screenshot({ path: path.join(KLASOR, 'pus-ekipman.png') });
  const simge = await s.evaluateHandle(() => window.ke.arayuz().genel.pencere('re_powerupstore').el.querySelector('[data-id=item_icon]'));
  await simge.asElement().hover(); await bekle(500);
  assert.ok(await s.evaluate(() => [...document.querySelectorAll('.ipucu')].some((e) => e.getClientRects().length && /Valkyrie/.test(e.textContent))), 'ürün ipucu açılmadı');
  await tikla(() => window.ke.arayuz().genel.pencere('re_powerupstore').bul('btn_tab3')[0]); await bekle(300);
  assert.equal((await magaza()).kartlar.length, 0);
  assert.ok(await s.evaluate(() => window.ke.arayuz().genel.pencere('re_powerupstore').el.querySelector('.pus-bos').getClientRects().length > 0));
  gecti('mağaza: 6 sekme, sayfalar, ürün kartları ve ipucu; fiyatsız üründe satın alma düğmesi yok');

  const onay = () => s.evaluate(() => {
    const p = window.ke.arayuz().genel.pencere('re_powerupstore'), o = p?.bul('shopping_confirm')[0];
    const bakiye = p ? [p.el.querySelector('[data-id=txt_cash]').textContent, p.el.querySelector('[data-id=txt_tl_balance]').textContent] : [];
    return { acik: !!o && o.getClientRects().length > 0, pencere: window.ke.arayuz().genel.acik('re_powerupstore'), yazi: o ? [...o.querySelectorAll('.ui-yazi')].filter((y) => y.getClientRects().length).map((y) => y.textContent.trim()).filter(Boolean) : [], bakiye, alimlar: window.ke.alimlar };
  });
  const satinAl = (i) => tikla(`window.ke.arayuz().genel.pencere('re_powerupstore').el.querySelectorAll('[data-id=btn_purchase]')[${i}]`);
  const onayDugmesi = (id) => tikla(`window.ke.arayuz().genel.pencere('re_powerupstore').bul('shopping_confirm')[0].querySelector('[data-id=${id}]')`);
  await tikla(() => window.ke.arayuz().genel.pencere('re_powerupstore').bul('btn_tab1')[0]); await bekle(300);
  assert.deepEqual((await onay()).bakiye, ['1,500', '25']);
  await satinAl(1); await bekle(400);
  let o = await onay();
  assert.ok(o.acik, 'onay açılmadı');
  assert.ok(o.yazi.includes('100 Knight Cash') && o.yazi.includes('Quantity: 2') && o.yazi.includes('1,400 Knight Cash'), JSON.stringify(o.yazi));
  assert.ok(!o.yazi.some((y) => /friend|Buying Count/i.test(y)), JSON.stringify(o.yazi));
  assert.ok(o.yazi.includes("Confirm") && o.yazi.includes("Cancel"), JSON.stringify(o.yazi));
  await s.screenshot({ path: path.join(KLASOR, 'pus-onay.png') });
  await onayDugmesi('btn_cancel'); await bekle(300);
  o = await onay(); assert.ok(!o.acik && o.pencere, 'Cancel yalnız onayı kapatmalı'); assert.deepEqual(o.alimlar, []);
  await satinAl(1); await bekle(300); await onayDugmesi('btn_confirm'); await bekle(300);
  o = await onay(); assert.ok(!o.acik && o.pencere); assert.deepEqual(o.alimlar, [[1, 1]]);
  await satinAl(2); await bekle(300);
  assert.ok((await onay()).yazi.includes('Bakiye yetersiz'));
  await onayDugmesi('btn_confirm'); await bekle(300);
  assert.deepEqual((await onay()).alimlar, [[1, 1]]);
  await s.evaluate(() => { window.ke.pusDeneme.cash = 6000; }); await bekle(500);
  o = await onay(); assert.deepEqual(o.bakiye, ['6,000', '25']); assert.ok(o.yazi.includes('1,000 Knight Cash'), JSON.stringify(o.yazi));
  await onayDugmesi('btn_cancel');
  await tikla(() => window.ke.arayuz().genel.pencere('re_powerupstore').bul('btn_tab5')[0]); await bekle(300);
  await satinAl(0); await bekle(300);
  assert.ok((await onay()).yazi.includes('10 TL') && (await onay()).yazi.includes('15 TL'));
  await s.evaluate(() => window.ke.arayuz().genel.kapat('re_powerupstore'));
  gecti('satın alma: onay, vazgeçme, istek, yetersiz bakiye, bakiye yenilenmesi, TL ürünü');

  // ---- kostüm yuvaları
  await s.evaluate(async (nolar) => {
    const v = await import('/src/oyun/veri.ts'), o = window.ke.arayuz().b.oyuncu;
    o.envanter.fill(null); o.kostum.fill(null);
    nolar.forEach((no, i) => { o.envanter[i] = v.esyaBulSunucu(no); });
  }, [KANAT, ELDIVEN, ELDIVEN, KASK]);
  await s.keyboard.press('KeyI'); await bekle(1200);
  const durum = () => s.evaluate(() => { const o = window.ke.arayuz().b.oyuncu; return { c: o.envanter.slice(0, 8).map((e) => e?.sunucuNo ?? e?.no ?? 0), k: o.kostum.map((e) => e?.sunucuNo ?? e?.no ?? 0) }; });
  const panel = () => s.evaluate(() => window.ke.arayuz().pencereler.envanter.bul('base_cos')[0].getClientRects().length > 0);
  const yuva = async (tur, i) => (await s.evaluateHandle(([t, n]) => { const a = window.ke.arayuz(); return t === 'c' ? a.canta()[n] : a.kostum(n); }, [tur, i])).asElement();
  assert.equal(await panel(), false);
  await tikla(() => window.ke.arayuz().pencereler.envanter.bul('btn_open_cos')[0]); await bekle(500);
  assert.equal(await panel(), true);
  await tikla(() => window.ke.arayuz().pencereler.envanter.bul('btn_close_cos')[0]); await bekle(300);
  assert.equal(await panel(), false);
  gecti('kostüm paneli okla açılıp kapanıyor');

  for (const i of [0, 1, 2, 3]) { await (await yuva('c', i)).click({ button: 'right' }); await bekle(500); }
  let d = await durum();
  assert.deepEqual(d.k, [KANAT, KASK, ELDIVEN, ELDIVEN, 0, 0, 0, 0, 0], JSON.stringify(d));
  assert.deepEqual(d.c.slice(0, 4), [0, 0, 0, 0]);
  assert.equal(await panel(), true);
  assert.ok(await (await yuva('k', 0)).evaluate((e) => e.style.backgroundImage.includes('url(')), 'kostüm simgesi çizilmedi');
  await s.screenshot({ path: path.join(KLASOR, 'kostum.png') });
  gecti('sağ tık: kanat, iki eldiven ve kask kostüm yuvalarına');

  await (await yuva('k', 0)).click({ button: 'right' }); await bekle(500);
  d = await durum(); assert.equal(d.k[0], 0); assert.equal(d.c[0], KANAT);
  const surukle = async (a, b) => {
    const k = await (await yuva(...a)).boundingBox(), h = await (await yuva(...b)).boundingBox();
    await s.mouse.move(k.x + k.width / 2, k.y + k.height / 2); await s.mouse.down();
    await s.mouse.move(h.x + h.width / 2, h.y + h.height / 2, { steps: 8 }); await s.mouse.up(); await bekle(500);
  };
  await surukle(['c', 0], ['k', 1]); // kanat kask yuvasına giremez
  d = await durum(); assert.equal(d.c[0], KANAT); assert.equal(d.k[1], KASK);
  await surukle(['c', 0], ['k', 0]);
  d = await durum(); assert.equal(d.k[0], KANAT); assert.equal(d.c[0], 0);
  await surukle(['k', 2], ['c', 6]);
  d = await durum(); assert.equal(d.k[2], 0); assert.equal(d.c[6], ELDIVEN);
  gecti('sağ tıkla çıkarma ve sürükle-bırak; uymayan yuva reddediliyor');
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', String(e.message).slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
