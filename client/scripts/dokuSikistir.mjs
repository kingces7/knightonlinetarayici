// Giriş / karakter seçme modellerinin dokularını küçültür: dosya içinde aynı resim bir kez kalır, saydam olmayan PNG'ler WebP olur (kalite 0.92).
// Kullanım (client/ klasöründen): npm run doku-sikistir   — araclar'da model/intro.ts, model/giris.ts ya da girisSahnesiCevir.ts çalıştırılınca yeniden çalıştır.
// Başka klasör: node scripts/dokuSikistir.mjs <donusturulmus/web altında klasör>…   Kodlamayı kurulu Edge yapar (yeni program gerekmez).
// --yalniz-tekrar: kayıpsız; yalnız dosya içindeki yinelenen resimleri tek kopyaya indirir (Edge gerekmez): node scripts/dokuSikistir.mjs --yalniz-tekrar karakter harita
// Yinelenen çalıştırma zararsızdır (WebP olmuş resim yeniden kodlanmaz, değişecek bir şey yoksa dosyaya yazılmaz). KTX2 seçilmedi: çözücüsü ayrıca indirilir (~0,5 MB), kazancı ekran kartı belleğindedir.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KALITE = 0.92;
const ozetle = (b) => crypto.createHash('sha1').update(b).digest('hex');
const dolgu = (n) => (4 - (n % 4)) % 4;

export function glbOku(b) {
  assert.equal(b.readUInt32LE(0), 0x46546c67, 'glb değil');
  const jn = b.readUInt32LE(12);
  return { json: JSON.parse(b.toString('utf8', 20, 20 + jn)), bin: b.subarray(28 + jn, 28 + jn + b.readUInt32LE(20 + jn)) };
}

export function glbYaz(json, bin) {
  const j = Buffer.from(JSON.stringify(json));
  const jh = Buffer.concat([j, Buffer.alloc(dolgu(j.length), 0x20)]);
  const bas = Buffer.alloc(12), jb = Buffer.alloc(8), bb = Buffer.alloc(8);
  bas.writeUInt32LE(0x46546c67, 0); bas.writeUInt32LE(2, 4); bas.writeUInt32LE(28 + jh.length + bin.length, 8);
  jb.writeUInt32LE(jh.length, 0); jb.writeUInt32LE(0x4e4f534a, 4);
  bb.writeUInt32LE(bin.length, 0); bb.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([bas, jb, jh, bb, bin]);
}

