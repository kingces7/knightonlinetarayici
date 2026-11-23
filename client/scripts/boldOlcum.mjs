// bold — performans taban ölçümü (çevrimdışı mod, sunucusuz).
// Kullanım: node scripts/boldOlcum.mjs [--tekrar 3] [--en 1600 --boy 900] harita1 harita2 ...
// Edge'i kendisi başlatır (headless=new, GPU açık, d3d11, port 9555) ve sonunda kapatır.
// Her harita için: yükleme süresi, boşta ve koşarken kare süresi (ortalama FPS, %1 en kötü, p95/p99, en uzun kare),
// 50 ms üstü uzun görev sayısı, çizim çağrısı/üçgen/doku/geometri sayısı, JS yığını.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const arg = process.argv.slice(2);
const al = (ad, vars) => { const i = arg.indexOf(ad); if (i < 0) return vars; const v = arg[i + 1]; arg.splice(i, 2); return v; };
const TEKRAR = Number(al('--tekrar', 1));
const EN = Number(al('--en', 1600)), BOY = Number(al('--boy', 900));
const CIKTI = al('--json', null);
const HARITALAR = arg.length ? arg : ['14th_oldmoradon'];
const PORT = 9555;
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const BAYRAKLAR = ['--headless=new', `--remote-debugging-port=${PORT}`, '--use-angle=d3d11', '--mute-audio', '--enable-precise-memory-info', `--window-size=${EN},${BOY}`];
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'bold-edge-'));
const edge = spawn(EDGE, [...BAYRAKLAR, `--user-data-dir=${profil}`, 'about:blank'], { stdio: 'ignore' });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));

