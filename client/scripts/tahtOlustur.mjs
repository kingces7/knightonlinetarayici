// Geliştirme aracı: test hesabına 2 karakter (KoTestA, KoTestB) oluşturur (taht salonu / karakter seçimi testi için). Yalnız TEST hesabıyla: KO_HESAP=.. KO_SIFRE=..
import { chromium } from 'playwright-core';
const { KO_HESAP: h, KO_SIFRE: p } = process.env;
const t = await chromium.connectOverCDP(process.env.KO_CDP ?? 'http://127.0.0.1:9333');
const ctx = t.contexts()[0] ?? await t.newContext(); const s = await ctx.newPage();
await s.goto('http://localhost:5173/?giris=0'); await s.waitForFunction(() => window.ke, null, { timeout: 120000 }); await s.waitForTimeout(2000);
const r = await s.evaluate(async ([h, p, IRK]) => {
  let out = [];
  await window.ke.sunucuyaBaglan(h, p, undefined, undefined, async (yuvalar, araclar) => {
    for (const [i, ad, sinif, irk] of (IRK === '1' ? [[0, 'KoTestK', 101, 1], [1, 'KoTestL', 102, 2], [2, 'KoTestM', 103, 3]] : [[0, 'KoTestA', 201, 12], [1, 'KoTestB', 202, 12], [2, 'KoTestC', 204, 13]])) {
      if (!yuvalar.some((y) => y.ad === ad)) out.push(ad + ':' + await araclar.olustur({ yuva: yuvalar.findIndex((y) => !y.ad), ad, irk, sinif, yuz: 1, sac: 1, str: 75, sta: 65, dex: 60, int: 50, cha: 50 })), yuvalar = await araclar.yenile();
    }
    return yuvalar.find((y) => y.ad).ad;
  });
  await new Promise((r) => setTimeout(r, 1500)); return out;
}, [h, p, process.env.KO_IRK ?? '12']);
console.log(r); await s.close(); await t.close();
