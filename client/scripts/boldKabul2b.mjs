// bold — kabul testi madde 2: Gargameth'e gidip NPC'ye gerçek fare tıklamasıyla mağaza aç
import { baglan, bekle, GORSEL } from './boldKabulOrtak.mjs';
const { tarayici, s } = await baglan();
await s.evaluate(() => window.ke.sunucuIsinla(398.5, 375)); await bekle(2500);
const nokta = (ad) => s.evaluate((ad) => { const n = window.ke.npcler.find((n) => n.ad.includes(ad)); const v = n.grup.position.clone(); v.y += 1.2; v.project(window.ke.kamera.kamera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, onde: v.z < 1 }; }, ad);
const p = await nokta('Gargameth'); console.log('ekran noktası', JSON.stringify(p));
await s.screenshot({ path: `${GORSEL}/10-gargameth-once.png` });
await s.mouse.click(p.x, p.y, { button: 'right' }); await bekle(1800);
await s.screenshot({ path: `${GORSEL}/11-gargameth-diyalog.png` });
console.log('diyalog/pencere:', await s.evaluate(() => [...document.querySelectorAll('.ui-yazi')].map((x) => x.textContent.trim()).filter(Boolean).slice(0, 30).join(' | ')));
await tarayici.close().catch(() => {});
