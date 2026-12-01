// Harita düzenleyici otomatik testi (sessiz, görünmez Edge). Vite çalışırken: node scripts/duzenleyiciTesti.mjs [ekran-görüntüsü-klasörü]
// Kaydedilen dosya testin sonunda SİLİNİR; harita-duzenlemeleri/14th_oldmoradon.json zaten varsa test başlamaz (kullanıcı düzenlemesi ezilmesin).
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const klasor = process.argv[2];
const dosya = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'harita-duzenlemeleri', '14th_oldmoradon.json');
if (fs.existsSync(dosya)) { console.log('DURDU: düzenleme dosyası zaten var, test ezmesin:', dosya); process.exit(2); }
const sonuc = [];
const kontrol = (ad, tamam, ayrinti = '') => { sonuc.push(tamam); console.log(`${tamam ? 'GEÇTİ' : 'KALDI'}  ${ad}${ayrinti ? ' — ' + ayrinti : ''}`); };

const PORT = process.env.KE_PORT ?? '5173', TABAN = `http://localhost:${PORT}`, U = `${TABAN}/__duzenleme/14th_oldmoradon`;
const gonder = (govde, baslik = {}) => fetch(U, { method: 'POST', headers: { 'Content-Type': 'application/json', ...baslik }, body: typeof govde === 'string' ? govde : JSON.stringify(govde) });
const gecerli = { surum: 1, harita: '14th_oldmoradon', nesneler: { degisti: [], silindi: [], eklendi: [] } };
const DZ = { konum: [1, 2, 3], donus: [0, 0, 0, 1], olcek: [1, 1, 1] };
// Uç nokta: dosya yokken 204, geçersiz içerik diske yazılmaz (400)
kontrol('Dosya yokken GET 204', (await fetch(U)).status === 204);
for (const [ad, govde] of [['şema dışı (bold örneği)', { npc: 'metin', nesneler: { degisti: ['x', null], silindi: [{}], eklendi: [1] } }], ['dönme sıfır', { ...gecerli, nesneler: { ...gecerli.nesneler, degisti: [{ id: 1, ...DZ, donus: [0, 0, 0, 0] }] } }], ['ölçek sıfır', { ...gecerli, nesneler: { ...gecerli.nesneler, degisti: [{ id: 1, ...DZ, olcek: [0, 1, 1] }] } }], ['null öğe', { ...gecerli, nesneler: { ...gecerli.nesneler, eklendi: [null] } }], ['başka harita', { ...gecerli, harita: 'arena' }]]) kontrol(`Geçersiz POST reddedilir: ${ad}`, (await gonder(govde)).status === 400);
kontrol('Bozuk % kodlama 400 (500 değil)', (await fetch(`${TABAN}/__duzenleme/%E0%A4%A`)).status === 400);
kontrol('Yabancı Host 403', await new Promise((c) => { import('node:http').then(({ default: h }) => { const i = h.request({ host: 'localhost', port: Number(PORT), path: '/__duzenleme/14th_oldmoradon', headers: { Host: 'evil.example' } }, (y) => { y.resume(); c(y.statusCode === 403); }); i.on('error', () => c(false)); i.end(); }); }));
kontrol('Geçersiz istekler dosya yazmadı', !fs.existsSync(dosya));

