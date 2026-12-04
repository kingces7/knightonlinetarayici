// bold — ortak yardımcılar: Edge başlatma (headless=new, GPU açık, her açılışta boş port), HMR kapatma, harita açma, koşu.
import { chromium } from 'playwright-core';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

export async function edgeAc({ en = 1600, boy = 900 } = {}) {
  // Port 0: Edge boş bir port seçer (sabit portta ikinci ajan birincinin tarayıcısına bağlanıyordu); eski çağrılardaki `port` yok sayılır.
  // İki bayrak BİRLİKTE: onlarsız görünmez Edge 30-130 sn sonra saniyede 1 kareye düşüyor (yalnız --disable-gpu-vsync oyun sayfasında yetmedi).
  // Kare sınırı kapalı olduğundan FPS sayıları ekran yenileme hızıyla sınırlı değildir; eski ölçümlerle karşılaştırırken dikkat.
  const bayraklar = ['--headless=new', '--remote-debugging-port=0', '--use-angle=d3d11', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--mute-audio', '--enable-precise-memory-info', `--window-size=${en},${boy}`];
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'bold-edge-'));
  const edge = spawn(EDGE, [...bayraklar, `--user-data-dir=${profil}`, 'about:blank'], { stdio: 'ignore' });
  // Güvence: kapat() çağrılmadan süreç biterse (hata, process.exit, Ctrl+C) bu profilin Edge'i yine kapanır. Zorla öldürülen node'da (zaman aşımı) çalışamaz.
  let kapandi = false;
  process.on('exit', () => {
    if (kapandi) return;
    try { execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*${path.basename(profil)}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { stdio: 'ignore' }); } catch { /* süreç zaten yok */ }
    try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* kilit */ }
  });
  for (const sinyal of ['SIGINT', 'SIGTERM']) process.once(sinyal, () => process.exit(1));
  let tarayici;
  for (let i = 0; i < 40 && !tarayici; i++) { try { const port = fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split(/\s/)[0]; tarayici = await chromium.connectOverCDP(`http://127.0.0.1:${port}`); } catch { await bekle(500); } }
  if (!tarayici) { edge.kill(); throw new Error('Edge CDP bağlanamadı'); }
  const ctx = tarayici.contexts()[0] ?? await tarayici.newContext();
  await ctx.route('**/@vite/client', (r) => r.fulfill({ contentType: 'application/javascript', body: 'export function createHotContext(){return{accept(){},acceptExports(){},dispose(){},prune(){},invalidate(){},on(){},off(){},send(){},data:{}}}export function updateStyle(i,c){let e=document.querySelector(`style[data-vite-dev-id="${i}"]`);if(!e){e=document.createElement("style");e.setAttribute("data-vite-dev-id",i);document.head.appendChild(e)}e.textContent=c}export function removeStyle(i){document.querySelector(`style[data-vite-dev-id="${i}"]`)?.remove()}export function injectQuery(u){return u}export const ErrorOverlay=class{};' }));
  const kapat = async () => { for (const pg of ctx.pages()) await pg.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {}); await bekle(1200); kapandi = await tarayici.newBrowserCDPSession().then((c) => c.send('Browser.close')).then(() => true, () => false); /* CDP ile bağlıyken close() Edge'i kapatmaz */ await tarayici.close().catch(() => {}); edge.kill(); await bekle(500); try { fs.rmSync(profil, { recursive: true, force: true }); } catch { /* kilit */ } };
  process.on('uncaughtException', async (err) => { console.error(err); await kapat(); process.exit(1); });
  return { tarayici, ctx, bayraklar, en, boy, kapat };
}

/** Haritayı çevrimdışı açar; yükleme süresini (sn) döndürür. */
export async function haritaAc(ctx, harita, { en = 1600, boy = 900, ek = '' } = {}) {
  const s = await ctx.newPage(); await s.setViewportSize({ width: en, height: boy });
  const t0 = Date.now();
  await s.goto(`http://localhost:5173/?harita=${harita}&giris=0&sessiz${ek}`);
  await s.waitForFunction(() => window.ke?.oyuncu && !document.getElementById('yukleniyor'), null, { timeout: 300000, polling: 100 });
  return { s, yuklemeSn: (Date.now() - t0) / 1000 };
}

/** Sayfa içinde: oyuncuyu başladığı yerin çevresinde `sure` sn daire çizerek koşturur. */
export const kosEnjekte = async (sure) => {
  const o = window.ke.oyuncu; const bas = { x: o.konum.x, y: o.konum.y }; let aci = 0; let son = 0; const t0 = performance.now();
  await new Promise((res) => { const g = () => { const t = performance.now(); if (t - son > 1500) { son = t; aci += 1.3; o.yuruHedef = new o.konum.constructor(bas.x + Math.cos(aci) * 25, bas.y + Math.sin(aci) * 25); } if (t - t0 < sure * 1000) requestAnimationFrame(g); else res(); }; requestAnimationFrame(g); });
  o.yuruHedef = null;
};

