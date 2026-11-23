// bold — soğuk yükleme dökümü: her ölçüm YENİ Edge profili (boş tarayıcı önbelleği). Ağ (kaynak indirme) ile çözümleme/kurulum süresini ayırır.
// Kullanım: node scripts/boldYukleme.mjs [harita ...]   (varsayılan 14th_oldmoradon newfreezone_b)
import { edgeAc, bekle } from './_bold.mjs';
const haritalar = process.argv.slice(2).length ? process.argv.slice(2) : ['14th_oldmoradon', 'newfreezone_b'];
for (const harita of haritalar) for (let i = 0; i < 2; i++) {
  const e = await edgeAc({ port: 9556 });
  const s = await e.ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
  const t0 = Date.now();
  await s.goto(`http://localhost:5173/?harita=${harita}&giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.oyuncu && !document.getElementById('yukleniyor'), null, { timeout: 300000, polling: 50 });
  const toplam = (Date.now() - t0) / 1000;
  const r = await s.evaluate(() => {
    const e = performance.getEntriesByType('resource'); const tur = {};
    for (const x of e) { const u = x.name.replace(/\?.*$/, ''); const k = /\.(glb|gltf)$/.test(u) ? 'glb' : /\.(png|jpg|webp)$/.test(u) ? 'resim' : /\.json$/.test(u) ? 'json' : /\.(ts|js|mjs|css)$|\/@|node_modules/.test(u) ? 'kod' : /\.(mp3|wav|ogg)$/.test(u) ? 'ses' : 'diger';
      const t = tur[k] ??= { adet: 0, mb: 0, topSure: 0 }; t.adet++; t.mb += (x.decodedBodySize || 0) / 1048576; t.topSure += x.duration; }
    for (const k of Object.values(tur)) { k.mb = +k.mb.toFixed(1); k.topSure = Math.round(k.topSure); }
    const son = Math.max(...e.map((x) => x.responseEnd)); const ilk = Math.min(...e.map((x) => x.startTime));
    const en = [...e].sort((a, b) => b.duration - a.duration).slice(0, 5).map((x) => `${Math.round(x.duration)}ms ${(x.decodedBodySize / 1048576).toFixed(1)}MB ${x.name.replace(/^.*\/\/[^/]+/, '').slice(0, 70)}`);
    return { tur, sonKaynakBitisSn: +(son / 1000).toFixed(2), ilkKaynakSn: +(ilk / 1000).toFixed(2), istek: e.length, en };
  });
  console.log(`${harita} #${i + 1}: toplam ${toplam.toFixed(1)} sn | son kaynak bitişi ${r.sonKaynakBitisSn} sn (sayfa başlangıcından) | ${r.istek} istek`);
  console.log('  türler:', JSON.stringify(r.tur)); console.log('  en yavaş:', r.en.join(' || '));
  await e.kapat();
}