let tarayici;
for (let i = 0; i < 40 && !tarayici; i++) { try { tarayici = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`); } catch { await bekle(500); } }
if (!tarayici) { edge.kill(); throw new Error('Edge CDP bağlanamadı'); }
const ctx = tarayici.contexts()[0] ?? await tarayici.newContext();
// Vite HMR kapalı: öteki oturumlar dosya düzenlerken sayfa yenilenmesin.
await ctx.route('**/@vite/client', (r) => r.fulfill({ contentType: 'application/javascript', body: 'export function createHotContext(){return{accept(){},acceptExports(){},dispose(){},prune(){},invalidate(){},on(){},off(){},send(){},data:{}}}export function updateStyle(i,c){let e=document.querySelector(`style[data-vite-dev-id="${i}"]`);if(!e){e=document.createElement("style");e.setAttribute("data-vite-dev-id",i);document.head.appendChild(e)}e.textContent=c}export function removeStyle(i){document.querySelector(`style[data-vite-dev-id="${i}"]`)?.remove()}export function injectQuery(u){return u}export const ErrorOverlay=class{};' }));

// Sayfaya enjekte edilen ölçüm: N saniye rAF kare süreleri + uzun görevler.
const OLC = async ([sure, kos]) => {
  const ke = window.ke; const o = ke.oyuncu;
  const uzun = []; const po = new PerformanceObserver((l) => { for (const e of l.getEntries()) uzun.push(e.duration); });
  try { po.observe({ type: 'longtask', buffered: false }); } catch { /* yok */ }
  const bas = { x: o.konum.x, y: o.konum.y }; let aci = 0; let sonHedef = 0;
  const kareler = []; const h0 = performance.memory?.usedJSHeapSize ?? 0;
  await new Promise((res) => {
    let son = performance.now(); const t0 = son;
    const g = () => {
      const t = performance.now(); kareler.push(t - son); son = t;
      if (kos && t - sonHedef > 1500) { sonHedef = t; aci += 1.3; o.yuruHedef = new o.konum.constructor(bas.x + Math.cos(aci) * 25, bas.y + Math.sin(aci) * 25); }
      if (t - t0 < sure * 1000) requestAnimationFrame(g); else res();
    };
    requestAnimationFrame(g);
  });
  po.disconnect(); if (kos) o.yuruHedef = null;
  const k = kareler.slice(1).sort((a, b) => a - b); const n = k.length;
  const top = k.reduce((a, b) => a + b, 0);
  const yuzde = (p) => k[Math.min(n - 1, Math.floor(n * p))];
  const kotu1 = k.slice(Math.floor(n * 0.99)); const kotuOrt = kotu1.reduce((a, b) => a + b, 0) / kotu1.length;
  const c = ke.cizici.info;
  return {
    kare: n, fps: +(1000 * n / top).toFixed(1), fps1: +(1000 / kotuOrt).toFixed(1),
    medyan: +yuzde(0.5).toFixed(1), p95: +yuzde(0.95).toFixed(1), p99: +yuzde(0.99).toFixed(1), enUzun: +k[n - 1].toFixed(1),
    takilma33: k.filter((x) => x > 33.4).length, uzunGorev: uzun.length, uzunGorevMs: Math.round(uzun.reduce((a, b) => a + b, 0)),
    cagri: c.render.calls, ucgen: c.render.triangles, doku: c.memory.textures, geometri: c.memory.geometries, program: c.programs?.length ?? 0,
    yiginMB: +((performance.memory?.usedJSHeapSize ?? 0) / 1048576).toFixed(1), yiginArtisMB: +(((performance.memory?.usedJSHeapSize ?? 0) - h0) / 1048576).toFixed(1),
    canavar: ke.canavarlar.length, npc: ke.npcler.length,
  };
};

const sonuclar = [];
for (const harita of HARITALAR) {
  for (let t = 0; t < TEKRAR; t++) {
    const s = await ctx.newPage(); await s.setViewportSize({ width: EN, height: BOY });
    const hatalar = []; s.on('pageerror', (e) => hatalar.push(e.message.slice(0, 160)));
    const t0 = Date.now();
    await s.goto(`http://localhost:5173/?harita=${harita}&giris=0&sessiz`);
    await s.waitForFunction(() => window.ke?.oyuncu && !document.getElementById('yukleniyor'), null, { timeout: 300000, polling: 100 });
    const yukleme = (Date.now() - t0) / 1000;
    const nav = await s.evaluate(() => { const r = performance.getEntriesByType('resource'); return { istek: r.length, aktarimMB: +(r.reduce((a, e) => a + (e.transferSize || e.encodedBodySize || 0), 0) / 1048576).toFixed(1) }; });
    await bekle(4000); // ısınma (dokular, gölgelendiriciler)
    const bos = await s.evaluate(OLC, [8, false]);
    const kos = await s.evaluate(OLC, [12, true]);
    const satir = { harita, tekrar: t + 1, yuklemeSn: +yukleme.toFixed(2), ...nav, bos, kos, hata: hatalar.slice(0, 3) };
    sonuclar.push(satir);
    console.log(`${harita} #${t + 1} yükleme ${yukleme.toFixed(1)} sn (${nav.istek} istek, ${nav.aktarimMB} MB) | boşta ${bos.fps} fps (%1 ${bos.fps1}, p99 ${bos.p99} ms, en uzun ${bos.enUzun}) | koşu ${kos.fps} fps (%1 ${kos.fps1}, p99 ${kos.p99}, en uzun ${kos.enUzun}, >33ms ${kos.takilma33}, uzun görev ${kos.uzunGorev}/${kos.uzunGorevMs}ms) | çağrı ${kos.cagri} üçgen ${kos.ucgen} doku ${kos.doku} | yığın ${kos.yiginMB} MB (koşuda +${kos.yiginArtisMB})${hatalar.length ? ' | HATA ' + hatalar[0] : ''}`);
    await s.close();
  }
}
if (CIKTI) fs.writeFileSync(CIKTI, JSON.stringify({ tarih: new Date().toISOString(), bayraklar: BAYRAKLAR, en: EN, boy: BOY, sonuclar }, null, 1));
await tarayici.close().catch(() => {});
edge.kill();
await bekle(500); try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* Edge kilidi */ }
