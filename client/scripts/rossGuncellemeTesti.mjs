// Oyun ekranındaki güncelleme notları (çevrimdışı, görünmez Edge): 10 satır, yeri, küçülme, yeniden açılma, uzun satır.
//   node scripts/rossGuncellemeTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { edgeAc, bekle } from './_bold.mjs';

const ADRES = process.env.KE_ADRES ?? 'http://localhost:5193';
const KLASOR = process.argv[2] ?? os.tmpdir();
const notlar = JSON.parse(readFileSync(path.resolve(import.meta.dirname, '../src/guncellemeler.json'), 'utf8'));

const { ctx, kapat } = await edgeAc({ en: 1600, boy: 900 });
const hatalar = [];
let adim = 0;
const gecti = (ad) => console.log(`GECTI ${++adim} ${ad}`);
const oyunAc = async (s) => {
  await s.goto(`${ADRES}/?giris=0&sessiz`);
  await s.waitForSelector('.ke-guncelleme', { timeout: 120_000 });
};
const durum = (s) => s.evaluate(() => {
  const k = document.querySelector('.ke-guncelleme'), ul = k.querySelector('ul'), r = k.getBoundingClientRect();
  return { adet: document.querySelectorAll('.ke-guncelleme').length, dugme: k.querySelector('button').textContent, acik: !ul.hidden, satirlar: [...ul.children].map((l) => l.textContent), uzun: ul.querySelectorAll('li.uzun').length, ust: r.top, sol: r.left, sag: r.right, alt: r.bottom };
});
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1600, height: 900 });
  s.setDefaultTimeout(120_000);
  s.on('pageerror', (e) => hatalar.push(e.message));
  await oyunAc(s);
  await bekle(3000);
  let d = await durum(s);
  assert.equal(d.adet, 1);
  assert.ok(d.acik && d.dugme.endsWith('▴'));
  assert.deepEqual(d.satirlar, notlar.slice(0, 10).map((n) => n.metin));
  const hedefAlti = await s.evaluate(() => { const a = window.ke.arayuz(), h = a.hedefCubugu; return parseFloat(h.el.style.top) + h.sinir()[3] * h.olcek; });
  assert.ok(d.ust >= hedefAlti, `hedef çerçevesinin altında değil: ${d.ust} < ${hedefAlti}`);
  assert.ok(Math.abs((d.sol + d.sag) / 2 - 800) < 3, 'ortada değil');
  const altinda = await s.evaluate(() => { const r = document.querySelector('.ke-guncelleme li:nth-child(3)').getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.tagName; });
  assert.equal(altinda, 'CANVAS', 'satırlar tıklamayı kesiyor');
  await s.screenshot({ path: path.join(KLASOR, 'guncelleme-acik.png') });
  gecti('oyunda 10 satır, en yeni üstte, hedef çerçevesinin altında, tıklama oyuna geçiyor');

  await s.waitForFunction(() => document.querySelector('.ke-guncelleme ul').hidden, null, { timeout: 40_000 });
  d = await durum(s);
  assert.ok(d.dugme.endsWith('▾') && d.alt - d.ust < 30);
  await s.screenshot({ path: path.join(KLASOR, 'guncelleme-kucuk.png') });
  await s.click('.ke-guncelleme button');
  assert.ok((await durum(s)).acik);
  await s.click('.ke-guncelleme button');
  assert.ok(!(await durum(s)).acik);
  gecti('30 sn sonra küçüldü; düğmeyle açılıp kapanıyor');

  await oyunAc(s);
  await bekle(500);
  assert.ok(!(await durum(s)).acik);
  await s.evaluate(() => localStorage.setItem('ke_guncelleme_goruldu', 'eski'));
  await oyunAc(s);
  assert.ok((await durum(s)).acik);
  gecti('görülmüş liste küçük başlıyor; yeni not gelince açık');

  const uzun = 'Çok uzun bir güncelleme notu: kutuya sığmayan satır sağdan sola kaymayı sürdürür ve tamamı okunabilir.';
  await s.route(/guncellemeler\.json/, (r) => r.fulfill({ contentType: 'application/javascript', body: `export default ${JSON.stringify([{ tarih: '2027-01-01', metin: uzun }, ...Array.from({ length: 11 }, (_, i) => ({ tarih: '2026-01-01', metin: `Not ${i + 1}` }))])}` }));
  await oyunAc(s);
  await bekle(2500);
  d = await durum(s);
  assert.equal(d.satirlar.length, 10);
  assert.deepEqual([d.satirlar[0], d.satirlar[9], d.uzun], [uzun, 'Not 9', 1]);
  const x = () => s.evaluate(() => document.querySelector('.ke-guncelleme li.uzun span').getBoundingClientRect().left);
  const x1 = await x(); await bekle(600); const x2 = await x();
  assert.ok(x2 < x1 || x2 > x1 + 200, `uzun satır kaymıyor: ${x1} → ${x2}`);
  gecti('11. ve sonrası gösterilmiyor; yalnız uzun satır kayıyor');
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', String(e.message).slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await bekle(100); await kapat(); }
