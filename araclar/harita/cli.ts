// Harita dışa aktarma (araclar/ klasöründe):
//   npm run harita -- moradon            -> donusturulmus/web/harita/moradon/ altına arazi verisi + karo atlası
//   npm run harita -- moradon --onizleme -> ayrıca kuşbakışı önizleme resmi (donusturulmus/onizleme/)
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, SUNUCU_HARITA_DIZINI, USKO_DIZINI, oyunDisindaOlmali } from '../ortak/yollar.ts';
import { carpismaBinYaz, smdOku, type SmdKapi } from './smd.ts';
import { GOLGE_HARITALARI, golgeYaz } from './golge.ts';
import { CARPISMA_OPD, SUNUCU_HARITASI, USKO_HARITALARI, bariyerleriAc, eslesmeGuvenilir, eslesmeNedeni, yukseklikEslesmesi } from './eslesme.ts';
import { hipO } from './karo-denetim.ts';
import { KAPI_ADLARI } from '../../client/src/oyun/kapiAdlari.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdYuzleri } from '../model/n3.ts';
import { dxtOku, rgbayaCevir, tctOku } from '../doku/dxt.ts';
import { pngKodla } from '../ortak/png.ts';
import { dokuPng } from '../model/dokuYardim.ts';
import { gtdOku, dokuKonumu, type Arazi } from './arazi.ts';
import { nesneleriDisaAktar } from './nesneler.ts';
import { KIS_HARITALARI } from './kis.ts';
import { nehirleriOku, nehirUcgenleri, asiliSuUcgenleriniAyikla } from './nehir.ts';

const KARO_PX = 128;
const ATLAS_KOLON = 16;
/**
 * Erişimi kapatılan bölgeler (kullanıcı kararı 2026-11-28, Devnotes 28): bu bölgelere giden kapılar sunucu.json'dan çıkarılır.
 * 72 = Ardream, 77 = Clan War Ardream, 115 = Mini Ardream. Sunucu tarafında da bölge DB'de kapalı (ZONE_INFO1098 Status=0, bkz. araclar/sunucu/ardream-kaldir.sql).
 */
const ERISIME_KAPALI_BOLGELER = new Set<number>([72, 77, 115]);

/**
 * Yön kodu (0-7) için karo içi (a = +x, b = +z) → doku (u, v) dönüşümü: orijinal N3Terrain tablosu (karo-denetim.ts `hipO`), v aşağı doğru artar.
 * (Eski burada başka bir "sezgisel" tablo vardı; komşu karo dikişlerinde yollar kırılıyordu.)
 */
export function yonUv(yon: number, a: number, b: number): [number, number] {
  return hipO(yon & 7, a, b);
}

function karolariYukle(od: OyunDosyalari, a: Arazi): Uint8Array[] {
  const onbellek = new Map<string, Buffer>();
  return a.karolar.map(({ kaynak, sira }) => {
    try {
      let b = onbellek.get(kaynak);
      if (!b) { b = od.oku(kaynak); onbellek.set(kaynak, b); }
      const d = dxtOku(b.subarray(dokuKonumu(b, sira)));
      if (d.genislik !== KARO_PX || d.yukseklik !== KARO_PX) throw new Error(`karo boyu ${d.genislik}x${d.yukseklik}`);
      return rgbayaCevir(d);
    } catch (e) {
      console.log(`  uyarı: karo ${kaynak}#${sira} okunamadı (${(e as Error).message}); gri kullanılacak`);
      return new Uint8Array(KARO_PX * KARO_PX * 4).fill(128);
    }
  });
}

function atlasYap(karolar: Uint8Array[]): { png: Buffer; satir: number } {
  const satir = Math.ceil(karolar.length / ATLAS_KOLON);
  const g = ATLAS_KOLON * KARO_PX, y = satir * KARO_PX;
  const rgba = new Uint8Array(g * y * 4);
  karolar.forEach((k, i) => {
    const ox = (i % ATLAS_KOLON) * KARO_PX, oy = Math.floor(i / ATLAS_KOLON) * KARO_PX;
    for (let r = 0; r < KARO_PX; r++) rgba.set(k.subarray(r * KARO_PX * 4, (r + 1) * KARO_PX * 4), ((oy + r) * g + ox) * 4);
  });
  return { png: pngKodla(g, y, rgba), satir };
}

