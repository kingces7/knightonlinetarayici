// Server harita dosyası (.smd). Kaynak: Server/shared/SMDFile.cpp + N3BASE/N3ShapeMgr.cpp.
//   int32 N, float birim, float yukseklik[N*N]                       (sıra x*N+z)
//   float genislik, float uzunluk, int32 yuzSayisi, float3 koseler[yuzSayisi*3]   (çarpışma üçgenleri)
//   hücreler: z=0.., x=0.. (her biri 16 m): uint32 var; varsa
//       int32 sekilSayisi, uint16 sekil[sekilSayisi],
//       4×4 alt hücre (z dış döngü, x iç): int32 uceSayisi, uint32 koseIndeksi[uceSayisi*3]
//   int32 nesneOlaySayisi, her biri 24 bayt {int32 sahip, int16 indeks, int16 tur, int16 npc, int16 durum, float x,y,z}
//   int16 karoOlay[N*N]     (0 = yürünebilir; >=2 = olay/kapı; diğerleri engel)
//   int32 dogusSayisi, her biri 20 bayt {float x,y,z, alanZ, alanX}   (nokta numarası = sıra)
//   int32 kapiSayisi, her biri 320 bayt (_WARP_INFO, hizalamasız: id@0 ad@2 duyuru@34 ücret@292 bölge@296 x,y,z,r@300 millet@316)
export interface SmdDogus { x: number; y: number; z: number; alanZ: number; alanX: number; nokta: number }
export interface SmdKapi { id: number; ad: string; duyuru: string; bolge: number; x: number; y: number; z: number; r: number; millet: number; ucret: number; /** kaydın dosyadaki başlangıç ofseti (yama araçları için) */ ofset?: number }
export interface Smd {
  boyut: number; birim: number;
  yukseklik: Float32Array;
  /**
   * Çarpışma üçgenleri: 9 float (3 köşe × xyz) × yuz sayısı. Sunucu koordinatı (x, y yukarı, z).
   * Bozuk üçgenler de burada kalır (`hucreler` üçgen sırasına göre indeksler); dışa aktarırken `saglamYuzler` kullan.
   */
  yuzler: Float32Array;
  /** Bozuk üçgen sayısı (köşe değeri sonlu değil ya da |değer| > YUZ_ESIK). */
  bozukYuz: number;
  /** Hücre (16 m) başına alt hücre (4 m) başına üçgen indeksleri. Anahtar: hücre sırası → 16 alt hücre. */
  hucreler: Map<number, Uint32Array[]>;
  nesneOlaylari: { sahip: number; indeks: number; tur: number; npc: number; durum: number; x: number; y: number; z: number }[];
  karoOlay: Int16Array;
  dogus: SmdDogus[];
  kapilar: SmdKapi[];
  genislik: number; uzunluk: number;
  /** Hücrenin ham `var` değeri = bExist (sunucu N3ShapeMgr::LoadCollisionData: 0 ise hücre yok, sıfır olmayan her değer var; 0-3 gözlendi) ve `uint16` şekil listesi; kayıpsız yazmak için saklanır. Anahtar: `hucreler` ile aynı. */
  hucreHam: Map<number, { var: number; sekil: Uint16Array }>;
  /** Dosyanın ilk baytları: boyut, birim, yükseklik, genişlik, uzunluk (yüz sayısından önce). `smdYaz` aynen yazar. */
  bas: Buffer;
  /** Hücrelerden sonraki her şey (nesne olayları, karo olayları, doğuş, kapılar). `smdYaz` aynen yazar. */
  kuyruk: Buffer;
}

const CELL = 16;
const WARP_BOYU = 320; // hizalamasız _WARP_INFO
/** Haritalar en çok 4097×4 ≈ 16 km; bundan büyük ya da sonlu olmayan köşe değeri bozuk veridir (freezone_a ailesinde 1586 üçgen). */
export const YUZ_ESIK = 1e5;

/** `yuzler` içindeki i. üçgen bozuk mu (köşe değerlerinden biri NaN/sonsuz ya da |değer| > YUZ_ESIK)? */
export function bozukYuzMu(yuzler: Float32Array, i: number): boolean {
  for (let k = i * 9; k < i * 9 + 9; k++) { const v = yuzler[k]; if (!Number.isFinite(v) || Math.abs(v) > YUZ_ESIK) return true; }
  return false;
}

/** Bozuk üçgenleri atar; dışa aktarım (carpisma.bin) için. Dönen dizi `hucreler` indeksleriyle uyumlu DEĞİLDİR. */
export function saglamYuzler(yuzler: Float32Array): { yuzler: Float32Array; atlanan: number } {
  const n = yuzler.length / 9;
  const sag = new Float32Array(yuzler.length);
  let yaz = 0;
  for (let i = 0; i < n; i++) { if (bozukYuzMu(yuzler, i)) continue; sag.set(yuzler.subarray(i * 9, i * 9 + 9), yaz); yaz += 9; }
  return { yuzler: sag.slice(0, yaz), atlanan: n - yaz / 9 };
}

