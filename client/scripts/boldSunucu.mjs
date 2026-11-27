// bold — sunucu bağlantılı performans senaryoları (varuna hesabı / KoBoldA test karakteri). Kullanım:
//   KO_HESAP=varuna KO_SIFRE=<şifre> node scripts/boldSunucu.mjs [--json dosya] [senaryo ...]
// Senaryolar: sehir (60 sn koşu), savas (canavar kesme + skill), pencere (envanter/mağaza/GM Market/harita açılışı).
// Yalnız test hesabı; bitince araclar/performans/test-karakter-sil.sql ile karakter silinir. Ölçümler `?sessiz`, headless=new, GPU açık.
import fs from 'node:fs';
import { edgeAc, haritaAc, sunucuyaBaglan, olcEnjekte, bekle } from './_bold.mjs';

const arg = process.argv.slice(2); const ji = arg.indexOf('--json'); const JSON_DOSYA = ji >= 0 ? arg.splice(ji, 2)[1] : null;
const SENARYO = arg.length ? arg : ['sehir', 'savas', 'pencere'];
const sonuc = {};
const yaz = (ad, v) => { sonuc[ad] = v; console.log(ad.padEnd(26), JSON.stringify(v)); };

const e = await edgeAc();
const { s, yuklemeSn } = await haritaAc(e.ctx, '14th_oldmoradon');
const hatalar = []; s.on('pageerror', (x) => hatalar.push(x.message.slice(0, 160)));
const t0 = Date.now(); const bilgi = await sunucuyaBaglan(s); yaz('baglanti', { harita_yuklemeSn: +yuklemeSn.toFixed(1), girisSn: +((Date.now() - t0) / 1000).toFixed(1), canavar: bilgi.durum.canavar });
await bekle(4000);
const olc = (sure, kod) => s.evaluate(olcEnjekte, [sure, kod]);

if (SENARYO.includes('sehir')) {
  yaz('sehir_bosta_8sn', await olc(8));
  yaz('sehir_kosu_60sn', await olc(60, `(() => { const o = ke.oyuncu; const bas = { x: 340, y: 380 }; let aci = 0, son = -9999; return (t) => { if (t - son > 1800) { son = t; aci += 1.1; o.yuruHedef = new o.konum.constructor(bas.x + Math.cos(aci) * 40, bas.y + Math.sin(aci) * 40); } }; })()`));
  await s.evaluate(() => { window.ke.oyuncu.yuruHedef = null; });
}

if (SENARYO.includes('savas')) {
  // Karakter önceki çalıştırmadan şehir merkezinde kalmış olabilir (canavar yok): canavar bölgesine ışınla ve canavarların gelmesini bekle
  await s.evaluate(() => window.ke.sunucuIsinla(222, 268)); for (let i = 0; i < 20 && !(await s.evaluate(() => window.ke.canavarlar.some((c) => c.agModu && !c.olu))); i++) await bekle(500);
  yaz('savas_canavar_sayisi', await s.evaluate(() => window.ke.canavarlar.filter((c) => c.agModu && !c.olu).length));
  await s.evaluate(() => { const c = window.ke.canavarlar.filter((c) => c.agModu && !c.olu).sort((a, b) => a.tur.seviye - b.tur.seviye)[0]; if (c) window.ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); });
  await bekle(2500);
  yaz('savas_basit_30sn', await olc(30, `(() => { let son = -9999; return (t) => { const o = ke.oyuncu; if (o.olu) { ke.hud.yenidenDog?.(); return; } if (!o.hedef || o.hedef.olu) { const c = ke.canavarlar.filter((c) => c.agModu && !c.olu).sort((a, b) => a.konum.distanceTo(o.konum) - b.konum.distanceTo(o.konum))[0]; if (c) { o.hedef = c; if (c.konum.distanceTo(o.konum) > 3) ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); } } o.saldiriyor = !!o.hedef; }; })()`));
  yaz('savas_skill_30sn', await olc(30, `(() => { let son = -9999; return (t) => { const o = ke.oyuncu; if (o.olu) { ke.hud.yenidenDog?.(); return; } if (!o.hedef || o.hedef.olu) { const c = ke.canavarlar.filter((c) => c.agModu && !c.olu).sort((a, b) => a.konum.distanceTo(o.konum) - b.konum.distanceTo(o.konum))[0]; if (c) { o.hedef = c; if (c.konum.distanceTo(o.konum) > 3) ke.sunucuIsinla(c.konum.x + 1.6, c.konum.y); } } o.saldiriyor = !!o.hedef; if (t - son > 2000) { son = t; o.mana = o.enCokMana; ke.beceriKullan(205001); } }; })()`));
  yaz('savas_sonrasi', await s.evaluate(() => ({ olu: !!window.ke.oyuncu.olu, seviye: window.ke.oyuncu.seviye, efekt: window.ke.efektSayisi() })));
  await s.screenshot({ path: process.env.BOLD_GORSEL ? `${process.env.BOLD_GORSEL}-savas.png` : 'bold-savas.png' });
}

