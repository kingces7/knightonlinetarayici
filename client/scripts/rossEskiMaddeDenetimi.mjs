// Geliştirme aracı (ross): YAPILACAKLAR.md'deki eski açık arayüz maddelerinin denetimi (görev çubuğu düğmeleri, hotkey, skill/durum/envanter pencereleri, dost listesi). Yalnız kotest. Edge CDP 9333.
import { chromium } from 'playwright-core';
const k = process.argv[2];
const t = await chromium.connectOverCDP('http://127.0.0.1:9333');
const s = await (t.contexts()[0] ?? await t.newContext()).newPage();
const hata = []; s.on('pageerror', (e) => hata.push(e.message));
await s.setViewportSize({ width: 1600, height: 900 });
await s.goto('http://localhost:5173/?giris=0&sessiz'); await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 180000 }); await s.waitForTimeout(2500);
await s.evaluate(([h, p]) => window.ke.sunucuyaBaglan(h, p, undefined, undefined, async (y) => y.find((x) => x.ad === 'KoTestK').ad), [process.env.KO_HESAP, process.env.KO_SIFRE]); await s.waitForTimeout(4000);
const r = {};
const acikPencereler = () => s.evaluate(() => [...document.querySelectorAll('.ui-pencere:not(.kapali)')].filter((e) => e.offsetWidth > 20 && getComputedStyle(e).display !== 'none').map((e) => (e.innerText || '').split('\n').filter(Boolean)[0] ?? '?').filter((x) => !/^\d+\/\d+$/.test(x)).slice(0, 8));
const tikla = (id) => s.evaluate((id) => { const e = [...document.querySelectorAll(`[data-id="${id}"]`)].find((x) => x.offsetWidth > 0); if (!e) return false; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, id);
const kapatHepsi = async () => { await s.evaluate(() => { const a = window.ke.arayuz(); a.genel.hepsiniKapat?.(); for (const n of ['durum', 'beceri', 'envanter']) a.ac?.(n, false); }); await s.waitForTimeout(300); };
r.cubuk = {};
for (const id of ['btn_map', 'btn_inventory', 'btn_character', 'btn_skill', 'btn_party', 'btn_invite', 'btn_command', 'btn_exit', 'btn_option']) {
  const c = await tikla(id); if (!c) { r.cubuk[id] = 'düğme yok'; continue; }
  const once = await s.evaluate(() => window.__m?.length ?? 0);
  await s.mouse.click(c[0], c[1]); await s.waitForTimeout(700);
  r.cubuk[id] = { acik: await acikPencereler() };
  await s.screenshot({ path: `${k}/eski_${id}.png` }); await kapatHepsi();
}
// hotkey (ortadaki 4 simge)
r.hotkey = await s.evaluate(() => [...document.querySelectorAll('[data-id^="hotkey"],[data-id^="btn_hot"],[data-id*="Hot"]')].map((e) => e.dataset.id).slice(0, 8));
// durum penceresi değerleri
await s.keyboard.press('KeyU'); await s.waitForTimeout(800);
r.durum = await s.evaluate(() => { const p = window.ke.arayuz().pencereler.durum; return [...p.el.querySelectorAll('.ui-yazi span')].filter((e) => e.offsetParent).map((e) => e.textContent.trim()).filter(Boolean).slice(0, 60); });
await s.screenshot({ path: `${k}/eski_durum.png` });
// dost sekmesi
const f = await tikla('btn_friend'); if (f) { await s.mouse.click(f[0], f[1]); await s.waitForTimeout(600); await s.screenshot({ path: `${k}/eski_dost.png` }); }
await kapatHepsi();
// skill penceresi sekmeleri
await s.keyboard.press('KeyK'); await s.waitForTimeout(800);
r.skill = await s.evaluate(() => { const p = window.ke.arayuz().pencereler.beceri; return { sekmeler: [...p.el.querySelectorAll('.ui-yazi span')].filter((e) => e.offsetParent).map((e) => e.textContent.trim()).filter(Boolean).slice(0, 16), simge: p.el.querySelectorAll('[style*="url("]').length }; });
await s.screenshot({ path: `${k}/eski_skill.png` }); await kapatHepsi();
// envanter: ekipman yuvaları
await s.keyboard.press('KeyI'); await s.waitForTimeout(800);
r.envanter = await s.evaluate(() => ({ ekipmanDolu: window.ke.oyuncu.ekipman.filter(Boolean).length, yuvaToplam: window.ke.oyuncu.ekipman.length, surukleKodu: typeof window.ke.arayuz().b.esyaTasi }));
await s.screenshot({ path: `${k}/eski_envanter.png` }); await kapatHepsi();
// bilgi penceresi taşması: çok uzun satır yaz
r.bilgiTasma = await s.evaluate(() => { const h = window.ke.hud; h.mesaj('A'.repeat(120) + ' ' + 'wordwordword '.repeat(25), 'sistem'); h.mesaj('Veryveryverylongwithoutspaces' + 'x'.repeat(150), 'sistem'); const p = window.ke.arayuz().bilgi; const kutu = [...p.el.querySelectorAll('*')].find((e) => e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 100); return { tasan: !!kutu, ad: kutu?.className ?? null }; });
await s.waitForTimeout(400); await s.screenshot({ path: `${k}/eski_bilgi.png`, clip: { x: 1280, y: 660, width: 320, height: 180 } });
r.hata = hata; console.log(JSON.stringify(r, null, 1)); await s.close(); await t.close();
