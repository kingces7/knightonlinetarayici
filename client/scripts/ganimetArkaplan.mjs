// Ganimet düzenleyicideki canavar önizlemesinin arka planları: her bölge için oyun motorundan, canavarların doğduğu yerden göz hizasında bir kare.
// Çıktı: donusturulmus/web/ganimet/bolge/<bölge>.jpg (git'e girmez).  Bir kez çalıştırılır; harita değişirse yeniden.
//   cd client && npx vite --port 5194 --strictPort    sonra: node scripts/ganimetArkaplan.mjs [bölge...]
import fs from 'node:fs';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';
import { sqlSorgu } from '../../araclar/tarama/sql.ts';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5194';
const WEB = path.resolve(import.meta.dirname, '../../donusturulmus/web');
const HEDEF = path.join(WEB, 'ganimet', 'bolge');
fs.mkdirSync(HEDEF, { recursive: true });
const bolgeler = JSON.parse(fs.readFileSync(path.join(WEB, 'harita', 'bolgeler.json'), 'utf8'));
const harita = (z) => ({ 21: '14th_oldmoradon', 1: 'karus2004', 2: 'elmo2004' })[z] ?? bolgeler[z]?.ad; // oyunla aynı eşleme (oyun/haritalar.ts)

// Her canavarın en çok doğduğu bölgeler (düzenleyicinin arka plan seçtiği kural)
const istenen = process.argv.slice(2).map(Number);
const liste = sqlSorgu(`WITH c AS (SELECT NpcID, ZoneID, ROW_NUMBER() OVER (PARTITION BY NpcID ORDER BY SUM(NumNPC) DESC, ZoneID) s FROM K_NPCPOS1098 WHERE ActType < 100 AND NumNPC > 0 GROUP BY NpcID, ZoneID)
  SELECT DISTINCT ZoneID FROM c WHERE s = 1 AND NpcID IN (SELECT sSid FROM K_MONSTER) ORDER BY ZoneID`).map((r) => Number(r[0])).filter((z) => !istenen.length || istenen.includes(z));

