// Geliştirme aracı (ross): dost ekleme kutusu (tarayıcı prompt() yerine oyunun MessageBox'ı): yazma, Enter, Esc, Cancel, tekrar ad, kısayol sızıntısı. Çevrimdışı. Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const hata = []; s.on('pageerror', (e) => hata.push(e.message)); let diyalog = 0; s.on('dialog', async (d) => { diyalog++; await d.dismiss(); });
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(2500);
await s.evaluate(async () => { try { localStorage.removeItem('ke_dostlar'); } catch {} await window.ke.arayuz().genel.ac('re_el_page_friend'); });
await s.waitForTimeout(800);
const ekle = () => s.evaluate(() => { const b = [...document.querySelectorAll('[data-id="btn_add"]')].find((x) => x.offsetWidth > 0); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
const kutuAcik = () => s.evaluate(() => !![...document.querySelectorAll('.ui-pencere')].find((e) => e.innerText.includes('Enter the name of the friend')));
const dostlar = () => s.evaluate(() => JSON.parse(localStorage.getItem('ke_dostlar') ?? '[]').map((f) => f.ad));
const r = {};
let c = await ekle(); await s.mouse.click(c[0], c[1]); await s.waitForTimeout(500);
r.acildi = await kutuAcik(); r.odak = await s.evaluate(() => document.activeElement?.tagName);
await s.keyboard.type('KoTestFriend'); await s.screenshot({ path: `${k}/dost_ekle.png`, clip: { x: 560, y: 220, width: 480, height: 220 } });
r.envanterAcilmadi = !(await s.evaluate(() => window.ke.arayuz().acik.has('envanter'))); // "I" harfi yazarken envanter açılmamalı
await s.keyboard.press('Enter'); await s.waitForTimeout(300); r.enter = { kapandi: !(await kutuAcik()), dostlar: await dostlar() };
c = await ekle(); await s.mouse.click(c[0], c[1]); await s.waitForTimeout(400); await s.keyboard.type('Bob'); await s.keyboard.press('Escape'); await s.waitForTimeout(300);
r.esc = { kapandi: !(await kutuAcik()), dostlar: await dostlar(), cikisMenusu: await s.evaluate(() => !![...document.querySelectorAll('.ui-pencere')].find((e) => e.innerText.includes('Run option'))) };
c = await ekle(); await s.mouse.click(c[0], c[1]); await s.waitForTimeout(400); await s.keyboard.type('kotestfriend'); await s.keyboard.press('Enter'); await s.waitForTimeout(300);
r.tekrar = { dostlar: await dostlar(), mesaj: await s.evaluate(() => (window.ke.arayuz().bilgiListe?.kanallar?.get('bilgi')?.el.innerText ?? document.body.innerText).match(/already on your friend list/)?.[0] ?? null) };
c = await ekle(); await s.mouse.click(c[0], c[1]); await s.waitForTimeout(400);
const no = await s.evaluate(() => { const e = [...document.querySelectorAll('.ui-pencere')].find((x) => x.innerText.includes('Enter the name')); const b = e.querySelector('[data-id="btn_no"]').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
await s.mouse.click(no[0], no[1]); await s.waitForTimeout(300); r.cancel = !(await kutuAcik());
await s.screenshot({ path: `${k}/dost_liste.png` });
r.tarayiciKutusu = diyalog; r.hata = hata; console.log(JSON.stringify(r)); await s.close(); await t.close();