if (SENARYO.includes('pencere')) {
  await s.evaluate(() => { window.ke.sunucuIsinla(340, 380); }); await bekle(3000);
  // Bir pencereyi açıp kapatma süresi (tetik → pencere görünür → ilk çizilen kare) ve açıkken 5 sn kare süresi.
  const pencereOlc = async (ad, ac, kapat, gorunur) => {
    const o = await s.evaluate(async ([ac, kapat, gorunur]) => {
      const ke = window.ke; const t0 = performance.now(); eval(ac)(ke); let gor = null;
      await new Promise((res) => { const g = () => { if (gor === null && eval(gorunur)(ke)) gor = performance.now() - t0; if (gor !== null) { requestAnimationFrame(() => requestAnimationFrame(() => res())); } else if (performance.now() - t0 > 15000) res(); else requestAnimationFrame(g); }; g(); });
      return { gorunurMs: gor === null ? null : Math.round(gor), kareSonrasiMs: Math.round(performance.now() - t0) };
    }, [ac, kapat, gorunur]);
    const k = await s.evaluate(olcEnjekte, [5, null]);
    await s.evaluate(([kapat]) => eval(kapat)(window.ke), [kapat]); await bekle(800);
    yaz(`pencere_${ad}`, { ...o, acikFps: k.fps, acikFps1: k.fps1, p99: k.p99, enUzun: k.enUzun, kare33: k.kare33 });
  };
  const gorun = (ad) => `(ke) => { const el = ke.arayuz().pencereler.${ad}?.el; return !!el && el.offsetParent !== null && el.getBoundingClientRect().width > 10; }`;
  for (let i = 0; i < 3; i++) await pencereOlc(`envanter_${i + 1}`, '(ke) => ke.arayuz().ac("envanter", true)', '(ke) => ke.arayuz().ac("envanter", false)', gorun('envanter'));
  // Mağaza: client'ın kendi mağaza verisi (magaza.json) sayfalara çevrilir; pencere doğrudan açılır. GM Market (grup 999000) GM olmayan hesapta NPC'si görünmez: pencere maliyeti doğrudan açılarak ölçülür.
  await s.evaluate(async () => { const m = await (await fetch('/magaza/magaza.json')).json(); for (const e of Object.values(m.esyalar)) e.simge = e.simge ? `/esya/${e.simge}` : ''; window.__sayfalar = (g) => m.gruplar[String(g)].map((sf) => sf.filter(Boolean).map((no) => m.esyalar[String(no)]).filter(Boolean)); window.__gm = m.gruplar['999000']?.flat().filter(Boolean).length ?? 0; });
  yaz('gm_market_simge_sayisi', await s.evaluate(() => window.__gm));
  const magazaGor = '(ke) => !!ke.arayuz().magazaYeni?.acik', magazaKapat = '(ke) => ke.arayuz().magazaYeni?.kapat()';
  const olcuMagaza = [['silahci_1', 'Weapon Merchant'], ['silahci_2', 'Weapon Merchant'], ['zirh_1', 'Armor Merchant'], ['zirh_2', 'Armor Merchant']];
  for (const [etiket, npcAd] of olcuMagaza) await pencereOlc(`magaza_${etiket}`, `(ke) => { const n = ke.npcler.find((n) => n.ad.includes("${npcAd}")); ke.arayuz().magazaAc(n.ad, window.__sayfalar(n.tanim.satis)); }`, magazaKapat, magazaGor);
  for (const et of ['gm_1', 'gm_2']) await pencereOlc(`magaza_${et}`, '(ke) => ke.arayuz().magazaAc("[Item Master] Aurora", window.__sayfalar(999000))', magazaKapat, magazaGor);
  // Harita penceresi
  for (const i of [1, 2]) await pencereOlc(`harita_${i}`, '(ke) => { void ke.arayuz().genel.ac("re_minimap"); }', '(ke) => { void ke.arayuz().genel.kapat?.("re_minimap") ?? ke.arayuz().genel.degistir("re_minimap"); }', '(ke) => ke.arayuz().genel.acik("re_minimap")');
}

await s.screenshot({ path: process.env.BOLD_GORSEL ? `${process.env.BOLD_GORSEL}-son.png` : 'bold-son.png' });
yaz('bilinmeyen_paketler (client işlemiyor)', await s.evaluate(() => { const g = {}; for (const x of (window.__op ?? [])) { const [op, ...b] = x.split(':'); const k = g[op] ??= { adet: 0, ornek: b.join(':') }; k.adet++; } return g; }));
yaz('hatalar', hatalar.slice(0, 5));
if (JSON_DOSYA) fs.writeFileSync(JSON_DOSYA, JSON.stringify({ tarih: new Date().toISOString(), bayraklar: e.bayraklar, sonuc }, null, 1));
await e.kapat();
