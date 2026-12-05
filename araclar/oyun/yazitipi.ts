// Oyunun kendi yazı tipi (KnightEmpire/fonts/mg basic.ttf, "MG Basic") → web için küçültülmüş WOFF2: canavar/NPC adları bununla yazılır.
// 5,1 MB'ın neredeyse tamamı Korece harf çizimi; yalnız aşağıdaki aralıklar (Latin, Türkçe, rakam, noktalama, simgeler) kalır.
// Harf çizimleri, ölçüler ve ipuçlama (hinting) tabloları bayt bayt aynıdır: görünüm değişmez. Atılan harfler CSS'teki yedek yazı tipine düşer.
//   npm run yazitipi   -> donusturulmus/web/fonts/mgbasic.woff2
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { CIKTI_DIZINI, OYUN_DIZINI } from '../ortak/yollar.ts';

export const ARALIKLAR: [number, number][] = [
  [0x20, 0x7e], [0xa0, 0x130], [0x132, 0x17f], [0x192, 0x192], [0x2b0, 0x2ff], // Latin, Latin-1, Latin Genişletilmiş-A (Türkçe), im işaretleri
  // U+0131 (ı) bilerek yok: bu tipte Korece düzenine göre geniş bir harf ("Ağ ı r"); diğer Türkçe harfler (tipte zaten yok) gibi yedek tipten gelir
  [0x2010, 0x206f], [0x20a0, 0x20bf], [0x2100, 0x214f], [0x2190, 0x21ff], [0x2500, 0x26ff], // noktalama, para, harf benzeri, ok, çizgi/şekil/simge
];

export function tablolar(ttf: Buffer): Map<string, Buffer> {
  if (ttf.readUInt32BE(0) !== 0x00010000) throw new Error('TrueType değil');
  return new Map(Array.from({ length: ttf.readUInt16BE(4) }, (_, i) => {
    const o = 12 + i * 16, bas = ttf.readUInt32BE(o + 8);
    return [ttf.toString('latin1', o, o + 4), ttf.subarray(bas, bas + ttf.readUInt32BE(o + 12))];
  }));
}

/** cmap (3,1) biçim 4: karakter kodu → harf çizimi numarası (0 = yok). */
export function harfEslemesi(cmap: Buffer): (kod: number) => number {
  let s = -1;
  for (let i = 0; i < cmap.readUInt16BE(2); i++) { const o = 4 + i * 8; if (cmap.readUInt16BE(o) === 3 && cmap.readUInt16BE(o + 2) === 1) s = cmap.readUInt32BE(o + 4); }
  if (s < 0 || cmap.readUInt16BE(s) !== 4) throw new Error('biçim 4 cmap yok');
  const n = cmap.readUInt16BE(s + 6); // segCountX2
  return (kod) => {
    for (let i = 0; i < n; i += 2) {
      if (kod > cmap.readUInt16BE(s + 14 + i)) continue;
      const ilk = cmap.readUInt16BE(s + 16 + n + i);
      if (kod < ilk) return 0;
      const fark = cmap.readUInt16BE(s + 16 + 2 * n + i), yer = s + 16 + 3 * n + i, atla = cmap.readUInt16BE(yer);
      if (!atla) return (kod + fark) & 0xffff;
      const g = cmap.readUInt16BE(yer + atla + 2 * (kod - ilk));
      return g ? (g + fark) & 0xffff : 0;
    }
    return 0;
  };
}

function cmapYaz(esleme: [number, number][]): Buffer {
  const parca: { ilk: number; son: number; fark: number }[] = [];
  for (const [kod, g] of esleme) {
    const p = parca.at(-1), fark = (g - kod) & 0xffff;
    if (p && p.son === kod - 1 && p.fark === fark) p.son = kod; else parca.push({ ilk: kod, son: kod, fark });
  }
  parca.push({ ilk: 0xffff, son: 0xffff, fark: 1 });
  const n = parca.length, b = Buffer.alloc(12 + 16 + 8 * n), kuvvet = Math.floor(Math.log2(n));
  b.writeUInt16BE(1, 2); b.writeUInt16BE(3, 4); b.writeUInt16BE(1, 6); b.writeUInt32BE(12, 8);
  [4, 16 + 8 * n, 0, 2 * n, 2 * 2 ** kuvvet, kuvvet, 2 * n - 2 * 2 ** kuvvet].forEach((v, i) => b.writeUInt16BE(v, 12 + 2 * i));
  parca.forEach((p, i) => { b.writeUInt16BE(p.son, 26 + 2 * i); b.writeUInt16BE(p.ilk, 28 + 2 * n + 2 * i); b.writeUInt16BE(p.fark, 28 + 4 * n + 2 * i); });
  return b;
}

