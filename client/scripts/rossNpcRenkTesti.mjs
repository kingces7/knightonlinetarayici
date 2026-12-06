// NPC ad renkleri (görünmez Edge, çevrimdışı): orijinal MsgRecv_NPCIn kuralı: NPC'nin ulusu (K_NPC.byGroup) oyuncununkiyle aynıysa XRGB(192,192,255), değilse / tarafsızsa XRGB(255,128,128).
//   node scripts/rossNpcRenkTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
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
  await s.goto(`${ADRES}/?harita=14th_oldmoradon&giris=0&sessiz`);
  await s.waitForFunction(() => window.ke?.npcler?.length > 5, null, { timeout: 120_000 }); await bekle(2500);
  const renkler = (ulus) => s.evaluate((u) => {
    window.ke.oyuncu.ulus = u;
    return new Promise((bitti) => requestAnimationFrame(() => requestAnimationFrame(() => bitti(window.ke.npcler.map((n) => ({ ad: n.ad, grup: n.tanim.grup, renk: getComputedStyle(window.ke.hud.npcEtiketHaritasi.get(n)).color }))))));
  }, ulus);
  const DOST = 'rgb(192, 192, 255)', DIGER = 'rgb(255, 128, 128)';
  const sayilar = {};
  for (const ulus of [1, 2]) {
    const l = await renkler(ulus);
    for (const n of l) assert.equal(n.renk, n.grup === ulus ? DOST : DIGER, `ulus ${ulus}: ${n.ad} (grup ${n.grup}) rengi ${n.renk}`);
    sayilar[ulus] = [l.filter((n) => n.renk === DOST).length, l.filter((n) => n.renk === DIGER).length, new Set(l.map((n) => n.grup)).size];
    assert.ok(sayilar[ulus][0] > 0 && sayilar[ulus][1] > 0, `ulus ${ulus}: iki renk de görünmeli ${sayilar[ulus]}`);
  }
  gecti(`${(await renkler(1)).length} NPC: aynı ulus ${DOST}, öteki/tarafsız ${DIGER}; oyuncu ulusu değişince renkler döner (Karus: ${sayilar[1][0]}/${sayilar[1][1]}, El Morad: ${sayilar[2][0]}/${sayilar[2][1]})`);
  // görüntü: bir El Morad NPC'sinin yanına git (oyuncu El Morad), sonra bir tarafsızın
  await s.evaluate(() => { window.ke.oyuncu.ulus = 2; const n = window.ke.npcler.find((x) => x.tanim.grup === 2) ?? window.ke.npcler[0]; window.ke.oyuncu.konum.set(n.konum.x + 4, n.konum.y); });
  await bekle(2500);
  await s.screenshot({ path: path.join(KLASOR, 'npc-renk.png'), timeout: 30_000 }).catch((e) => console.warn('görüntü alınamadı', e.message.split('\n')[0]));
  assert.deepEqual(hatalar, []);
  console.log(`TAMAM ${adim} adım; sayfa hatası yok`);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
