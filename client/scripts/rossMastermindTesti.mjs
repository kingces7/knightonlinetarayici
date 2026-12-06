// Mastermind penceresi (görünmez Edge, çevrimdışı): ekranın ortasında açılır; envanter yanında ve üst üste binmez.
//   node scripts/rossMastermindTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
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
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.arayuz?.(), null, { timeout: 120_000 }); await bekle(3000);
  const ac = async (envSol) => {
    await s.evaluate((sol) => { const a = window.ke.arayuz(); a.mastermindKapat(); if (sol !== undefined) a.pencereler.envanter.el.style.left = sol + 'px'; a.mastermindAc('Mastermind', () => {}); }, envSol);
    await s.waitForFunction(() => document.querySelector('.ke-mm .ui-pencere, .ke-mm > *'), null, { timeout: 20_000 }); await bekle(900);
    return s.evaluate(() => {
      const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
      const a = window.ke.arayuz(), mm = document.querySelector('.ke-mm > *') ?? document.querySelector('.ke-mm');
      const e = a.pencereler.envanter, [l, u, rr, bb] = e.sinir(), k = e.olcek, g = r(e.el); // envanter öğesi saydam kenar boşluğu da içerir: yalnız görünen çerçeve alınır
      return { mm: r(mm), env: [g[0] + l * k, g[1] + u * k, g[0] + rr * k, g[1] + bb * k].map(Math.round), en: innerWidth, boy: innerHeight };
    });
  };
  for (const [en, boy] of [[1600, 900], [1366, 768], [1920, 1080]]) {
    await s.setViewportSize({ width: en, height: boy }); await bekle(500);
    const r = await ac();
    const [mx, my] = [(r.mm[0] + r.mm[2]) / 2, (r.mm[1] + r.mm[3]) / 2];
    assert.ok(Math.abs(mx - en / 2) <= 2, `${en}x${boy}: yatayda ortada değil: pencere merkezi ${mx}, ekran ${en / 2} (${JSON.stringify(r)})`);
    assert.ok(Math.abs(my - boy / 2) <= 2, `${en}x${boy}: dikeyde ortada değil: pencere merkezi ${my}, ekran ${boy / 2} (${JSON.stringify(r)})`);
    assert.ok(r.env[0] >= r.mm[2] - 1 || r.env[2] <= r.mm[0] + 1, `${en}x${boy}: envanter üst üste biniyor ${JSON.stringify(r)}`);
    assert.ok(r.env[2] <= en + 1 && r.env[3] <= boy + 1, `${en}x${boy}: envanter ekran dışında ${JSON.stringify(r)}`);
    await s.screenshot({ path: path.join(KLASOR, `mastermind-${en}.png`), timeout: 30_000 }).catch((e) => console.warn('görüntü alınamadı', e.message.split('\n')[0]));
    gecti(`${en}x${boy}: Mastermind ortada (merkez ${Math.round(mx)},${Math.round(my)}), envanter yanında ${JSON.stringify(r.env)}`);
  }
  // kullanıcı envanteri ortaya sürüklemişse üst üste binmesin: sağ kenara alınır
  await s.setViewportSize({ width: 1600, height: 900 }); await bekle(500);
  const k = await ac(600);
  assert.ok(k.env[0] >= k.mm[2] - 1 && k.env[2] <= 1601, `sürüklenmiş envanter üst üste biniyor ${JSON.stringify(k)}`);
  gecti('envanter ortaya sürüklenmişse sağ kenara alınır');
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