const e = await edgeAc({ en: 440, boy: 440 });
const atlanan = [];
let sayfa = null, acik = '';
try {
  for (const z of liste) {
    const ad = harita(z);
    if (!ad || !fs.existsSync(path.join(WEB, 'harita', ad, 'arazi.json'))) { atlanan.push(`${z} (harita yok)`); continue; }
    const noktalar = sqlSorgu(`SELECT TOP 8 LeftX, TopZ FROM K_NPCPOS1098 WHERE ZoneID = ${z} AND ActType < 100 AND NumNPC > 0 ORDER BY NumNPC DESC, ID`).map((r) => [Number(r[0]), Number(r[1])]);
    try {
      if (acik !== ad) {
        await sayfa?.close();
        sayfa = await e.ctx.newPage(); await sayfa.setViewportSize({ width: 440, height: 440 }); acik = ad;
        await sayfa.goto(`${ADRES}/?harita=${ad}&giris=0&sessiz&saat=13`);
        await sayfa.waitForFunction(() => window.ke?.oyuncu && !document.getElementById('yukleniyor'), null, { timeout: 240000, polling: 200 });
        await bekle(2500);
      }
      let enIyi = null;
      for (const [x, zk] of noktalar) {
        const icinde = await sayfa.evaluate(([x, z]) => x > 4 && z > 4 && x < window.ke.arazi.genislik - 4 && z < window.ke.arazi.genislik - 4, [x, zk]);
        if (!icinde) continue;
        await sayfa.evaluate(([x, z]) => window.ke.oyuncu.konum.set(x, z), [x, zk]);
        await bekle(1500);
        const r = await sayfa.evaluate(([x, z]) => {
          const k = window.ke;
          k.oyuncu.grup.visible = false;
          for (const v of [...k.npcler, ...k.canavarlar]) if (v.grup) v.grup.visible = false;
          const y = Math.max(k.oyuncu.grup.position.y, k.arazi.yukseklikAl(x, z)), c = document.createElement('canvas');
          c.width = c.height = 440; const g = c.getContext('2d', { willReadFrequently: true });
          let iyi = null;
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4, dx = Math.sin(a), dz = Math.cos(a), goz = y + 2.4;
            // önü açık mı: göz hizasında 30 m'ye kadar (ve iki yana 20°) çarpışma
            let acikOran = 1;
            for (const da of [-0.35, 0, 0.35]) acikOran = Math.min(acikOran, k.arazi.carpisma?.dogruKesisimi(x, goz, z, x + Math.sin(a + da) * 30, goz, z + Math.cos(a + da) * 30) ?? 1);
            const cam = k.kamera.kamera.clone(); cam.aspect = 1; cam.fov = 55; cam.updateProjectionMatrix();
            cam.position.set(x, goz, -z); cam.lookAt(x + dx * 20, goz - 2.5, -(z + dz * 20)); cam.updateMatrixWorld();
            k.cizici.render(k.sahne, cam);
            g.drawImage(k.cizici.domElement, 0, 0, 440, 440);
            const d = g.getImageData(0, 0, 440, 440).data; let t = 0, t2 = 0, n = 0, siyah = 0;
            for (let p = 0; p < d.length; p += 64) { const l = (d[p] + d[p + 1] + d[p + 2]) / 3; t += l; t2 += l * l; n++; if (l < 10) siyah++; }
            const sapma = Math.sqrt(Math.max(0, t2 / n - (t / n) ** 2)), ort = t / n;
            const puan = acikOran * 1.5 + Math.min(sapma, 60) / 60 - (ort < 35 ? 1 : 0) - (siyah / n) * 6; // siyah boşluk = kamera zeminin/duvarın dışında
            if (!iyi || puan > iyi.puan) iyi = { puan, acikOran, resim: c.toDataURL('image/jpeg', 0.85) };
          }
          return iyi;
        }, [x, zk]);
        if (r && (!enIyi || r.puan > enIyi.puan)) enIyi = r;
      }
      if (!enIyi) { atlanan.push(`${z} (doğuş noktası harita dışında)`); continue; }
      fs.writeFileSync(path.join(HEDEF, `${z}.jpg`), Buffer.from(enIyi.resim.split(',')[1], 'base64'));
      console.log(`bölge ${z} ${ad}: yazıldı (açıklık ${enIyi.acikOran.toFixed(2)})`);
    } catch (h) { atlanan.push(`${z} (${h.message.slice(0, 80)})`); acik = ''; }
  }
  // toplu bakış resmi
  const dosyalar = fs.readdirSync(HEDEF).filter((f) => f.endsWith('.jpg')).sort((a, b) => parseInt(a) - parseInt(b));
  const s = await e.ctx.newPage();
  const url = await s.evaluate(async (l) => {
    const c = document.createElement('canvas'), kolon = 6, k = 220; c.width = kolon * k; c.height = Math.ceil(l.length / kolon) * k; const g = c.getContext('2d');
    for (const [i, [ad, veri]] of l.entries()) { const im = new Image(); await new Promise((r) => { im.onload = r; im.src = veri; }); g.drawImage(im, (i % kolon) * k, Math.floor(i / kolon) * k, k, k); g.fillStyle = '#000b'; g.fillRect((i % kolon) * k, Math.floor(i / kolon) * k, 92, 22); g.fillStyle = '#fff'; g.font = '15px sans-serif'; g.fillText(`bölge ${ad}`, (i % kolon) * k + 5, Math.floor(i / kolon) * k + 16); }
    return c.toDataURL('image/jpeg', 0.85);
  }, dosyalar.map((f) => [f.replace('.jpg', ''), 'data:image/jpeg;base64,' + fs.readFileSync(path.join(HEDEF, f)).toString('base64')]));
  const rapor = path.resolve(WEB, '../rapor/ganimet-arkaplan'); fs.mkdirSync(rapor, { recursive: true });
  fs.writeFileSync(path.join(rapor, 'liste.jpg'), Buffer.from(url.split(',')[1], 'base64'));
  console.log(`${dosyalar.length} arka plan; atlanan: ${atlanan.join(', ') || 'yok'}`);
} finally { await e.kapat(); }
