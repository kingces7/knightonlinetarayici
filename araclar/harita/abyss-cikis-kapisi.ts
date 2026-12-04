// Desperation Abyss (bölge 32, dungeon_b1th.smd) çıkış kapısı. Özgün haritada kapı yok: Delos'tan giren oyuncu çıkamıyordu (kullanıcı kararı 2026-12-04).
// .smd'ye bir nesne olayı (client kapıyı buradan kurar) ve bir ışınlanma kaydı (sunucunun listesi) ekler; ızgara ve çarpışma verisi aynen kalır.
// Eşi: araclar/sunucu/abyss-cikis-kapisi-2026-12-04.sql (sunucu kapı nesnesini K_OBJECTPOS1098'den okur). Sonrasında GameServer yeniden başlatılır.
//   node harita/abyss-cikis-kapisi.ts [--uygula]     (--uygula yoksa yalnız anlatır; yazmadan önce yedek alır; tekrar çalıştırmak zararsız)
import fs from 'node:fs';
import path from 'node:path';
import { DEPO_KOKU, SUNUCU_HARITA_DIZINI } from '../ortak/yollar.ts';
import { yedekleYaz } from './karo-guncelle.ts';
import { smdOku } from './smd.ts';

const SMD = 'dungeon_b1th.smd';
const NESNE = { indeks: 4321, tur: 5, grup: 321, x: 49.5, y: 11.1, z: 50 }; // varışın 19 m güneyindeki yazılı dikili taş
const KAPI = { id: 3211, ad: 'Delos', duyuru: "Delos'a geri don. Ucretsiz.", bolge: 30, x: 478, z: 912, r: 3 }; // Delos'taki Abyss kapısının (478,926) güneyi; Türkçe harfli yazı client'ta (kapiAdlari.ts)

/** Kapı zaten varsa aynı baytları döndürür. */
export function kapiEkle(bayt: Buffer): Buffer {
  const s = smdOku(bayt);
  if (s.kapilar.some((k) => k.id === KAPI.id)) return bayt;
  // Dosya sonu: int32 kapı sayısı + 320 bayt × kapı
  const sayiYeri = bayt.length - s.kapilar.length * 320 - 4;
  if (bayt.readInt32LE(sayiYeri) !== s.kapilar.length) throw new Error('Kapı listesi dosyanın sonunda değil; dokunulmadı');
  const olayBasi = bayt.length - s.kuyruk.length; // int32 nesne olayı sayısı + 24 bayt × olay
  const olaySonu = olayBasi + 4 + s.nesneOlaylari.length * 24;
  const olay = Buffer.alloc(24);
  olay.writeInt32LE(0, 0); olay.writeInt16LE(NESNE.indeks, 4); olay.writeInt16LE(NESNE.tur, 6); olay.writeInt16LE(NESNE.grup, 8); olay.writeInt16LE(1, 10);
  olay.writeFloatLE(NESNE.x, 12); olay.writeFloatLE(NESNE.y, 16); olay.writeFloatLE(NESNE.z, 20);
  const kapi = Buffer.alloc(320); // _WARP_INFO (pack 1)
  kapi.writeInt16LE(KAPI.id, 0); kapi.write(KAPI.ad, 2, 31, 'ascii'); kapi.write(KAPI.duyuru, 34, 255, 'ascii');
  kapi.writeInt16LE(KAPI.bolge, 296); kapi.writeFloatLE(KAPI.x, 300); kapi.writeFloatLE(KAPI.z, 308); kapi.writeFloatLE(KAPI.r, 312);
  const yeni = Buffer.concat([bayt.subarray(0, olaySonu), olay, bayt.subarray(olaySonu), kapi]);
  yeni.writeInt32LE(s.nesneOlaylari.length + 1, olayBasi);
  yeni.writeInt32LE(s.kapilar.length + 1, sayiYeri + 24);
  return yeni;
}

if (process.argv[1]?.endsWith('abyss-cikis-kapisi.ts')) {
  const uygula = process.argv.includes('--uygula');
  // Özgün kopya da yamalanır: client kapı verisi (sunucu.json) oradan üretilir ve düzenleyici çalışan dosyayı onunla karşılaştırır (kapi-hedef-yama.ts ile aynı yol)
  for (const dizin of [SUNUCU_HARITA_DIZINI, path.join(DEPO_KOKU, 'oyun-dosyalari', 'derleme', 'calistir', 'Map')]) {
    const yol = path.join(dizin, SMD), bayt = fs.readFileSync(yol), yeni = kapiEkle(bayt);
    if (yeni === bayt) { console.log(`${yol}: kapı zaten var`); continue; }
    if (!uygula) { console.log(`${yol}: kapı eklenecek (${bayt.length} → ${yeni.length} bayt)`); continue; }
    const yedek = yedekleYaz(yol, yeni, path.join(DEPO_KOKU, 'oyun-dosyalari', 'yedek', 'harita', path.basename(path.dirname(path.dirname(dizin)))));
    console.log(`${yol}: kapı eklendi (yedek: ${yedek})`);
  }
}
