// Oyun ekranındaki güncelleme şeridi (çevrimdışı, görünmez Edge): orijinal üst duyuru penceresi, sağdan sola akan sarı yazı.
//   node scripts/rossGuncellemeTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();
const notlar = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../src/guncellemeler.json'), 'utf8'));
const metin = (l) => l.slice(0, 10).map((n) => n.metin).join('      •      ');

const { ctx, kapat } = await edgeAc({ en: 1600, boy: 900 });
const hatalar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
const oyunAc = async (s) => {
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForSelector('.ke-serit', { timeout: 120_000 });
  await bekle(1500);
};
const durum = (s) => s.evaluate(() => {
  const k = document.querySelector('.ke-serit'), kutu = k.querySelector('[data-kayan]'), yazi = kutu.querySelector('span');
  const resimler = [...k.querySelectorAll('*')].map((e) => e.getBoundingClientRect()).filter((r) => r.width && r.height);
  const ust = Math.min(...resimler.map((r) => r.top)), b = k.getBoundingClientRect(), h = window.ke.arayuz().hedefCubugu;
  return {
    adet: document.querySelectorAll('.ke-serit').length, metin: yazi.textContent, renk: getComputedStyle(yazi).color, boy: kutu.style.fontSize,
    tasma: getComputedStyle(kutu).overflow, ust, orta: (b.left + b.right) / 2, en: b.width, yaziSol: yazi.getBoundingClientRect().left,
    alt: b.bottom, hedefUst: parseFloat(h.el.style.top) + h.sinir()[1] * h.olcek,
  };
});
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  await oyunAc(s);
  let d = await durum(s);
  assert.equal(d.adet, 1);
  assert.equal(d.metin, metin(notlar));
  const zemin = () => s.evaluate(() => [...document.querySelectorAll('.ke-serit *')].map((e) => /ui_(elmo|karus)_main/.exec(e.style.backgroundImage)?.[1]).find(Boolean));
  assert.equal(await zemin(), 'elmo', 'El Morad şeridi yüklenmedi');
  assert.equal(d.renk, 'rgb(255, 255, 0)');
  assert.ok(!/\* 0\.\d+\)$/.test(d.boy), `yazı küçültülmüş: ${d.boy}`);
  assert.equal(d.tasma, 'hidden', 'yazı şeridin dışına taşıyor');
  assert.ok(d.ust >= -0.5 && Math.abs(d.orta - 800) < 3, `üstte ortada değil: ${d.ust} ${d.orta}`);
  assert.ok(d.hedefUst >= d.alt - 0.5, `hedef çerçevesi şeridin altında değil: ${d.hedefUst} < ${d.alt}`);
  const altinda = await s.evaluate(() => { const r = document.querySelector('.ke-serit').getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.tagName; });
  assert.equal(altinda, 'CANVAS', 'şerit tıklamayı kesiyor');
  await bekle(1000);
  assert.ok((await durum(s)).yaziSol < d.yaziSol, 'yazı sağdan sola akmıyor');
  await bekle(4000);
  await s.screenshot({ path: path.join(KLASOR, 'guncelleme-seridi.png') });
  await s.screenshot({ path: path.join(KLASOR, 'guncelleme-seridi-yakin.png'), clip: { x: 300, y: 0, width: 1000, height: 140 } });
  gecti('orijinal şerit üstte ortada, sarı yazı sağdan sola akıyor, hedef çerçevesi altında, tıklama oyuna geçiyor');

  await s.setViewportSize({ width: 1200, height: 800 });
  await bekle(800);
  const k = await durum(s);
  assert.ok(Math.abs(k.orta - 600) < 3 || k.orta > 600, `küçük ekranda yeri: ${k.orta}`);
  assert.ok(k.en <= d.en && k.hedefUst >= k.alt - 0.5);
  gecti('ekran küçülünce şerit yeniden yerleşiyor');

  await s.setViewportSize({ width: 1600, height: 900 });
  await s.evaluate(() => sessionStorage.setItem('ke.ulus', '1'));
  await oyunAc(s);
  assert.ok(await s.evaluate(() => [...document.querySelectorAll('.ke-serit *')].some((e) => /ui_karus_main/.test(e.style.backgroundImage))), 'Karus şeridi yüklenmedi');
  const ka = await durum(s);
  assert.ok(ka.renk === 'rgb(255, 255, 0)' && ka.ust >= -0.5 && ka.hedefUst >= ka.alt - 0.5, `Karus: ${JSON.stringify([ka.renk, ka.ust, ka.hedefUst, ka.alt])}`);
  await bekle(4000);
  await s.screenshot({ path: path.join(KLASOR, 'guncelleme-seridi-karus.png'), clip: { x: 300, y: 0, width: 1000, height: 140 } });
  gecti('Karus’ta Karus şeridi, aynı davranış');
  await s.route(/guncellemeler\.json/, (r) => r.fulfill({ contentType: 'application/javascript', body: `export default ${JSON.stringify(Array.from({ length: 12 }, (_, i) => ({ tarih: '2027-01-01', metin: `Not ${i + 1}` })))}` }));
  await oyunAc(s);
  d = await durum(s);
  assert.equal(d.metin, metin(Array.from({ length: 10 }, (_, i) => ({ metin: `Not ${i + 1}` }))));
  assert.equal(d.renk, 'rgb(255, 255, 0)');
  gecti('en çok 10 not, en yenisi başta');
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', String(e.stack).match(/Testi\.mjs:\d+/)?.[0], String(e.message).slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await bekle(100); await kapat(); }
