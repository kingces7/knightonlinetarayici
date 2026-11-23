// Geliştirme aracı (ross): davet penceresi (Accept/Decline/Enter/Esc/süre dolması/ikinci davet) görsel + işlev testi. Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const hata = []; s.on('pageerror', (e) => hata.push(e.message));
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(3000);
const r = {};
const ac = (sure = 30) => s.evaluate(async (sure) => { const { davetGoster } = await import('/src/arayuz/davetPenceresi.ts'); window.__s = []; await davetGoster(document.body, { baslik: 'Party Invitation', mesaj: 'KoTestK invites you to a party.', sure, sonuc: (x) => window.__s.push(x) }); }, sure);
const acik = () => s.evaluate(() => !![...document.querySelectorAll('.ui-pencere')].find((e) => e.innerText.includes('invites you')));
const sonuc = () => s.evaluate(() => window.__s);
await ac(); await s.waitForTimeout(700); await s.screenshot({ path: `${k}/c_davet.png`, clip: { x: 540, y: 200, width: 520, height: 260 } });
// Accept düğmesine gerçek fare tıklaması
const kutu = await s.evaluate(() => { const e = [...document.querySelectorAll('.ui-pencere')].find((x) => x.innerText.includes('invites you')); const b = e.querySelector('[data-id="btn_yes"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
await s.mouse.click(kutu[0], kutu[1]); await s.waitForTimeout(300); r.acceptTik = { sonuc: await sonuc(), kapandi: !(await acik()) };
await ac(); await s.waitForTimeout(300);
const kutu2 = await s.evaluate(() => { const e = [...document.querySelectorAll('.ui-pencere')].find((x) => x.innerText.includes('invites you')); const b = e.querySelector('[data-id="btn_no"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
await s.mouse.move(kutu2[0], kutu2[1]); await s.waitForTimeout(150); await s.screenshot({ path: `${k}/c_davet_hover.png`, clip: { x: 540, y: 200, width: 520, height: 260 } });
await s.mouse.click(kutu2[0], kutu2[1]); await s.waitForTimeout(300); r.declineTik = { sonuc: await sonuc(), kapandi: !(await acik()) };
await ac(); await s.keyboard.press('Enter'); await s.waitForTimeout(200); r.enter = await sonuc();
await ac(); await s.keyboard.press('Escape'); await s.waitForTimeout(200); r.esc = { sonuc: await sonuc(), exitMenuAcildi: await s.evaluate(() => !![...document.querySelectorAll('.ui-pencere')].find((e) => e.innerText.includes('Run option'))) };
await ac(3); await s.waitForTimeout(3600); r.sure = { sonuc: await sonuc(), kapandi: !(await acik()) };
await ac(); await ac(); await s.waitForTimeout(300); r.ikinci = { eskiRed: await sonuc(), tekPencere: await s.evaluate(() => [...document.querySelectorAll('.ui-pencere')].filter((e) => e.innerText.includes('invites you')).length) };
r.hata = hata; console.log(JSON.stringify(r)); await s.close(); await t.close();