/** `kodla(png)`: küçülen WebP baytlarını ya da null (saydam / küçülmüyor) döndürür; kodla yoksa yalnız yinelenenler teke iner. Resim dışındaki veri aynen kalır. */
export async function sikistir(glb, kodla) {
  const { json, bin } = glbOku(glb);
  if (!json.images?.length) return glb;
  assert(!json.accessors.some((a) => a.sparse), 'seyrek erişimci desteklenmiyor');
  const veri = json.bufferViews.map((v) => bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
  const anahtar = (im) => (im.bufferView === undefined ? `uri:${im.uri}` : ozetle(veri[im.bufferView]));
  const kaynak = (t) => t.extensions?.EXT_texture_webp?.source ?? t.source;
  const asil = json.accessors.map((a) => ozetle(veri[a.bufferView]));
  const asilDoku = json.textures.map((t) => anahtar(json.images[kaynak(t)]));

  const gorulen = new Map(), resimler = [];
  const yeniNo = json.images.map((im) => { const h = anahtar(im); if (!gorulen.has(h)) gorulen.set(h, resimler.push({ ...im }) - 1); return gorulen.get(h); });
  let cevrilen = 0;
  for (const im of resimler) {
    if (!kodla || im.mimeType !== 'image/png' || im.bufferView === undefined) continue;
    const w = await kodla(veri[im.bufferView]);
    if (w) { veri[im.bufferView] = w; im.mimeType = 'image/webp'; cevrilen++; }
  }
  if (!cevrilen && resimler.length === json.images.length) return glb;
  for (const t of json.textures) {
    const r = yeniNo[kaynak(t)];
    delete t.source; delete t.extensions?.EXT_texture_webp;
    if (t.extensions && !Object.keys(t.extensions).length) delete t.extensions;
    if (resimler[r].mimeType === 'image/webp') (t.extensions ??= {}).EXT_texture_webp = { source: r }; else t.source = r;
  }
  json.images = resimler;
  if (resimler.some((r) => r.mimeType === 'image/webp')) for (const k of ['extensionsUsed', 'extensionsRequired']) json[k] = [...new Set([...(json[k] ?? []), 'EXT_texture_webp'])];

  // artık kullanılmayan görünümler (yinelenen resimler) atılır
  const kullanan = [...json.accessors, ...json.images].filter((x) => x.bufferView !== undefined);
  const kalan = [...new Set(kullanan.map((x) => x.bufferView))].sort((a, b) => a - b);
  const sira = new Map(kalan.map((v, i) => [v, i]));
  const parcalar = []; let boy = 0;
  json.bufferViews = kalan.map((v) => {
    const g = { ...json.bufferViews[v], byteOffset: boy, byteLength: veri[v].length };
    parcalar.push(veri[v], Buffer.alloc(dolgu(veri[v].length))); boy += veri[v].length + dolgu(veri[v].length);
    return g;
  });
  for (const x of kullanan) x.bufferView = sira.get(x.bufferView);
  json.buffers = [{ byteLength: boy }];
  const cikti = glbYaz(json, Buffer.concat(parcalar));

  // kendi denetimi: geometri/animasyon baytları aynı; WebP'ye çevrilmeyen her doku aynı resmi gösteriyor
  const son = glbOku(cikti);
  const sonVeri = (no) => { const v = son.json.bufferViews[no]; return son.bin.subarray(v.byteOffset, v.byteOffset + v.byteLength); };
  son.json.accessors.forEach((a, i) => assert.equal(ozetle(sonVeri(a.bufferView)), asil[i], `erişimci ${i} bozuldu`));
  son.json.textures.forEach((t, i) => { const im = son.json.images[kaynak(t)]; if (cevrilen && im.mimeType === 'image/webp') return; assert.equal(im.bufferView === undefined ? `uri:${im.uri}` : ozetle(sonVeri(im.bufferView)), asilDoku[i], `doku ${i} başka resme bağlandı`); });
  return cikti;
}

/** Windows'ta dosya o an okunuyorsa (geliştirme sunucusu, açık oyun) yer değiştirme EPERM verir: kısa süre denenir, olmazsa dosya atlanır. */
async function yerineKoy(f, veri) {
  fs.writeFileSync(`${f}.tmp`, veri);
  for (let i = 0; i < 10; i++) {
    try { fs.renameSync(`${f}.tmp`, f); return true; } catch (e) { if (e.code !== 'EPERM' && e.code !== 'EBUSY') throw e; await new Promise((r) => setTimeout(r, 300)); }
  }
  fs.rmSync(`${f}.tmp`);
  return false;
}

async function calistir() {
  const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../donusturulmus/web');
  const yalnizTekrar = process.argv.includes('--yalniz-tekrar');
  const argumanlar = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const klasorler = argumanlar.length ? argumanlar : ['giris'];
  const dosyalar = klasorler.flatMap((k) => fs.readdirSync(path.join(web, k), { recursive: true }).filter((f) => f.endsWith('.glb')).map((f) => path.join(web, k, f)));
  assert(dosyalar.length, 'glb bulunamadı');
  const tarayici = yalnizTekrar ? null : await (await import('playwright-core')).chromium.launch({ channel: 'msedge' });
  try {
    const sayfa = await tarayici?.newPage(), bellek = new Map();
    const kodla = yalnizTekrar ? null : async (png) => {
      const h = ozetle(png);
      if (!bellek.has(h)) {
        const b64 = await sayfa.evaluate(async ([p, kalite]) => {
          const bm = await createImageBitmap(await (await fetch(`data:image/png;base64,${p}`)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
          const x = new OffscreenCanvas(bm.width, bm.height).getContext('2d'); x.drawImage(bm, 0, 0);
          const d = x.getImageData(0, 0, bm.width, bm.height).data;
          for (let i = 3; i < d.length; i += 4) if (d[i] !== 255) return null; // saydam doku PNG kalır (tuval saydam piksellerin rengini bozar)
          const w = await x.canvas.convertToBlob({ type: 'image/webp', quality: kalite });
          if (w.type !== 'image/webp') throw new Error('tarayıcı WebP kodlayamıyor');
          return new Promise((r) => { const o = new FileReader(); o.onload = () => r(o.result.split(',')[1]); o.readAsDataURL(w); });
        }, [png.toString('base64'), KALITE]);
        const w = b64 ? Buffer.from(b64, 'base64') : null;
        bellek.set(h, w && w.length < png.length ? w : null);
      }
      return bellek.get(h);
    };
    let once = 0, sonra = 0, degisen = 0; const atlanan = [];
    for (const f of dosyalar) {
      const eski = fs.readFileSync(f), yeni = await sikistir(eski, kodla);
      let yaz = yeni.length < eski.length;
      if (yaz && !(await yerineKoy(f, yeni))) { atlanan.push(path.relative(web, f)); yaz = false; }
      if (yaz) { degisen++; console.log(`${path.relative(web, f)}: ${(eski.length / 1024) | 0} -> ${(yeni.length / 1024) | 0} KB`); }
      once += eski.length; sonra += yaz ? yeni.length : eski.length;
    }
    console.log(`TOPLAM ${dosyalar.length} dosya (${degisen} değişti): ${(once / 1048576).toFixed(2)} -> ${(sonra / 1048576).toFixed(2)} MB`);
    if (atlanan.length) { console.log(`ATLANAN (dosya kullanımda, yeniden çalıştır): ${atlanan.join(', ')}`); process.exitCode = 1; }
  } finally { await tarayici?.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await calistir();