const t = await chromium.launch({ channel: 'msedge', args: ['--use-angle=d3d11'] });
const s = await t.newPage({ viewport: { width: 1200, height: 800 } });
const hatalar = []; s.on('pageerror', (e) => hatalar.push(e.message));
try {
  await s.goto(`${TABAN}/duzenleyici.html`);
  await s.waitForFunction(() => window.duzenleyici, null, { timeout: 120000 });
  await s.waitForTimeout(1500);
  const bilgi = await s.evaluate(() => { const d = window.duzenleyici; return { kutuphane: d.kutuphane().length, kirli: d.kirli, arac: d.arac }; });
  kontrol('Moradon açıldı, kütüphane dolu, temiz başlangıç', bilgi.kutuphane > 100 && !bilgi.kirli, JSON.stringify(bilgi));
  await s.waitForTimeout(500);
  const ist = await s.evaluate(() => new Promise((c) => requestAnimationFrame(() => requestAnimationFrame(() => c(window.duzenleyici.cizimIstatistigi())))));
  kontrol('Örnekli çizim: çizim çağrısı < 600 (önceden 2676)', ist.cagri > 0 && ist.cagri < 600, JSON.stringify(ist));

  // Nesneyi koda göre seç, taşı
  const once = await s.evaluate(() => { const d = window.duzenleyici; d.sec('nesne', '1'); return d.secili; });
  kontrol('Nesne seçildi (kimlik 1)', !!once && once.tur === 'nesne' && once.id === '1', once?.ad);
  await s.evaluate((k) => window.duzenleyici.uygula({ konum: [k[0] + 5, k[1], k[2]] }), once.konum);
  let d = await s.evaluate(() => { const x = window.duzenleyici; return { kirli: x.kirli, geri: x.geriAlinabilir, konum: x.secili.konum }; });
  kontrol('Taşındı: kirli, geri alınabilir, x +5', d.kirli && d.geri && Math.abs(d.konum[0] - once.konum[0] - 5) < 1e-4, JSON.stringify(d.konum));
  await s.evaluate(() => window.duzenleyici.geriAl());
  d = await s.evaluate(() => { const x = window.duzenleyici; return { kirli: x.kirli, konum: x.secili.konum, yine: x.yinelenebilir }; });
  kontrol('Geri al: özgün konum, temiz, yinelenebilir', !d.kirli && d.yine && Math.abs(d.konum[0] - once.konum[0]) < 1e-4);
  await s.evaluate(() => window.duzenleyici.yinele());
  d = await s.evaluate(() => window.duzenleyici.kirli);
  kontrol('Yinele: tekrar kirli', d === true);

  // Döndürme: Euler derece gidiş-dönüş
  const eu = await s.evaluate(() => { const x = window.duzenleyici; x.uygula({ donus: [0, 37, 0] }); return x.secili.donus; });
  kontrol('Euler 37° yazıldı ve geri okundu', Math.abs(eu[1] - 37) < 1e-3 && Math.abs(eu[0]) < 1e-3 && Math.abs(eu[2]) < 1e-3, JSON.stringify(eu));
  await s.evaluate(() => window.duzenleyici.uygula({ donus: [0, 0, 0] })); // oyun karşılaştırması yalnız +5 kaymayı görsün

  // Fareyle seçme: kamerayı nesneye getir, ekranın ortasına tıkla
  await s.evaluate(() => { window.duzenleyici.odakla(); });
  await s.waitForTimeout(500);
  await s.evaluate(() => window.duzenleyici.sec('nesne', '1')); // yeniden seçimle sınama için önce seçimi at
  await s.mouse.click(5, 790); // boş köşe (zemin ya da gökyüzü): seçimi kaldırır
  await s.waitForTimeout(300);
  const sec1 = await s.evaluate(() => window.duzenleyici.secili);
  await s.mouse.click(600, 400); await s.waitForTimeout(300);
  const sec2 = await s.evaluate(() => window.duzenleyici.secili);
  kontrol('Fareyle seçme (ortaya tıklama bir nesne seçer)', !!sec2, `köşe: ${sec1?.ad ?? 'yok'}, orta: ${sec2?.ad ?? 'yok'}`);

  // Silme + kaydetme
  await s.evaluate(() => { const x = window.duzenleyici; x.sec('nesne', '2'); x.sil(); });
  d = await s.evaluate(() => { const x = window.duzenleyici; return { secili: x.secili, kirli: x.kirli }; });
  kontrol('Silindi: seçim kalktı', d.secili === null && d.kirli);
  await s.evaluate(() => window.duzenleyici.kaydet());
  const kayit = JSON.parse(fs.readFileSync(dosya, 'utf8'));
  kontrol('Kaydedildi: dosya biçimi doğru', kayit.surum === 1 && kayit.harita === '14th_oldmoradon' && kayit.nesneler.silindi.includes(2) && kayit.nesneler.degisti.some((c) => c.id === 1), JSON.stringify({ degisti: kayit.nesneler.degisti.length, silindi: kayit.nesneler.silindi }));
  kontrol('Kayıttan sonra temiz', await s.evaluate(() => !window.duzenleyici.kirli));

  // Yeniden aç: düzenleme geri yüklenir
  await s.reload(); await s.waitForFunction(() => window.duzenleyici, null, { timeout: 120000 }); await s.waitForTimeout(1500);
  const yeniden = await s.evaluate(() => { const x = window.duzenleyici; x.sec('nesne', '1'); const a = x.secili; x.sec('nesne', '2'); return { a: a?.konum, silinenSecildi: x.secili !== null && x.secili.id === '2', kirli: x.kirli }; });
  kontrol('Yeniden açılışta düzenleme yüklendi (taşınan yerinde, silinen seçilemez, temiz)', !!yeniden.a && Math.abs(yeniden.a[0] - once.konum[0] - 5) < 1e-3 && !yeniden.silinenSecildi && !yeniden.kirli, JSON.stringify(yeniden));

  // Oyunun KENDİ yükleyicisi (nesneleriYukle) aynı dosyayla: silinen nesnenin parçaları yok, taşınan nesnenin kutuları +5 kaymış
  const oyun = await s.evaluate(async () => {
    const { nesneleriYukle } = await import('/src/dunya/nesneler.ts');
    const { duzenlemeYukle } = await import('/src/duzenleyici/duzenleme.ts');
    const a = await nesneleriYukle('/harita/14th_oldmoradon/nesneler.glb'), b = await nesneleriYukle('/harita/14th_oldmoradon/nesneler.glb', 8, await duzenlemeYukle('14th_oldmoradon'));
    const kayan = a.kutular.filter((k) => b.kutular.some((m) => Math.abs(m.min.x - k.min.x - 5) < 0.02 && Math.abs(m.min.y - k.min.y) < 0.02 && Math.abs(m.min.z - k.min.z) < 0.02)).length;
    return { once: a.kutular.length, sonra: b.kutular.length, kayan };
  });
  kontrol('Oyun yükleyicisi: silinen nesnenin parçaları yok, taşınanın parçaları +5 kaydı', oyun.sonra < oyun.once && oyun.kayan > 0, JSON.stringify(oyun));

  // Ekleme: kütüphaneden nesne, geri al/yinele, kaydet, oyun yükleyicisi eklenen nesneyi de yükler
  const ekle = await s.evaluate(() => {
    const x = window.duzenleyici, kut = x.kutuphane(); const ornek = kut.find((k) => k.ornek === 'obj_el_treeA')?.ornek ?? kut[0].ornek;
    x.ekle(ornek); const a = x.secili; x.geriAl(); const b = x.secili; x.yinele(); x.sec('nesne', a.id);
    return { kutuphane: kut.length, ornek, id: a.id, ad: a.ad, gerideSecili: b, yinedeSecili: x.secili?.id };
  });
  kontrol('Ekleme: kütüphane özgün adlarla (2841 değil), yeni kimlik e1, geri al kaldırır, yinele geri getirir', ekle.kutuphane < 700 && ekle.id === 'e1' && ekle.ad === ekle.ornek && ekle.gerideSecili === null && ekle.yinedeSecili === 'e1', JSON.stringify(ekle));
  await s.evaluate(() => window.duzenleyici.kaydet());
  const kayit2 = JSON.parse(fs.readFileSync(dosya, 'utf8'));
  kontrol('Eklenen kayıtta: yeniId e1, ornek özgün ad', kayit2.nesneler.eklendi.length === 1 && kayit2.nesneler.eklendi[0].yeniId === 'e1' && kayit2.nesneler.eklendi[0].ornek === ekle.ornek, JSON.stringify(kayit2.nesneler.eklendi[0]?.ornek));
  const oyun2 = await s.evaluate(async () => {
    const { nesneleriYukle } = await import('/src/dunya/nesneler.ts');
    const { duzenlemeYukle } = await import('/src/duzenleyici/duzenleme.ts');
    const a = await nesneleriYukle('/harita/14th_oldmoradon/nesneler.glb'), b = await nesneleriYukle('/harita/14th_oldmoradon/nesneler.glb', 8, await duzenlemeYukle('14th_oldmoradon'));
    return { once: a.kutular.length, sonra: b.kutular.length };
  });
  kontrol('Oyun yükleyicisi eklenen nesneyi de yükledi (6 parça silindi, ağaç +6 parça eklendi)', oyun2.sonra === oyun2.once, JSON.stringify(oyun2));

  kontrol('İkinci kayıtta eski dosya .bak oldu', fs.existsSync(dosya + '.bak'));
  // Sürüm bağı: dosya başka bir glb için yazılmışsa UYGULANMAZ ve uyarı verilir
  const uyar = []; s.on('console', (m) => { if (m.type() === 'warning') uyar.push(m.text()); });
  await gonder({ ...gecerli, kokSayisi: 5, nesneler: { ...gecerli.nesneler, degisti: [{ id: 1, ...DZ }] } });
  const uyum = await s.evaluate(async () => {
    const { nesneleriYukle } = await import('/src/dunya/nesneler.ts'); const { duzenlemeYukle } = await import('/src/duzenleyici/duzenleme.ts');
    const a = await nesneleriYukle('/harita/14th_oldmoradon/nesneler.glb'), b = await nesneleriYukle('/harita/14th_oldmoradon/nesneler.glb', 8, await duzenlemeYukle('14th_oldmoradon'));
    return { once: a.kutular.length, sonra: b.kutular.length };
  });
  kontrol('Sürüm uyuşmazlığı: dosya uygulanmadı + uyarı yazıldı', uyum.once === uyum.sonra && uyar.some((m) => m.includes('UYGULANMADI')), JSON.stringify({ ...uyum, uyari: uyar.length }));
  if (klasor) { await s.evaluate(() => { window.duzenleyici.sec('nesne', '1'); window.duzenleyici.odakla(); }); await s.waitForTimeout(800); await s.screenshot({ path: path.join(klasor, 'duzenleyici.png') }); }
} catch (e) { kontrol('Test akışı', false, e.message); }
fs.rmSync(dosya, { force: true }); fs.rmSync(dosya + '.bak', { force: true });
console.log('sayfa hataları:', hatalar.length ? hatalar : 'yok');
await t.close();
process.exit(sonuc.every(Boolean) && !hatalar.length ? 0 : 1);