/**
 * Yaklaşık renk haritası (karo başına RGB). Oyunun gerçek renk haritası (.tct) şifreli olduğu için,
 * geçiş karolarının saydam kısımlarının altına konacak taban rengi karoların opak kısımlarının
 * ortalamasından ve komşularından tahmin eder.
 */
function tabanRenk(a: Arazi, karolar: Uint8Array[]): Buffer {
  const ort = karolar.map((k) => {
    let r = 0, g = 0, b = 0, w = 0;
    // Geçiş karolarının siyah kısmı ortalamaya katılmaz
    for (let i = 0; i < k.length; i += 4) { if (Math.max(k[i], k[i + 1], k[i + 2]) < 45) continue; r += k[i]; g += k[i + 1]; b += k[i + 2]; w++; }
    return w ? [r / w, g / w, b / w, 1] : [0, 0, 0, 0];
  });
  const k = a.boyut - 1;
  let alan = new Float32Array(k * k * 4);
  for (let tx = 0; tx < k; tx++) for (let tz = 0; tz < k; tz++) {
    const i = tx * a.boyut + tz, p = (tz * k + tx) * 4;
    const kaynak = [ort[a.doku1[i]], a.doku2[i] < ort.length ? ort[a.doku2[i]] : null];
    for (const c of kaynak) if (c && c[3]) { alan[p] += c[0]; alan[p + 1] += c[1]; alan[p + 2] += c[2]; alan[p + 3] += 1; }
  }
  // Boşlukları doldurup yumuşat (birkaç tur 3x3 ortalama)
  for (let tur = 0; tur < 6; tur++) {
    const yeni = new Float32Array(alan.length);
    for (let x = 0; x < k; x++) for (let z = 0; z < k; z++) {
      let r = 0, g = 0, b = 0, w = 0;
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        const xx = x + dx, zz = z + dz; if (xx < 0 || zz < 0 || xx >= k || zz >= k) continue;
        const p = (zz * k + xx) * 4; r += alan[p]; g += alan[p + 1]; b += alan[p + 2]; w += alan[p + 3];
      }
      const p = (z * k + x) * 4;
      if (w) { yeni[p] = r / w; yeni[p + 1] = g / w; yeni[p + 2] = b / w; yeni[p + 3] = 1; }
    }
    alan = yeni;
  }
  const cikti = Buffer.alloc(k * k * 4);
  for (let i = 0; i < k * k; i++) for (let c = 0; c < 3; c++) cikti[i * 4 + c] = Math.round(alan[i * 4 + c]);
  for (let i = 0; i < k * k; i++) cikti[i * 4 + 3] = 255;
  return cikti;
}

function onizleme(a: Arazi, karolar: Uint8Array[], pxKaro: number): Buffer {
  const k = a.boyut - 1, boy = k * pxKaro;
  const rgba = new Uint8Array(boy * boy * 4);
  const ornek = (karo: Uint8Array, u: number, v: number, i: number) => {
    const x = Math.min(KARO_PX - 1, Math.floor(u * KARO_PX)), y = Math.min(KARO_PX - 1, Math.floor(v * KARO_PX));
    return karo[(y * KARO_PX + x) * 4 + i];
  };
  for (let tx = 0; tx < k; tx++) for (let tz = 0; tz < k; tz++) {
    const i = tx * a.boyut + tz;
    const t1 = karolar[a.doku1[i]], t2 = a.doku2[i] < karolar.length ? karolar[a.doku2[i]] : null;
    for (let py = 0; py < pxKaro; py++) for (let px = 0; px < pxKaro; px++) {
      const u = (px + 0.5) / pxKaro, v = (py + 0.5) / pxKaro;
      const [u1, v1] = yonUv(a.yon1[i], u, v);
      const hedef = (((k - 1 - tz) * pxKaro + (pxKaro - 1 - py)) * boy + tx * pxKaro + px) * 4; // kuzey yukarı
      let al = 0;
      let uv2: [number, number] = [0, 0];
      if (t2) { uv2 = yonUv(a.yon2[i], u, v); al = ornek(t2, uv2[0], uv2[1], 3) / 255; }
      for (let c = 0; c < 3; c++) {
        const c1 = ornek(t1, u1, v1, c);
        rgba[hedef + c] = t2 ? Math.min(255, c1 + ornek(t2, uv2[0], uv2[1], c)) : c1;
      }
      rgba[hedef + 3] = 255;
    }
  }
  return pngKodla(boy, boy, rgba);
}

