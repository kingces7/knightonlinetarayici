// bold — düzenleyici NPC/canavar bölgesi sınır ve "eski" uyuşmazlık denetimi (gerçek dosyaya YAZMAZ: kaydet() çağrılmaz). KE_PORT=5192 node scripts/boldDuzenleyiciSinir.mjs
import { edgeAc, bekle } from './_bold.mjs';
const PORT = process.env.KE_PORT ?? '5173';
const { ctx, kapat } = await edgeAc({ port: 9563 });
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1400, height: 850 });
  const uyari = []; s.on('console', (m) => { if (m.type() === 'warning') uyari.push(m.text().slice(0, 140)); });
  await s.goto(`http://localhost:${PORT}/duzenleyici.html`); await s.waitForFunction(() => window.duzenleyici, null, { timeout: 180000 }); await bekle(2000);
  const r = await s.evaluate(async () => {
    const d = window.duzenleyici, { duzenlemeDenetle } = await import('/src/duzenleyici/duzenlemeDenetle.ts');
    const tur = d.npcTurleri()[0], ct = d.canavarTurleri()[0];
    const bas = { npc: d.npcler().length, bolge: d.canavarlar().length, tur: !!tur, canTur: !!ct };
    const sonuc = { ...bas };
    // NPC koy, sonra haritanın DIŞINA taşı
    d.npcKoy(tur.sid); const a = d.secili;
    d.uygula({ konum: [-500, 0, -500] });
    const k1 = d.yerlesim.kayitlar();
    sonuc.npcHaritaDisi = { secili: d.secili?.konum, kayit: k1.npc.at(-1), hata: d.sonHata };
    d.uygula({ konum: [99999, 0, 5] }); sonuc.npcCokUzak = { hata: d.sonHata, konum: d.secili?.konum };
    // endpoint'in kabul edeceği mi? (aynı denetim)
    const dz = (npc, canavar = []) => { try { duzenlemeDenetle({ surum: 1, harita: '14th_oldmoradon', nesneler: { degisti: [], silindi: [], eklendi: [] }, npc, canavar }, '14th_oldmoradon'); return 'KABUL'; } catch (e) { return 'red: ' + e.message; } };
    sonuc.denetle = {
      npcNegatif: dz([{ islem: 'ekle', sid: 100, x: -500, z: -500, yon: 0 }]),
      npcSidYok: dz([{ islem: 'ekle', sid: 999999, x: 10, z: 10, yon: 0 }]),
      npcYon360: dz([{ islem: 'ekle', sid: 100, x: 10, z: 10, yon: 360 }]),
      bolgeAdet1000: dz([], [{ islem: 'ekle', sid: 1, x: 10, z: 10, alan: 1000, adet: 1000, dogus: 0 }]),
      bolgeDogus0: dz([], [{ islem: 'ekle', sid: 1, x: 10, z: 10, alan: 5, adet: 1, dogus: 0 }]),
      bolgeAlan0: dz([], [{ islem: 'ekle', sid: 1, x: 10, z: 10, alan: 0, adet: 1, dogus: 5 }]),
      tasiEskisiz: dz([{ islem: 'tasi', kayit: 3, sid: 1, x: 1, z: 1, yon: 0 }]),
      tasiEskiBaska: dz([{ islem: 'tasi', kayit: 3, eski: { sid: 1, x: 1, z: 1, yon: 0 }, sid: 2, x: 1, z: 1, yon: 0 }]),
      kayitNegatif: dz([{ islem: 'sil', kayit: -1, eski: { sid: 1, x: 1, z: 1, yon: 0 }, sid: 1, x: 1, z: 1, yon: 0 }]),
    };
    // eski uyuşmazlığı: gerçek bir NPC kaydıyla, yanlış eski değerli 'tasi' → dosyadanUygula atlamalı
    const o = d.yerlesim.npcler.find((x) => x.kayit !== undefined);
    if (o) {
      const e = o.eski, once = { x: o.x, z: o.z };
      const u1 = d.yerlesim.dosyadanUygula([{ islem: 'tasi', kayit: o.kayit, eski: { ...e, x: e.x + 1 }, sid: e.sid, x: 5, z: 5, yon: 0 }], []);
      const u2 = d.yerlesim.dosyadanUygula([{ islem: 'tasi', kayit: 999999, eski: e, sid: e.sid, x: 5, z: 5, yon: 0 }], []);
      sonuc.eski = { yanlisEski: u1.length ? 'atlandı + uyarı' : 'UYGULANDI', olmayanKayit: u2.length ? 'atlandı + uyarı' : 'UYGULANDI', konumDegismedi: o.x === once.x && o.z === once.z };
    }
    return sonuc;
  });
  console.log(JSON.stringify(r, null, 1)); console.log('konsol uyarıları:', uyari);
} catch (e) { console.error('HATA:', e.message); }
await kapat(); process.exit(0);
