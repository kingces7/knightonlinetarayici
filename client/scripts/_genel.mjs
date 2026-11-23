// Geliştirme aracı (genel test turu ortak yardımcıları). Yalnız TEST hesapları: kotest (şifre KO_SIFRE_KOTEST ortam değişkeni), kotest2/kotest3 (şifre = kullanıcı adı).
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const SUNUCU = 'localhost' + String.fromCharCode(92) + 'SQLEXPRESS';
export const SONUC_DOSYASI = process.env.KO_SONUC ?? 'genel-sonuc.jsonl';
export function sonuc(madde, durum, kanit) { const s = { madde, durum, kanit }; fs.appendFileSync(SONUC_DOSYASI, JSON.stringify(s) + '\n'); console.log(`[${durum}] ${madde} — ${kanit}`); }
export const hesap = (ad) => { if (!/^kotest[23]?$/.test(ad)) throw new Error('yalnız test hesapları: ' + ad); return [ad, ad === 'kotest' ? process.env.KO_SIFRE_KOTEST : ad]; };
export const sql = (q) => { for (let i = 0; ; i++) { try { return execFileSync('sqlcmd', ['-S', SUNUCU, '-E', '-d', 'LILITH_MYKO', '-W', '-h', '-1', '-Q', `SET NOCOUNT ON; ${q}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { if (i >= 4) throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000); } } };
export const temizle = () => execFileSync('sqlcmd', ['-S', SUNUCU, '-E', '-d', 'LILITH_MYKO', '-i', fileURLToPath(new URL('../../araclar/sunucu/test-karakter-sil-genel.sql', import.meta.url))], { encoding: 'utf8' });
export const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
export async function tarayici() { const b = await chromium.connectOverCDP(process.env.KO_CDP ?? 'http://127.0.0.1:9444'); return [b, b.contexts()[0] ?? await b.newContext()]; }
export const konsolTopla = [];
const KONSOL_DOSYASI = SONUC_DOSYASI.replace(/\.jsonl$/, '') + '-konsol.jsonl';
const konsolYaz = (k) => { konsolTopla.push(k); try { fs.appendFileSync(KONSOL_DOSYASI, JSON.stringify({ betik: (process.argv[1] ?? '').split(/[\/]/).pop(), ...k }) + String.fromCharCode(10)); } catch { /* yok */ } };
// Vite HMR kapatılır: öteki oturumlar src dosyalarını düzenlerken test sayfası kendiliğinden yenilenmesin.
const HMR_YOK = `export function createHotContext() { return { accept() {}, acceptExports() {}, dispose() {}, prune() {}, invalidate() {}, on() {}, off() {}, send() {}, data: {} }; }
export function updateStyle(id, css) { let e = document.querySelector('style[data-vite-dev-id="' + id + '"]'); if (!e) { e = document.createElement('style'); e.setAttribute('data-vite-dev-id', id); document.head.appendChild(e); } e.textContent = css; }
export function removeStyle(id) { document.querySelector('style[data-vite-dev-id="' + id + '"]')?.remove(); }
export function injectQuery(u) { return u; }
export const ErrorOverlay = class {};`;
const hmrKapali = new WeakSet();
export async function sayfa(ctx, ad = '', vp = { width: 1280, height: 720 }) {
  if (!hmrKapali.has(ctx)) { hmrKapali.add(ctx); await ctx.route('**/@vite/client', (r) => r.fulfill({ contentType: 'application/javascript', body: HMR_YOK })); }
  const s = await ctx.newPage(); await s.setViewportSize(vp);
  s.on('pageerror', (e) => konsolYaz({ sayfa: ad, tur: 'pageerror', metin: e.message.slice(0, 300) }));
  s.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') konsolYaz({ sayfa: ad, tur: m.type(), metin: m.text().slice(0, 300) }); });
  s.on('response', (r) => { if (r.status() >= 400) konsolYaz({ sayfa: ad, tur: 'HTTP ' + r.status(), metin: r.url().slice(0, 200) }); });
  s.on('dialog', (d) => d.accept());
  return s;
}
/** Oyunu `?giris=0` ile (giriş ekranı yok) açar ve sunucuya bağlanır: karakter yoksa oluşturur (secici). */
export async function baglan(s, h, p, secenek = {}) {
  for (let deneme = 0; ; deneme++) { try { return await baglanBir(s, h, p, secenek); } catch (e) { if (deneme >= 5 || !/undefined|context|navigation|destroyed|refused|closed by the server/i.test(e.message)) throw e; await bekle(4000); } }
}
async function baglanBir(s, h, p, { olustur = [], harita = '14th_oldmoradon', karakter } = {}) {
  await s.goto(`http://localhost:5173/?giris=0&sessiz&harita=${harita}`); await s.waitForFunction(() => window.ke?.sunucuyaBaglan, null, { timeout: 120000 }); await s.waitForTimeout(1500);
  return s.evaluate(async ([h, p, olustur, karakter]) => {
    const r = await window.ke.sunucuyaBaglan(h, p, undefined, olustur.length ? undefined : karakter, async (yuvalar, araclar) => {
      for (const k of olustur) if (!yuvalar.some((y) => y.ad === k.ad)) { const kod = await araclar.olustur({ yuva: yuvalar.findIndex((y) => !y.ad), ad: k.ad, irk: k.irk, sinif: k.sinif, yuz: 1, sac: 1, str: 75, sta: 65, dex: 60, int: 50, cha: 50 }); if (kod !== 0) throw new Error('olusturma kodu ' + kod); yuvalar = await araclar.yenile(); }
      return karakter ?? yuvalar.find((y) => y.ad).ad;
    });
    await new Promise((r) => setTimeout(r, 2500)); return { ad: window.ke.oyuncu.ad };
  }, [h, p, olustur, karakter ?? null]);
}
export async function sohbet(s, metin) { await s.evaluate(() => document.querySelector('[data-id=edit0] input')?.focus()); await s.keyboard.type(metin); await s.keyboard.press('Enter'); await s.waitForTimeout(500); }
export const sohbetSatirlari = (s) => s.evaluate(() => [...document.querySelectorAll('.ui-gunluk')].map((k) => k.innerText.trim()).join('\n').split('\n').filter(Boolean));