/**
 * Gerçek renk haritası (.tct): N×N parça, her biri 128×128 piksel (yaklaşık 1 piksel/metre).
 * Düzen, yaklaşık taban renge göre 128 olası düzen arasından ölçülerek seçildi (Moradon r=0,83; eski Moradon r=0,86;
 * ikinci en iyi 0,48 / 0,40): parça i, x-parçası = ⌊i/N⌋, z-parçası = i mod N; parça içinde satırlar z ekseninde ters.
 * Çıktı: ham RGBA, satır = z, sütun = x (S×S).
 */
export function renkHaritasi(parcalar: Uint8Array[]): { rgba: Uint8Array; boyut: number } {
  const N = Math.round(Math.sqrt(parcalar.length)), P = 128, S = N * P;
  if (N * N !== parcalar.length) throw new Error(`.tct parça sayısı kare değil (${parcalar.length})`);
  const rgba = new Uint8Array(S * S * 4);
  parcalar.forEach((p, i) => {
    const cx = Math.floor(i / N), cz = i % N;
    for (let y = 0; y < P; y++) {
      const hedefSatir = cz * P + (P - 1 - y);
      rgba.set(p.subarray(y * P * 4, (y + 1) * P * 4), (hedefSatir * S + cx * P) * 4);
    }
  });
  for (let i = 3; i < rgba.length; i += 4) rgba[i] = 255; // A1R5G5B5 saydamlığı renk haritasında anlamsız
  return { rgba, boyut: S };
}

/**
 * Eski .smd dosyalarında kapı adı Korece (CP949). Adı client'ın İngilizce listesinde (KAPI_ADLARI) olan kapılar
 * İngilizceye çevrilir, özgün Korece metin adKorece/duyuruKorece alanlarında saklanır. Listede olmayan kapı değişmez.
 */
function kapiyiIngilizceyeCevir(k: SmdKapi): SmdKapi & { adKorece?: string; duyuruKorece?: string } {
  const ad = KAPI_ADLARI[k.id];
  if (!ad || !/[^\x20-\x7e]/.test(k.ad)) return k;
  const ucret = k.ucret ? `Transport fee is ${k.ucret.toLocaleString('en-US')} Coins.` : 'There is no transport fee.';
  return { ...k, ad, duyuru: `You will be transported to ${ad}. ${ucret}`, adKorece: k.ad, duyuruKorece: k.duyuru };
}

/**
 * Sunucu haritasından çarpışma üçgenlerini (carpisma.bin: ham float32, üçgen başına 9 sayı, x/y/z — istemci
 * arazisiyle aynı dünya koordinatı) ve kapı/olay bilgisini (sunucu.json) yazar. Dosya yoksa atlar.
 * Bozuk üçgenler (NaN / |değer| > 1e5) atlanır. `.smd`'nin yüksekliği client `.gtd`'siyle uyuşmuyorsa (boyut farklı ya da
 * benzerlik < %50) hiçbir şey yazılmaz; `zorla` ile geçilir. Sunucu paketindeki çoğu `.smd` başka haritanın kopyasıdır.
 */
