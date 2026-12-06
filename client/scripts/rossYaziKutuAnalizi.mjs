// Yazı boyutu çözümlemesi (ross, 2026-12-06; rapor: docs/raporlar/2026-12-06-ross-yazi-tipleri.md): orijinal UIF yazı kutularına hangi boyut çarpanı (px / b) uyuyor?
// Her sabit yazı (y.s) için, kutu genişliğine tek satırda sığabilecek en büyük px ÷ b oranı Verdana ve Arial ölçüleriyle bulunur; oranın dağılımı özetlenir.
// Orijinal formül (OpenKO DFont.cpp:91): px = b × 96/72 = 1,333·b. Bu çarpanla kutuya sığan yazı oranı rapordaki tabloyu verir.
//   node scripts/rossYaziKutuAnalizi.mjs   (Vite gerekmez; görünmez Edge açar)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { edgeAc } from './_bold.mjs';

const KLASOR = path.resolve(import.meta.dirname, '../../donusturulmus/web/arayuz');
const CIKTI = path.resolve(import.meta.dirname, '../../donusturulmus/rapor/ui-20261206/yazi-sigma.json');
const satirlar = [];
for (const f of readdirSync(KLASOR).filter((x) => x.endsWith('.json'))) {
  let j; try { j = JSON.parse(readFileSync(path.join(KLASOR, f), 'utf8').replace(/^﻿/, '')); } catch { continue; }
  const aile = f.startsWith('usko_') ? 'usko' : /^(re_|co_)/i.test(f) ? 'myko' : 'diger';
  const gez = (o) => { for (const c of o.c ?? []) { if (c.t === 6 && c.y && c.y.s && c.y.s.trim() && c.y.b > 0 && c.k) satirlar.push({ f, aile, s: c.y.s, b: c.y.b, bold: c.y.f & 1, ad: c.y.font, w: c.k[2] - c.k[0], h: c.k[3] - c.k[1] }); gez(c); } };
  gez(j.kok);
}
console.log('yazı sayısı:', satirlar.length);
const { ctx, kapat } = await edgeAc({ en: 800, boy: 600 });
try {
  const s = await ctx.newPage(); await s.goto('about:blank');
  const sonuc = await s.evaluate((satirlar) => {
    const c = document.createElement('canvas').getContext('2d');
    const olc = (m, kalin, aile) => { c.font = `${kalin ? 'bold ' : ''}100px ${aile}`; return c.measureText(m).width / 100; }; // 1 px'teki genişlik
    return satirlar.map((r) => {
      const tek = r.s.split(/\r?\n/).reduce((a, b) => (a.length > b.length ? a : b)); // en uzun satır
      return { ...r, rv: r.w / olc(tek, r.bold, 'Verdana') / r.b, ra: r.w / olc(tek, r.bold, 'Arial') / r.b };
    });
  }, satirlar);
  writeFileSync(CIKTI, JSON.stringify(sonuc));
  const yuzde = (d, p) => d[Math.min(d.length - 1, Math.floor(d.length * p))];
  const sigan = (d, k) => (d.filter((x) => x >= k).length / d.length * 100).toFixed(0);
  const ozet = (ad, kume, alan) => { const r = kume.map((x) => x[alan]).sort((a, b) => a - b); console.log(ad.padEnd(30), `n=${r.length}`.padEnd(9), alan, 'p5', yuzde(r, .05).toFixed(2), 'p25', yuzde(r, .25).toFixed(2), 'med', yuzde(r, .5).toFixed(2), '| kutuya sığan %: 1.15→', sigan(r, 1.15), ' 1.333→', sigan(r, 1.3333)); };
  const kisa = (r) => r.s.length >= 4 && r.h < r.b * 2.6; // kısa, tek satırlık etiketler (çok satırlı kutular hariç)
  const my = sonuc.filter((r) => r.aile === 'myko' && kisa(r)), us = sonuc.filter((r) => r.aile === 'usko' && kisa(r));
  ozet('usko (Arial ölçüsü)', us, 'ra'); ozet('usko (Verdana ölçüsü)', us, 'rv');
  ozet('myko, UIF adı Verdana', my.filter((r) => r.ad === 'Verdana'), 'rv');
  ozet('myko, UIF adı Arial', my.filter((r) => r.ad === 'Arial'), 'ra');
  ozet('myko, UIF adı Gulim (Verdana)', my.filter((r) => /^±¼¸²$/.test(r.ad)), 'rv');
  ozet('myko, hepsi (Verdana ölçüsü)', my, 'rv');
} finally { await kapat(); }
