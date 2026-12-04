// Çarpışma yüzlerinin koordinatları (düzenleyicide duvar gösterimi için): sunucu .smd (S) ve client .opd (O) yüzlerini Float32 ikili dosyalara yazar.
// Kullanım (araclar klasöründen):  node harita/carpisma-yuzler.ts [harita=14th_oldmoradon]
// Çıktı (git dışı): donusturulmus/duzenleyici/carpisma/<harita>-s.bin ve <harita>-o.bin: üçgen başına 9 Float32 (oyun koordinatı x,y,z × 3 köşe), küçük-endian.
// Yüz sırası, carpisma-sahiplik.ts'in yazdığı <harita>.json'daki s/o indeksleriyle AYNIDIR (smdOku().yuzler ve opdYuzleri). Okuma yalnız oyun dosyalarından; hiçbir oyun dosyası değişmez.
// <harita>-sablon.json: tür adı -> {s,o} yerel uzay üçgenleri = o türden EKLENEN nesneye carpisma-uret'in koyacağı duvar (düzenleyici önizlemesi); duvarsız tür dosyada yok.
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, SUNUCU_HARITA_DIZINI, oyunDisindaOlmali } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdYuzleri } from '../model/n3.ts';
import { smdOku } from './smd.ts';
import { SUNUCU_HARITASI } from './eslesme.ts';
import { carpismaKaynagi, carpismaUret } from './carpisma-uret.ts';

const harita = process.argv[2] ?? '14th_oldmoradon';
if (!/^[a-z0-9_]+$/.test(harita)) throw new Error(`Geçersiz harita adı: ${harita}`);
const od = new OyunDosyalari();
const S = smdOku(fs.readFileSync(path.join(SUNUCU_HARITA_DIZINI, SUNUCU_HARITASI[harita] ?? `${harita}.smd`))).yuzler;
const O = opdYuzleri(od.oku(`Zones/${harita}.opd`));
const klasor = path.join(CIKTI_DIZINI, 'duzenleyici', 'carpisma');
oyunDisindaOlmali(klasor);
fs.mkdirSync(klasor, { recursive: true });
for (const [ad, f] of [['s', S], ['o', O]] as const) {
  const dosya = path.join(klasor, `${harita}-${ad}.bin`);
  fs.writeFileSync(dosya, Buffer.from(f.buffer, f.byteOffset, f.byteLength));
  console.log(`${path.relative(process.cwd(), dosya)}: ${f.length / 9} üçgen, ${(f.byteLength / 1024).toFixed(0)} KB`);
}
od.kapat();

// Şablonu üreticinin kendisinden çıkar (birim dönüşümle tek nesne ekle, sona eklenen yüzleri al): kural değişirse önizleme de kendiliğinden uyar
const sablonlar: Record<string, { s: number[]; o: number[] }> = {};
const sonYuzler = (f: Float32Array, adet: number): number[] => Array.from(f.subarray(f.length - adet * 9), (x) => Math.round(x * 1e4) / 1e4);
for (const ornek of new Set(carpismaKaynagi(harita).nesneler.map((n) => n.ad))) {
  const c = carpismaUret(harita, { degisti: [], silindi: [], eklendi: [{ yeniId: 'e1', ornek, konum: [0, 0, 0], donus: [0, 0, 0, 1], olcek: [1, 1, 1] }] });
  const s = c.yuz.sunucu[1] - c.yuz.sunucu[0], o = c.yuz.istemci[1] - c.yuz.istemci[0];
  if (s || o) sablonlar[ornek] = { s: sonYuzler(smdOku(c.smd).yuzler, s), o: sonYuzler(new Float32Array(c.bin.buffer.slice(c.bin.byteOffset, c.bin.byteOffset + c.bin.length)), o) };
}
const sablonDosyasi = path.join(klasor, `${harita}-sablon.json`);
fs.writeFileSync(sablonDosyasi, JSON.stringify(sablonlar) + '\n');
console.log(`${path.relative(process.cwd(), sablonDosyasi)}: ${Object.keys(sablonlar).length} türde eklenen nesne duvarı`);
