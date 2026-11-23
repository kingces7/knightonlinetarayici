// Geliştirme aracı (ross): genel test turu — NPC diyaloğundan mağaza/depo pencerelerini açar ve görüntüler. Yalnız kotest. Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const konsol = []; s.on('pageerror', (e) => konsol.push('pageerror ' + e.message.slice(0, 160))); s.on('console', (m) => { if (m.type() === 'error') konsol.push(m.text().slice(0, 160)); });
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(2500);
await s.evaluate(([h, p]) => window.ke.sunucuyaBaglan(h, p, undefined, undefined, async (y) => y.find((x) => x.ad === 'KoTestK').ad), [process.env.KO_HESAP, process.env.KO_SIFRE]); await s.waitForTimeout(4000);
const r = {};
for (const [ad, src, sec] of (process.argv[3] ? [['inn', 'Neria', 0]] : [['hera', 'Hera', 0], ['amon', 'Amon', 0], ['silah', 'Gargameth', 0], ['inn', 'Neria', 0], ['clanbank', 'Clan Bank', 0]])) {
  r[ad] = await s.evaluate(async ([src, sec]) => { const n = window.ke.npcler.find((x) => x.tanim.ad.includes(src)); if (!n) return 'npc yok'; window.ke.sunucuIsinla(n.konum.x + 2, n.konum.y); await new Promise((r) => setTimeout(r, 3500)); window.ke.npcTikla(n); await new Promise((r) => setTimeout(r, 1200)); { const d = window.ke.arayuz().diyalog; const b = d?.p?.bul?.(`btn_${sec}`)?.[0] ?? document.querySelector(`[data-id="btn_${sec}"]`); b?.click(); } await new Promise((r) => setTimeout(r, 400)); await new Promise((r) => setTimeout(r, 2500)); const a = window.ke.arayuz(); return { npcPencere: a.npcPencereAcik(), depo: a.acik.has('depo') }; }, [src, sec]);
  await s.screenshot({ path: `${k}/t5_${ad}_pencere.png` });
  await s.evaluate(() => window.ke.arayuz().npcPencereleriniKapat?.()); await s.waitForTimeout(500);
}
r.konsol = konsol.slice(0, 8); console.log(JSON.stringify(r)); await s.close(); await t.close();
