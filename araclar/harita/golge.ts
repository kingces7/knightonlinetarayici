// Zemin gölge/ışık katmanı (.tlt): 32×32 yarı saydam hazır dokular (çoğu siyah gölge; bazı haritalarda renkli ışık lekesi). Her doku 16×16 m (4×4 karo = yamanın çeyreği) kaplar; kenarlarında 1 px pay vardır.
// ÖLÇÜLDÜ (2026-12-04): komşu dokuların kenar farkı bu okumayla 2,8 (rastgele çift 27,6), yama içinde ve sınırında aynı. OpenKO V1299 kodu aynı kaydı tek 4 m karo sayar;
// o okumada karın ortasında kare yamalar çıkıyordu (tx, tz yalnız 0 ve 1 değerlerini alır).
// Orijinal client SRCALPHA/INVSRCALPHA ile karıştırır (N3TerrainPatch.cpp): renk de görünür.
// Biçim: int32 sürüm; int32 adres[yama²] (yama = 8×8 karo; sıra px + yama*pz, 0 = boş); adreste int32 adet, adet × { int32 tx, tz (yama içi çeyrek 0-1); N3Texture }.
// Çıktı golge.bin: uint16 dizin[h*h] (h = karo sayısı / 4; satır = z; 0 = gölge yok, yoksa atlas sırası + 1), ardından uint16 RGBA4444 atlas (kolon*32 × satir*32).
// Biçim ayrıntısı: docs/formatlar/tlt.md. `npm run harita` her haritada yazar; client'ta `?golge=0` kapatır.
// Yalnız gölgeyi yenilemek (araclar klasöründe):  node harita/golge.ts <harita> [--kaldir]     (arazi.json'a `golge` alanı ekler/çıkarır)
import fs from 'node:fs';
import path from 'node:path';
import { dxtOku, rgbayaCevir, veriDuzeni } from '../doku/dxt.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { USKO_HARITALARI } from './eslesme.ts';
import { CIKTI_DIZINI, USKO_DIZINI } from '../ortak/yollar.ts';

const KENAR = 32;
/** x, z: 16 m'lik hücre numarası (hücre = karo / 4). */
/** renk: texel başına RGBA4444 (R en üst 4 bit; kaynak doku da 4 bit, kayıpsız). */
export interface Golge { x: number; z: number; renk: Uint16Array }

export function tltOku(d: Buffer, karoSayisi: number): Golge[] {
  const yama = karoSayisi / 8, sonuc: Golge[] = [];
  if (!Number.isInteger(yama)) throw new Error(`karo sayısı 8'in katı değil: ${karoSayisi}`);
  for (let i = 0; i < yama * yama; i++) {
    let o = d.readInt32LE(4 + i * 4);
    if (o <= 0) continue;
    const adet = d.readInt32LE(o); o += 4;
    if (adet < 0 || adet > 64) throw new Error(`.tlt: ${i}. yamada ${adet} doku`);
    for (let k = 0; k < adet; k++) {
      const tx = d.readInt32LE(o), tz = d.readInt32LE(o + 4); o += 8;
      if (tx < 0 || tx > 1 || tz < 0 || tz > 1) throw new Error(`.tlt: ${i}. yamada geçersiz çeyrek ${tx},${tz}`);
      const doku = dxtOku(d.subarray(o));
      if (doku.genislik !== KENAR || doku.yukseklik !== KENAR) throw new Error(`.tlt: doku ${doku.genislik}x${doku.yukseklik}`);
      const rgba = rgbayaCevir(doku), renk = new Uint16Array(KENAR * KENAR);
      for (let p = 0; p < renk.length; p++) renk[p] = ((rgba[p * 4] >> 4) << 12) | ((rgba[p * 4 + 1] >> 4) << 8) | ((rgba[p * 4 + 2] >> 4) << 4) | (rgba[p * 4 + 3] >> 4);
      sonuc.push({ x: (i % yama) * 2 + tx, z: Math.floor(i / yama) * 2 + tz, renk });
      o += 4 + d.readInt32LE(o) + 20 + veriDuzeni(doku.bicim, KENAR, KENAR, doku.mipmap).toplam;
    }
  }
  return sonuc;
}

export function golgePaketle(golgeler: Golge[], hucreSayisi: number): { bin: Buffer; kolon: number; satir: number } {
  if (golgeler.length >= 65535) throw new Error('çok fazla gölge karosu');
  const kolon = Math.max(1, Math.ceil(Math.sqrt(golgeler.length))), satir = Math.max(1, Math.ceil(golgeler.length / kolon));
  const dizin = new Uint16Array(hucreSayisi * hucreSayisi), atlas = new Uint16Array(kolon * KENAR * satir * KENAR);
  golgeler.forEach((g, i) => {
    dizin[g.z * hucreSayisi + g.x] = i + 1; // aynı hücre iki kez geçerse sonuncusu
    const ox = (i % kolon) * KENAR, oy = Math.floor(i / kolon) * KENAR;
    for (let y = 0; y < KENAR; y++) atlas.set(g.renk.subarray(y * KENAR, (y + 1) * KENAR), (oy + y) * kolon * KENAR + ox);
  });
  return { bin: Buffer.concat([Buffer.from(dizin.buffer), Buffer.from(atlas.buffer)]), kolon, satir };
}

/** hedef klasöre golge.bin yazar ve arazi.json'u günceller; .tlt yoksa ya da `kaldir` ise gölgeyi çıkarır. Gölge karosu sayısını döndürür. */
export function golgeYaz(od: OyunDosyalari | null, kaynak: string, hedef: string): number {
  const jsonYolu = path.join(hedef, 'arazi.json');
  const bilgi = JSON.parse(fs.readFileSync(jsonYolu, 'utf8')) as { boyut: number; golge?: { dosya: string; kolon: number; satir: number; bicim: string } };
  let adet = 0;
  if (od && od.var(`Zones/${kaynak}.tlt`)) {
    const golgeler = tltOku(od.oku(`Zones/${kaynak}.tlt`), bilgi.boyut - 1), p = golgePaketle(golgeler, (bilgi.boyut - 1) / 4);
    fs.writeFileSync(path.join(hedef, 'golge.bin'), p.bin);
    bilgi.golge = { dosya: 'golge.bin', kolon: p.kolon, satir: p.satir, bicim: 'rgba4' };
    adet = golgeler.length;
  } else { fs.rmSync(path.join(hedef, 'golge.bin'), { force: true }); delete bilgi.golge; }
  fs.writeFileSync(jsonYolu, JSON.stringify(bilgi, null, 2));
  return adet;
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const [harita, secenek] = process.argv.slice(2);
  if (!harita) { console.log('Kullanım: node harita/golge.ts <harita> [--kaldir]'); process.exit(1); }
  const usko = USKO_HARITALARI[harita.toLowerCase()];
  const od = secenek === '--kaldir' ? null : new OyunDosyalari(usko ? USKO_DIZINI : undefined);
  const adet = golgeYaz(od, usko ?? harita, path.join(CIKTI_DIZINI, 'web', 'harita', harita.toLowerCase()));
  console.log(adet ? `${harita}: ${adet} gölge dokusu yazıldı` : `${harita}: gölge katmanı kaldırıldı / yok`);
  od?.kapat();
}
