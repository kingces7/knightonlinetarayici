// Quest penceresi (U → Quest sekmesi, çevrimdışı, görünmez Edge): "Type"/"Zone"/"Time" sütun sekmeleri yok, içerik pencere dışına taşmıyor.
//   node scripts/rossGorevTesti.mjs [görüntü klasörü]   (Vite 5193'te açık olmalı)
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
  // çevrimdışı modda görev yok: uzun adlı (596, 519, 568) ve av hedefli (60, 62, 65) görevler taklit edilir; 1 = sürüyor, 2 = bitti
  await s.evaluate(() => { window.ke.arayuz().b.gorevler = () => [[596, 1], [519, 1], [568, 2], [60, 1], [62, 1], [65, 3], [517, 1], [518, 1], [67, 1], [70, 1], [78, 1], [80, 1], [83, 1], [85, 1], [86, 1], [87, 1]]; });
  await s.keyboard.press('KeyU'); await bekle(700);
  await s.evaluate(async () => { const a = window.ke.arayuz(); await a.sekmeGit('gorev', a.pencereler.durum); }); await bekle(1200);
  await goruntu('gorev.png');
  // görünür yazıların pencere (frame) içindeki yerleri
  const olc = () => s.evaluate(() => {
    const p = window.ke.arayuz().genel.pencere('re_el_page_quest'), k = p.el.getBoundingClientRect();
    const gorunur = (e) => { for (let x = e; x && x !== p.el; x = x.parentElement) if (getComputedStyle(x).display === 'none') return false; return true; };
    const kutu = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left - k.left), Math.round(b.top - k.top), Math.round(b.right - k.left), Math.round(b.bottom - k.top)]; };
    const yazi = (e) => ({ metin: e.textContent.trim(), kutu: kutu(e), tasma: e.scrollWidth > e.clientWidth + 1, ellipsis: getComputedStyle(e).textOverflow });
    const baslik = [...p.el.querySelectorAll('[data-id=group_quest] > .ui-yazi')].filter((e) => gorunur(e) && ['Type', 'Zone', 'Quest', 'Status', 'Time'].includes(e.textContent.trim())).map(yazi);
    const satir = [...p.el.querySelectorAll('[data-id^="group_quest_"]')].map((g) => ({ baslik: yazi(g.querySelector('[data-id=txt_quest_title]')), durum: yazi(g.querySelector('[data-id=txt_quest_status]')), tip: gorunur(g.querySelector('[data-id=txt_quest_type]')), bolge: gorunur(g.querySelector('[data-id=txt_quest_zone]')), zaman: gorunur(g.querySelector('[data-id=txt_quest_time]')), kutu: kutu(g) }));
    return { kok: [Math.round(k.left), Math.round(k.top), Math.round(k.width), Math.round(k.height), innerWidth, innerHeight], baslik, satir };
  });
  const r = await olc();
  assert.deepEqual(r.baslik.map((b) => b.metin), ['Quest', 'Status'], 'Type/Zone/Time başlıkları kalkmalıydı');
  assert.ok(r.satir.every((x) => !x.tip && !x.bolge && !x.zaman), 'satırlarda Type/Zone/Time yazısı görünüyor');
  gecti('Type, Zone ve Time başlıkları ve satır sütunları yok; Quest ve Status kaldı');
  const FRAME = 470; // pencere resminin sağ iç kenarı (el_page_quest.dxt 474'e kadar)
  for (const x of r.satir) {
    assert.ok(x.baslik.kutu[2] <= x.durum.kutu[0] + 1, `ad durum sütununa taşıyor: ${JSON.stringify([x.baslik, x.durum])}`);
    assert.ok(x.durum.kutu[2] <= FRAME && x.kutu[2] <= FRAME, `satır pencere dışına taşıyor: ${JSON.stringify(x)}`);
  }
  for (const b of r.baslik) assert.ok(b.kutu[2] <= FRAME, `başlık pencere dışına taşıyor: ${JSON.stringify(b)}`);
  // uzun ad küçülerek sığar (kullanıcı kararı 2026-12-06: kesilen yazı olmasın); tabanda hâlâ sığmayan kalırsa "…"
  const oranlar = await s.evaluate(() => [...window.ke.arayuz().genel.pencere('re_el_page_quest').el.querySelectorAll('[data-id=txt_quest_title]')].map((e) => +(/\* (0\.\d+)\)$/.exec(e.style.fontSize)?.[1] ?? 1)));
  const kisalan = r.satir.filter((x) => x.baslik.tasma);
  assert.ok(Math.min(...oranlar) < 1, 'uzun adlar küçülmeli');
  assert.ok(kisalan.every((x) => x.baslik.ellipsis === 'ellipsis'), 'sığmayan ad kalırsa "…" ile kısalmalı');
  gecti(`${r.satir.length} satır pencere içinde; ad durum sütunundan önce bitiyor (${oranlar.filter((o) => o < 1).length} uzun ad küçüldü, en küçük oran ${Math.min(...oranlar)}; ${kisalan.length} tanesi "…" ile kısalıyor)`);
  const a2 = await s.evaluate(() => { const b = window.ke.arayuz().genel.pencere('re_el_page_quest').bul('btn_selectquest00')[0]; return b.getAttribute('title'); });
  assert.match(a2, /Great Battle|Descendant|Regained|Hunt|hunting/);
  await s.evaluate(() => window.ke.arayuz().genel.pencere('re_el_page_quest').bul('btn_selectquest03')[0].click()); await bekle(1200);
  const d = await olc();
  assert.ok(d.kok[0] + d.kok[2] <= d.kok[4], `ayrıntı paneli ekran dışına taşıyor: ${d.kok}`);
  assert.ok(d.kok[1] + d.kok[3] <= d.kok[5] + 1, `pencere ekranın altına taşıyor: ${d.kok}`);
  await goruntu('gorev-ayrinti.png');
  gecti('ayrıntı paneli açıkken pencere ekran içinde');
  assert.deepEqual(hatalar, []);
} catch (e) { console.log('KALDI', e.message.slice(0, 900), JSON.stringify(hatalar.slice(0, 3))); process.exitCode = 1; }
finally { await kapat(); }