export function smdOku(b: Buffer): Smd {
  let o = 0;
  const i32 = () => { const v = b.readInt32LE(o); o += 4; return v; };
  const f32 = () => { const v = b.readFloatLE(o); o += 4; return v; };
  const boyut = i32(), birim = f32();
  if (boyut < 2 || boyut > 4097) throw new Error(`Geçersiz harita boyu ${boyut}`);
  const yukseklik = new Float32Array(boyut * boyut);
  for (let i = 0; i < yukseklik.length; i++) yukseklik[i] = f32();
  const genislik = f32(), uzunluk = f32();
  const bas = Buffer.from(b.subarray(0, o));
  const yuzSayisi = i32();
  if (yuzSayisi < 0 || o + yuzSayisi * 36 > b.length) throw new Error('Çarpışma yüzleri okunamadı');
  // Bit-aynı kopya (NaN yükleri de korunur; f32() döngüsü NaN'ı değiştirebilir)
  const yuzHam = new Uint8Array(yuzSayisi * 36);
  yuzHam.set(b.subarray(o, o + yuzSayisi * 36));
  o += yuzSayisi * 36;
  const yuzler = new Float32Array(yuzHam.buffer);
  let bozukYuz = 0;
  for (let i = 0; i < yuzSayisi; i++) if (bozukYuzMu(yuzler, i)) bozukYuz++;
  const hucreler = new Map<number, Uint32Array[]>();
  const hucreHam = new Map<number, { var: number; sekil: Uint16Array }>();
  const hx = Math.ceil(genislik / CELL);
  let z = 0;
  for (let fz = 0; fz < uzunluk; fz += CELL, z++) {
    let x = 0;
    for (let fx = 0; fx < genislik; fx += CELL, x++) {
      const varDegeri = b.readUInt32LE(o);
      o += 4;
      if (!varDegeri) continue;
      const sekil = i32();
      if (sekil < 0 || o + sekil * 2 > b.length) throw new Error('Hücre şekil listesi okunamadı');
      const sekilListesi = new Uint16Array(sekil);
      for (let k = 0; k < sekil; k++) sekilListesi[k] = b.readUInt16LE(o + k * 2);
      o += sekil * 2;
      hucreHam.set(x + z * hx, { var: varDegeri, sekil: sekilListesi });
      const alt: Uint32Array[] = [];
      for (let zz = 0; zz < 4; zz++) for (let xx = 0; xx < 4; xx++) {
        const n = i32();
        if (n < 0 || o + n * 12 > b.length) throw new Error('Alt hücre okunamadı');
        const ind = new Uint32Array(n * 3);
        for (let k = 0; k < n * 3; k++) { ind[k] = b.readUInt32LE(o); o += 4; }
        alt[xx * 4 + zz] = ind; // [x][z] düzeni (SubCells[x][z])
      }
      hucreler.set(x + z * hx, alt);
    }
  }
  const kuyruk = Buffer.from(b.subarray(o));
  const nesneSayisi = i32();
  const nesneOlaylari = [];
  for (let i = 0; i < nesneSayisi; i++) {
    nesneOlaylari.push({
      sahip: b.readInt32LE(o), indeks: b.readInt16LE(o + 4), tur: b.readInt16LE(o + 6), npc: b.readInt16LE(o + 8),
      durum: b.readInt16LE(o + 10), x: b.readFloatLE(o + 12), y: b.readFloatLE(o + 16), z: b.readFloatLE(o + 20),
    });
    o += 24;
  }
  const karoOlay = new Int16Array(boyut * boyut);
  for (let i = 0; i < karoOlay.length; i++) { karoOlay[i] = b.readInt16LE(o); o += 2; }
  const dogus: SmdDogus[] = [];
  const kapilar: SmdKapi[] = [];
  if (o + 4 <= b.length) {
    const n = i32();
    for (let i = 0; i < n && o + 20 <= b.length; i++) {
      dogus.push({ x: b.readFloatLE(o), y: b.readFloatLE(o + 4), z: b.readFloatLE(o + 8), alanZ: b.readFloatLE(o + 12), alanX: b.readFloatLE(o + 16), nokta: i });
      o += 20;
    }
  }
  if (o + 4 <= b.length) {
    const n = i32();
    // Eski dosyalarda adlar Korece (CP949/EUC-KR) kodlu.
    const korece = new TextDecoder('euc-kr');
    const cs = (a: number, c: number) => { const m = b.subarray(a, a + c); const e = m.indexOf(0); return korece.decode(e < 0 ? m : m.subarray(0, e)); };
    for (let i = 0; i < n && o + WARP_BOYU <= b.length; i++) {
      const kayit: SmdKapi = {
        id: b.readInt16LE(o), ad: cs(o + 2, 32), duyuru: cs(o + 34, 256), ucret: b.readUInt32LE(o + 292),
        bolge: b.readInt16LE(o + 296), x: b.readFloatLE(o + 300), y: b.readFloatLE(o + 304), z: b.readFloatLE(o + 308),
        r: b.readFloatLE(o + 312), millet: b.readInt16LE(o + 316),
      };
      Object.defineProperty(kayit, 'ofset', { value: o, enumerable: false }); // JSON'a yazılmaz
      kapilar.push(kayit);
      o += WARP_BOYU;
    }
  }
  return { boyut, birim, yukseklik, yuzler, bozukYuz, hucreler, nesneOlaylari, karoOlay, dogus, kapilar, genislik, uzunluk, hucreHam, bas, kuyruk };
}