function sunucuVerisiniYaz(harita: string, hedef: string, arazi: Arazi | null, zorla: boolean): void {
  const ad = SUNUCU_HARITASI[harita.toLowerCase()] ?? `${harita}.smd`;
  if (!fs.existsSync(SUNUCU_HARITA_DIZINI)) { console.log('  çarpışma: sunucu harita klasörü yok, atlandı'); return; }
  const dosya = fs.readdirSync(SUNUCU_HARITA_DIZINI).find((f) => f.toLowerCase() === ad.toLowerCase());
  if (!dosya) { console.log(`  çarpışma: sunucu haritası (${ad}) bulunamadı, atlandı`); return; }
  const s = smdOku(fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, dosya)));
  if (arazi) {
    const e = yukseklikEslesmesi(arazi, s);
    if (!eslesmeGuvenilir(e)) {
      const nedeni = `${dosya} bu client haritasıyla uyuşmuyor: ${eslesmeNedeni(e)}`;
      if (!zorla) { console.log(`  çarpışma: ATLANDI (carpisma.bin ve sunucu.json yazılmadı). ${nedeni}. Yine de yazmak için --zorla`); return; }
      console.log(`  uyarı: ${nedeni}; --zorla ile yazılıyor, çarpışma/kapı verisi bu haritaya uymayabilir`);
    }
  } else if (!zorla) { console.log(`  çarpışma: ATLANDI. Client haritası (.gtd) okunamadığı için ${dosya} ile eşleşme doğrulanamadı; yazmak için --zorla`); return; }
  // Çarpışma yüzleri: varsayılan sunucu .smd'si; CARPISMA_OPD'deki haritalarda client'ın kendi .opd yüzleri (görünen nesnelerle birebir uyar)
  let kaynakYuzler = s.yuzler, kaynakAdi = dosya;
  if (CARPISMA_OPD.has(harita.toLowerCase())) {
    const od = new OyunDosyalari();
    try { if (od.var(`Zones/${harita}.opd`)) { kaynakYuzler = bariyerleriAc(harita, opdYuzleri(od.oku(`Zones/${harita}.opd`))); kaynakAdi = `${harita}.opd`; } else console.log(`  uyarı: ${harita}.opd yok; çarpışma .smd'den`); } finally { od.kapat(); }
  }
  const { bin, atlanan } = carpismaBinYaz(kaynakYuzler);
  fs.writeFileSync(path.join(hedef, 'carpisma.bin'), bin);
  fs.writeFileSync(path.join(hedef, 'sunucu.json'), JSON.stringify({ kaynak: dosya, kapilar: s.kapilar.filter((k) => !ERISIME_KAPALI_BOLGELER.has(k.bolge)).map(kapiyiIngilizceyeCevir), nesneOlaylari: s.nesneOlaylari, dogus: s.dogus }, null, 1));
  console.log(`  çarpışma: ${bin.length / 36} üçgen${atlanan ? ` (${atlanan} bozuk üçgen atlandı)` : ''}, ${s.kapilar.length} kapı, ${s.nesneOlaylari.length} nesne olayı (çarpışma: ${kaynakAdi}; kapı/olay: ${dosya})`);
}

