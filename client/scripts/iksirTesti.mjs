// bugger — iksir testi (sunucuya bağlı, headless Edge + ?sessiz, port 9465): ptah ile Moradon'da can/mana iksirlerini dener.
// Önce (PowerShell): sqlcmd -S ".\SQLEXPRESS" -d LILITH_MYKO -E -b -i araclar\sunucu\ptah-iksir-test.sql   (ptah: seviye 60, can 50, mana 50, 11 çeşit iksir ×10)
// Kullanım:  PTAH_SIFRE=<şifre> node scripts/iksirTesti.mjs [ekran.png]      (şifre yalnız ortam değişkeninden; hiçbir dosyaya yazılmaz)
import { edgeAc, haritaAc, bekle } from './_bold.mjs';

const sifre = process.env.PTAH_SIFRE; if (!sifre) { console.log('PTAH_SIFRE gerekli'); process.exit(1); }
const ekran = process.argv[2];
const { ctx, kapat } = await edgeAc({ en: 1280, boy: 800, port: 9465 });
const hatalar = []; let basarisiz = 0;
const denetle = (k, m) => { console.log(`  ${k ? 'TAMAM' : 'HATA '} ${m}`); if (!k) basarisiz++; };
try {
  const { s } = await haritaAc(ctx, '14th_oldmoradon', { en: 1280, boy: 800 });
  s.on('pageerror', (e) => hatalar.push(e.message));
  await s.evaluate(async (p) => { await window.ke.sunucuyaBaglan('ptah', p, undefined, 'ptah'); }, sifre);
  await bekle(4000);
  // can/mana değişimlerini her karede kaydet (sunucu paketleri 0x17/0x18 bunları değiştirir)
  await s.evaluate(() => {
    const o = window.ke.oyuncu; window.__kayit = []; let c = o.can, m = o.mana; const t0 = performance.now();
    const g = () => { if (o.can !== c || o.mana !== m) { window.__kayit.push({ t: Math.round(performance.now() - t0), can: `${c}→${o.can}/${o.enCok}`, mana: `${m}→${o.mana}/${o.enCokMana}` }); c = o.can; m = o.mana; } requestAnimationFrame(g); };
    requestAnimationFrame(g);
  });
  const durum = () => s.evaluate(() => { const o = window.ke.oyuncu; return { can: o.can, enCok: o.enCok, mana: o.mana, enCokMana: o.enCokMana, canta: o.envanter.map((e, i) => (e ? `${i}:${e.sunucuNo ?? e.no}x${e.adet ?? 1}` : null)).filter(Boolean) }; });
  const adet = (d, no) => Number((d.canta.find((x) => x.split(':')[1].startsWith(`${no}x`)) ?? 'x0').split('x').pop());
  const yuva = (d, no) => Number((d.canta.find((x) => x.split(':')[1].startsWith(`${no}x`)) ?? '-1:').split(':')[0]);
  const sagTik = (i) => s.evaluate((i) => { window.ke.arayuz().canta()[i].dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })); }, i);
  await s.keyboard.press('KeyI'); await bekle(800);

  const d0 = await durum();
  console.log(`BAŞLANGIÇ: can ${d0.can}/${d0.enCok}, mana ${d0.mana}/${d0.enCokMana}, çanta [${d0.canta.join(' ')}]`);

  // 1) Holy water (45 HP) — sağ tık
  await sagTik(yuva(d0, 389010000)); await bekle(1500);
  const d1 = await durum();
  denetle(d1.can === Math.min(d1.enCok, d0.can + 45), `Holy water: can ${d0.can} → ${d1.can} (beklenen ${Math.min(d1.enCok, d0.can + 45)})`);
  denetle(adet(d1, 389010000) === adet(d0, 389010000) - 1, `Holy water adedi ${adet(d0, 389010000)} → ${adet(d1, 389010000)}`);

  // 2) bekleme dolmadan Potion of spirit (0,3 sn sonra değil: Holy water'dan ~1,5 sn sonra; ortak bekleme 2,4 sn) → hiçbir şey olmamalı
  const m2 = d1.mana; await sagTik(yuva(d1, 389016000)); await bekle(600);
  const d2 = await durum();
  denetle(adet(d2, 389016000) === adet(d1, 389016000) && d2.mana - m2 < 120, `bekleme dolmadan Potion of spirit: adet ${adet(d1, 389016000)} → ${adet(d2, 389016000)}, mana ${m2} → ${d2.mana} (değişmemeli; doğal yenilenme hariç)`);
  const bekGorunur = await s.evaluate(() => window.ke.oyuncu.beceriBekleme.get(490016) > performance.now() / 1000);
  denetle(bekGorunur, 'ortak bekleme sayacı iksirlerde işliyor');

  // 3) bekleme dolunca Potion of spirit (120 MP)
  await bekle(1500);
  const d3a = await durum(); await sagTik(yuva(d3a, 389016000)); await bekle(1500);
  const d3 = await durum();
  denetle(d3.mana - d3a.mana >= 120 && d3.mana - d3a.mana <= 120 + 40, `Potion of spirit: mana ${d3a.mana} → ${d3.mana} (+120; yenilenme payı ≤ 40)`);
  denetle(adet(d3, 389016000) === adet(d3a, 389016000) - 1, `Potion of spirit adedi ${adet(d3a, 389016000)} → ${adet(d3, 389016000)}`);

  // 4) Water of favors (720 HP): sınıra kırpılır
  await bekle(1200);
  const d4a = await durum(); await sagTik(yuva(d4a, 389014000)); await bekle(1500);
  const d4 = await durum();
  denetle(d4.can === Math.min(d4.enCok, d4a.can + 720), `Water of favors: can ${d4a.can} → ${d4.can} (${d4a.can} + 720 = ${d4a.can + 720} → sınır ${d4.enCok})`);

  // 5) Potion of wisdom'u (960 MP) çubuğa SÜRÜKLE, rakam tuşuyla iç; bekleme göstergesi görünmeli; efekt oynamalı
  await bekle(1200);
  const d5a = await durum();
  const kaynak = await s.evaluate((i) => { const r = window.ke.arayuz().canta()[i].getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, yuva(d5a, 389019000));
  const hedefYuva = await s.evaluate(() => { const els = [...document.querySelectorAll('.cubuk-bekleme')].map((b) => b.parentElement).filter((e) => e && e.getBoundingClientRect().width > 0); const e = els.find((x) => x.dataset.id === '0' || x.dataset.id === '10') ?? els[0]; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: e.dataset.id }; });
  await s.mouse.move(kaynak.x, kaynak.y); await s.mouse.down(); await s.mouse.move(kaynak.x + 20, kaynak.y + 20, { steps: 4 }); await s.mouse.move(hedefYuva.x, hedefYuva.y, { steps: 10 }); await s.mouse.up();
  await bekle(500);
  const cubukta = await s.evaluate(() => { const a = window.ke.arayuz(); return a.cubukBeceri.slice(a.cubukSayfa * 8, a.cubukSayfa * 8 + 8); });
  denetle(cubukta.includes(490019), `Potion of wisdom çubuğa kondu (MAGIC 490019): sayfa [${cubukta.map((x) => x ?? '-').join(',')}]`);
  const sira = cubukta.indexOf(490019);
  await s.keyboard.press(`Digit${sira + 1}`);
  await bekle(250);
  const efekt = await s.evaluate(() => window.ke.efektler.aktif.length);
  const bekleme = await s.evaluate(() => [...document.querySelectorAll('.cubuk-bekleme')].filter((b) => b.style.display === 'flex').length);
  await bekle(500);
  if (ekran) await s.screenshot({ path: ekran });
  await bekle(1000);
  const d5 = await durum();
  denetle(d5.mana - d5a.mana >= 960 || d5.mana === d5.enCokMana, `çubuktan Potion of wisdom: mana ${d5a.mana} → ${d5.mana} (+960)`);
  denetle(efekt > 0, `içerken efekt oynuyor (aktif efekt ${efekt})`);
  denetle(bekleme > 0, `çubukta bekleme göstergesi görünüyor (${bekleme} yuva)`);

  // 6) Potion of soul (1920 MP) → sınıra kırpılır
  await bekle(2000);
  const d6a = await durum(); await sagTik(yuva(d6a, 389020000)); await bekle(1500);
  const d6 = await durum();
  denetle(d6.mana === d6.enCokMana, `Potion of soul: mana ${d6a.mana} → ${d6.mana} (${d6a.mana} + 1920 = ${d6a.mana + 1920} → sınır ${d6.enCokMana})`);

  console.log('\ncan/mana değişim kaydı (sunucu paketleriyle):');
  for (const k of await s.evaluate(() => window.__kayit)) console.log(`  ${String(k.t).padStart(6)} ms  can ${k.can}  mana ${k.mana}`);
  const dS = await durum(); console.log(`SON: çanta [${dS.canta.join(' ')}]`);
} finally {
  console.log(`\nsayfa hataları: ${JSON.stringify(hatalar)}`);
  console.log(basarisiz ? `SONUÇ: ${basarisiz} denetim BAŞARISIZ` : 'SONUÇ: bütün denetimler geçti');
  await kapat();
}
