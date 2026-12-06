// Canavar doğuşu/ışınlanması: konum anında yazılıyor; YÜKSEKLİK de eski yerden yumuşamadan yeni yerde doğru olmalı ("yerden çıkıyor / yukarıdan düşüyor" hatası).
// Sunucuya bağlanmaz (çevrimdışı mod, yalnız GET). Çalıştır: node scripts/dogusTesti.mjs   (dev sunucusu 5173 açık olmalı)
import { chromium } from 'playwright-core';
const t = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] });
const s = await t.newPage({ viewport: { width: 1000, height: 700 } });
const hatalar = []; s.on('pageerror', (e) => hatalar.push(e.message));
await s.goto('http://localhost:5173/?giris=0'); await s.waitForFunction(() => window.ke?.canavarlar?.some((c) => !c.olu && c.model), null, { timeout: 120000 }); await s.waitForTimeout(2000);
const r = await s.evaluate(async () => {
  const ke = window.ke, arazi = ke.arazi, bekle = (ms) => new Promise((x) => setTimeout(x, ms));
  const { SunucuDunyasi } = await import('/src/oyun/sunucuDunyasi.ts');
  const c = ke.canavarlar.find((k) => !k.olu && k.model); c.agKimlik = 990001; c.grup.visible = true; // sunucu canavarı gibi davranır (yapay zekâ yok)
  const d = new SunucuDunyasi(ke.sahne, ke.canavarlar, ke.digerOyuncular, ke.hud, 1); d.canavarlar.set(c.agKimlik, c);
  // aralarında en çok yükseklik farkı olan iki nokta (en az 20 m ayrık: hareket() ışınlaması da denensin)
  let alcak = null, yuksek = null;
  for (let x = 20; x < arazi.genislik - 20; x += 6) for (let z = 20; z < arazi.genislik - 20; z += 6) {
    if (Math.hypot(x - c.konum.x, z - c.konum.y) > 120) continue;
    const h = arazi.yukseklikAl(x, z);
    if (!alcak || h < alcak.h) alcak = { x, z, h }; if (!yuksek || h > yuksek.h) yuksek = { x, z, h };
  }
  const olc = async (ad, aksiyon, A, B) => {
    c.isinla(A.x, A.z, arazi); c.agHedef = null; c.can = c.enCok; c.durum = 'gez'; await bekle(700); // A'da oturdu
    aksiyon(B);
    // tek eşzamanlı adımda bir kare (dt = 16 ms): oyun döngüsü araya giremez
    c.model.ekranDisi = false; c.sonYerlestirme = performance.now() - 16; c.sahneyeYerlestir(arazi);
    const ilk = c.grup.position.y; await bekle(900);
    return { ad, ilk: +ilk.toFixed(2), son: +c.grup.position.y.toFixed(2), sapma: +Math.abs(ilk - c.grup.position.y).toFixed(2), x: +c.grup.position.x.toFixed(1) };
  };
  const npc = (B) => ({ tur: 1, id: c.agKimlik, protoNo: c.tur.sid, x: B.x, z: B.z, y: 0, yon: 0 });
  const sonuc = [];
  for (const [A, B] of [[alcak, yuksek], [yuksek, alcak]]) {
    const yon = `${A.h.toFixed(1)}→${B.h.toFixed(1)} m, ${Math.hypot(A.x - B.x, A.z - B.z).toFixed(0)} m ara`;
    sonuc.push(await olc(`doğuş (ölü→agCanlan) ${yon}`, (b) => { c.agOlum(); d.ekle(npc(b)); }, A, B));
    sonuc.push(await olc(`canlıyken konum bildirimi (ekle) ${yon}`, (b) => d.ekle(npc(b)), A, B));
    sonuc.push(await olc(`uzak hareket (ışınlama) ${yon}`, (b) => d.hareket(c.agKimlik, b.x, b.z, 3), A, B));
  }
  // bölge listesi: bizde ölü ama sunucu listesinde olan canavarın ayrıntısı istenir (kaçırılan doğuş); canlı ve bilinen olanınki istenmez
  const istenen = []; d.kancalar.gonder = (_op, govde) => istenen.push(govde);
  c.agOlum(); d.npcBolgesi([c.agKimlik]); const oluIstendi = istenen.length;
  c.agCanlan(c.konum.x, c.konum.y); d.npcBolgesi([c.agKimlik]);
  sonuc.push({ ad: 'bölge listesi: ölü canavarın ayrıntısı istenir, canlınınki istenmez', sapma: istenen.length === 1 && oluIstendi === 1 ? 0 : 99, istenen: istenen.length });
  return sonuc;
});
let kotu = 0; for (const o of r) { console.log(o.sapma <= 0.1 ? 'TAMAM' : 'HATA ', JSON.stringify(o)); if (o.sapma > 0.1) kotu++; }
console.log(kotu ? `${kotu} senaryoda yükseklik eski yerden yumuşuyor` : 'Hepsi doğru: canavar yeni yerde anında doğru yükseklikte', hatalar.length ? hatalar : '');
await t.close(); process.exit(kotu ? 1 : 0);
