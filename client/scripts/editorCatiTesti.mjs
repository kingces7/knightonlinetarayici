// Editör çatısı (/editor.html, görünmez Edge): beş sekme açılır, yalnız tıklanan yüklenir, sekme değişince iş kaybolmaz, odak ve Ctrl+S editöre gider,
// gizli sekmede kaydedilmemiş iş varken pencere kapatılınca tarayıcı sorar. HİÇBİR ŞEY KAYDETMEZ.
//   cd client && npx vite --port 5194 --strictPort   sonra: node scripts/editorCatiTesti.mjs [görüntü klasörü]
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5194';
const KLASOR = process.argv[2] ?? os.tmpdir();
const { ctx, kapat } = await edgeAc({ en: 1500, boy: 900 });
const hatalar = [];
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1500, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  s.on('response', (y) => { if (y.status() >= 400) hatalar.push(`${y.status()} ${y.url()}`); });
  const goruntu = (ad) => s.screenshot({ path: path.join(KLASOR, ad), timeout: 30_000 }).catch((e) => console.warn('görüntü alınamadı:', ad, e.message.split('\n')[0]));
  const cerceve = (ad) => s.frameLocator(`iframe[name=${ad}]`);
  const sekme = (ad) => s.click(`button[data-sekme=${ad}]`);
  const acik = () => s.evaluate(() => [...document.querySelectorAll('iframe')].map((c) => `${c.name}:${c.hidden ? 'gizli' : 'açık'}:${c.clientWidth}x${c.clientHeight}`));
  /** Çerçevede 1 sn içindeki 3B çizim çağrısı sayısı (gizli sekme ekran kartını yoruyor mu). */
  const cizim = (ad) => s.frame(ad).evaluate(() => new Promise((r) => {
    let n = 0; const p = WebGL2RenderingContext.prototype, adlar = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'], eski = adlar.map((a) => p[a]);
    adlar.forEach((a, i) => { p[a] = function (...x) { n++; return eski[i].apply(this, x); }; });
    setTimeout(() => { adlar.forEach((a, i) => { p[a] = eski[i]; }); r(n); }, 1000);
  }));

  await s.goto(`${ADRES}/editor.html#drop`);
  await cerceve('drop').locator('#liste .satir').first().waitFor();
  assert.deepEqual((await acik()).map((a) => a.split(':')[0]), ['drop'], 'tıklanmayan sekme yüklenmemeli');
  assert.equal(await s.title(), 'KnightEmpire — Drop Editor');
  assert.equal(await s.evaluate(() => document.activeElement?.getAttribute('name')), 'drop', 'odak çerçevede değil');
  await goruntu('cati-drop.png');

  // Kaydedilmemiş iş: drop yuvasının yüzdesi değiştirilir (kaydedilmez).
  const drop = cerceve('drop');
  await drop.locator('#ara').fill('harpy');
  await drop.locator('#liste .satir').first().click();
  const yuzde = drop.locator('#detay table input').first();
  await yuzde.waitFor();
  const eski = await yuzde.inputValue();
  await yuzde.fill(eski === '3' ? '4' : '3');
  await drop.locator('#kaydetDugme:not([disabled])').waitFor();

  await sekme('skill');
  await cerceve('skill').locator('#liste .satir').first().waitFor();
  await cerceve('skill').locator('#liste .satir').first().click();
  await cerceve('skill').locator('#detay canvas').first().waitFor();
  await bekle(6000); // önizleme modelleri
  await goruntu('cati-skill.png');
  const skillGorunur = await cizim('skill'), dropGizli = await cizim('drop');
  await sekme('drop'); await bekle(3000);
  const dropGorunur = await cizim('drop'), skillGizli = await cizim('skill');
  console.log(`önizleme çizim çağrısı/sn: drop görünür ${dropGorunur} gizli ${dropGizli}; skill görünür ${skillGorunur} gizli ${skillGizli}`);
  assert.ok(dropGorunur > 0 && dropGizli === 0 && skillGorunur > 0 && skillGizli === 0, 'önizleme: gizliyken çiziyor ya da görünürken çizmiyor');
  await sekme('item');
  await cerceve('item').locator('tbody tr, #liste > *').first().waitFor();
  await goruntu('cati-item.png');
  await sekme('exchange');
  await cerceve('exchange').locator('#detay table, #detay button').first().waitFor();
  await goruntu('cati-exchange.png');
  await sekme('map');
  await cerceve('map').locator('#gorunum canvas').first().waitFor();
  await cerceve('map').locator('#yukleme').waitFor({ state: 'hidden', timeout: 240_000 });
  await goruntu('cati-map.png');
  console.log('sekmeler', JSON.stringify(await acik()));
  assert.equal(new URL(s.url()).hash, '#map');

  // Harita gizlenince: kare sayısı ve geri dönüşte kamera oranı (0×0 kapta NaN kalmamalı).
  const gorunur = await cizim('map');
  await sekme('drop');
  const gizli = await cizim('map');
  await sekme('map');
  await bekle(1500);
  const geri = await cizim('map');
  console.log(`harita editörü çizim çağrısı/sn: görünürken ${gorunur}, gizliyken ${gizli}, geri dönünce ${geri}`);
  assert.ok(gorunur > 0 && gizli === 0 && geri > 0, 'gizli sekme çiziyor ya da geri dönünce çizmiyor');
  await goruntu('cati-map-geri.png');

  // Drop'taki kaydedilmemiş değer sekme gezintisinden sonra duruyor.
  await sekme('drop');
  assert.equal(await drop.locator('#ara').inputValue(), 'harpy');
  assert.notEqual(await yuzde.inputValue(), eski);
  await drop.locator('#kaydetDugme:not([disabled])').waitFor();

  // Odak sekme çubuğundayken Ctrl+S açık editöre iletilir (temiz Skill Editor'de; olay editöre varmadan yakalanır, kayıt yapılmaz).
  await sekme('skill');
  await s.frame('skill').evaluate(() => { window.__ctrlS = 0; addEventListener('keydown', (o) => { if (o.ctrlKey && o.code === 'KeyS') { window.__ctrlS++; o.preventDefault(); o.stopImmediatePropagation(); } }, true); });
  await s.evaluate(() => { document.querySelector('button[data-sekme=skill]').focus(); });
  await s.keyboard.press('Control+s');
  assert.equal(await s.frame('skill').evaluate(() => window.__ctrlS), 1, 'Ctrl+S editöre iletilmedi');

  // Gizli sekmede (drop) kaydedilmemiş iş varken pencere kapatılırsa tarayıcı sorar.
  const soru = new Promise((coz) => s.once('dialog', (d) => { coz(d.type()); void d.accept(); }));
  await s.close({ runBeforeUnload: true });
  assert.equal(await Promise.race([soru, bekle(15_000).then(() => 'soru çıkmadı')]), 'beforeunload');

  assert.deepEqual(hatalar, []);
  console.log('TAMAM: editör çatısı');
} finally {
  await kapat();
}
