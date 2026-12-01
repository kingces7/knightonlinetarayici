// bold — harita düzenleyici denetimi: oyun yükleyicisinin düzenleme maliyeti, bozuk dosya davranışı, düzenleyici çizim/seçme/olay maliyeti.
// Önkoşul: Vite açık (KE_PORT, varsayılan 5173). Gerçek harita dosyalarına yazmaz; bozuk dosya testi için harita-duzenlemeleri/zz_bold_test.json
// ve donusturulmus/web/harita/zz_bold_test/ klasörünü önceden elle hazırlayın (betik silmez). Kullanım (client/): KE_PORT=5199 node scripts/boldDuzenleyici.mjs [harita=14th_oldmoradon]
import { edgeAc, bekle } from './_bold.mjs';

const PORT = process.env.KE_PORT ?? '5173', harita = process.argv[2] ?? '14th_oldmoradon';
const { ctx, kapat } = await edgeAc({ port: 9561 });
let cikis = 0;
try {
  const s = await ctx.newPage(); await s.setViewportSize({ width: 1400, height: 850 });
  const konsol = []; s.on('console', (m) => { if (['warning', 'error'].includes(m.type())) konsol.push(`${m.type()}: ${m.text().slice(0, 160)}`); });
  const hatalar = []; s.on('pageerror', (e) => hatalar.push(e.message));

  const t0 = Date.now();
  await s.goto(`http://localhost:${PORT}/duzenleyici.html?harita=${harita}`);
  await s.waitForFunction(() => window.duzenleyici, null, { timeout: 180000 });
  const acilisSn = (Date.now() - t0) / 1000;
  await bekle(2500);

  // --- DÜZENLEYİCİ: çizim yükü, FPS, seçme, olay ve kirli maliyeti
  const duz = await s.evaluate(async () => {
    const d = window.duzenleyici, i = d.cizici.info;
    const fps = await new Promise((coz) => { let n = 0; const b = performance.now(); const f = () => { n++; performance.now() - b < 3000 ? requestAnimationFrame(f) : coz(n / 3); }; requestAnimationFrame(f); });
    const zaman = (ad, k, f) => { const b = performance.now(); for (let j = 0; j < k; j++) f(j); return +((performance.now() - b) / k).toFixed(3); };
    const dugum = (() => { let n = 0; d.kok.traverse(() => n++); return n; })();
    d.sec('nesne', '1');
    const kirliMs = zaman('kirli', 20, () => d.kirli);
    const uretMs = zaman('duzenlemeUret', 20, () => d.duzenlemeUret());
    const bulMs = zaman('nesneBul', 40, (j) => d.nesneBul(100 + (j * 31) % 1100, 80 + (j * 17) % 650));
    const yayMs = zaman('yay(degisti)+arayuz', 30, () => d.yay('degisti')); // sürüklemede her pointermove'da olan iş (ross durumuCiz: kirli x2 + listeyiCiz)
    const cizMs = zaman('render', 20, () => d.cizici.render(d.sahne, d.kamera));
    const domDugum = document.querySelectorAll('*').length;
    return { fps: Math.round(fps), cizim: i.render.calls, ucgen: i.render.triangles, doku: i.memory.textures, geometri: i.memory.geometries, sahneDugum: dugum, kirliMs, uretMs, nesneBulMs: bulMs, renderCpuMs: cizMs, degistiOlayiMs: yayMs, domDugum };
  });
  console.log('DÜZENLEYİCİ', JSON.stringify({ acilisSn: +acilisSn.toFixed(1), ...duz }));

  // --- OYUN YÜKLEYİCİSİ: 404 maliyeti, sıralı/paralel, düzenlemeli yükleme, bozuk dosya
  const oyun = await s.evaluate(async (h) => {
    const { nesneleriYukle } = await import('/src/dunya/nesneler.ts');
    const { duzenlemeYukle, duzenlemeUygula, duzenlemeDenetle, bosDuzenleme } = await import('/src/duzenleyici/duzenleme.ts');
    const ms = async (f) => { const b = performance.now(); const r = await f(); return [performance.now() - b, r]; };
    const url = `/harita/${h}/nesneler.glb`;
    await nesneleriYukle(url); // önbelleği ısıt
    const f404 = []; for (let i = 0; i < 10; i++) f404.push((await ms(() => fetch(`/__duzenleme/${h}`)))[0]);
    const yalin = [], sirali = [], paralel = [];
    for (let i = 0; i < 3; i++) {
      yalin.push((await ms(() => nesneleriYukle(url)))[0]);
      sirali.push((await ms(async () => nesneleriYukle(url, undefined, await duzenlemeYukle(h))))[0]); // main.ts'in yaptığı: önce 404, sonra yükle
      paralel.push((await ms(async () => { const [d] = await Promise.all([duzenlemeYukle(h), 0]); return nesneleriYukle(url, undefined, d); }))[0]);
    }
    // gerçekçi büyük düzenleme: 300 taşıma + 100 silme (kimlik 0..399)
    const buyuk = bosDuzenleme(h);
    for (let i = 0; i < 300; i++) buyuk.nesneler.degisti.push({ id: i, konum: [100 + i, 5, 100], donus: [0, 0, 0, 1], olcek: [1, 1, 1] });
    for (let i = 300; i < 400; i++) buyuk.nesneler.silindi.push(i);
    const buyukMs = []; for (let i = 0; i < 3; i++) buyukMs.push((await ms(() => nesneleriYukle(url, undefined, buyuk)))[0]);
    // bozuk/eksik dosya: sunucudaki zz_bold_test.json (şema dışı içerik) → null, çökme yok
    const bozuk = await duzenlemeYukle('zz_bold_test').then((r) => ({ sonuc: r === null ? 'null (atlandı)' : 'KABUL EDİLDİ' }), (e) => ({ sonuc: 'ÇÖKTÜ: ' + e.message }));
    // denetle: tür/şema ihlalleri
    const dene = (ad, x) => { try { return [ad, duzenlemeDenetle(x, h) === null ? 'reddedildi' : 'kabul'] } catch (e) { return [ad, 'ISTISNA ' + e.message]; } };
    const g = (nes) => ({ surum: 1, harita: h, nesneler: nes });
    const sema = [
      dene('null', null), dene('dizi', []), dene('surum 2', { ...g({}), surum: 2 }), dene('baska harita', { ...g({}), harita: 'x' }),
      dene('nesneler yok (eksik alan)', { surum: 1, harita: h }), dene('degisti null eleman', g({ degisti: [null] })), dene('konum 2 sayi', g({ degisti: [{ id: 1, konum: [1, 2], donus: [0, 0, 0, 1], olcek: [1, 1, 1] }] })),
      dene('NaN yerine null', g({ degisti: [{ id: 1, konum: [1, null, 3], donus: [0, 0, 0, 1], olcek: [1, 1, 1] }] })), dene('eklendi eleman null', g({ eklendi: [null] })), dene('npc yazi', { ...g({}), npc: 'x' }),
    ];
    // geçerli ama anlamsız: olmayan kimlik, olmayan örnek, birim olmayan dönüş, sıfır ölçek → uygulama çökmemeli
    const dene2 = [];
    const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(url);
    const garip = g({ degisti: [{ id: 999999, konum: [0, 0, 0], donus: [0, 0, 0, 1], olcek: [1, 1, 1] }, { id: 1, konum: [1, 1, 1], donus: [5, 5, 5, 5], olcek: [0, 0, 0] }], silindi: [888888, 1e9], eklendi: [{ yeniId: 'e1', ornek: 'yok_boyle_ornek', konum: [0, 0, 0], donus: [0, 0, 0, 1], olcek: [1, 1, 1] }] });
    try { duzenlemeUygula(gltf.scene, { ...garip, npc: [], canavar: [] }); dene2.push('uygulama çökmedi'); } catch (e) { dene2.push('UYGULAMA İSTİSNASI ' + e.message); }
    try { const g2 = await new GLTFLoader().loadAsync(url); const once = g2.scene.children.length; duzenlemeUygula(g2.scene, { ...bosDuzenleme(h), kokSayisi: 5, nesneler: { degisti: [{ id: 1, konum: [9, 9, 9], donus: [0, 0, 0, 1], olcek: [1, 1, 1] }], silindi: [2], eklendi: [] } }); dene2.push('kokSayisi uyumsuz: ' + (g2.scene.children.length === once ? 'uygulanmadı (doğru)' : 'UYGULANDI')); } catch (e) { dene2.push('UYUMSUZ İSTİSNA ' + e.message); }
    const n1 = gltf.scene.children.find((c) => c.userData.id === 1) ?? gltf.scene.children[1];
    const q = n1.quaternion, qLen = Math.hypot(q.x, q.y, q.z, q.w), sc = n1.scale;
    return { ort: (a) => 0, f404Ms: +(f404.reduce((a, b) => a + b) / f404.length).toFixed(2), yalin: yalin.map((x) => +x.toFixed(0)), sirali: sirali.map((x) => +x.toFixed(0)), paralel: paralel.map((x) => +x.toFixed(0)), buyukDuzenleme: buyukMs.map((x) => +x.toFixed(0)), bozuk, sema, dene2, birimOlmayanDonusUzunluk: +qLen.toFixed(3), sifirOlcek: [sc.x, sc.y, sc.z] };
  }, harita);
  delete oyun.ort;
  console.log('OYUN', JSON.stringify(oyun, null, 1));
  console.log('konsol uyarı/hata:', konsol.length ? konsol : 'yok', '| sayfa hatası:', hatalar.length ? hatalar : 'yok');
} catch (e) { console.error('HATA:', e.message); cikis = 1; }
await kapat();
process.exit(cikis);
