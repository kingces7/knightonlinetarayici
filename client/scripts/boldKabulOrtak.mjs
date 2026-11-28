// bold — kabul testi ortak yardımcı: önceden başlatılmış Edge'e (CDP) bağlanır, açık oyun sayfasını bulur. Şifre yalnız ortam değişkeninden.
import { chromium } from 'playwright-core';
export const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
export const GORSEL = 'C:/Users/batuh/AppData/Local/Temp/claude/c46c7ea249d14d8e/f5e9a0f7-3d4e-4492-9311-b7bd3f32efcb/scratchpad/bold-kabul';
export async function baglan(port = 9471) {
  const tarayici = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  const ctx = tarayici.contexts()[0];
  await ctx.route('**/@vite/client', (r) => r.fulfill({ contentType: 'application/javascript', body: 'export function createHotContext(){return{accept(){},acceptExports(){},dispose(){},prune(){},invalidate(){},on(){},off(){},send(){},data:{}}}export function updateStyle(i,c){let e=document.querySelector(`style[data-vite-dev-id="${i}"]`);if(!e){e=document.createElement("style");e.setAttribute("data-vite-dev-id",i);document.head.appendChild(e)}e.textContent=c}export function removeStyle(i){document.querySelector(`style[data-vite-dev-id="${i}"]`)?.remove()}export function injectQuery(u){return u}export const ErrorOverlay=class{};' }));
  const s = ctx.pages().find((p) => p.url().includes('localhost:5173')) ?? null;
  return { tarayici, ctx, s };
}
/** Yaprak (çocuksuz) öğeyi metne göre bulup gerçek fare tıklamasıyla tıklar. */
export async function metinTikla(s, metin, { dugme = 'left', sayi = 1, son = true } = {}) {
  for (let i = 0; i < 40; i++) {
    const k = await s.evaluate(([m, son]) => { const l = [...document.querySelectorAll('div,span,button')].filter((x) => x.children.length === 0 && x.textContent.trim() === m && x.getBoundingClientRect().width > 0 && getComputedStyle(x).visibility !== 'hidden'); const e = l.length ? (son ? l[l.length - 1] : l[0]) : null; const r = e?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; }, [metin, son]);
    if (k) { await s.mouse.click(k.x, k.y, { button: dugme, clickCount: sayi }); return true; }
    await bekle(200);
  }
  throw new Error('bulunamadı: ' + metin);
}
