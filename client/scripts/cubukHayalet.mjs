// Geliştirme aracı (yerel mod): çubukta ve envanterde sürüklerken hayalet var mı/imleçte mi; çubukta çift sağ tık kullanıyor mu. Kullanım: node scripts/cubukHayalet.mjs
import { edgeAc, bekle } from './_bold.mjs';
const { ctx, kapat } = await edgeAc({ en: 1400, boy: 800, port: 9467 });
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1400, height: 800 });
  await s.goto('http://localhost:5173/?giris=0&sessiz');
  await s.waitForFunction(() => window.ke?.arayuz?.() && !document.getElementById('yukleniyor'), null, { timeout: 300000, polling: 100 }); await bekle(2500);
  const hay = () => s.evaluate(() => { const d = [...document.querySelectorAll('div')].find((e) => e.style.zIndex === '2147483000' && e.style.opacity === '0.85'); if (!d) return null; const r = d.getBoundingClientRect(); return { w: r.width, h: r.height, cx: Math.round(r.x + r.width / 2), cy: Math.round(r.y + r.height / 2) }; });
  const sur = async (a, b, ad) => { await s.mouse.move(a[0], a[1]); await s.mouse.down(); await s.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 6 }); console.log(ad, 'sürükleme ortası imleç', [Math.round((a[0] + b[0]) / 2), Math.round((a[1] + b[1]) / 2)], 'hayalet', JSON.stringify(await hay())); console.log('adaylar', await s.evaluate(() => { const a = window.ke.arayuz(); return a.cubukYuvalari().filter((x) => a.cubukSira(x) === 0).map((x) => [x.dataset.id, x.offsetWidth, Math.round(x.getBoundingClientRect().width), x.style.opacity]); })); await s.mouse.move(b[0], b[1], { steps: 6 }); await s.mouse.up(); await bekle(200); };
  const cubukNokta = (i) => s.evaluate((i) => { const a = window.ke.arayuz(); const e = a.cubukYuvalari().find((x) => a.cubukSira(x) === i && x.getBoundingClientRect().width > 0); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, i);
  s.on('console', (m) => console.log('[sayfa]', m.text().slice(0,200))); await s.evaluate(() => { window.ke.oyuncu.seviye = 20; }); await s.keyboard.press('KeyK'); await bekle(1000); await s.evaluate(() => { const a = window.ke.arayuz(); const n = a.tumBeceriler.filter((b) => !a.pasifMi(b.no)).slice(0, 3).map((b) => b.no); console.log('n', n, a.beceriler.length, a.tumBeceriler.length, n.map((no, i) => a.cubugaKoy(no, i))); }); await bekle(500);
  console.log('sinifBecerileri', await s.evaluate(() => window.ke.arayuz().sinifBecerileri.length), await s.evaluate(() => window.ke.arayuz().cubukBeceri.slice(0,8).join(','))); console.log('çubuk', await s.evaluate(() => window.ke.arayuz().cubukBeceri.slice(0, 8).join(',')));
  await sur(await cubukNokta(0), await cubukNokta(3), 'ÇUBUK'); console.log('sonra', await s.evaluate(() => window.ke.arayuz().cubukBeceri.slice(0, 8).join(',')));
  // çift sağ tık
  const ilk = await cubukNokta(1);
  await s.evaluate(() => { const a = window.ke.arayuz(); a.__n = 0; const o = a.b.beceriKullan; a.b.beceriKullan = (no) => { a.__n++; }; });
  for (const gec of [100, 300, 480, 550, 700]) {
    await s.evaluate(() => { const a = window.ke.arayuz(); a.__n = 0; a.cubukSecili = -1; a.cubukSagZamani = 0; });
    await s.mouse.click(ilk[0], ilk[1], { button: 'right' }); await bekle(gec); await s.mouse.click(ilk[0], ilk[1], { button: 'right' });
    console.log('çift sağ tık aralık', gec, 'ms → kullanım sayısı', await s.evaluate(() => window.ke.arayuz().__n));
  }
} finally { await kapat(); }
