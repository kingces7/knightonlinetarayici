// Skill Editor önizlemesinin arka planı: oyunun kendi haritasından iki şehir merkezi fotoğrafı (bir kez üretilir, git'e girmez).
// Bir kez çalıştırılır (harita değişirse yeniden), geliştirme sunucusu açıkken: cd client && node scripts/onizlemeArkaPlani.mjs   (başka port: KE_ADRES)
import fs from 'node:fs';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5173';
const klasor = new URL('../../donusturulmus/web/onizleme/', import.meta.url);
// ulus → harita, şehir noktası (oyun/haritalar.ts `sehir`), bakış yönü (radyan)
const SEHIR = { 1: ['karus2004', 433, 1629, Math.PI / 4], 2: ['elmo2004', 1600, 412, (5 * Math.PI) / 4] };

fs.mkdirSync(klasor, { recursive: true });
const edge = await edgeAc({ en: 1024, boy: 768 });
try {
  for (const [ulus, [harita, x, z, yon]] of Object.entries(SEHIR)) {
    const sayfa = await edge.ctx.newPage(); await sayfa.setViewportSize({ width: 1024, height: 768 });
    await sayfa.goto(`${ADRES}/?giris=0&sessiz&saat=12&harita=${harita}`);
    await sayfa.waitForFunction(() => window.ke?.arayuz?.() && !document.getElementById('yukleniyor'), null, { timeout: 240000 });
    await sayfa.evaluate(([x, z]) => window.ke.oyuncu.isinla(x, z, window.ke.arazi), [x, z]);
    await bekle(5000); // çevredeki dokular yüklensin
    const veri = await sayfa.evaluate(([x, z, yon]) => {
      const ke = window.ke, kamera = ke.kamera.kamera.clone(), y = ke.arazi.yukseklikAl(x, z);
      for (const a of [ke.oyuncu, ...ke.canavarlar, ...ke.npcler, ...ke.digerOyuncular]) a.grup.visible = false;
      // görüş açısı (30°) ve eğim (0,12) client/src/skill/onizleme.ts kamerasıyla AYNI olmalı; yoksa karakterler zemine oturmaz
      const uzak = 6.5, bakY = y + 1;
      kamera.fov = 30; kamera.aspect = 4 / 3; kamera.updateProjectionMatrix();
      kamera.position.set(x + Math.sin(yon) * uzak, bakY + uzak * 0.12, -z + Math.cos(yon) * uzak); // sahne z'si = −z
      kamera.lookAt(x, bakY, -z); kamera.updateMatrixWorld();
      ke.cizici.render(ke.sahne, kamera);
      return ke.cizici.domElement.toDataURL('image/jpeg', 0.85); // aynı görev içinde: tuval henüz silinmedi
    }, [x, z, yon]);
    const resim = Buffer.from(veri.split(',')[1], 'base64');
    if (resim.length < 30_000) throw new Error(`${harita}: fotoğraf boş görünüyor (${resim.length} bayt)`);
    fs.writeFileSync(new URL(`arka-${ulus}.jpg`, klasor), resim);
    console.log(`${harita} → onizleme/arka-${ulus}.jpg (${Math.round(resim.length / 1024)} KB)`);
    await sayfa.close();
  }
} finally {
  await edge.kapat();
}
