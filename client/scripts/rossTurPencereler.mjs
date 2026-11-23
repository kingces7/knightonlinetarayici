// Geliştirme aracı (ross): genel test turu — oyun içi pencereler, konsol hataları, Korece/bozuk karakter taraması (çevrimdışı mod). Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const konsol = []; s.on('console', (m) => { if (['error', 'warning'].includes(m.type())) konsol.push(`${m.type()}: ${m.text().slice(0, 200)}`); }); s.on('pageerror', (e) => konsol.push('pageerror: ' + e.message.slice(0, 200)));
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz');
await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(4000);
const r = {};
const kore = () => s.evaluate(() => { const bul = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const m = n.textContent.match(/[^\x00-\x7f]+/g); if (m && n.parentElement && getComputedStyle(n.parentElement).display !== 'none') bul.push(m.join('').slice(0, 20)); } return [...new Set(bul)].filter((x) => !/^[◀▶…•–—·°×]+$/.test(x)); });
const pen = async (ad, tus, dosya) => {
  await s.evaluate(() => window.ke.arayuz().genel.hepsiniKapat?.());
  await s.keyboard.press(tus); await s.waitForTimeout(1200);
  await s.screenshot({ path: `${k}/${dosya}.png` }); r[ad] = { korece: await kore() };
  await s.keyboard.press(tus); await s.waitForTimeout(300);
};
await s.screenshot({ path: `${k}/t3_hud.png` });
r.hud = { korece: await kore() };
for (const [ad, tus] of [['envanter', 'KeyI'], ['karakter', 'KeyC'], ['skill', 'KeyK'], ['harita', 'KeyM'], ['parti', 'KeyP'], ['friend', 'KeyU'], ['command', 'KeyH'], ['yama', 'KeyN']]) await pen(ad, tus, `t3_${ad}`);
// P kısayolu: parti penceresi açılmamalı
r.partiAcildi = await s.evaluate(() => window.ke.arayuz().genel.acik?.('re_el_party') ?? null);
// yama notları Türkçe mi
await s.keyboard.press('KeyN'); await s.waitForTimeout(500);
r.yamaMetin = await s.evaluate(() => { const e = [...document.querySelectorAll('*')].find((x) => /Yama|Patch/i.test(x.textContent ?? '') && x.children.length < 3); return e?.textContent?.slice(0, 120); });
await s.keyboard.press('KeyN');
r.konsol = konsol.slice(0, 20); r.konsolSayi = konsol.length;
console.log(JSON.stringify(r, null, 1)); await s.close(); await t.close();
