// Parti lideri: adın başında "P" simgesi (by_myko3), liderlik değişince simge yeni liderin adına geçer (görünmez Edge, çevrimdışı; sahte oyuncu etiketleriyle).
//   node scripts/rossPartiLiderTesti.mjs <ekran-klasoru>   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? '.';
mkdirSync(KLASOR, { recursive: true });
const { ctx, kapat } = await edgeAc({ en: 1600, boy: 900 });
const hatalar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.arayuz?.() && window.ke?.hud, null, { timeout: 120_000 }); await bekle(3000);

  // sahte iki oyuncu + biz; hud'a doğrudan çiz (main.ts'in her kare yaptığı çağrının aynısı)
  const kare = (lider, partide = true) => s.evaluate(([lider, partide]) => {
    const hud = window.ke.hud;
    const oyuncular = [
      { kimlik: 101, ad: 'Aldemir', klan: null, partiArayisi: 0, seviye: 40, pazarTabela: null, gorunur: true },
      { kimlik: 102, ad: 'Bora', klan: null, partiArayisi: 0, seviye: 41, pazarTabela: null, gorunur: true },
    ];
    const yer = (o) => ({ x: o.kimlik === 101 ? 500 : 800, y: 400, gorunur: true });
    const uyeler = partide ? new Set([101, 102]) : new Set();
    hud.digerEtiketGuncelle(oyuncular, yer, uyeler, 1, partide ? lider : null);
    hud.oyuncuEtiketGuncelle('Ben', { x: 650, y: 500, gorunur: true }, partide, { partiArayisi: 0, seviye: 40 }, null, partide && lider === 0);
    // her etiket için: adı + ::before kutusu
    const sonuc = {};
    for (const el of document.querySelectorAll('.etiketler .etiket.oyuncu')) {
      const sp = el.querySelector(':scope > span'); const b = getComputedStyle(sp, '::before');
      sonuc[sp.textContent] = { sinif: el.classList.contains('parti-lideri'), icerik: b.content, w: b.width, h: b.height, bg: b.backgroundImage.slice(0, 60) };
    }
    return sonuc;
  }, [lider, partide]);

  let r = await kare(101);
  assert.equal(r.Aldemir.sinif, true, 'lider Aldemir'); assert.equal(r.Aldemir.w, '20px'); assert.equal(r.Aldemir.h, '20px');
  assert.match(r.Aldemir.bg, /by_myko3/);
  assert.equal(r.Bora.sinif, false); assert.equal(r.Ben.sinif, false);
  gecti('lider Aldemir: yalnız onun adında 20x20 "P" simgesi');
  await s.screenshot({ path: `${KLASOR}/lider-aldemir.png`, clip: { x: 350, y: 300, width: 600, height: 260 } });

  r = await kare(0);
  assert.equal(r.Ben.sinif, true, 'lider biziz'); assert.equal(r.Aldemir.sinif, false); assert.equal(r.Bora.sinif, false);
  gecti('lider biziz: simge kendi adımıza geçti');
  await s.screenshot({ path: `${KLASOR}/lider-ben.png`, clip: { x: 350, y: 300, width: 600, height: 260 } });

  r = await kare(102);
  assert.equal(r.Bora.sinif, true); assert.equal(r.Aldemir.sinif, false); assert.equal(r.Ben.sinif, false);
  gecti('liderlik Bora\'ya geçti: simge ona taşındı');

  r = await kare(101, false);
  assert.ok(Object.values(r).every((x) => x.sinif === false), 'partide değilken simge yok');
  gecti('partiden çıkınca simge kalkar');
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
