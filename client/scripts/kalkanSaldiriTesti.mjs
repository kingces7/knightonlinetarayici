// bugger — devnotes 26/27 doğrulaması (yerel mod, sunucusuz, headless Edge + ?sessiz). Oyuncunun yanına uygulamanın kendi Canavar sınıfıyla bir hedef koyar
// (yerel modda haritalarda canavar yok), temel saldırı açar ve HER KAREDE oynayan klibi kaydeder:
//  A) Vuruş klibi kesiliyor mu? (yalnız kılıç / kılıç+kalkan / yalnız kalkan): bir saldırı klibi yerine başka klip geldiğinde önceki klibin yüzde kaçında olduğu.
//  B) Menzil sınırında ileri-geri giden hedef: koş↔durma geçiş sayısı (titreme).
//  C) R: vuruş sürerken R → süren vuruş hemen kesilir (bekle); skill animasyonu sürerken R → kesilir, saldırı yeniden başlar.
// Kullanım (Vite 5173 açıkken):  node scripts/kalkanSaldiriTesti.mjs [port=9463]
import { edgeAc, haritaAc, bekle } from './_bold.mjs';

const port = Number(process.argv[2] ?? 9463);
const { ctx, kapat } = await edgeAc({ en: 1000, boy: 700, port });
const hatalar = [];
let basarisiz = 0;
const denetle = (kosul, mesaj) => { console.log(`  ${kosul ? 'TAMAM' : 'HATA '} ${mesaj}`); if (!kosul) basarisiz++; };
try {
  const { s } = await haritaAc(ctx, 'karus2004', { en: 1000, boy: 700 });
  s.on('pageerror', (e) => hatalar.push(e.message));
  await bekle(3000);
  await s.evaluate(async () => {
    const ke = window.ke, o = ke.oyuncu;
    const tum = await (await fetch('/esya/tum.json')).json();
    window.__esya = (no) => (no ? tum.find((e) => e.no === no) ?? null : null);
    const { Canavar } = await import('/src/oyun/varliklar.ts'); const { canavarTuruSid, kurallar } = await import('/src/oyun/veri.ts');
    const tur = canavarTuruSid(kurallar.canavar.find((m) => m.seviye <= 5 && m.model)?.sid ?? 0);
    const c = new Canavar(tur, o.konum.x + 1.5, o.konum.y); await c.modelYukle(); ke.sahne.add(c.grup); ke.canavarlar.push(c);
    c.hasarAl = () => 0; c.guncelle = () => {}; // ölmesin, kendi yapay zekâsıyla gezinmesin (konumunu test belirler)
    window.__hedef = c;
    /** `sure` ms boyunca her karede klip kaydı; `hareket(t)` verilirse hedefin konumunu her karede ayarlar. */
    window.__kaydet = (sure, hareket) => new Promise((r) => {
      const m = o.model, kayit = []; let son = '', oncekiZaman = 0, t0 = performance.now();
      const g = () => {
        const t = performance.now() - t0;
        if (hareket) hareket(t);
        const a = m.aktif, klip = a?.getClip()?.name ?? '-', oran = a ? Math.round((a.time / a.getClip().duration) * 100) : null;
        if (m.aktifAd !== son) { kayit.push({ ms: Math.round(t), ad: m.aktifAd, klip, oncekiOran: kayit.length ? kayit[kayit.length - 1].sonOran : null }); son = m.aktifAd; }
        else if (kayit.length && (klip !== kayit[kayit.length - 1].klip || (a && a.time < oncekiZaman - 0.05))) kayit.push({ ms: Math.round(t), ad: m.aktifAd, klip, oncekiOran: kayit[kayit.length - 1].sonOran }); // aynı klip baştan başladıysa da yeni vuruş
        if (kayit.length) kayit[kayit.length - 1].sonOran = oran;
        oncekiZaman = a ? a.time : 0;
        if (t < sure) requestAnimationFrame(g); else r(kayit);
      };
      requestAnimationFrame(g);
    });
  });

  // ---------------- A) vuruş klibi kesilmesi, üç el düzeni
  const DUZENLER = { kilic: { sag: 120010000, sol: 0 }, kilicKalkan: { sag: 120010000, sol: 112501000 }, kalkan: { sag: 0, sol: 112501000 } };
  for (const [ad, d] of Object.entries(DUZENLER)) {
    const r = await s.evaluate(async (d) => {
      const o = window.ke.oyuncu, c = window.__hedef;
      o.saldiriyor = false; o.hedef = null; o.ekipman[6] = window.__esya(d.sag); o.ekipman[8] = window.__esya(d.sol);
      await new Promise((x) => setTimeout(x, 600));
      c.konum.set(o.konum.x + 1.5, o.konum.y); o.hedef = c; o.saldiriyor = true;
      const kayit = await window.__kaydet(7000);
      o.saldiriyor = false; o.hedef = null;
      return { silahTipi: o.model.silahTipi, kayit };
    }, d);
    console.log(`\n== A/${ad} (sağ ${d.sag}, sol ${d.sol}) silahTipi ${r.silahTipi}`);
    for (const k of r.kayit) console.log(`  ${String(k.ms).padStart(5)} ms  ${k.ad.padEnd(8)} ${k.klip.padEnd(22)} önceki klip %${k.oncekiOran ?? '-'}'de bitti`);
    const kesilen = r.kayit.filter((k, i) => i > 0 && r.kayit[i - 1].ad.startsWith('saldir') && (k.oncekiOran ?? 100) < 95);
    const bekleGecisi = r.kayit.filter((k, i) => i > 1 && k.ad === 'bekle').length;
    const vurus = r.kayit.filter((k) => k.ad.startsWith('saldir')).length;
    denetle(kesilen.length === 0, `vuruş klibi yarıda kesilmedi (kesilen ${kesilen.length})`);
    denetle(bekleGecisi === 0, `sürekli saldırıda arada 'bekle'ye dönülmedi (${bekleGecisi})`);
    denetle(vurus >= 4, `7 sn'de en az 4 vuruş klibi oynadı (${vurus})`);
  }

  // ---------------- B) menzil sınırında ileri-geri giden hedef (kılıç+kalkan)
  const b = await s.evaluate(async () => {
    const o = window.ke.oyuncu, c = window.__hedef;
    o.ekipman[6] = window.__esya(120010000); o.ekipman[8] = window.__esya(112501000);
    o.saldiriyor = false; o.hedef = null; await new Promise((x) => setTimeout(x, 400));
    c.konum.set(o.konum.x + 5, o.konum.y); o.hedef = c; o.saldiriyor = true;
    // hedef menzil (5 m) çevresinde 0,4 m genlikle, 1,2 sn periyotla oyuncuya yaklaşıp uzaklaşır (hareket eden canavar)
    const kayit = await window.__kaydet(6000, (t) => { const yon = c.konum.clone().sub(o.konum).normalize(); const r = 5 + 0.4 * Math.sin((t / 1200) * Math.PI * 2); c.konum.copy(o.konum.clone().add(yon.multiplyScalar(r))); });
    o.saldiriyor = false; o.hedef = null;
    return kayit;
  });
  const titreme = b.filter((k, i) => i > 0 && ((k.ad === 'kos') !== (b[i - 1].ad === 'kos'))).length;
  console.log(`\n== B/menzil sınırı: ${b.length} klip değişimi, koş↔diğer geçiş ${titreme}`);
  console.log('  ' + b.slice(0, 14).map((k) => `${k.ms}:${k.ad}`).join(' '));
  denetle(titreme <= 6, `6 sn'de koş↔durma geçişi az (${titreme})`);

  // ---------------- C) R: süren vuruşu / skill animasyonunu kesme
  const c = await s.evaluate(async () => {
    const o = window.ke.oyuncu, h = window.__hedef, m = o.model, kare = () => new Promise((x) => requestAnimationFrame(x));
    const R = () => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', bubbles: true }));
    o.ekipman[6] = window.__esya(120010000); o.ekipman[8] = window.__esya(112501000);
    o.saldiriyor = false; o.hedef = null; await new Promise((x) => setTimeout(x, 400));
    h.konum.set(o.konum.x + 1.5, o.konum.y); o.hedef = h; o.saldiriyor = true;
    for (let i = 0; i < 300 && !(m.aktifAd.startsWith('saldir') && m.aktif.time > 0.25); i++) await kare();
    const once = { ad: m.aktifAd, zaman: Math.round(m.aktif.time * 100) / 100 };
    R(); // kapat → süren vuruş hemen kesilmeli
    const sonra = { ad: m.aktifAd, saldiriyor: o.saldiriyor };
    let vurusVar = false; const t1 = performance.now();
    while (performance.now() - t1 < 1000) { await kare(); if (m.aktifAd.startsWith('saldir')) vurusVar = true; }
    // skill animasyonu (kilitli) sürerken R (aç): kilit kalkmalı, skill klibi kesilmeli, temel saldırı başlamalı
    o.animKilidi = 1.5; m.beceriOynat(128); const skillKlip = m.aktifAd;
    await kare();
    R();
    const skillSonra = { ad: m.aktifAd, kilit: o.animKilidi, saldiriyor: o.saldiriyor };
    let yeniVurus = -1; const t2 = performance.now();
    while (performance.now() - t2 < 2500) { await kare(); if (m.aktifAd.startsWith('saldir')) { yeniVurus = Math.round(performance.now() - t2); break; } }
    o.saldiriyor = false; o.hedef = null;
    return { once, sonra, vurusVar, skillKlip, skillSonra, yeniVurus };
  });
  console.log(`\n== C/R: ${JSON.stringify(c)}`);
  denetle(c.once.ad.startsWith('saldir') && c.sonra.ad === 'bekle' && !c.sonra.saldiriyor, `vuruş ortasında (t=${c.once.zaman} sn) R → anında bekle, saldırı kapalı`);
  denetle(!c.vurusVar, 'R kapalıyken yeni vuruş başlamadı');
  denetle(c.skillKlip.startsWith('128_') && c.skillSonra.ad === 'bekle' && c.skillSonra.kilit === 0 && c.skillSonra.saldiriyor, `skill animasyonu (${c.skillKlip}) sürerken R → kesildi, kilit 0, saldırı açık`);
  denetle(c.yeniVurus >= 0 && c.yeniVurus < 1500, `R'den sonra temel saldırı yeniden başladı (${c.yeniVurus} ms)`);
} finally {
  console.log(`\nsayfa hataları: ${JSON.stringify(hatalar)}`);
  console.log(basarisiz ? `SONUÇ: ${basarisiz} denetim BAŞARISIZ` : 'SONUÇ: bütün denetimler geçti');
  await kapat();
}
