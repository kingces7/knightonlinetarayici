// ESKİ ARAÇ (yaşayan botlar için KULLANILMAZ): sunucunun kendi CBot sistemini (+user_bots / +bot_login) gözlemler. Gerçek botlar: boldBotAstama1.mjs (telemetri) ve boldBotFps.mjs (FPS).
// bold — yapay zekâ botları gözlemi (YALNIZ gözlem/ölçüm; kod değiştirmez). varuna (GM) ile girer, GM komutlarıyla bot çağırır:
//   +user_bots <adet ≤25> <dk> <ResType 1 maden 2 balık 3 ayakta 4 oturur> <minSeviye>   (bot çağıranın yanında doğar, yürümez)
//   +bot_login <tip 1 şehir/2 Hemes> <adet> <adım> <süre>                                   (264,302'de doğar, yürür)
// Kullanım: KO_HESAP=varuna KO_SIFRE=... node scripts/boldBot.mjs <faz ...> [--json dosya]
//   fazlar: temel (1/5/10 user bot: görünüm + FPS/bellek), yuruyus (login bot yürüyüşü), canavar (canavarın yanında botlar), olcek (25 ve 50 bot FPS/bellek/GPU)
// Kullanıcı çevrimiçiyse ÇALIŞTIRMA (betik çevrimiçi sayısını kontrol eder). Botlar sunucuda kendi sürelerince kalır (dk parametresi).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { edgeAc, haritaAc, sunucuyaBaglan, olcEnjekte, bekle } from './_bold.mjs';

const arg = process.argv.slice(2); const ji = arg.indexOf('--json'); const JSON_DOSYA = ji >= 0 ? arg.splice(ji, 2)[1] : null;
const FAZLAR = arg.length ? arg : ['temel'];
const sorgu = (q) => execFileSync('sqlcmd', ['-S', 'localhost\\SQLEXPRESS', '-E', '-C', '-d', 'LILITH_MYKO', '-W', '-h', '-1', '-Q', `SET NOCOUNT ON; ${q}`], { encoding: 'utf8' }).trim();
const gercekOyuncu = sorgu("SELECT COUNT(*) FROM CURRENTUSER WHERE strAccountID NOT IN ('varuna','tangaroa')");
if (gercekOyuncu !== '0') { console.log('Başka çevrimiçi hesap var (' + gercekOyuncu + '): bot çağrılmaz.'); process.exit(2); }
const sonuc = {}; const yaz = (a, v) => { sonuc[a] = v; console.log(a.padEnd(28), JSON.stringify(v)); };

const e = await edgeAc({ en: 1280, boy: 720 });
const { s } = await haritaAc(e.ctx, '14th_oldmoradon', { en: 1280, boy: 720 });
const hatalar = []; s.on('pageerror', (x) => hatalar.push(x.message.slice(0, 140)));
const r = await sunucuyaBaglan(s, { karakter: 'varuna' }); await bekle(2500);
yaz('giris', { ad: r.ad, seviye: r.seviye, x: Math.round(r.x), z: Math.round(r.z) });

