// Geliştirme aracı (ross): genel test turu — eşya ipucu renkleri/kategorileri; her kategoriden örnek çizer. Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
await s.setViewportSize({ width: 1700, height: 700 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(3000);
const r = await s.evaluate(async () => {
  const { esyaBilgisiOlustur } = await import('/src/arayuz/esyaBilgisi.ts');
  const { esyaEkYukle } = await import('/src/oyun/veri.ts'); await esyaEkYukle();
  const tum = await (await fetch('/esya/tum.json')).json(); const ek = await (await fetch('/esya/ek.json')).json();
  const mag = await (await fetch('/magaza/magaza.json')).json();
  const hn = window.ke.npcler.find((n) => /Hera/i.test(n.tanim.ad)); const hItems = hn ? ((mag.gruplar ?? mag)[hn.tanim.satis] ?? []).flat().filter(Boolean).slice(0, 4) : [];
  const tn = (n) => (mag.esyalar?.[n]) ?? tum.find((x) => x.no === n) ?? tum.find((x) => x.no === n - (n % 1000));
  const o = { seviye: 80, sinif: 101, irk: 1, stat: { str: 200, sta: 200, dex: 200, int: 200, cha: 200 } };
  const kat = {}, ornek = {};
  const renk = (el) => getComputedStyle(el).color;
  for (const e of tum) {
    let el; try { el = esyaBilgisiOlustur(e, o, false); } catch { continue; }
    const m = el.textContent;
    const c = /\(Unique Item\)/.test(m) ? 'unique' : /\(Rare Item\)/.test(m) ? 'rare' : /\(Magic Item\)/.test(m) ? 'magic' : /\(Upgrade Item\)/.test(m) ? 'upgrade' : 'beyaz';
    kat[c] = (kat[c] ?? 0) + 1; (ornek[c] ??= []).push(e);
  }
  const sec = [];
  for (const c of ['beyaz', 'upgrade', 'rare', 'magic', 'unique']) if (ornek[c]?.length) sec.push([c, ornek[c].find((e) => e.tur === 'silah') ?? ornek[c][0]]);
  const hera = hItems.map((n) => ['hera', { ...tn(n), sunucuNo: n }]);
  const nad = ek.nadir.slice(0, 1).map((n) => ['rare', { ...tn(n), sunucuNo: n }]), buy = ek.buyulu.slice(0, 1).map((n) => ['magic', { ...tn(n), sunucuNo: n }]);
  const flash = tum.filter((e) => /^(EXP|DC|War) Flash/.test(e.ad)).map((e) => ['flash', e]);
  const adet = tum.filter((e) => e.sayilabilir).slice(0, 1).map((e) => ['stack', e]);
  const kap = document.createElement('div'); kap.style.cssText = 'position:fixed;inset:0;background:#335;z-index:99999;display:flex;gap:8px;padding:8px;align-items:flex-start;overflow:hidden';
  document.body.appendChild(kap); const bilgi = [];
  for (const [c, e] of [...sec, ...nad, ...buy, ...hera, ...flash, ...adet]) {
    const el = esyaBilgisiOlustur(e, o, false); el.style.position = 'static'; el.classList.remove('gizli'); el.style.width = '175px'; kap.appendChild(el);
    const satirlar = [...el.children].map((x) => `${x.textContent.slice(0, 34)} [${renk(x)}]`); bilgi.push({ c, no: e.no, ad: e.ad, satirlar: satirlar.slice(0, 5), stackParantez: /\(\d+\)\s*$/.test(el.children[0]?.textContent ?? '') });
  }
  return { kat, bilgi, heraNpc: hn?.tanim.ad ?? null, heraSayi: hItems.length, heraGrup: hn?.tanim.satis };
});
await s.waitForTimeout(500); await s.screenshot({ path: `${k}/t4_esya.png` });
console.log(JSON.stringify(r, null, 1)); await s.close(); await t.close();
