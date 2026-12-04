// Çarpışma yüzlerinin koordinatları (düzenleyicide duvar gösterimi için): sunucu .smd (S) ve client .opd (O) yüzlerini Float32 ikili dosyalara yazar.
// Kullanım (araclar klasöründen):  node harita/carpisma-yuzler.ts [harita=14th_oldmoradon]
// Çıktı (git dışı): donusturulmus/duzenleyici/carpisma/<harita>-s.bin ve <harita>-o.bin: üçgen başına 9 Float32 (oyun koordinatı x,y,z × 3 köşe), küçük-endian.
// Yüz sırası, carpisma-sahiplik.ts'in yazdığı <harita>.json'daki s/o indeksleriyle AYNIDIR (smdOku().yuzler ve opdYuzleri). Okuma yalnız oyun dosyalarından; hiçbir oyun dosyası değişmez.
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI, SUNUCU_HARITA_DIZINI, oyunDisindaOlmali } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { opdYuzleri } from '../model/n3.ts';
import { smdOku } from './smd.ts';
import { SUNUCU_HARITASI } from './eslesme.ts';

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
