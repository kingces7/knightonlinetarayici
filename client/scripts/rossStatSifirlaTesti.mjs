// Karakter (stat) penceresi "Reset Stat" düğmesi (görünmez Edge, çevrimdışı): görünür, pencere içinde, tıklanınca yerel sıfırlama çalışır.
//   node scripts/rossStatSifirlaTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();
const { ctx, kapat } = await edgeAc({ en: 1600, boy: 900 });
const hatalar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  const goruntu = (ad) => s.screenshot({ path: path.join(KLASOR, ad), timeout: 30_000 }).catch((e) => console.warn('görüntü alınamadı:', ad, e.message.split('\n')[0]));
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120_000 }); await bekle(3000);
  await s.keyboard.press('KeyU'); await bekle(1200);
  await goruntu('stat.png');
  const kutular = () => s.evaluate(() => {
    const p = window.ke.arayuz().pencereler.durum, k = p.el.getBoundingClientRect(), r = (e) => { const b = e.getBoundingClientRect(); return [b.left - k.left, b.top - k.top, b.right - k.left, b.bottom - k.top].map(Math.round); };
    const d = p.alan('btn_reset_stat'), perks = p.alan('btn_perks'), p0 = p.alan('btn_str');
    return { pencere: [Math.round(k.width), Math.round(k.height)], btn: r(d), gorunur: d.offsetWidth > 0 && getComputedStyle(d).display !== 'none', yazi: d.textContent.trim(), tikla: getComputedStyle(d).pointerEvents, perks: perks ? perks.offsetWidth > 0 : false, str: r(p0), merkez: (() => { const b = d.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; })() };
  });
  const k0 = await kutular();
  assert.equal(k0.gorunur, true, 'Reset Stat görünmüyor');
  assert.equal(k0.yazi, 'Reset Stat');
  assert.equal(k0.perks, false, 'Perks gizli kalmalı');
  assert.notEqual(k0.tikla, 'none');
  assert.ok(k0.btn[0] >= 0 && k0.btn[2] <= k0.pencere[0] && k0.btn[1] >= 0 && k0.btn[3] <= k0.pencere[1], `düğme pencere dışında ${JSON.stringify(k0)}`);
  assert.ok(k0.btn[3] <= k0.str[1], `düğme STR satırına biniyor ${JSON.stringify(k0)}`);
  gecti(`Reset Stat görünür, pencere içinde (${k0.btn}), Perks gizli`);
  // çevrimdışı: bir puan STR'ye verilir, Reset Stat geri alır (yerel yol; sunucu oturumunda main.ts statSunucu('reset') devralır)
  const durum = () => s.evaluate(() => { const o = window.ke.oyuncu; return { str: o.stat.str, bonus: o.bonusPuan }; });
  const once = await durum();
  await s.evaluate(() => { window.ke.oyuncu.bonusPuan = 5; });
  await s.evaluate(() => window.ke.arayuz().pencereler.durum.alan('btn_str').click()); await bekle(300);
  const arti = await durum();
  assert.deepEqual(arti, { str: once.str + 1, bonus: 4 }, 'P düğmesi bir puan harcamalıydı');
  await s.mouse.click(...k0.merkez); await bekle(400);
  assert.deepEqual(await durum(), { str: once.str, bonus: 5 }, 'Reset Stat puanı geri vermedi');
  gecti('P ile verilen puan Reset Stat ile geri alınır (bonus 4 → 5)');
  await s.mouse.click(...k0.merkez); await bekle(300);
  assert.deepEqual(await durum(), { str: once.str, bonus: 5 }, 'puan yokken Reset Stat bir şey değiştirmemeli');
  gecti('verilmiş puan yokken tıklamak zararsız');
  await goruntu('stat.png');
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
