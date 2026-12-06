// Örs yükseltme ışığı (10101 beyaz = yükseldi, 10100 kırmızı = yandı): ışığın dönme ekseni örs modelinin ortasında mı (görünmez Edge, çevrimdışı Moradon).
//   node scripts/rossOrsIsikTesti.mjs <ekran-klasoru>   (Vite 5193'te açık olmalı)
// Sayfa içinde main.ts'in orsMerkezi() işinin aynısı yapılır: nesneler.glb'deki örs modelinin kutusunun ortası; ışığın kendi çizim kutusunun ortası ona karşı ölçülür.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? '.';
mkdirSync(KLASOR, { recursive: true });
const { ctx, kapat } = await edgeAc({ en: 1280, boy: 720 });
const hatalar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  await s.goto(`${ADRES}/?harita=14th_oldmoradon&giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.oyuncu && !document.getElementById('yukleniyor'), null, { timeout: 300_000, polling: 100 }); await bekle(3000);

  const merkezler = await s.evaluate(async () => {
    const m = await import('/src/dunya/nesneler.ts');
    const g = await m.nesneleriYukle('/harita/14th_oldmoradon/nesneler.glb');
    return g.orsKutulari.map((k) => ({ x: (k.min.x + k.max.x) / 2, y: k.max.y, z: -(k.min.z + k.max.z) / 2, en: k.max.x - k.min.x, boy: k.max.z - k.min.z }));
  });
  assert.ok(merkezler.length > 0, 'haritada örs modeli yok');
  console.log('örs merkezleri (sunucu x,z):', JSON.stringify(merkezler.map((c) => [+c.x.toFixed(2), +c.z.toFixed(2), +c.en.toFixed(2), +c.boy.toFixed(2)])));
  gecti(`${merkezler.length} örs modeli bulundu`);

  for (const [ad, id] of [['beyaz', 10101], ['kirmizi', 10100]]) {
    const c = merkezler[0];
    // oyuncu örsten 3 m yanda, kamera tepeden; ışık örsün merkezinde oynar
    await s.evaluate(([c, id]) => {
      const ke = window.ke; ke.oyuncu.isinla(c.x + 3, c.z, ke.arazi); ke.kamera.egim = (88 * Math.PI) / 180; ke.kamera.uzaklik = 7;
      const nokta = new ke.oyuncu.grup.constructor(); nokta.position.set(c.x, ke.arazi.yukseklikAl(c.x, c.z), -c.z); // three sınıfları sayfadaki nesnelerden alınır (çıplak 'three' içe aktarılamaz)
      window.__nokta = nokta; void ke.efektler.oynat(id, nokta, { sure: 4 });
    }, [c, id]);
    await bekle(900);
    const olc = await s.evaluate(async ([c]) => {
      const ke = window.ke, a = ke.efektler.aktif.at(-1);
      if (!a) return null;
      const V = ke.oyuncu.grup.position.constructor, parcalar = []; // ışığı çizen sprite/mesh'lerin dünya konumları
      a.grup.updateMatrixWorld(true); a.grup.traverse((o) => { if (o.isMesh || o.isSprite) parcalar.push(o.getWorldPosition(new V())); });
      const n = parcalar.length || 1, ort = parcalar.reduce((t, p) => [t[0] + p.x / n, t[1] + p.z / n], [0, 0]);
      return { kok: [a.kok0.x, a.kok0.z], parcaSayisi: parcalar.length, kutuMerkez: ort, hedef: [c.x, -c.z] };
    }, [c]);
    console.log(ad, JSON.stringify(olc));
    assert.ok(olc, `${ad}: efekt oynamıyor`);
    assert.ok(Math.hypot(olc.kok[0] - olc.hedef[0], olc.kok[1] - olc.hedef[1]) < 0.01, `${ad}: ışığın kökü örs merkezinde değil`);
    assert.ok(Math.hypot(olc.kutuMerkez[0] - olc.hedef[0], olc.kutuMerkez[1] - olc.hedef[1]) < 0.5, `${ad}: ışığın çizimi örs merkezinden ${Math.hypot(olc.kutuMerkez[0] - olc.hedef[0], olc.kutuMerkez[1] - olc.hedef[1]).toFixed(2)} m kayık`);
    await s.screenshot({ path: `${KLASOR}/ors-isik-${ad}.png` });
    await s.evaluate(() => { for (const a of window.ke.efektler.aktif) a.azami = 0; }); await bekle(400);
    gecti(`${ad} ışık örs merkezinde`);
  }
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
