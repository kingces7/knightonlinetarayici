// bold — kabul testi madde 1 (ek): açık alanda W tuşu yürüme, fare tekerleği zoom, 404 kaynak tespiti. boldKabulGiris.mjs sonrası.
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
const k404 = []; s.on('response', (x) => { if (x.status() >= 400) k404.push(`${x.status()} ${x.url().replace('http://localhost:5173', '').slice(0, 100)}`); });
await s.evaluate(() => window.ke.sunucuIsinla(340, 360)); await bekle(2500);
const dur = () => s.evaluate(() => { const o = window.ke.oyuncu, c = window.ke.kamera.kamera.position; return { x: +o.konum.x.toFixed(1), z: +o.konum.y.toFixed(1), anim: o.model.aktifAd, kam: c.toArray().map((v) => +v.toFixed(1)), mesafe: +c.distanceTo({ x: o.konum.x, y: c.y, z: -o.konum.y }).toFixed(1) }; });
const a = await dur(); await s.keyboard.down('KeyW'); await bekle(1500); const b = await dur(); await s.keyboard.up('KeyW'); await bekle(300);
console.log('W 1,5 sn:', JSON.stringify({ a, b }));
const c0 = await dur(); await s.mouse.move(640, 360); for (let i = 0; i < 4; i++) { await s.mouse.wheel(0, 300); await bekle(150); } await bekle(600); const c1 = await dur();
for (let i = 0; i < 8; i++) { await s.mouse.wheel(0, -300); await bekle(150); } await bekle(600); const c2 = await dur();
console.log('tekerlek geri/ileri: önce', c0.mesafe, '-> aşağı', c1.mesafe, '-> yukarı', c2.mesafe);
await s.screenshot({ path: `${GORSEL}/07-yurume-zoom.png` });
await s.reload(); await bekle(1000);
console.log('404:', JSON.stringify(k404));
await tarayici.close().catch(() => {});
