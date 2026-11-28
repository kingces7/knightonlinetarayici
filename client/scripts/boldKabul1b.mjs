// bold — kabul testi madde 1 (devam): oyundaki sayfada yürüme + kamera. Önce boldKabul1.mjs ile giriş yapılmış olmalı.
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan(); if (!s) throw new Error('oyun sayfası yok');
const hatalar = []; s.on('pageerror', (x) => hatalar.push('pageerror: ' + x.message.slice(0, 200))); s.on('console', (m) => { if (['error', 'warning'].includes(m.type())) hatalar.push(m.type() + ': ' + m.text().slice(0, 200)); });
const kam = () => s.evaluate(() => { const c = window.ke.kamera.kamera.position, o = window.ke.oyuncu; return { x: +o.konum.x.toFixed(1), z: +o.konum.y.toFixed(1), kam: [c.x, c.y, c.z].map((v) => +v.toFixed(1)), anim: o.model.aktifAd }; });
const k0 = await kam();
await s.evaluate(() => { const o = window.ke.oyuncu; o.yuruHedef = new o.konum.constructor(o.konum.x + 12, o.konum.y); }); await bekle(1200);
const ara = await kam(); await bekle(3000);
const k1 = await kam();
console.log('yürüme', JSON.stringify({ k0, ara, k1 }));
await s.screenshot({ path: `${GORSEL}/05-yuruyus.png` });
// klavye ile yürüme (W)
await s.keyboard.down('KeyW'); await bekle(1500); const w = await kam(); await s.keyboard.up('KeyW');
console.log('W tuşu 1,5 sn sonra', JSON.stringify(w));
await s.mouse.move(640, 360); await s.mouse.wheel(0, -400); await bekle(500); const ky2 = await kam();
await s.mouse.down({ button: 'right' }); await s.mouse.move(820, 360, { steps: 8 }); await s.mouse.up({ button: 'right' }); await bekle(500); const ky3 = await kam();
console.log('kamera tekerlek sonrası', JSON.stringify(ky2), '| sağ tuş sürükleme sonrası', JSON.stringify(ky3));
await s.screenshot({ path: `${GORSEL}/06-kamera.png` });
console.log('HATALAR', JSON.stringify(hatalar.slice(0, 15)));
await tarayici.close().catch(() => {});
