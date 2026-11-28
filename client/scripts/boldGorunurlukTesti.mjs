// bold — doğrulama: ekran dışı karakterleri gizleme (kok.visible) görünür hiçbir karakteri gizlemiyor mu? Kamera 8 sn hızla dönerken çizimden hemen önce
// görüş alanındaki (merkezi ekranda) her canavar/NPC/oyuncunun modeli görünür ve güncel olmalı. Sunucu modu (varuna), kalabalık nokta.
// Kullanım: KO_HESAP=varuna KO_SIFRE=... node scripts/boldGorunurlukTesti.mjs [x z]
import { edgeAc, haritaAc, sunucuyaBaglan, bekle } from './_bold.mjs';
const [x = 300, z = 220] = process.argv.slice(2).map(Number);
const e = await edgeAc({ en: 1280, boy: 720, port: 9475 });
const { s } = await haritaAc(e.ctx, '14th_oldmoradon', { en: 1280, boy: 720 }); await s.bringToFront();
await sunucuyaBaglan(s, { karakter: 'varuna' }); await bekle(2000); await s.evaluate(([x, z]) => window.ke.sunucuIsinla(x, z), [x, z]); await bekle(6000);
const r = await s.evaluate(async () => {
  const ke = window.ke; const kam = ke.kamera.kamera; const asil = ke.cizici.render.bind(ke.cizici);
  let kare = 0, gorulen = 0, ihlal = 0, gizli = 0; const ornek = [];
  ke.cizici.render = (sahne, kamera) => {
    kare++; kamera.updateMatrixWorld(); const pm = new kam.matrixWorld.constructor().multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse);
    for (const c of [...ke.canavarlar, ...ke.npcler, ...ke.digerOyuncular]) {
      if (!c.model || !c.grup.visible) continue;
      const p = new kam.position.constructor(c.grup.position.x, c.grup.position.y + c.boy / 2, c.grup.position.z).applyMatrix4(pm);
      if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1) { gorulen++; if (!c.model.kok.visible || c.model.ekranDisi || c.model.birikenDt > 0) { ihlal++; if (ornek.length < 5) ornek.push(c.ad ?? c.tur?.ad ?? '?'); } }
      else if (!c.model.kok.visible) gizli++;
    }
    return asil(sahne, kamera);
  };
  const t0 = performance.now();
  await new Promise((res) => { const g = () => { const t = performance.now() - t0; ke.kamera.aci = Math.PI * 0.75 + t / 450; if (t < 8000) requestAnimationFrame(g); else res(); }; requestAnimationFrame(g); });
  ke.cizici.render = asil;
  return { kare, gorunenKarakterKare: gorulen, gizlenmisAmaGorunur: ihlal, ornek, ekranDisiGizliOrt: +(gizli / kare).toFixed(1), toplam: ke.canavarlar.length + ke.npcler.length + ke.digerOyuncular.length };
});
console.log(JSON.stringify(r));
await s.screenshot({ path: process.env.BOLD_GORSEL ? `${process.env.BOLD_GORSEL}-gorunurluk.png` : 'bold-gorunurluk.png' });
await s.evaluate(() => window.ke.sunucudanAyril?.()).catch(() => {});
await e.kapat();