/** Sunucu modu: varuna (ya da tangaroa) hesabıyla bağlanır; KoBold* test karakteri yoksa oluşturur. Şifre YALNIZ ortam değişkeninden (KO_HESAP/KO_SIFRE; ikinci hesap KO_HESAP2/KO_SIFRE2). Hesabın ana karakterine (varuna) dokunulmaz. */
export async function sunucuyaBaglan(s, { karakter = 'KoBoldA', irk = 1, sinif = 101, ek = '' } = {}) {
  const h = process.env['KO_HESAP' + ek], p = process.env['KO_SIFRE' + ek]; // ek '' = varuna (KO_HESAP/KO_SIFRE); ek '2' = tangaroa (KO_HESAP2/KO_SIFRE2)
  if (!/^(varuna|tangaroa)$/.test(h ?? '') || !p || !(/^KoBold/.test(karakter) || karakter === h)) throw new Error('yalnız varuna/tangaroa hesapları; karakter KoBold* ya da hesabın kendi ana karakteri; KO_HESAP[2]/KO_SIFRE[2] gerekli');
  return s.evaluate(async ([h, p, ad, irk, sinif]) => {
    await window.ke.sunucuyaBaglan(h, p, undefined, undefined, async (yuvalar, araclar) => {
      if (!yuvalar.some((y) => y.ad === ad)) { const kod = await araclar.olustur({ yuva: yuvalar.findIndex((y) => !y.ad), ad, irk, sinif, yuz: 1, sac: 1, str: 75, sta: 65, dex: 60, int: 50, cha: 50 }); if (kod !== 0) throw new Error('olusturma kodu ' + kod); await araclar.yenile(); }
      return ad;
    });
    await new Promise((r) => setTimeout(r, 3000));
    const o = window.ke.oyuncu; return { ad: o.ad, sinif: o.sinif, seviye: o.seviye, x: o.konum.x, z: o.konum.y, durum: window.ke.sunucuDurumu() };
  }, [h, p, karakter, irk, sinif]);
}

/** Sayfa içinde `sure` sn kare süresi ölçer; `eylem(t_ms)` her karede çağrılır (koşu, saldırı, beceri…). Özet döndürür. */
export const olcEnjekte = async ([sure, eylemKodu]) => {
  const ke = window.ke; const eylem = eylemKodu ? eval(eylemKodu) : null;
  const uzun = []; const po = new PerformanceObserver((l) => { for (const x of l.getEntries()) uzun.push(x.duration); }); try { po.observe({ type: 'longtask' }); } catch { /* yok */ }
  const k = []; const h0 = performance.memory?.usedJSHeapSize ?? 0; const c0 = ke.cizici.info.render.calls;
  await new Promise((res) => { let onc = performance.now(); const t0 = onc; const g = () => { const t = performance.now(); k.push(t - onc); onc = t; if (eylem) eylem(t - t0); if (t - t0 < sure * 1000) requestAnimationFrame(g); else res(); }; requestAnimationFrame(g); });
  po.disconnect(); k.shift(); const kk = [...k].sort((a, b) => a - b); const n = kk.length, top = kk.reduce((a, b) => a + b, 0); const kotu = kk.slice(Math.floor(n * 0.99));
  const c = ke.cizici.info; const q = (p) => +kk[Math.min(n - 1, Math.floor(n * p))].toFixed(1);
  return { fps: +(1000 * n / top).toFixed(1), fps1: +(1000 * kotu.length / kotu.reduce((a, b) => a + b, 0)).toFixed(1), medyan: q(0.5), p95: q(0.95), p99: q(0.99), enUzun: +kk[n - 1].toFixed(1), kare33: kk.filter((x) => x > 33.4).length, uzunGorev: uzun.length, uzunMs: Math.round(uzun.reduce((a, b) => a + b, 0)), cagri: c.render.calls, ucgen: c.render.triangles, doku: c.memory.textures, geometri: c.memory.geometries, yiginMB: +((performance.memory?.usedJSHeapSize ?? 0) / 1048576).toFixed(1), yiginArtisMB: +(((performance.memory?.usedJSHeapSize ?? 0) - h0) / 1048576).toFixed(1) };
};

/** Taht salonunda adı `desen` (regex) ile eşleşen karakteri ◀▶ ile bulur (önce sağa, sonra sola). Bulursa true. Oyuna girmez. */
export async function tahttaSec(s, desen) {
  const panel = () => s.evaluate(() => [...document.querySelectorAll('.ui-yazi')].map((x) => x.textContent.trim()).filter(Boolean).join('|'));
  if (desen.test(await panel())) return true;
  for (const yon of ['btn_right', 'btn_right', 'btn_right', 'btn_left', 'btn_left', 'btn_left', 'btn_left', 'btn_left', 'btn_left']) {
    await s.locator(`[data-id=${yon}]`).last().click(); await bekle(2400);
    if (desen.test(await panel())) return true;
  }
  return false;
}