function main(argv: string[]): number {
  const harita = argv.find((x) => !x.startsWith('--'));
  if (!harita) { console.log('Kullanım: npm run harita -- <harita_adı> [--onizleme | --sadece-sunucu] [--zorla]'); return 1; }
  const zorla = argv.includes('--zorla'); // .smd ile .gtd uyuşmasa da sunucu verisini yaz
  // Kaynak dosyaların adı ve istemcisi: Myko'da okunamayan haritalar USKO 1298 istemcisinden (eslesme.ts USKO_HARITALARI)
  const kaynak = USKO_HARITALARI[harita.toLowerCase()] ?? harita;
  const kaynakIstemci = () => (USKO_HARITALARI[harita.toLowerCase()] ? new OyunDosyalari(USKO_DIZINI) : new OyunDosyalari());
  if (argv.includes('--sadece-sunucu')) { // yalnızca sunucu.json + carpisma.bin yenilenir (arazi/doku yeniden üretilmez)
    const klasor = path.join(CIKTI_DIZINI, 'web', 'harita', harita.toLowerCase());
    oyunDisindaOlmali(klasor);
    if (!fs.existsSync(klasor)) { console.log(`Harita klasörü yok: ${klasor} (önce: npm run harita -- ${harita})`); return 1; }
    let arazi: Arazi | null = null;
    try { arazi = gtdOku(kaynakIstemci().oku(`Zones/${kaynak}.gtd`)); } catch (e) { console.log(`  client haritası okunamadı: ${(e as Error).message}`); }
    sunucuVerisiniYaz(harita, klasor, arazi, zorla);
    return 0;
  }
  const od = kaynakIstemci();
  if (!od.var(`Zones/${kaynak}.gtd`)) {
    console.log(`Kaynak yok: Zones/${kaynak}.gtd client klasöründe bulunamadı, harita dönüştürülemez. (Client Zones tablosunun gösterdiği ama dosyası olmayan haritalar: npm run harita-eslesme -- --eksik)`);
    return 1;
  }
  const a = gtdOku(od.oku(`Zones/${kaynak}.gtd`));
  // Kış görünümü (kis.ts): yükseklik, çarpışma ve nesne numaraları haritanın kendisinden; zemin kaplaması, renk haritası, mini harita ve bitkiler karlı sürümden
  const kisAdi = argv.includes('--yazlik') ? undefined : KIS_HARITALARI[harita.toLowerCase()];
  const kis = kisAdi ? { od: new OyunDosyalari(USKO_DIZINI), ad: kisAdi } : undefined;
  if (kis) {
    const k = gtdOku(kis.od.oku(`Zones/${kis.ad}.gtd`));
    if (k.boyut !== a.boyut) throw new Error(`Kış sürümünün ızgarası farklı: ${k.boyut} ≠ ${a.boyut}`);
    Object.assign(a, { karolar: k.karolar, doku1: k.doku1, doku2: k.doku2, yon1: k.yon1, yon2: k.yon2 });
    console.log(`  kış görünümü: ${kis.ad} (USKO)`);
  }
  console.log(`${harita}: ${a.boyut}x${a.boyut} ızgara, ${a.karolar.length} karo dokusu`);
  const karolar = karolariYukle(kis?.od ?? od, a);
  const hedef = path.join(CIKTI_DIZINI, 'web', 'harita', harita.toLowerCase());
  oyunDisindaOlmali(hedef);
  fs.mkdirSync(hedef, { recursive: true });
  const { png, satir } = atlasYap(karolar);
  fs.writeFileSync(path.join(hedef, 'karolar.png'), png); // bakmak/düzenlemek için
  // Oyun için ham RGBA: tarayıcıda PNG'yi canvas ile okumak saydam piksellerin rengini siliyor.
  fs.writeFileSync(path.join(hedef, 'karolar.bin'), Buffer.concat(karolar.map((k) => Buffer.from(k.buffer, k.byteOffset, k.byteLength))));
  const n = a.boyut * a.boyut;
  const bin = Buffer.alloc(n * 4 + n * 2 * 2 + n * 2);
  let o = 0;
  Buffer.from(a.yukseklik.buffer).copy(bin, o); o += n * 4;
  Buffer.from(a.doku1.buffer).copy(bin, o); o += n * 2;
  Buffer.from(a.doku2.buffer).copy(bin, o); o += n * 2;
  Buffer.from(a.yon1).copy(bin, o); o += n;
  Buffer.from(a.yon2).copy(bin, o);
  fs.writeFileSync(path.join(hedef, 'arazi.bin'), bin);
  fs.writeFileSync(path.join(hedef, 'taban.bin'), tabanRenk(a, karolar));
  let renk: { dosya: string; boyut: number } | null = null;
  try {
    const r = renkHaritasi(tctOku((kis?.od ?? od).oku(`Zones/${kis?.ad ?? kaynak}.tct`)).map((d) => rgbayaCevir(d)));
    fs.writeFileSync(path.join(hedef, 'renk.bin'), r.rgba);
    renk = { dosya: 'renk.bin', boyut: r.boyut };
    console.log(`  renk haritası: ${r.boyut}×${r.boyut}`);
  } catch (e) { console.log(`  renk haritası (.tct) okunamadı, yaklaşık taban kullanılacak: ${(e as Error).message}`); }
  fs.writeFileSync(path.join(hedef, 'arazi.json'), JSON.stringify({
    ad: a.ad, boyut: a.boyut, birim: a.birim, karoSayisi: a.karolar.length, ...(kis ? { kis: true } : {}),
    atlas: { dosya: 'karolar.png', kolon: ATLAS_KOLON, satir, karoPx: KARO_PX },
    renk,
    ikili: { dosya: 'arazi.bin', duzen: 'float32 yukseklik[N*N], uint16 doku1[N*N], uint16 doku2[N*N], uint8 yon1[N*N], uint8 yon2[N*N]; sira x*N+z' },
  }, null, 2));
  if (GOLGE_HARITALARI.includes(harita.toLowerCase())) console.log(`  gölge katmanı: ${golgeYaz(od, kaynak, hedef)} karo`); // haritanın kendi .tlt'si (kış görünümünde de)
  console.log(`  -> ${hedef}`);
  if (!argv.includes('--gorsel')) sunucuVerisiniYaz(harita, hedef, a, zorla); // --gorsel: carpisma.bin ve sunucu.json'a dokunulmaz
  // Su (nehir, kanal, deniz): .gtd kuyruğu + dalga dokusu ve 32 kare kostik (Misc/river/caust00..31) → su.json ve su/*.png
  {
    const gtd = od.oku(`Zones/${kaynak}.gtd`), arz = gtdOku(gtd);
    const nehirler = nehirleriOku(gtd.subarray(arz.bitis!));
    if (nehirler.length) {
      const suKlasor = path.join(hedef, 'su'); fs.mkdirSync(suKlasor, { recursive: true });
      const dalga = nehirler[0].doku || 'z_nomaldark512_k07.dxt';
      const yaz = (yol: string, ad: string) => { const p = od.var(yol) ? dokuPng(od, yol, 1024) : null; if (p) fs.writeFileSync(path.join(suKlasor, ad), p.png); return !!p; };
      yaz(`Misc/river/${dalga}`, 'dalga.png');
      let kare = 0; for (let i = 0; i < 32; i++) if (yaz(`Misc/river/caust${String(i).padStart(2, '0')}.dxt`, `caust${String(i).padStart(2, '0')}.png`)) kare++;
      const arazi = (x: number, z: number) => { const i = Math.min(Math.max(Math.round(x / 4), 0), a.boyut - 1), j = Math.min(Math.max(Math.round(z / 4), 0), a.boyut - 1); return a.yukseklik[i * a.boyut + j]; };
      let asili = 0;
      const veri = nehirler.map((r) => {
        const k = r.koseler.map((q) => [q.x, q.y, q.z, (q.renk >>> 24) & 255, q.u, q.v, q.u2, q.v2]);
        const s = asiliSuUcgenleriniAyikla(nehirUcgenleri(r), k, arazi); asili += s.atlanan;
        return { tur: r.tur, genislik: r.genislik, ind: s.ind, k };
      });
      if (asili) console.log(`  su: ${asili} asılı (arazinin 20 m'den fazla üstünde) üçgen atıldı`);
      fs.writeFileSync(path.join(hedef, 'su.json'), JSON.stringify({ dalga: 'su/dalga.png', kostik: kare, nehirler: veri }));
      console.log(`  su: ${nehirler.length} parça (${nehirler.map((r) => r.koseler.length).join(', ')} köşe), ${kare} kostik karesi`);
    }
  }
  // Oyunun kendi mini haritası: Zones/<harita>.dxt (arayüzdeki re_minimap penceresinde gösterilir)
  const kar = kis ? dokuPng(kis.od, 'Misc/snow.DXT') : null; // kar tanesi dokusu (client/src/dunya/kar.ts)
  if (kar) fs.writeFileSync(path.join(hedef, 'kar.png'), kar.png); else fs.rmSync(path.join(hedef, 'kar.png'), { force: true });
  const miniOd = kis?.od ?? od, miniAd = kis?.ad ?? kaynak;
  const mini = miniOd.var(`Zones/${miniAd}.dxt`) ? dokuPng(miniOd, `Zones/${miniAd}.dxt`, 4096) : null;
  if (mini) { fs.writeFileSync(path.join(hedef, 'minimap.png'), mini.png); console.log('  minimap.png'); }
  if (!argv.includes('--nesnesiz')) {
    const { glb, rapor, kareler, susler } = nesneleriDisaAktar(od, kaynak, kis);
    fs.writeFileSync(path.join(hedef, 'nesneler.glb'), glb);
    if (susler) { fs.writeFileSync(path.join(hedef, 'susler.glb'), susler.glb); console.log(`  kış: ${susler.degisen} nesne kışlık modelle, ${susler.gizlenen} gizlendi, ${susler.adet} süs eklendi (susler.glb)`); }
    else fs.rmSync(path.join(hedef, 'susler.glb'), { force: true });
    fs.rmSync(path.join(hedef, 'anim'), { recursive: true, force: true });
    if (kareler.size) fs.mkdirSync(path.join(hedef, 'anim'), { recursive: true });
    for (const [ad, png] of kareler) fs.writeFileSync(path.join(hedef, 'anim', `${ad}.png`), png);
    if (rapor.animli) console.log(`  animasyonlu doku: ${rapor.animli} parça, ${kareler.size} kare`);
    console.log(`  nesneler: ${rapor.nesne} nesne (${rapor.atlanan} atlandı), ${rapor.model} model (${rapor.eksikModel} okunamadı), ` +
      `${rapor.doku} doku (${rapor.sifreliDoku} şifreli → gri), ${(rapor.boyut / 1048576).toFixed(1)} MB`);
  }
  if (argv.includes('--onizleme')) {
    const d = path.join(CIKTI_DIZINI, 'onizleme');
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(d, `${harita}_kusbakisi.png`), onizleme(a, karolar, 4));
    console.log(`  önizleme -> ${path.join(d, `${harita}_kusbakisi.png`)}`);
  }
  od.kapat();
  return 0;
}

try { process.exit(main(process.argv.slice(2))); } catch (e) { console.log('HATA: ' + (e as Error).message); process.exit(1); }