// ---- sayfa içi yardımcılar: konum örnekleyici + betimleyici
await s.evaluate(() => {
  window.__iz = new Map(); window.__izAcik = true;
  const don = () => { const t = performance.now(); const ke = window.ke; if (window.__izAcik) for (const d of ke.digerOyuncular) { let l = window.__iz.get(d.kimlik); if (!l) { l = { ad: d.ad, k: [] }; window.__iz.set(d.kimlik, l); } l.k.push([t, d.konum.x, d.konum.y, d.grup.position.y, d.model?.aktifAd ?? '', d.can]); if (l.k.length > 4000) l.k.shift(); } requestAnimationFrame(don); };
  requestAnimationFrame(don);
});
const komut = async (metin) => { await s.evaluate(() => document.querySelector('[data-id=edit0] input')?.focus()); await s.keyboard.type(metin); await s.keyboard.press('Enter'); await bekle(1200); };
const sohbetSon = () => s.evaluate(() => [...document.querySelectorAll('.ui-gunluk')].map((k) => k.innerText.trim()).join('\n').split('\n').filter(Boolean).slice(-4));
const betimle = () => s.evaluate(() => {
  const ke = window.ke; const ozet = { sayi: ke.digerOyuncular.length, siniflar: {}, ulus: {}, seviye: [], ornek: [] };
  for (const d of ke.digerOyuncular) {
    const m = d.model; let mesh = 0, skin = 0; m?.kok.traverse((o) => { if (o.isMesh && o.visible) mesh++; if (o.isSkinnedMesh) skin++; });
    const etiket = [...document.querySelectorAll('.etiket')].some((x) => x.textContent.includes(d.ad));
    const k = `${d.ulus}/${d.sinif ?? '?'}`; ozet.siniflar[k] = (ozet.siniflar[k] ?? 0) + 1; ozet.ulus[d.ulus] = (ozet.ulus[d.ulus] ?? 0) + 1; ozet.seviye.push(d.seviye);
    if (ozet.ornek.length < 6) ozet.ornek.push({ ad: d.ad, sv: d.seviye, ulus: d.ulus, modelYuklu: !!m, gorunurMesh: mesh, iskelet: skin, silah: Object.keys(m?.plugler ? Object.fromEntries(m.plugler) : {}), giyim: m ? [...(m.giyimNesneleri?.keys?.() ?? [])] : [], anim: m?.aktifAd ?? '', etiketVar: etiket, silahTipi: d.silahTipi ?? null });
  }
  ozet.seviye = ozet.seviye.length ? [Math.min(...ozet.seviye), Math.max(...ozet.seviye)] : null; return ozet;
});
const hareketOzeti = (sureMs) => s.evaluate((sureMs) => {
  const ke = window.ke; const t1 = performance.now(), t0 = t1 - sureMs; const cikti = [];
  for (const [id, l] of window.__iz) {
    const k = l.k.filter((x) => x[0] >= t0); if (k.length < 5) continue;
    let yol = 0, enBuyuk = 0, ucma = 0, enYukseklikFarki = 0, hareketli = 0; const anim = {};
    for (let i = 1; i < k.length; i++) { const d = Math.hypot(k[i][1] - k[i - 1][1], k[i][2] - k[i - 1][2]); yol += d; enBuyuk = Math.max(enBuyuk, d); if (d > 2.5) ucma++; if (d > 0.01) hareketli++; anim[k[i][4]] = (anim[k[i][4]] ?? 0) + 1; }
    for (const x of k) { const z = ke.arazi.yukseklikAl(x[1], x[2]); enYukseklikFarki = Math.max(enYukseklikFarki, Math.abs(x[3] - z)); }
    const sn = (k[k.length - 1][0] - k[0][0]) / 1000;
    cikti.push({ ad: l.ad, yolM: +yol.toFixed(1), ortHizMs: +(yol / sn).toFixed(2), enBuyukAdimM: +enBuyuk.toFixed(2), kare2_5mUstu: ucma, hareketliKare: hareketli, kare: k.length, enYukseklikFarkiM: +enYukseklikFarki.toFixed(2), anim });
  }
  return cikti;
}, sureMs);
const olc = (sn) => s.evaluate(olcEnjekte, [sn, null]);
const bellek = () => s.evaluate(() => { const m = window.ke.cizici.info.memory, c = window.ke.cizici.info.render; return { cagri: c.calls, ucgen: c.triangles, geometri: m.geometries, doku: m.textures, yiginMB: +((performance.memory?.usedJSHeapSize ?? 0) / 1048576).toFixed(1), sahneNesne: (() => { let n = 0; window.ke.sahne.traverse(() => n++); return n; })() }; });
const ekran = (ad) => s.screenshot({ path: process.env.BOLD_GORSEL ? `${process.env.BOLD_GORSEL}-${ad}.png` : `bold-bot-${ad}.png` });

yaz('baslangic_10sn', { ...(await olc(10)), ...(await bellek()) });

if (FAZLAR.includes('temel')) {
  let toplam = 0;
  for (const adet of [1, 4, 5]) { // toplam 1, 5, 10 user bot (ayakta)
    await komut(`+user_bots ${adet} 15 3 1`); toplam += adet; await bekle(6000);
    yaz(`user_bots_${toplam}_sohbet`, await sohbetSon());
    yaz(`user_bots_${toplam}_gorunum`, await betimle());
    const o = await olc(12); yaz(`user_bots_${toplam}_fps`, { ...o, ...(await bellek()) });
    await s.evaluate(() => { window.ke.kamera.uzaklik = 7; }); await bekle(1500); await ekran(`user${toplam}`); await s.evaluate(() => { window.ke.kamera.uzaklik = 14; });
  }
  yaz('user_bots_hareket(ayakta)', (await hareketOzeti(12000)).slice(0, 4));
}