/**
 * `smdOku`'nun tersi. Düzenleme yokken okunan dosyayla BAYT BAYT aynıdır (test: smd-yaz.test.ts, sunucudaki bütün .smd'ler).
 * Başlık (`bas`) ve hücrelerden sonrası (`kuyruk`) aynen yazılır; yükseklik, kapı, olay gibi alanlar değiştirilse bile yazılmaz.
 * Değişebilenler: çarpışma yüzleri (`yuzler`), hücre ızgarası (`hucreler`, `hucreHam`).
 */
export function smdYaz(s: Smd): Buffer {
  const hx = Math.ceil(s.genislik / CELL);
  const hucreSirasi: number[] = []; // dosya sırasında hücre anahtarları (var olmayan -1)
  let z = 0;
  for (let fz = 0; fz < s.uzunluk; fz += CELL, z++) {
    let x = 0;
    for (let fx = 0; fx < s.genislik; fx += CELL, x++) hucreSirasi.push(s.hucreHam.has(x + z * hx) ? x + z * hx : -1);
  }
  const hucreSayisi = hucreSirasi.filter((k) => k >= 0).length;
  if (hucreSayisi !== s.hucreler.size || hucreSayisi !== s.hucreHam.size) throw new Error(`Hücre ızgarası tutarsız: yazılacak ${hucreSayisi}, hucreler ${s.hucreler.size}, hucreHam ${s.hucreHam.size}`);
  const koseSayisi = s.yuzler.length / 3;
  let boy = s.bas.length + 4 + s.yuzler.byteLength + s.kuyruk.length;
  for (const k of hucreSirasi) {
    boy += 4;
    if (k < 0) continue;
    const alt = s.hucreler.get(k);
    if (!alt || alt.length !== 16) throw new Error(`Hücre ${k} alt hücreleri eksik`);
    boy += 4 + s.hucreHam.get(k)!.sekil.length * 2;
    for (const a of alt) boy += 4 + a.length * 4;
  }
  const c = Buffer.alloc(boy);
  let o = 0;
  o += s.bas.copy(c, o);
  c.writeInt32LE(s.yuzler.length / 9, o); o += 4;
  o += Buffer.from(s.yuzler.buffer, s.yuzler.byteOffset, s.yuzler.byteLength).copy(c, o);
  for (const k of hucreSirasi) {
    if (k < 0) { c.writeUInt32LE(0, o); o += 4; continue; }
    const ham = s.hucreHam.get(k)!, alt = s.hucreler.get(k)!;
    c.writeUInt32LE(ham.var, o); o += 4;
    c.writeInt32LE(ham.sekil.length, o); o += 4;
    for (const v of ham.sekil) { c.writeUInt16LE(v, o); o += 2; }
    for (let zz = 0; zz < 4; zz++) for (let xx = 0; xx < 4; xx++) {
      const ind = alt[xx * 4 + zz];
      if (ind.length % 3) throw new Error(`Hücre ${k}: indeks sayısı 3'ün katı değil`);
      c.writeInt32LE(ind.length / 3, o); o += 4;
      for (const v of ind) { if (v >= koseSayisi) throw new Error(`Hücre ${k}: yüz indeksi aralık dışı (${v})`); c.writeUInt32LE(v, o); o += 4; }
    }
  }
  o += s.kuyruk.copy(c, o);
  return c;
}

/** Client çarpışma dosyası (carpisma.bin): bozuk üçgenler atılır, kalanı ham float32 (üçgen başına 9). Hem cli.ts hem düzenleme çıktısı bunu kullanır. */
export function carpismaBinYaz(yuzler: Float32Array): { bin: Buffer; atlanan: number } {
  const { yuzler: sag, atlanan } = saglamYuzler(yuzler);
  return { bin: Buffer.from(sag.buffer, sag.byteOffset, sag.byteLength), atlanan };
}
