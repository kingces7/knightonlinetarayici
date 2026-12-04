// bold — kabul testi madde 1: giriş ekranı → taht salonu → oyuna giriş. KO_HESAP/KO_SIFRE ortam değişkeni (varuna).
import fs from 'node:fs';
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
import { tahttaSec } from './_bold.mjs';
const h = process.env.KO_HESAP, p = process.env.KO_SIFRE; if (h !== 'varuna' || !p) throw new Error('KO_HESAP=varuna ve KO_SIFRE gerekli');
const { tarayici, ctx } = await baglan();
const s = ctx.pages()[0] ?? await ctx.newPage(); await s.setViewportSize({ width: 1280, height: 720 });
const hatalar = []; s.on('pageerror', (x) => hatalar.push('pageerror: ' + x.message.slice(0, 200))); s.on('console', (m) => { if (['error', 'warning'].includes(m.type())) hatalar.push(m.type() + ': ' + m.text().slice(0, 200)); });
const kirik = new Set(); s.on('response', (x) => { if (x.status() >= 400) kirik.add(`${x.status()} ${x.url().replace('http://localhost:5173', '').slice(0, 90)}`); });
await s.evaluate(() => window.ke?.sunucudanAyril?.()).catch(() => {}); await bekle(4000);
const t0 = Date.now();
await s.goto('http://localhost:5173/?unut=1&giris=1&sessiz'); await s.evaluate(() => { try { sessionStorage.clear(); localStorage.clear(); } catch { /* yok */ } });
await s.goto('http://localhost:5173/?giris=1&sessiz');
await s.waitForSelector('input[type=password]', { timeout: 120000 });
console.log('giriş ekranı hazır', (Date.now() - t0) / 1000, 'sn');
await s.screenshot({ path: `${GORSEL}/01-giris-ekrani.png` });
await s.fill('input[autocomplete=username]', h); await s.fill('input[type=password]', p); await s.keyboard.press('Enter'); await bekle(1500); await s.dblclick('[data-sunucu]');
await s.locator('[data-id=btn_right]').last().waitFor({ timeout: 90000 }); await bekle(3000);
console.log('taht salonu hazır', (Date.now() - t0) / 1000, 'sn');
await s.screenshot({ path: `${GORSEL}/02-taht-salonu.png` });
console.log('tahtta varuna:', await tahttaSec(s, /varuna/));
await s.screenshot({ path: `${GORSEL}/03-taht-varuna.png` });
const t1 = Date.now(); await s.keyboard.press('Enter');
for (let i = 0; i < 600; i++) { const r = await s.evaluate(() => !document.body.dataset.girisAcik && !!window.ke?.oyuncu && !!window.ke?.benimBilgi && !document.getElementById('yukleniyor')).catch(() => false); if (r) break; await bekle(100); }
console.log('oyuna giriş', (Date.now() - t1) / 1000, 'sn');
await bekle(3000);
console.log(JSON.stringify(await s.evaluate(() => { const o = window.ke.oyuncu; return { ad: o.ad, sinif: o.sinif, seviye: o.seviye, x: +o.konum.x.toFixed(1), z: +o.konum.y.toFixed(1), harita: new URL(location.href).searchParams.get('harita'), durum: window.ke.sunucuDurumu(), canavar: window.ke.canavarlar.length, npc: window.ke.npcler.length }; })));
await s.screenshot({ path: `${GORSEL}/04-moradon-giris.png` });
// yürüme + kamera
const k0 = await s.evaluate(() => ({ x: window.ke.oyuncu.konum.x, z: window.ke.oyuncu.konum.y, kx: window.ke.kamera.kamera.position.x, ky: window.ke.kamera.kamera.position.y, kz: window.ke.kamera.kamera.position.z }));
await s.evaluate(() => { const o = window.ke.oyuncu; o.yuruHedef = new o.konum.constructor(o.konum.x + 12, o.konum.y); }); await bekle(3500);
const k1 = await s.evaluate(() => ({ x: window.ke.oyuncu.konum.x, z: window.ke.oyuncu.konum.y, kx: window.ke.kamera.kamera.position.x, ky: window.ke.kamera.kamera.position.y, kz: window.ke.kamera.kamera.position.z, anim: window.ke.oyuncu.model.aktifAd }));
console.log('yürüme', JSON.stringify({ k0, k1 }));
await s.screenshot({ path: `${GORSEL}/05-yuruyus.png` });
// kamera: fare tekerleği (yakınlaştırma) ve sağ tuşla döndürme
await s.mouse.move(640, 360); await s.mouse.wheel(0, -400); await bekle(500); const ky2 = await s.evaluate(() => window.ke.kamera.kamera.position.toArray().map((x) => +x.toFixed(1)));
await s.mouse.down({ button: 'right' }); await s.mouse.move(800, 360, { steps: 8 }); await s.mouse.up({ button: 'right' }); await bekle(500); const ky3 = await s.evaluate(() => window.ke.kamera.kamera.position.toArray().map((x) => +x.toFixed(1)));
console.log('kamera tekerlek sonrası', ky2, 'sağ tuş sürükleme sonrası', ky3);
await s.screenshot({ path: `${GORSEL}/06-kamera.png` });
console.log('HATALAR', JSON.stringify(hatalar.slice(0, 15)), 'HTTP', JSON.stringify([...kirik].slice(0, 10)));
await tarayici.close().catch(() => {}); // CDP bağlantısını bırakır; Edge açık kalır
