// Harita düzenleyici otomatik testi (sessiz, görünmez Edge). Vite çalışırken: node scripts/duzenleyiciTesti.mjs [ekran-görüntüsü-klasörü]
// Kaydedilen dosya testin sonunda SİLİNİR; harita-duzenlemeleri/14th_oldmoradon.json zaten varsa test başlamaz (kullanıcı düzenlemesi ezilmesin).
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const klasor = process.argv[2];
// KE_DOSYA: sunucu geçici bir klasöre yazıyorsa onun dosyası (gerçek harita-duzenlemeleri'ne dokunmadan test)
const dosya = process.env.KE_DOSYA ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'harita-duzenlemeleri', '14th_oldmoradon.json');
if (fs.existsSync(dosya)) { console.log('DURDU: düzenleme dosyası zaten var, test ezmesin:', dosya); process.exit(2); }
const sonuc = [];
const kontrol = (ad, tamam, ayrinti = '') => { sonuc.push(tamam); console.log(`${tamam ? 'GEÇTİ' : 'KALDI'}  ${ad}${ayrinti ? ' — ' + ayrinti : ''}`); };

const PORT = process.env.KE_PORT ?? '5173', TABAN = `http://localhost:${PORT}`, U = `${TABAN}/__duzenleme/14th_oldmoradon`;
const surumu = async () => (await fetch(U)).headers.get('X-Surum') ?? '';
const gonder = async (govde, baslik = {}) => fetch(U, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Surum': await surumu(), ...baslik }, body: typeof govde === 'string' ? govde : JSON.stringify(govde) });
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
  await s.goto(`${TABAN}/map-editor.html`);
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
  const editorunBildigi = fs.readFileSync(dosya);
  await gonder({ ...gecerli, kokSayisi: 5, nesneler: { ...gecerli.nesneler, degisti: [{ id: 1, ...DZ }] } });
  const uyum = await s.evaluate(async () => {
    const { nesneleriYukle } = await import('/src/dunya/nesneler.ts'); const { duzenlemeYukle } = await import('/src/duzenleyici/duzenleme.ts');
    const a = await nesneleriYukle('/harita/14th_oldmoradon/nesneler.glb'), b = await nesneleriYukle('/harita/14th_oldmoradon/nesneler.glb', 8, await duzenlemeYukle('14th_oldmoradon'));
    return { once: a.kutular.length, sonra: b.kutular.length };
  });
  kontrol('Sürüm uyuşmazlığı: dosya uygulanmadı + uyarı yazıldı', uyum.once === uyum.sonra && uyar.some((m) => m.includes('UYGULANMADI')), JSON.stringify({ ...uyum, uyari: uyar.length }));
  fs.writeFileSync(dosya, editorunBildigi); // açık editör sekmesi sonraki adımlarda yine kaydedebilsin
  // ---- Adım 3: NPC ve canavar bölgeleri
  const y0 = await s.evaluate(() => { const x = window.duzenleyici; return { npc: x.npcler().length, canavar: x.canavarlar().length, npcTur: x.npcTurleri().length, canTur: x.canavarTurleri().length }; });
  kontrol('NPC ve canavar bölgeleri yüklendi, tür listeleri dolu', y0.npc > 5 && y0.canavar > 20 && y0.npcTur > 100 && y0.canTur > 50, JSON.stringify(y0));
  const ist2 = await s.evaluate(() => new Promise((c) => requestAnimationFrame(() => requestAnimationFrame(() => c(window.duzenleyici.cizimIstatistigi())))));
  kontrol('İşaretlerle de çizim çağrısı < 700', ist2.cagri < 700, JSON.stringify(ist2));
  const n0 = await s.evaluate(() => { const x = window.duzenleyici; x.sec('npc', 'n0'); return x.secili; });
  kontrol('NPC seçildi (n0)', n0?.tur === 'npc' && n0.id === 'n0', JSON.stringify({ ad: n0?.ad, konum: n0?.konum, yon: n0?.donus?.[1] }));
  await s.evaluate((k) => window.duzenleyici.uygula({ konum: [k[0] + 5, k[1], k[2] + 3], donus: [0, 200, 0] }), n0.konum);
  const n1 = await s.evaluate(() => window.duzenleyici.secili);
  kontrol('NPC taşındı (+5, +3) ve yönü 200°', n1.konum[0] === n0.konum[0] + 5 && n1.konum[2] === n0.konum[2] + 3 && n1.donus[1] === 200, JSON.stringify(n1.konum));
  await s.evaluate(() => window.duzenleyici.geriAl());
  const n2 = await s.evaluate(() => window.duzenleyici.secili);
  kontrol('NPC taşıma geri alındı', n2.konum[0] === n0.konum[0] && n2.donus[1] === n0.donus[1]);
  await s.evaluate(() => window.duzenleyici.yinele());
  const turSid = await s.evaluate(() => window.duzenleyici.npcTurleri()[0].sid);
  await s.evaluate((sid) => window.duzenleyici.npcKoy(sid), turSid);
  const yeniNpc = await s.evaluate(() => { const x = window.duzenleyici; return { secili: x.secili, adet: x.npcler().length }; });
  kontrol('Yeni NPC konuldu (nn1) ve seçildi', yeniNpc.secili?.tur === 'npc' && yeniNpc.secili.id === 'nn1' && yeniNpc.adet === y0.npc + 1, JSON.stringify({ id: yeniNpc.secili?.id, ad: yeniNpc.secili?.ad }));
  await s.evaluate(() => { const x = window.duzenleyici; x.sec('npc', 'n1'); x.sil(); });
  kontrol('NPC silindi (liste bir azaldı + bir eklendi)', (await s.evaluate(() => window.duzenleyici.npcler().length)) === y0.npc);
  const cSid = await s.evaluate(() => window.duzenleyici.canavarTurleri()[0].sid);
  await s.evaluate((sid) => window.duzenleyici.canavarBolgeEkle(sid, { x1: 100, z1: 100, x2: 120, z2: 120, adet: 3, dogma: 45 }), cSid);
  const yb = await s.evaluate(() => window.duzenleyici.secili);
  kontrol('Yeni canavar bölgesi: kare, merkez 110/110, alan 10, adet 3, doğma 45', yb?.tur === 'canavar' && yb.id === 'bn1' && yb.bolge.x1 === 100 && yb.bolge.x2 === 120 && yb.bolge.adet === 3 && yb.bolge.dogma === 45, JSON.stringify(yb?.bolge));
  await s.evaluate(() => { const x = window.duzenleyici; x.sec('canavar', 'b0'); const b = x.secili.bolge; x.uygula({ bolge: { ...b, x2: b.x2 + 10, adet: 7 } }); });
  const b0 = await s.evaluate(() => window.duzenleyici.secili);
  kontrol('Mevcut bölge değiştirildi (genişletme kare kalır, adet 7)', b0.bolge.adet === 7 && b0.bolge.x2 - b0.bolge.x1 === b0.bolge.z2 - b0.bolge.z1, JSON.stringify(b0.bolge));
  await s.evaluate(() => window.duzenleyici.uygula({ bolge: { x1: 0, z1: 0, x2: 0, z2: 0, adet: 0, dogma: 5 } }));
  kontrol('Geçersiz bölge reddedildi (hata iletisi), değişmedi', (await s.evaluate(() => window.duzenleyici.sonHata)).includes('Bölge geçersiz') && (await s.evaluate(() => window.duzenleyici.secili.bolge.adet)) === 7);
  // Kayıt hatası: sunucu 500 dönerse hata olayı + kaydedilmemiş durum sürer
  let hataOlayi = 0; await s.exposeFunction('hataGeldi', () => { hataOlayi++; }); await s.evaluate(() => window.duzenleyici.ac('hata', () => window.hataGeldi()));
  await s.route('**/__duzenleme/**', (r) => (r.request().method() === 'POST' ? r.fulfill({ status: 500, body: 'Dosya yazılamadı: test' }) : r.continue()));
  const basarisiz = await s.evaluate(async () => { try { await window.duzenleyici.kaydet(); return 'kaydedildi?'; } catch (e) { return e.message; } });
  await s.unroute('**/__duzenleme/**');
  kontrol('Kayıt başarısız (500): hata olayı geldi, istisna fırladı, kirli sürüyor', hataOlayi >= 1 && basarisiz.includes('500') && (await s.evaluate(() => window.duzenleyici.kirli)) === true, basarisiz);
  const bekleyen0 = await s.evaluate(() => window.duzenleyici.bekleyen);
  const olayda = await s.evaluate(async () => { const d = window.duzenleyici; let o; const iptal = d.ac('kaydedildi', () => { o = { ...d.bekleyen }; }); await d.kaydet(); iptal(); return o; });
  const kayit3 = JSON.parse(fs.readFileSync(dosya, 'utf8'));
  kontrol("bekleyen: başarısız kayıtta 0/0 kalır; 'kaydedildi' olayında dosyadaki NPC/canavar işlem sayıları", bekleyen0.npc === 0 && bekleyen0.canavar === 0 && olayda?.npc === kayit3.npc.length && olayda?.canavar === kayit3.canavar.length && olayda.npc > 0, JSON.stringify({ bekleyen0, olayda }));
  const tasi = kayit3.npc.find((k) => k.islem === 'tasi'), sil = kayit3.npc.find((k) => k.islem === 'sil'), ekleN = kayit3.npc.find((k) => k.islem === 'ekle'), degis = kayit3.canavar.find((k) => k.islem === 'degistir'), ekleC = kayit3.canavar.find((k) => k.islem === 'ekle');
  kontrol('Kayıt: npc tasi/sil/ekle + canavar degistir/ekle, kayit sırası ve eski değerlerle', !!tasi && tasi.kayit === 0 && tasi.eski?.sid && !!sil && sil.kayit === 1 && !!ekleN && ekleN.kayit === undefined && !!degis && degis.kayit === 0 && degis.adet === 7 && !!ekleC && ekleC.alan === 10 && ekleC.adet === 3 && ekleC.dogus === 45, JSON.stringify({ npc: kayit3.npc.length, canavar: kayit3.canavar.length }));
  await s.reload(); await s.waitForFunction(() => window.duzenleyici, null, { timeout: 120000 }); await s.waitForTimeout(1500);
  const geri = await s.evaluate(() => { const x = window.duzenleyici; x.sec('npc', 'n0'); const a = x.secili; x.sec('canavar', 'b0'); return { n0: a, b0: x.secili, npc: x.npcler().length, canavar: x.canavarlar().length, kirli: x.kirli, hata: x.sonHata }; });
  const bekleyen1 = await s.evaluate(() => window.duzenleyici.bekleyen);
  kontrol('Yeniden açılışta bekleyen sayıları dosyadan gelir', bekleyen1.npc === kayit3.npc.length && bekleyen1.canavar === kayit3.canavar.length, JSON.stringify(bekleyen1));
  kontrol('Yeniden açılışta NPC/canavar düzenlemeleri geri yüklendi (temiz)',geri.n0.konum[0] === n0.konum[0] + 5 && geri.b0.bolge.adet === 7 && geri.npc === y0.npc && geri.canavar === y0.canavar + 1 && !geri.kirli && !geri.hata, JSON.stringify({ npc: geri.npc, canavar: geri.canavar, hata: geri.hata }));
  for (const [ad, govde] of [['npc eski eksik', { ...gecerli, npc: [{ islem: 'tasi', kayit: 0, sid: 1, x: 1, z: 1, yon: 0 }] }], ['npc yön 400', { ...gecerli, npc: [{ islem: 'ekle', sid: 1, x: 1, z: 1, yon: 400 }] }], ['canavar adet 0', { ...gecerli, canavar: [{ islem: 'ekle', sid: 1, x: 1, z: 1, alan: 5, adet: 0, dogus: 30 }] }], ['canavar bilinmeyen işlem', { ...gecerli, canavar: [{ islem: 'yoket', sid: 1, x: 1, z: 1, alan: 5, adet: 1, dogus: 30 }] }]]) kontrol(`Geçersiz npc/canavar POST reddedilir: ${ad}`, (await gonder(govde)).status === 400);

  // ---- Sınırlar (müdür kararları): harita içi koordinat, alan/adet/doğma/yön aralıkları, sid eşitliği, Host denetimi
  const NPC = { islem: 'ekle', sid: 1, x: 10, z: 10, yon: 10 }, CAN = { islem: 'ekle', sid: 1, x: 10, z: 10, alan: 5, adet: 1, dogus: 30 };
  const ESKI = { sid: 1, x: 10, z: 10, yon: 10 }, ESKIC = { sid: 1, x: 10, z: 10, alan: 5, adet: 1, dogus: 30 };
  for (const [ad, govde] of [
    ['npc x negatif', { ...gecerli, npc: [{ ...NPC, x: -500 }] }], ['npc x harita dışı (512 üstü)', { ...gecerli, npc: [{ ...NPC, x: 600 }] }], ['npc yön 360', { ...gecerli, npc: [{ ...NPC, yon: 360 }] }],
    ['npc tasi sid ≠ eski.sid', { ...gecerli, npc: [{ islem: 'tasi', kayit: 0, eski: ESKI, sid: 2, x: 11, z: 10, yon: 10 }] }],
    ['canavar doğma 4 (en az 5)', { ...gecerli, canavar: [{ ...CAN, dogus: 4 }] }], ['canavar doğma 86401', { ...gecerli, canavar: [{ ...CAN, dogus: 86401 }] }],
    ['canavar adet 101', { ...gecerli, canavar: [{ ...CAN, adet: 101 }] }], ['canavar alan 201', { ...gecerli, canavar: [{ ...CAN, alan: 201 }] }], ['canavar alan 0 (ekle)', { ...gecerli, canavar: [{ ...CAN, alan: 0 }] }],
    ['canavar z harita dışı', { ...gecerli, canavar: [{ ...CAN, z: 513 }] }],
    ['canavar degistir sid ≠ eski.sid', { ...gecerli, canavar: [{ islem: 'degistir', kayit: 0, eski: ESKIC, sid: 2, x: 11, z: 10, alan: 5, adet: 1, dogus: 30 }] }],
  ]) kontrol(`Sınır: ${ad} reddedilir (400)`, (await gonder(govde)).status === 400);
  kontrol('Veri yolu: yabancı Host 403', await new Promise((c) => { import('node:http').then(({ default: h }) => { const i = h.request({ host: 'localhost', port: Number(PORT), path: '/__duzenleyici-veri/npc-turleri.json', headers: { Host: 'evil.example' } }, (y) => { y.resume(); c(y.statusCode === 403); }); i.on('error', () => c(false)); i.end(); }); }));
  const sinir = await s.evaluate(() => {
    const d = window.duzenleyici; d.sec('npc', 'n0'); const once = d.secili.konum.slice();
    d.uygula({ konum: [-500, once[1], once[2]] }); const a = { hata: d.sonHata, x: d.secili.konum[0] };
    d.uygula({ konum: [once[0], once[1], 99999] }); const b = { hata: d.sonHata, z: d.secili.konum[2] };
    const o = d.yerlesim.npcler[0], g = Math.floor(d.arazi.genislik), hatalar = []; const iptal = d.ac('hata', () => hatalar.push(d.sonHata));
    d.tc.dispatchEvent({ type: 'mouseDown' }); o.isaret.position.x = 99999; d.tc.dispatchEvent({ type: 'objectChange' }); d.tc.dispatchEvent({ type: 'mouseUp' }); iptal();
    return { once, a, b, g, kenet: { x: o.x, hata: hatalar[0] ?? '' } };
  });
  kontrol('Düzenleyici: sınır dışı sayı reddedilir (x -500, z 99999), değer değişmez', sinir.a.hata.includes('harita dışında') && sinir.a.x === sinir.once[0] && sinir.b.hata.includes('harita dışında') && sinir.b.z === sinir.once[2], JSON.stringify({ a: sinir.a, b: sinir.b }));
  kontrol('Düzenleyici: sınır dışına sürükleme kenara kenetlenir + kırmızı uyarı', sinir.kenet.x === sinir.g && sinir.kenet.hata.includes('kenetlendi'), JSON.stringify(sinir.kenet));
  const alan0 = await s.evaluate(() => { const d = window.duzenleyici; const z = d.yerlesim.bolgeler.find((b) => b.alan === 0); if (!z) return null; d.sec('canavar', z.id); const bol = d.secili.bolge; d.uygula({ bolge: { ...bol, adet: 2 } }); const ok = d.sonHata === '' || !d.sonHata.includes('Bölge geçersiz'); const ilk = d.secili.bolge.adet; d.uygula({ bolge: { x1: bol.x1 - 5, z1: bol.z1 - 5, x2: bol.x2 + 5, z2: bol.z2 + 5, adet: 2, dogma: bol.dogma } }); return { id: z.id, adetYazildi: ilk === 2, alanGenisledi: d.secili.bolge.x2 - d.secili.bolge.x1 === 10 }; });
  kontrol('Alan 0 (patron) bölgesinin adedi değişebilir, alan büyütülürse en az 1', !!alan0 && alan0.adetYazildi && alan0.alanGenisledi, JSON.stringify(alan0));

  // ---- Bayat editör koruması (409): taban ve uygulamaNo
  const tb = await s.evaluate(() => { const u = window.duzenleyici.duzenlemeUret(); return { npcTaban: u.npcTaban, canavarTaban: u.canavarTaban, uygulamaNo: u.uygulamaNo, bolge: u.bolge }; });
  kontrol('Editör kayıtta taban, uygulamaNo ve bolge (21) yazar', !!tb.npcTaban && tb.npcTaban.sayi > 5 && !!tb.canavarTaban && tb.uygulamaNo === 0 && tb.bolge === 21, JSON.stringify(tb));
  const OP = { islem: 'ekle', sid: 13001, x: 10, z: 10, yon: 10 };
  kontrol('Taban yok + NPC işlemi → 409', (await gonder({ ...gecerli, npc: [OP] })).status === 409);
  kontrol('Taban uyuşmuyor + NPC işlemi → 409 (mesaj "Veri değişti")', await (async () => { const r = await gonder({ ...gecerli, npc: [OP], npcTaban: { sayi: 1, ozet: '00000000' }, uygulamaNo: 0 }); return r.status === 409 && (await r.text()).includes('Veri değişti'); })());
  kontrol('uygulamaNo uyuşmuyor (araç sonradan uyguladı) + doğru taban → 409', (await gonder({ ...gecerli, npc: [OP], npcTaban: tb.npcTaban, canavarTaban: tb.canavarTaban, uygulamaNo: 5 })).status === 409);
  kontrol('Nesne-yalnız kayıt tabandan etkilenmez (npc/canavar boş, taban yok → 200)', (await gonder({ ...gecerli })).status === 200);
  kontrol('Kayıt tamsayı dışı konumu reddeder (x 10.5 → 400)', (await gonder({ ...gecerli, npc: [{ ...OP, x: 10.5 }], npcTaban: tb.npcTaban, uygulamaNo: 0 })).status === 400);

  // ---- Çarpışma işareti: yalnız araç yazar; editör/istemci kaydı diskteki hâlini korur
  const isaret = { uygulamaNo: 2, ozet: 'a'.repeat(64), istemci: 'c'.repeat(64) };
  fs.writeFileSync(dosya, JSON.stringify({ ...JSON.parse(fs.readFileSync(dosya, 'utf8')), carpisma: isaret }));
  const y1 = await gonder({ ...gecerli, carpisma: { ...isaret, uygulamaNo: 99 } }), k1 = JSON.parse(fs.readFileSync(dosya, 'utf8')).carpisma;
  kontrol('Çarpışma işareti: istemci kaydı diskteki işareti korur (gönderdiği yazılmaz)', y1.status === 200 && JSON.stringify(k1) === JSON.stringify(isaret), JSON.stringify(k1?.uygulamaNo));
  kontrol('Bozuk çarpışma işareti 400', (await gonder({ ...gecerli, carpisma: { uygulamaNo: 1, ozet: 'x' } })).status === 400);

  // ---- Çarpışma (duvar) gösterimi
  const CU = `${TABAN}/__duzenleyici-veri/carpisma/14th_oldmoradon`;
  const ikiliYanit = await fetch(`${CU}-s.bin`);
  kontrol('Çarpışma veri yolu: .json ve .bin sunulur (octet-stream, 36 baytın katı)', (await fetch(`${CU}.json`)).status === 200 && ikiliYanit.status === 200 && ikiliYanit.headers.get('content-type') === 'application/octet-stream' && (await ikiliYanit.arrayBuffer()).byteLength % 36 === 0);
  kontrol("Çarpışma veri yolu: '..' içeren adres 403, beyaz liste dışı dosya 404, verisi olmayan harita 204", (await fetch(`${TABAN}/__duzenleyici-veri/carpisma/..%2Fkutuphaneler.json`)).status === 403 &&(await fetch(`${TABAN}/__duzenleyici-veri/kutuphaneler.json`)).status === 404 && (await fetch(`${CU.replace('14th_oldmoradon', 'yok_harita')}.json`)).status === 204);
  const sahip = await (await fetch(`${CU}.json`)).json();
  const sablonId = Object.entries(sahip.nesneler).find(([id, e]) => e.kesinlik === 'sablon' && !['1', '2'].includes(id))?.[0];
  let yokId = 3; while (sahip.nesneler[String(yokId)]) yokId++;
  const dv = await s.evaluate(([a, b]) => {
    const d = window.duzenleyici; d.sec('nesne', a); const x = d.secili, g = d.carpisma.grup;
    const sonuc = { duvar: x.duvar, yuz: x.duvarYuz, cocuk: g.children.length, noktalar: g.children.map((c) => c.geometry.attributes.position.count) };
    const once = g.matrix.elements.slice(12, 15); const k = x.konum; d.uygula({ konum: [k[0] + 5, k[1], k[2]] });
    const sonra = g.matrix.elements.slice(12, 15); d.geriAl(); const geri = g.matrix.elements.slice(12, 15);
    d.sec('nesne', b); const yok = { duvar: d.secili.duvar, cocuk: g.children.length };
    d.sec('nesne', a); d.carpisma.sec(null); const temiz = g.children.length; d.carpisma.sec(a, new d.carpisma.grup.matrix.constructor()); d.sec('nesne', b);
    return { sonuc, once, sonra, geri, yok, temiz };
  }, [sablonId, String(yokId)]);
  kontrol(`Duvar: seçili şablonlu nesne (${sablonId}) etiketi 'sablon', yalnız client duvarı çizilir (sunucu gizli), nokta sayısı = yüz×6`, dv.sonuc.duvar === 'sablon' && dv.sonuc.yuz.o > 0 && dv.sonuc.cocuk === 1 && dv.sonuc.noktalar[0] === dv.sonuc.yuz.o * 6, JSON.stringify(dv.sonuc));
  kontrol('Duvar nesneyle birlikte hareket eder: +5 x → fark matrisi x ≈ 5, geri alınca ≈ 0', Math.abs(dv.sonra[0] - dv.once[0] - 5) < 1e-3 && Math.abs(dv.geri[0] - dv.once[0]) < 1e-3, JSON.stringify({ once: dv.once, sonra: dv.sonra, geri: dv.geri }));
  kontrol(`Duvarı olmayan nesne (${yokId}): etiket 'yok', kafes yok`, dv.yok.duvar === 'yok' && dv.yok.cocuk === 0, JSON.stringify(dv.yok));
  const sp = await s.evaluate(() => { const d = window.duzenleyici; const once = d.sahipsizAcik; d.sahipsizGoster(true); const ac = { acik: d.sahipsizAcik, cocuk: d.carpisma.sahipsizGrup.children.length, yuz: d.sahipsizYuz }; d.sahipsizGoster(false); return { once, ac, kapali: d.sahipsizAcik }; });
  kontrol('Sahipsiz duvarlar: kapalı başlar, açılınca gri kafesler görünür, kapanır', sp.once === false && sp.ac.acik === true && sp.ac.cocuk >= 1 && sp.ac.yuz.s + sp.ac.yuz.o > 0 && sp.kapali === false, JSON.stringify(sp));

  // ---- Eklenen nesnenin duvarı: türün şablonu, nesnenin matrisiyle; önizleme carpisma.bin'e yazılacak duvarla AYNI olmalı
  const sablonlar = await (await fetch(`${CU}-sablon.json`)).json();
  const adlar = await s.evaluate(() => window.duzenleyici.kutuphane().map((k) => k.ornek));
  const sablonlu = adlar.find((a) => sablonlar[a]?.s.length && sablonlar[a]?.o.length), sablonsuz = adlar.find((a) => !sablonlar[a]);
  const ek = await s.evaluate(([a, b]) => {
    const d = window.duzenleyici, g = d.carpisma.grup;
    d.sec('nesne', 'e1'); const dosyadan = { ornek: d.secili.ad, duvar: d.secili.duvar };
    d.ekle(a); const ilk = d.secili, k = ilk.konum;
    d.uygula({ konum: [k[0] + 3, k[1] + 1, k[2] - 2], donus: [10, 70, 0], olcek: [1.5, 1, 0.8] });
    const x = d.secili, m = g.matrix.elements;
    const kafesler = g.children.map((c) => { const p = c.geometry.attributes.position, r = []; for (let i = 0; i < p.count; i += 6) for (const j of [i, i + 1, i + 3]) { const [px, py, pz] = [p.getX(j), p.getY(j), p.getZ(j)]; r.push(m[0] * px + m[4] * py + m[8] * pz + m[12], m[1] * px + m[5] * py + m[9] * pz + m[13], -(m[2] * px + m[6] * py + m[10] * pz + m[14])); } return r; }); // oyun koordinatı; [client]
    const kayit = d.duzenlemeUret().nesneler.eklendi.find((e) => e.yeniId === x.id);
    d.sil(); const silinince = g.children.length; d.geriAl(); d.sec('nesne', x.id); const geriGelince = d.secili.duvar;
    d.ekle(b); const yok = { duvar: d.secili.duvar, cocuk: g.children.length };
    d.geriAl(); d.geriAl(); d.geriAl(); // eklenenleri geri al: sonraki testlerin durumu değişmesin
    return { dosyadan, duvar: ilk.duvar, yuz: x.duvarYuz, kafesler, kayit, silinince, geriGelince, yok };
  }, [sablonlu, sablonsuz]);
  kontrol(`Eklenen nesne (${sablonlu}): duvar 'sablon', silinince kafes yok, geri gelince yine var; dosyadan açılan e1 de şablonuna göre`, ek.duvar === 'sablon' && ek.yuz.s === sablonlar[sablonlu].s.length / 9 && ek.yuz.o === sablonlar[sablonlu].o.length / 9 && ek.silinince === 0 && ek.geriGelince === 'sablon' && ek.dosyadan.duvar === (sablonlar[ek.dosyadan.ornek]?.o.length ? 'sablon' : 'yok'), JSON.stringify({ duvar: ek.duvar, yuz: ek.yuz, dosyadan: ek.dosyadan }));
  kontrol(`Eklenen şablonsuz tür (${sablonsuz}): 'yok', kafes yok`, ek.yok.duvar === 'yok' && ek.yok.cocuk === 0, JSON.stringify(ek.yok));
  const { carpismaUret } = await import('../../araclar/harita/carpisma-uret.ts');
  const uretilen = carpismaUret('14th_oldmoradon', { degisti: [], silindi: [], eklendi: [ek.kayit] });
  const bin = new Float32Array(uretilen.bin.buffer.slice(uretilen.bin.byteOffset, uretilen.bin.byteOffset + uretilen.bin.length));
  const [onizleme] = ek.kafesler, fark = Math.max(...onizleme.map((v, i) => Math.abs(v - bin[bin.length - onizleme.length + i])));
  kontrol('Eklenen nesne (döndürülmüş + ölçekli): önizleme = carpismaUret\'in carpisma.bin\'e ekleyeceği yüzler (< 1 cm)', ek.kafesler.length === 1 && fark < 0.01, JSON.stringify(fark));

  // ---- Gezinme: W/A/S/D sağ tuşsuz; yazı kutusunda değil; sahneye tıklayınca odak kutudan kalkar; tekerlek imlecin yönüne yaklaştırır (hızı değiştirmez)
  const konum = () => s.evaluate(() => window.duzenleyici.kamera.position.toArray());
  const mesafe = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const basTut = async (tus) => { await s.keyboard.down(tus); await s.waitForTimeout(250); await s.keyboard.up(tus); await s.waitForTimeout(100); };
  await s.evaluate(() => document.activeElement?.blur());
  const p0 = await konum(); await basTut('KeyW'); const p1 = await konum();
  const arama = s.locator('.dz-arama'); await arama.focus(); await basTut('KeyW'); const p2 = await konum(), yazilan = await arama.inputValue(); await arama.fill(''); await arama.focus();
  await s.mouse.click(600, 400); const odak = await s.evaluate(() => document.activeElement?.tagName); await basTut('KeyD'); const p3 = await konum();
  kontrol('W/D sağ tuş olmadan kamerayı yürütür; arama kutusuna yazarken yürütmez; sahneye tıklayınca odak kutudan kalkar', mesafe(p0, p1) > 1 && mesafe(p1, p2) < 1e-6 && yazilan === 'w' && odak !== 'INPUT' && mesafe(p2, p3) > 1, JSON.stringify({ w: mesafe(p0, p1), yazi: mesafe(p1, p2), yazilan, odak, d: mesafe(p2, p3) }));
  await s.mouse.move(750, 550); await s.waitForTimeout(200);
  const teker0 = await s.evaluate(() => { const d = window.duzenleyici, c = d.cizici.domElement.getBoundingClientRect(); d.isinlayici.setFromCamera({ x: ((750 - c.left) / c.width) * 2 - 1, y: -((550 - c.top) / c.height) * 2 + 1 }, d.kamera); return { yon: d.isinlayici.ray.direction.toArray(), konum: d.kamera.position.toArray(), hiz: d.kameraHizi }; });
  await s.mouse.wheel(0, -100); await s.waitForTimeout(300); const iceri = await konum();
  await s.mouse.wheel(0, 100); await s.waitForTimeout(300); const disari = await konum();
  const gidis = iceri.map((v, i) => v - teker0.konum[i]), boy = Math.hypot(...gidis), hizalama = gidis.reduce((t, v, i) => t + v * teker0.yon[i], 0) / (boy || 1);
  const hizlar = await s.evaluate(() => { const d = window.duzenleyici, ilk = d.kameraHizi; d.kameraHiziAyarla(1000); const a = d.kameraHizi; d.kameraHiziAyarla(1); const b = d.kameraHizi; d.kameraHiziAyarla(ilk); return [ilk, a, b]; });
  kontrol('Tekerlek: imlecin gösterdiği yöne yaklaşır, geri çevirince uzaklaşır, hız değişmez; kameraHiziAyarla 5-200', boy > 0.5 && hizalama > 0.999 && mesafe(disari, teker0.konum) < boy && hizlar[0] === teker0.hiz && hizlar[1] === 200 && hizlar[2] === 5, JSON.stringify({ boy, hizalama, geri: mesafe(disari, teker0.konum), hizlar }));

  // ---- Oyunun kendi modelleri: yükleme, yön (oyundaki Npc kuralı), araçla döndürme, tıklama, uzakta ve modelsiz türde işaret
  const modeller = await s.evaluate(async () => {
    const d = window.duzenleyici, y = d.yerlesim, V = d.kamera.position.constructor;
    const bak = (o, yukari, geri) => { const h = d.arazi.yukseklikAl(o.x, o.z); d.ucan.bak(new V(o.x, h + yukari, -o.z + geri), new V(o.x, h + 1, -o.z)); };
    const bekle = async (kosul) => { for (let i = 0; i < 80 && !kosul(); i++) await new Promise((c) => setTimeout(c, 100)); await new Promise((c) => setTimeout(c, 200)); };
    const yon = (n) => { const on = new V(0, 0, -1).applyQuaternion(n.varlik.grup.getWorldQuaternion(d.kamera.quaternion.clone())), ok = n.ok.getWorldPosition(new V()).sub(n.isaret.getWorldPosition(new V())).setY(0).normalize(), r = (n.yon * Math.PI) / 180; return Math.max(Math.hypot(on.x - Math.cos(r), on.z - Math.sin(r)), Math.hypot(ok.x - Math.cos(r), ok.z - Math.sin(r))); };
    const orta = () => { const c = d.cizici.domElement.getBoundingClientRect(); return d.tikBul(c.left + c.width / 2, c.top + c.height / 2); };
    d.secimiKaldir();
    const n = y.npcler[0]; bak(n, 3, 6); await bekle(() => n.varlik);
    const npc = { yuklendi: !!n.varlik, isaret: n.govde.visible, yonFarki: n.varlik ? yon(n) : 9, tik: orta() };
    d.aracSec('dondur'); d.sec('npc', n.id); const eskiYon = n.yon;
    d.tc.dispatchEvent({ type: 'mouseDown' }); n.isaret.quaternion.setFromAxisAngle(new V(0, 1, 0), (-120 * Math.PI) / 180); d.tc.dispatchEvent({ type: 'objectChange' }); d.tc.dispatchEvent({ type: 'mouseUp' });
    const dondu = { yon: n.yon, panel: d.secili.donus[1], fark: yon(n), kutuBoy: d.kutu.box.max.y - d.kutu.box.min.y }; d.geriAl(); d.aracSec('tasi'); dondu.geri = n.yon === eskiYon;
    d.secimiKaldir();
    const b = y.bolgeler.find((x) => !x.silindi && x.modelNo && x.kayit !== undefined); bak(b, 6, 9); await bekle(() => b.varlik);
    const bolge = { yuklendi: !!b.varlik, cizgi: b.cizgi.visible, isaret: b.govde.visible, tik: orta(), id: b.id };
    bak(n, 200, 200); await new Promise((c) => setTimeout(c, 300));
    const uzak = { model: n.varlik.grup.visible, isaret: n.govde.visible };
    const m = y.bolgeler.find((x) => !x.silindi && !x.varlik && !x.modelIstendi && Math.hypot(x.x - b.x, x.z - b.z) > 40); const eskiNo = m.modelNo; m.modelNo = 999999; bak(m, 6, 9); await bekle(() => false);
    const modelsiz = { varlik: !!m.varlik, isaret: m.govde.visible, istendi: m.modelIstendi }; m.modelNo = eskiNo;
    d.sec('npc', 'n0');
    return { npc, dondu, bolge, uzak, modelsiz };
  });
  kontrol('NPC oyun modeliyle: yüz ve ok oyundaki yöne bakar, işaret gizli, tıklama NPC\'yi seçer', modeller.npc.yuklendi && !modeller.npc.isaret && modeller.npc.yonFarki < 0.01 && modeller.npc.tik?.tur === 'npc', JSON.stringify(modeller.npc));
  kontrol('NPC araçla döndürülünce (90° üstü) yön doğru okunur, model birlikte döner, seçim kutusu model boyunda, geri alınır', modeller.dondu.yon === 120 && modeller.dondu.panel === 120 && modeller.dondu.fark < 0.01 && modeller.dondu.kutuBoy > 0.7 && modeller.dondu.kutuBoy < 14.5 && modeller.dondu.geri, JSON.stringify(modeller.dondu));
  kontrol('Canavar bölgesi: merkezde model + kare çizgi; modele tıklama bölgeyi seçer', modeller.bolge.yuklendi && modeller.bolge.cizgi && !modeller.bolge.isaret && modeller.bolge.tik?.tur === 'canavar' && modeller.bolge.tik.id === modeller.bolge.id, JSON.stringify(modeller.bolge));
  kontrol('Uzakta model gizlenip işaret görünür; model dosyası olmayan türde işaret kalır', !modeller.uzak.model && modeller.uzak.isaret && !modeller.modelsiz.varlik && modeller.modelsiz.isaret && modeller.modelsiz.istendi === true, JSON.stringify({ uzak: modeller.uzak, modelsiz: modeller.modelsiz }));
  kontrol('NPC seçilir seçilmez araç çubuğunda "Sil" etkin', await s.locator('.dz-cubuk button', { hasText: /^Sil$/ }).isEnabled());

  // ---- İki sekme: taze sekme (uygulamaNo 1) NPC kaydetmiş, bayat sekme (No 0) yalnız nesne kaydediyor → NPC bölümü ve uygulamaNo diskte korunur
  const diskte = JSON.parse(fs.readFileSync(dosya, 'utf8'));
  fs.writeFileSync(dosya, JSON.stringify({ ...diskte, uygulamaNo: 1, npc: [{ islem: 'ekle', sid: 13001, x: 20, z: 20, yon: 0 }], npcTaban: tb.npcTaban }));
  const bayatYanit = await gonder({ ...gecerli, nesneler: { degisti: [], silindi: [7], eklendi: [] }, uygulamaNo: 0 });
  const bayatGovde = await bayatYanit.json().catch(() => ({}));
  const sonraDisk = JSON.parse(fs.readFileSync(dosya, 'utf8'));
  kontrol('Bayat sekme yalnız nesne kaydeder: 200 + bayat işareti, nesneler yazıldı', bayatYanit.status === 200 && bayatGovde.bayat === true && sonraDisk.nesneler.silindi.includes(7), JSON.stringify(bayatGovde));
  kontrol('...ve diskteki NPC kaydı + uygulamaNo + taban KORUNDU (ezilmedi)', sonraDisk.npc.length === 1 && sonraDisk.npc[0].x === 20 && sonraDisk.uygulamaNo === 1 && sonraDisk.npcTaban?.ozet === tb.npcTaban.ozet, JSON.stringify({ npc: sonraDisk.npc.length, uygulamaNo: sonraDisk.uygulamaNo }));
  const tazeYanit = await gonder({ ...gecerli, uygulamaNo: 1, npc: [] }); const tazeDisk = JSON.parse(fs.readFileSync(dosya, 'utf8'));
  kontrol('Taze sekme (uygulamaNo eşleşiyor) NPC işlemlerini silerse dosyada gerçekten silinir', tazeYanit.status === 200 && tazeDisk.npc.length === 0 && tazeDisk.uygulamaNo === 1);
  kontrol('İstemci uygulamaNo\'yu sunucudan yazdıramaz (bayat No 9, işlem yok → diskteki 1 kalır)', (await gonder({ ...gecerli, uygulamaNo: 9 })).status === 200 && JSON.parse(fs.readFileSync(dosya, 'utf8')).uygulamaNo === 1);
  const eskiSurum = await surumu();
  await gonder({ ...gecerli, uygulamaNo: 1, nesneler: { degisti: [], silindi: [8], eklendi: [] } });
  const ikinci = await gonder({ ...gecerli, uygulamaNo: 1 }, { 'X-Surum': eskiSurum });
  kontrol('İki sekme: eski sürümle nesne kaydı 409, ilk sekmenin kaydı durur', ikinci.status === 409 && (await ikinci.text()).includes('Başka bir sekmede') && JSON.parse(fs.readFileSync(dosya, 'utf8')).nesneler.silindi.includes(8));
  const editorBayat = await s.evaluate(async () => { try { await window.duzenleyici.kaydet(); return 'kaydedildi?'; } catch (e) { return e.message; } });
  kontrol('Editör (uygulamaNo 0, NPC/canavar işlemli) araç sonradan uygulayınca Kaydet: 409 + "Veri değişti" ve kirli sürüyor', editorBayat.includes('409') && editorBayat.includes('Veri değişti') && (await s.evaluate(() => window.duzenleyici.kirli)) === true, editorBayat.slice(0, 120));

  if (klasor) { await s.evaluate(() => { window.duzenleyici.sec('nesne', '1'); window.duzenleyici.odakla(); }); await s.waitForTimeout(800); await s.screenshot({ path: path.join(klasor, 'duzenleyici.png') }); }
} catch (e) { kontrol('Test akışı', false, e.message); }
fs.rmSync(dosya, { force: true }); fs.rmSync(dosya + '.bak', { force: true });
console.log('sayfa hataları:', hatalar.length ? hatalar : 'yok');
await t.close();
process.exit(sonuc.every(Boolean) && !hatalar.length ? 0 : 1);