/** Harf çizimi numaraları korunur; istenmeyenlerin çizimi boşaltılır, en büyük gerekli numaradan sonrası atılır. */
export function altKume(ttf: Buffer): Map<string, Buffer> {
  const t = tablolar(ttf);
  const al = (ad: string): Buffer => { const b = t.get(ad); if (!b) throw new Error(`tablo yok: ${ad}`); return b; };
  const head = Buffer.from(al('head')), hhea = Buffer.from(al('hhea')), maxp = Buffer.from(al('maxp')), loca = al('loca'), glyf = al('glyf'), hmtx = al('hmtx');
  const uzun = head.readInt16BE(50) === 1;
  const yer = (g: number): number => (uzun ? loca.readUInt32BE(g * 4) : loca.readUInt16BE(g * 2) * 2);
  const cizim = (g: number): Buffer => glyf.subarray(yer(g), yer(g + 1));

  const bul = harfEslemesi(al('cmap'));
  const esleme: [number, number][] = [];
  for (const [ilk, son] of ARALIKLAR) for (let k = ilk; k <= son; k++) { const g = bul(k); if (g) esleme.push([k, g]); }

  const gerekli = new Set([0, ...esleme.map(([, g]) => g)]);
  for (const g of gerekli) { // Set gezilirken eklenenler de gezilir: bileşik harfin parçaları (ör. Ç = C + çengel)
    const c = cizim(g);
    if (c.length < 10 || c.readInt16BE(0) >= 0) continue;
    for (let o = 10, bayrak = 0x20; bayrak & 0x20;) {
      bayrak = c.readUInt16BE(o); gerekli.add(c.readUInt16BE(o + 2));
      o += 4 + (bayrak & 1 ? 4 : 2) + (bayrak & 0x08 ? 2 : bayrak & 0x40 ? 4 : bayrak & 0x80 ? 8 : 0);
    }
  }

  const sayi = Math.max(...gerekli) + 1, yeniLoca = Buffer.alloc((sayi + 1) * 4), parcalar: Buffer[] = [];
  let boy = 0;
  for (let g = 0; g < sayi; g++) {
    yeniLoca.writeUInt32BE(boy, g * 4);
    if (!gerekli.has(g)) continue;
    const c = cizim(g), dolgu = (4 - (c.length % 4)) % 4;
    parcalar.push(c, Buffer.alloc(dolgu)); boy += c.length + dolgu;
  }
  yeniLoca.writeUInt32BE(boy, sayi * 4);

  const genis = hhea.readUInt16BE(34);
  hhea.writeUInt16BE(Math.min(genis, sayi), 34);
  maxp.writeUInt16BE(sayi, 4);
  head.writeUInt32BE(0, 8); head.writeUInt16BE(head.readUInt16BE(16) | 0x800, 16); head.writeInt16BE(1, 50); // bit 11: kayıpsız değiştirildi
  t.delete('DSIG');
  return new Map([...t, ['cmap', cmapYaz(esleme)], ['glyf', Buffer.concat(parcalar)], ['loca', yeniLoca], ['head', head], ['hhea', hhea], ['maxp', maxp],
    ['hmtx', hmtx.subarray(0, Math.min(sayi, genis) * 4 + Math.max(0, sayi - genis) * 2)]]);
}

// WOFF2'nin bildiği tablo adları (dizindeki numara = sıradaki yeri)
const BILINEN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp'];

/** W3C WOFF2: glyf/loca dönüştürülmeden (sürüm 3), bütün tablolar tek Brotli akışında. */
export function woff2(t: Map<string, Buffer>): Buffer {
  const adlar = [...t.keys()].sort().filter((a) => a !== 'loca');
  adlar.splice(adlar.indexOf('glyf') + 1, 0, 'loca'); // loca, glyf'in hemen ardında olmalı
  const taban128 = (v: number): number[] => { const b = [v & 127]; for (let k = v >>> 7; k; k >>>= 7) b.unshift((k & 127) | 128); return b; };
  const dizin = Buffer.from(adlar.flatMap((ad) => {
    const no = BILINEN.indexOf(ad), donusum = ad === 'glyf' || ad === 'loca' ? 3 << 6 : 0;
    return [(no < 0 ? 63 : no) | donusum, ...(no < 0 ? Buffer.from(ad, 'latin1') : []), ...taban128(t.get(ad)!.length)];
  }));
  const veri = zlib.brotliCompressSync(Buffer.concat(adlar.map((a) => t.get(a)!)), { params: { [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT } });
  const cikti = Buffer.alloc(Math.ceil((48 + dizin.length + veri.length) / 4) * 4);
  cikti.write('wOF2', 0, 'latin1'); cikti.writeUInt32BE(0x00010000, 4); cikti.writeUInt32BE(cikti.length, 8); cikti.writeUInt16BE(adlar.length, 12);
  cikti.writeUInt32BE(adlar.reduce((n, a) => n + Math.ceil(t.get(a)!.length / 4) * 4, 12 + 16 * adlar.length), 16);
  cikti.writeUInt32BE(veri.length, 20); cikti.writeUInt16BE(1, 24);
  dizin.copy(cikti, 48); veri.copy(cikti, 48 + dizin.length);
  return cikti;
}

export const KAYNAK = path.join(OYUN_DIZINI, 'fonts', 'mg basic.ttf');

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const hedef = path.join(CIKTI_DIZINI, 'web', 'fonts');
  fs.mkdirSync(hedef, { recursive: true });
  const asil = fs.readFileSync(KAYNAK), kucuk = woff2(altKume(asil));
  fs.writeFileSync(path.join(hedef, 'mgbasic.woff2'), kucuk);
  console.log(`yazı tipi -> ${hedef}/mgbasic.woff2 (${(asil.length / 1024) | 0} KB -> ${(kucuk.length / 1024) | 0} KB)`);
}
