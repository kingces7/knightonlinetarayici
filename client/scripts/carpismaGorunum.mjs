// Geliştirme aracı (fast): oyuncuyu bir noktaya götürüp kamerayı yukarıdan bakacak şekilde ayarlar, isteğe bağlı çevredeki
// çarpışma üçgenlerini renkli tel kafesle bindirir ve fotoğraflar (yeşil = zemin, kırmızı = duvar, mavi = tavan). Edge CDP 9333 açık olmalı.
// Kullanım: node scripts/carpismaGorunum.mjs <harita> <x> <z> <çıktı.png> [kafes-yarıçapı=0 (0 = çizme)] [kamera-uzaklık=40] [kamera-yatay-açı=215] [ayak-y] [su-gizle=0|1] [eğim-derece=62]
import { chromium } from 'playwright-core';
const [harita, x, z, cikti, yaricap = '0', uzak = '40', aci = '215', yy, suGizle = '0', egim = '62'] = process.argv.slice(2);
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const c = await t.newContext(); const s = await c.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
await s.goto(`http://localhost:5173/?harita=${harita}&giris=0&saat=12`);
await s.waitForFunction(() => window.ke?.oyuncu, null, { timeout: 120000 }); await s.waitForTimeout(12000);
await s.evaluate(([x, z, r, uzak, aci, yy, suGizle, egim]) => {
  const ke = window.ke, cp = ke.arazi.carpisma;
  ke.oyuncu.isinla(+x, +z, ke.arazi); if (yy !== undefined) ke.oyuncu.yuksek = +yy;
  ke.kamera.egim = +egim * Math.PI / 180; ke.kamera.enUzak = 150; ke.kamera.uzaklik = +uzak; ke.kamera.aci = +aci * Math.PI / 180;
  ke.canavarlar.forEach((k) => { k.grup.visible = false; });
  if (suGizle === '1') ke.sahne.children.filter((k) => k.name === 'su').forEach((k) => { k.visible = false; });
  if (+r <= 0) return;
  let ornek = null, temel = null;
  ke.sahne.traverse((o) => { if (!ornek && o.isMesh && o.geometry?.attributes?.position) ornek = o; if (!temel && o.isMesh && o.material?.type === 'MeshBasicMaterial') temel = o; });
  const Mesh = ornek.constructor, Geo = ornek.geometry.constructor, Attr = ornek.geometry.attributes.position.constructor, Mat = (temel ?? ornek).material.constructor;
  const g = { 1: [], 2: [], 3: [] };
  for (let t = 0; t < cp.sinif.length; t++) {
    const o = t * 9, v = cp.v; if (!cp.sinif[t]) continue;
    const cx = (v[o] + v[o + 3] + v[o + 6]) / 3, cz = (v[o + 2] + v[o + 5] + v[o + 8]) / 3;
    if (Math.hypot(cx - +x, cz - +z) > +r) continue;
    for (let i = 0; i < 3; i++) g[cp.sinif[t]].push(v[o + i * 3], v[o + i * 3 + 1] + 0.04, -v[o + i * 3 + 2]);
  }
  const renk = { 1: 0x00ff55, 2: 0xff2020, 3: 0x3080ff };
  for (const k of [1, 2, 3]) {
    if (!g[k].length) continue;
    const geo = new Geo(); geo.setAttribute('position', new Attr(new Float32Array(g[k]), 3));
    const m = new Mat({ color: renk[k], wireframe: true, depthTest: false, transparent: true });
    const mesh = new Mesh(geo, m); mesh.renderOrder = 999; mesh.frustumCulled = false; ke.sahne.add(mesh);
  }
}, [x, z, yaricap, uzak, aci, yy, suGizle, egim]);
await s.waitForTimeout(1200);
await s.screenshot({ path: cikti });
await c.close(); await t.close();
