// Geliştirme aracı (fast): gerçek client'ta (Edge CDP 9333) rota yürütme testi. client'ın kendi hareket kodunu kullanır (ke.oyuncu.ilerle + sahneyeYerlestir).
// Kullanım: node scripts/yuruyusDogrula.mjs [harita=14th_oldmoradon]    (npm run dev açık olmalı)
// Her rota: [ad, x0, z0, x1, z1, beklenen: 'gecer' | 'engellenir', (ops.) en-düşük-izinli-y-farkı]
import { chromium } from 'playwright-core';
const harita = process.argv[2] ?? '14th_oldmoradon';
const ROTALAR_MORADON = [
  ['köprü 171,370 → (kuzeydoğu)', 162.2, 358.6, 187.5, 397.4, 'gecer'],
  ['köprü 171,370 ← (güneybatı)', 187.5, 397.4, 162.2, 358.6, 'gecer'],
  ['merdiven 318,354 yukarı', 313, 349, 340, 368, 'gecer'],
  ['merdiven 318,354 aşağı', 340, 368, 313, 349, 'gecer'],
  ['merdiven 282,419 yukarı (doğu)', 272, 419, 304, 419, 'gecer'],
  ['bina 256,451 merkezine (güney)', 252, 430, 252.5, 450.3, 'engellenir'],
  ['bina 256,451 merkezine (doğu)', 272, 452, 252.5, 450.3, 'engellenir'],
  ['bina 256,451 merkezine (batı)', 235, 450, 252.5, 450.3, 'engellenir'],
  ['kanal 346,458 (kuzey)', 346, 444, 346, 472, 'engellenir'],
  ['kanal 346,458 (güney)', 346, 472, 346, 444, 'engellenir'],
];
// KO_ROTALAR='[["ad",x0,z0,x1,z1,"gecer|engellenir"],...]' ile başka haritalar için rota verilebilir
const ROTALAR = process.env.KO_ROTALAR ? JSON.parse(process.env.KO_ROTALAR) : ROTALAR_MORADON;
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const c = await t.newContext(); const s = await c.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
const hatalar = []; s.on('pageerror', (e) => hatalar.push(e.message));
await s.goto(`http://localhost:5173/?harita=${harita}&giris=0&saat=12`);
await s.waitForFunction(() => window.ke?.arazi?.carpisma, null, { timeout: 120000 }); await s.waitForTimeout(8000);
const sonuc = await s.evaluate(([rotalar, ozel]) => {
  const ke = window.ke, o = ke.oyuncu, a = ke.arazi, V2 = o.konum.constructor; ke.canavarlar.forEach((k) => { k.grup.visible = false; });
  const cikti = [];
  const yurut = (x0, z0, x1, z1) => {
    o.isinla(x0, z0, a); for (let i = 0; i < 30; i++) { o.sonYerlestirme = performance.now() - 16; o.sahneyeYerlestir(a); }
    let enAlcak = o.yuksek, enYuksek = o.yuksek;
    for (let i = 0; i < 2500; i++) {
      const fx = x1 - o.konum.x, fz = z1 - o.konum.y, d = Math.hypot(fx, fz); if (d < 0.1) break;
      const ad = Math.min(0.075, d); o.ilerle(new V2(fx / d, fz / d), ad); o.sonYerlestirme = performance.now() - 16; o.sahneyeYerlestir(a);
      enAlcak = Math.min(enAlcak, o.yuksek); enYuksek = Math.max(enYuksek, o.yuksek);
    }
    return { vardi: Math.hypot(x1 - o.konum.x, z1 - o.konum.y) < 0.6, x: +o.konum.x.toFixed(1), z: +o.konum.y.toFixed(1), y: +o.yuksek.toFixed(1), enAlcak: +enAlcak.toFixed(1), enYuksek: +enYuksek.toFixed(1) };
  };
  for (const [ad, x0, z0, x1, z1, bekle] of rotalar) { const r = yurut(x0, z0, x1, z1); cikti.push({ ad, bekle, ...r, tamam: (bekle === 'gecer') === r.vardi }); }
  // serbest yürüme: 8 m, 12 yön
  const nokta = (ad, x, z) => { const l = []; for (let k = 0; k < 360; k += 30) { const r = k * Math.PI / 180; const bas = { x, z }; const q = yurut(x, z, x + 8 * Math.cos(r), z + 8 * Math.sin(r)); l.push(Math.round(Math.hypot(q.x - bas.x, q.z - bas.z))); } return { ad, yurunen: l }; };
  const serbest = ozel ? [] : [nokta('167,348', 167, 348), nokta('176,356', 176, 356), nokta('198,398', 198, 398)];
  return { cikti, serbest };
}, [ROTALAR, !!process.env.KO_ROTALAR]);
for (const r of sonuc.cikti) console.log(r.tamam ? 'GEÇTİ ' : 'KALDI ', r.ad.padEnd(34), `beklenen=${r.bekle}`.padEnd(20), r.vardi ? 'vardı' : 'varamadı', `son=(${r.x},${r.z},y${r.y}) y[${r.enAlcak},${r.enYuksek}]`);
for (const r of sonuc.serbest) console.log('serbest', r.ad.padEnd(8), '8 m yürüyüş, 12 yön (0°,30°…):', r.yurunen.join(' '));
if (hatalar.length) console.log('sayfa hataları:', hatalar.slice(0, 3));
await c.close(); await t.close();