if (FAZLAR.includes('yuruyus')) {
  await komut('+bot_login 1 3 0 0'); await bekle(3000); yaz('bot_login_sohbet', await sohbetSon());
  await s.evaluate(() => { window.__iz.clear(); });
  await bekle(40000);
  yaz('bot_login_gorunum', await betimle());
  const ho = await hareketOzeti(38000); yaz('bot_login_yuruyus', ho.slice(0, 8));
  await ekran('login-bot');
}

if (FAZLAR.includes('canavar')) {
  await s.evaluate(() => window.ke.sunucuIsinla(222, 268)); for (let i = 0; i < 30 && !(await s.evaluate(() => window.ke.canavarlar.some((c) => c.agModu && !c.olu))); i++) await bekle(500);
  await komut('+user_bots 3 10 3 1'); await bekle(5000);
  await s.evaluate(() => { window.__iz.clear(); window.__m = []; const o = window.ke.hud.mesaj.bind(window.ke.hud); window.ke.hud.mesaj = (m, t) => { window.__m.push(m); return o(m, t); }; });
  const bas = await s.evaluate(() => ({ botlar: window.ke.digerOyuncular.length, canavar: window.ke.canavarlar.filter((c) => c.agModu && !c.olu).length }));
  await bekle(45000);
  const ho = await hareketOzeti(44000);
  yaz('canavar_yaninda', { bas, botCan: ho.map((b) => ({ ad: b.ad, anim: b.anim })).slice(0, 4), sonuc: await s.evaluate(() => ({ botlar: window.ke.digerOyuncular.length, olu: window.ke.digerOyuncular.filter((d) => d.olu).length, canDusen: window.ke.digerOyuncular.filter((d) => d.can < d.enCok).length })) });
  await ekran('canavar');
}

if (FAZLAR.includes('olcek')) {
  const mevcut = () => s.evaluate(() => window.ke.digerOyuncular.length);
  for (const hedef of [25, 50]) {
    while ((await mevcut()) < hedef) { const eksik = Math.min(25, hedef - (await mevcut())); await komut(`+user_bots ${eksik} 20 3 1`); await bekle(8000); if ((await mevcut()) < hedef && eksik < 25) { /* tekrar dene */ } if ((await mevcut()) === 0) break; }
    await bekle(5000);
    const sunucuCPU = (() => { try { return execFileSync('powershell', ['-NoProfile', '-Command', "$p=Get-Process GameServer; $a=$p.CPU; Start-Sleep 5; $p.Refresh(); [math]::Round(($p.CPU-$a)/5*100,1)"], { encoding: 'utf8' }).trim(); } catch { return '?'; } })();
    const o = await olc(15); yaz(`bot_${hedef}_fps`, { gorunenBot: await mevcut(), ...o, ...(await bellek()), gameServerCpuYuzde: sunucuCPU });
    await s.evaluate(() => { window.ke.kamera.uzaklik = 10; }); await bekle(1500); await ekran(`bot${hedef}`); await s.evaluate(() => { window.ke.kamera.uzaklik = 14; });
  }
}

yaz('bilinmeyen_paketler', await s.evaluate(() => { const g = {}; for (const x of (window.__op ?? [])) { const [op, ...b] = x.split(':'); const k = g[op] ??= { adet: 0, ornek: b.join(':') }; k.adet++; } return g; }));
yaz('sayfa_hatalari', hatalar.slice(0, 5));
yaz('cevrimici_botlar_sunucu', sorgu("SELECT COUNT(*) FROM CURRENTUSER"));
if (JSON_DOSYA) fs.writeFileSync(JSON_DOSYA, JSON.stringify({ tarih: new Date().toISOString(), faz: FAZLAR, sonuc }, null, 1));
await s.evaluate(() => { window.__izAcik = false; window.ke.sunucudanAyril?.(); }).catch(() => {});
await e.kapat();
