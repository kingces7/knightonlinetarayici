/**
 * Botlar için harita bilgisi JSON üreteci.
 * Tüm haritalar için donusturulmus/botlar/harita-*.json dosyalarını oluşturur.
 *
 * Kullanım: npm run harita-botlar (araclar/ içinde)
 * Çıktı: donusturulmus/botlar/harita-*.json (canavar bölgeleri, kapı bilgisi vb.)
 */

import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';

/** Oyun veritabanından canavar bölgelerini ve spawn konumlarını çek (ileride). Şimdilik statik. */
interface BotHaritaBilgisi {
  ad: string;
  bolgeAdi: string;
  boyut: number;
  baslangic: [number, number];
  baslangicElmorad: [number, number];
  kapilar: Array<{
    id: number;
    ad: string;
    bolge: number;
    x: number;
    z: number;
    ucret: number;
    millet: number;
  }>;
  npcler: Array<{
    indeks: number;
    tur: number;
    no: number;
    x: number;
    z: number;
    sahip: number;
  }>;
  canavarBolgeleri: Array<{
    no: number;
    ad: string;
    dusukSeviye: number;
    yuksekSeviye: number;
    canavarlar: number[];
  }>;
}

/**
 * Harita JSON dosyasını oku (sunucu.json + arazi.json).
 */
function haritaBilgisiOku(harita: string, ciktiDizini: string): BotHaritaBilgisi | null {
  try {
    const klasor = path.join(ciktiDizini, 'web', 'harita', harita.toLowerCase());
    const sunucuJson = path.join(klasor, 'sunucu.json');
    const araziJson = path.join(klasor, 'arazi.json');

    if (!fs.existsSync(sunucuJson) || !fs.existsSync(araziJson)) return null;

    const sunucu = JSON.parse(fs.readFileSync(sunucuJson, 'utf8')) as {
      kapilar: Array<{
        id: number;
        ad: string;
        bolge: number;
        x: number;
        z: number;
        ucret: number;
        millet: number;
      }>;
      nesneOlaylari: Array<{
        sahip: number;
        indeks: number;
        tur: number;
        npc: number;
        durum: number;
        x: number;
        y: number;
        z: number;
      }>;
    };

    const arazi = JSON.parse(fs.readFileSync(araziJson, 'utf8')) as {
      ad: string;
      boyut: number;
    };

    // NPC'leri nesneOlaylari'ndan çıkar
    const npcler = sunucu.nesneOlaylari
      .filter((o) => o.tur === 5 || o.tur === 8) // 5 = market, 8 = quest
      .map((o) => ({
        indeks: o.indeks,
        tur: o.tur,
        no: o.npc,
        x: Math.round(o.x),
        z: Math.round(o.z),
        sahip: o.sahip,
      }));

    // Bölgeler: statik veri (ileride veritabanından gelecek)
    const canavarBolgeleri: BotHaritaBilgisi['canavarBolgeleri'] = [];

    // Başdoğum noktaları: bolgeler.json'dan oku
    let baslangic: [number, number] = [512, 512]; // varsayılan
    let baslangicElmorad: [number, number] = [512, 512];

    try {
      const bolgeJson = path.join(ciktiDizini, 'web', 'harita', 'bolgeler.json');
      if (fs.existsSync(bolgeJson)) {
        const bolgeler = JSON.parse(fs.readFileSync(bolgeJson, 'utf8')) as Record<
          string,
          {
            ad: string;
            baslangic: [number, number];
            baslangicElmorad: [number, number];
            dusukSeviye?: number;
            yuksekSeviye?: number;
          }
        >;

        // Harita adından bölge bul
        for (const [, bolge] of Object.entries(bolgeler)) {
          if (bolge.ad.toLowerCase() === harita.toLowerCase()) {
            baslangic = bolge.baslangic;
            baslangicElmorad = bolge.baslangicElmorad;
            break;
          }
        }
      }
    } catch (e) {
      console.warn(`bolgeler.json okunamadı: ${(e as Error).message}`);
    }

    return {
      ad: arazi.ad,
      bolgeAdi: arazi.ad,
      boyut: arazi.boyut,
      baslangic,
      baslangicElmorad,
      kapilar: sunucu.kapilar,
      npcler,
      canavarBolgeleri,
    };
  } catch (e) {
    console.error(`Harita bilgisi okunamadı (${harita}): ${(e as Error).message}`);
    return null;
  }
}

/**
 * Haritaları taratıp JSON dosyalarını oluştur.
 */
function main(): number {
  const haritaDizini = path.join(CIKTI_DIZINI, 'web', 'harita');
  if (!fs.existsSync(haritaDizini)) {
    console.log('Harita klasörü yok: ' + haritaDizini);
    return 1;
  }

  const haritalar = fs
    .readdirSync(haritaDizini, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();

  if (haritalar.length === 0) {
    console.log('Harita bulunamadı');
    return 1;
  }

  const ciktiDizini = path.join(CIKTI_DIZINI, 'botlar');
  fs.mkdirSync(ciktiDizini, { recursive: true });

  console.log(`${haritalar.length} harita işleniyor...`);

  let basarili = 0;
  for (const harita of haritalar) {
    const bilgi = haritaBilgisiOku(harita, CIKTI_DIZINI);
    if (!bilgi) {
      console.log(`  ⚠ ${harita}: bilgi okunamadı`);
      continue;
    }

    const dosya = path.join(ciktiDizini, `harita-${harita}.json`);
    fs.writeFileSync(dosya, JSON.stringify(bilgi, null, 2));
    console.log(`  ✓ ${harita} (${bilgi.boyut}×${bilgi.boyut}, ${bilgi.kapilar.length} kapı)`);
    basarili++;
  }

  console.log(`\n${basarili}/${haritalar.length} harita başarılı -> ${ciktiDizini}/`);
  return basarili === haritalar.length ? 0 : 1;
}

try {
  process.exit(main());
} catch (e) {
  console.log('HATA: ' + (e as Error).message);
  process.exit(1);
}
