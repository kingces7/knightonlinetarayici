// bold — düzenleyici çizim maliyeti denemeleri (kodu değiştirmez; sayfa içinde ayar deneyip render CPU süresini ölçer). KE_PORT (varsayılan 5173).
import { edgeAc, bekle } from './_bold.mjs';
const PORT = process.env.KE_PORT ?? '5173', harita = process.argv[2] ?? '14th_oldmoradon';
const { ctx, kapat } = await edgeAc({ port: 9562 });
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1400, height: 850 });
  await s.goto(`http://localhost:${PORT}/duzenleyici.html?harita=${harita}`);
  await s.waitForFunction(() => window.duzenleyici, null, { timeout: 180000 }); await bekle(2500);
  const r = await s.evaluate(() => {
    const d = window.duzenleyici, c = d.cizici;
    const olc = (ad) => { c.render(d.sahne, d.kamera); const b = performance.now(); for (let i = 0; i < 20; i++) c.render(d.sahne, d.kamera); return { ad, renderMs: +((performance.now() - b) / 20).toFixed(1), cizim: c.info.render.calls, ucgen: c.info.render.triangles }; };
    const sonuc = [olc('mevcut (far 3000)')];
    c.sortObjects = false; sonuc.push(olc('sortObjects=false')); c.sortObjects = true;
    const far = d.kamera.far; for (const f of [800, 400, 250]) { d.kamera.far = f; d.kamera.updateProjectionMatrix(); sonuc.push(olc(`far=${f}`)); } d.kamera.far = far; d.kamera.updateProjectionMatrix();
    // kamerayı daha yukarı al (genel bakış) ve aşağı indir (yakın çalışma)
    const p = d.kamera.position.clone(); d.kamera.position.y += 150; d.kamera.updateMatrixWorld(true); sonuc.push(olc('kamera +150 m yukarı'));
    d.kamera.position.copy(p); d.kamera.updateMatrixWorld(true);
    let saydam = 0, mesh = 0; d.kok.traverse((o) => { if (o.isMesh) { mesh++; if (o.material.transparent) saydam++; } });
    return { sonuc, mesh, saydamMesh: saydam, pikselOrani: c.getPixelRatio() };
  });
  console.log(JSON.stringify(r, null, 1));
} catch (e) { console.error('HATA:', e.message); }
await kapat(); process.exit(0);
