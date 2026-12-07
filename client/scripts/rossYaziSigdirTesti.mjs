// UIF şablonlarındaki sabit yazılar kutularına sığıyor mu? (ross, 2026-12-06; rapor: docs/raporlar/2026-12-06-ross-yazi-tipleri.md, adım 2/5)
// İstemcinin kullandığı her pencere şablonu yüklenir, her yazı kutusunda gerçek (tarayıcı) ölçüsü ile kutu karşılaştırılır:
//   tek satır → yazı genişliği ≤ kutu genişliği; çok satır → satır kırılmış yükseklik ≤ kutu yüksekliği.
//   node scripts/rossYaziSigdirTesti.mjs [rapor-klasoru]    (Vite 5193'te açık olmalı; KE_OLCEK=1.15 gibi değerle çarpan denenebilir)
// Taşan yazı varsa listeler ve çıkış kodu 1 olur; klasör verilirse sığmayanlar yazi-sigmayan.json'a yazılır.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2];
const OLCEK = process.env.KE_OLCEK;
const JSON_KLASOR = path.resolve(import.meta.dirname, '../../donusturulmus/web/arayuz');
const KAYNAK = path.resolve(import.meta.dirname, '../src');

// istemci kaynağında geçen şablon adları (+ resmî usko_ olanlar), JSON'u var olanlar
const var_ = new Set(readdirSync(JSON_KLASOR).filter((d) => d.endsWith('.json')).map((d) => d.slice(0, -5)));
const adlar = new Set();
const tara = (k) => {
  for (const d of readdirSync(k, { withFileTypes: true })) {
    const y = path.join(k, d.name);
    if (d.isDirectory()) tara(y);
    else if (/\.ts$/.test(d.name)) for (const m of readFileSync(y, 'utf8').matchAll(/'((?:usko_|re_|co_|el_|ka_)[A-Za-z0-9_]+|MessageBox)'/g)) if (var_.has(m[1])) adlar.add(m[1]);
  }
};
tara(KAYNAK);

const { ctx, kapat } = await edgeAc({ en: 1600, boy: 900 });
const hatalar = [];
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120_000 }); await bekle(2000);
  if (OLCEK) await s.evaluate((o) => document.documentElement.style.setProperty('--yazi-olcek', o), OLCEK);
  const sonuc = await s.evaluate(async (liste) => {
    const { UiPencere } = await import('/src/arayuz/orijinal.ts');
    const kap = document.createElement('div'); Object.assign(kap.style, { position: 'fixed', left: '0', top: '0', zIndex: '99999' }); document.body.appendChild(kap);
    const cikti = [], kucuk = [];
    let toplam = 0;
    for (const ad of liste) {
      let p; try { p = await UiPencere.yukle(ad); } catch { continue; }
      kap.appendChild(p.el);
      for (const el of p.el.querySelectorAll('.ui-yazi')) {
        const sp = el.querySelector('span'); const metin = sp?.textContent ?? ''; if (!metin.trim() || el.offsetParent === null) continue;
        toplam++;
        const kc = /\* ([\d.]+)\)$/.exec(el.style.fontSize); if (kc) kucuk.push({ pencere: ad, metin: metin.slice(0, 32), oran: +kc[1] }); // sığdırma bu etiketi küçülttü
        const r = document.createRange(); r.selectNodeContents(sp); const t = r.getBoundingClientRect();
        const cs = getComputedStyle(el), tek = cs.whiteSpace === 'nowrap', kw = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0), kh = el.clientHeight, fs = parseFloat(cs.fontSize);
        if (!kw || !kh) continue; // boyutsuz kutu (orijinalde gizli kalıp)
        // çok satır: birden çok satır var ve kutuya sığmıyor (son satırın harf kutusu satır yüksekliğinden ~0,1 boy taşar: pay bırakılır)
        const tasti = tek ? t.width > kw + 0.5 : t.height > kh + 1.5 + fs * 0.1 && t.height > fs * 1.1 * 1.5;
        if (tasti) cikti.push({ pencere: ad, id: el.dataset.id ?? [...(p.idler?.entries?.() ?? [])].find(([, l]) => l.includes(el))?.[0] ?? '', metin: metin.slice(0, 40), tek, boyut: +parseFloat(cs.fontSize).toFixed(2), kutu: [kw, kh], yazi: [+t.width.toFixed(1), +t.height.toFixed(1)], gerekenOran: +(tek ? kw / t.width : kh / t.height).toFixed(3) });
      }
      p.el.remove();
    }
    return { toplam, cikti, kucuk };
  }, [...adlar]);
  console.log(`pencere ${adlar.size}, ölçülen yazı ${sonuc.toplam}, kutuya sığmayan ${sonuc.cikti.length}${OLCEK ? ` (çarpan ${OLCEK})` : ''}; sığmak için küçültülen ${sonuc.kucuk.length} (en küçük oranlar: ${sonuc.kucuk.map((k) => k.oran).sort((a, b) => a - b).slice(0, 8).join(' ')})`);
  if (KLASOR) { mkdirSync(KLASOR, { recursive: true }); writeFileSync(path.join(KLASOR, 'yazi-kuculen.json'), JSON.stringify(sonuc.kucuk, null, 1)); }
  for (const c of sonuc.cikti.slice(0, 400)) console.log(` ${c.pencere} / ${c.id} "${c.metin}" ${c.tek ? 'tek' : 'çok'} ${c.boyut}px kutu ${c.kutu.join('x')} yazı ${c.yazi.join('x')} → ×${c.gerekenOran}`);
  if (KLASOR) { mkdirSync(KLASOR, { recursive: true }); writeFileSync(path.join(KLASOR, 'yazi-sigmayan.json'), JSON.stringify(sonuc.cikti, null, 1)); }
  // metin() kullanmadan span'a yazılan yazı da yeniden sığdırılır: uzun yazıda küçülür, kısa yazıda tam boya döner
  const g = await s.evaluate(async () => {
    const { UiPencere } = await import('/src/arayuz/orijinal.ts');
    const p = await UiPencere.yukle('usko_el_messagebox_us'); document.body.appendChild(p.el);
    const el = p.alan('Text_title'), sp = el.querySelector('span'), bekle = () => new Promise((r) => setTimeout(r, 0));
    sp.textContent = 'Kutusuna kesinlikle sığmayacak kadar uzun bir deneme başlığı yazısı burada'; await bekle(); const uzun = el.style.fontSize;
    sp.textContent = 'Ok'; await bekle(); const kisa = el.style.fontSize;
    p.el.remove(); return { uzun, kisa };
  });
  assert.ok(/\* 0\.\d+\)$/.test(g.uzun) && !/\* 0\.\d+\)$/.test(g.kisa), JSON.stringify(g));
  console.log('GECTI doğrudan yazılan metin yeniden sığdırılıyor');
  // kayan duyuru şeridi bilerek kutusundan uzundur: küçültülmez
  const serit = await s.evaluate(() => document.querySelector('.yama-seridi [data-id=text_notice]')?.style.fontSize ?? null);
  assert.ok(serit && !/\* 0\.\d+\)$/.test(serit), `kayan şerit tam boyda olmalı: ${serit}`);
  console.log('GECTI kayan duyuru şeridi tam boyda');
  assert.deepEqual(hatalar, []);
  if (sonuc.cikti.length) process.exitCode = 1; else console.log('TAMAM: bütün yazılar kutusuna sığıyor; sayfa hatası yok');
} catch (e) { console.log('KALDI', String(e.message).slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
