// bold — doğrulama: kamera hızla dönerken, çizilen her karede görüş alanındaki canavar/NPC'lerin animasyonu güncel mi (ekranDisi=false, birikmiş süre yok).
import { edgeAc, haritaAc, bekle } from './_bold.mjs';
const e = await edgeAc({ en: 1280, boy: 720 });
const { s } = await haritaAc(e.ctx, process.argv[2] ?? '14th_oldmoradon', { en: 1280, boy: 720 });
await bekle(3000);
const r = await s.evaluate(async () => {
  const ke = window.ke; const kam = ke.kamera.kamera; const F = new (kam.frustumCulled === undefined ? Object : Object)(); // yer tutucu
  const asil = ke.cizici.render.bind(ke.cizici); let kare = 0, ihlal = 0, gorulen = 0, ekranDisiSay = 0; const ornek = [];
  const V = kam.position.constructor; const M = kam.matrixWorld.constructor;
  ke.cizici.render = (sahne, kamera) => {
    kare++; kamera.updateMatrixWorld(); const pm = new M().multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse);
    for (const c of [...ke.canavarlar, ...ke.npcler]) {
      if (!c.model || !c.grup.visible) continue;
      const p = new V(c.grup.position.x, c.grup.position.y + c.boy / 2, c.grup.position.z).applyMatrix4(pm);
      if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1) { gorulen++; if (c.model.ekranDisi || c.model.birikenDt > 0 || !c.grup.matrixWorldAutoUpdate) { ihlal++; if (ornek.length < 5) ornek.push(c.tur?.ad ?? c.ad); } }
      else if (c.model.ekranDisi) ekranDisiSay++;
    }
    return asil(sahne, kamera);
  };
  const t0 = performance.now();
  await new Promise((res) => { const g = () => { const t = performance.now() - t0; ke.kamera.aci = Math.PI * 0.75 + t / 500; if (t < 6000) requestAnimationFrame(g); else res(); }; requestAnimationFrame(g); });
  ke.cizici.render = asil;
  return { kare, gorulenToplam: gorulen, ihlal, ornek, ekranDisiOrtalama: +(ekranDisiSay / kare).toFixed(1), toplamKarakter: ke.canavarlar.length + ke.npcler.length };
});
console.log(JSON.stringify(r));
await s.screenshot({ path: process.argv[3] ?? 'bold-ekrandisi.png' });
await e.kapat();
