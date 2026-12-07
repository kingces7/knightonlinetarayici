// Pencere yazı boyutunun önce/sonra karşılaştırması için ekran görüntüleri (ross, 2026-12-06): Character, Skill, Inventory, Store, Information + sohbet (görünmez Edge, çevrimdışı).
//   node scripts/rossYaziEkranTesti.mjs <ekran-klasoru> <onek>    (Vite 5193'te açık olmalı; dosyalar <onek>-durum.png vb.)
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? '.', ONEK = process.argv[3] ?? 'yazi';
mkdirSync(KLASOR, { recursive: true });
const { ctx, kapat } = await edgeAc({ en: 1600, boy: 900 });
const hatalar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120_000 }); await bekle(3000);
  // açık pencerelerde (gerçek veriyle yazılmış) kutusuna sığmayan .ui-yazi öğeleri
  const tasan = () => s.evaluate(() => [...document.querySelectorAll('.ui-yazi')].flatMap((el) => {
    const sp = el.querySelector('span'), m = sp?.textContent ?? ''; if (!m.trim() || el.offsetParent === null || !el.clientWidth || !el.clientHeight) return [];
    const r = document.createRange(); r.selectNodeContents(sp); const t = r.getBoundingClientRect(), cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
    const tek = cs.whiteSpace === 'nowrap', kw = el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0), kh = el.clientHeight;
    const k = el.closest('.ui-pencere'); const o = k ? (new DOMMatrix(getComputedStyle(k).transform).a || 1) * (parseFloat(getComputedStyle(k).scale) || 1) : 1; // pencere ölçeği: ölçüler ölçekli çıkar
    const w = t.width / o, h = t.height / o;
    return (tek ? w > kw + 0.5 : h > kh + 1.5 + fs * 0.1 && h > fs * 1.65) ? [`${el.dataset.id ?? '?'} "${m.slice(0, 30)}" ${fs.toFixed(1)}px kutu ${kw}x${kh} yazı ${w.toFixed(0)}x${h.toFixed(0)}`] : [];
  }));
  const gor = async (ad, ac, kapa) => {
    await s.evaluate(ac); await bekle(1200);
    const t = await tasan(); if (t.length) console.log(`TASAN ${ad}: ${t.length}\n  ${t.join('\n  ')}`);
    await s.screenshot({ path: `${KLASOR}/${ONEK}-${ad}.png` });
    await s.evaluate(kapa); await bekle(300);
    gecti(`${ad} görüntüsü alındı`);
  };
  await gor('durum', () => window.ke.arayuz().ac('durum', true), () => window.ke.arayuz().ac('durum', false));
  await gor('beceri', () => window.ke.arayuz().ac('beceri', true), () => window.ke.arayuz().ac('beceri', false));
  await gor('envanter', () => window.ke.arayuz().ac('envanter', true), () => window.ke.arayuz().ac('envanter', false));
  // mağaza: çevrimdışı modda satıcı NPC'sine tıklanır (magazaGorunum.mjs ile aynı yol)
  const magaza = await s.evaluate(() => { const n = window.ke.npcler?.find((x) => x.tanim.satis > 0); if (!n) return false; window.ke.oyuncu.altin = 50000; window.ke.npcTikla(n); return true; });
  if (magaza) { await bekle(2500); const tm = await tasan(); if (tm.length) console.log(`TASAN magaza: ${tm.length}\n  ${tm.join('\n  ')}`); await s.screenshot({ path: `${KLASOR}/${ONEK}-magaza.png` }); gecti('satıcı diyaloğu görüntüsü alındı');
    await s.locator('[data-id=btn_0]:visible').first().click(); await bekle(2500); // diyaloğun ilk düğmesi "I want to trade." → Store penceresi
    const ts = await tasan(); if (ts.length) console.log(`TASAN store: ${ts.length}\n  ${ts.join('\n  ')}`);
    await s.screenshot({ path: `${KLASOR}/${ONEK}-store.png` }); gecti('store görüntüsü alındı'); } else console.log('ATLANDI magaza: satıcı NPC yok');
  await s.evaluate(() => {
    const a = window.ke.arayuz();
    for (let i = 0; i < 6; i++) a.sohbetYaz(`[Normal] Oyuncu${i}: Merhaba bu bir deneme sohbet satırı. Satır ${i}`, '#ffffff');
    for (let i = 0; i < 6; i++) a.bilgiMesaji(`Information satırı ${i}: Item upgrade succeeded. Experience Points 12345 / 67890`, 'bilgi');
  });
  await bekle(500);
  await s.screenshot({ path: `${KLASOR}/${ONEK}-bilgi-sohbet.png`, clip: { x: 0, y: 600, width: 1600, height: 300 } });
  gecti('information + sohbet görüntüsü alındı');
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
