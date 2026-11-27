/**
 * Bot harita bilgisi API.
 * Her harita için canavar bölgeleri, kapılar, güvenli şehir noktaları, NPC'ler vb.
 */

import fs from 'node:fs';
import path from 'node:path';

export interface KapiInfo {
  id: number;
  ad: string;
  hedefBolge: number;
  x: number;
  z: number;
  maliyet: number; // Coin cinsinden
  millet: number; // 1 = Karus, 2 = Elmorad
}

export interface NpcInfo {
  indeks: number;
  tur: number;
  no: number; // NPC numarası (sunucu K_NPC)
  x: number;
  z: number;
  sahip: number; // 1 = Karus, 2 = Elmorad
}

export interface CanavarBolgesi {
  no: number;
  ad: string;
  dusukSeviye: number;
  yuksekSeviye: number;
  canavarlar: number[]; // K_MONSTER SID'leri
}

export interface HaritaBilgisiAPI {
  ad: string;
  bolgeAdi: string;
  boyut: number;
  baslangic: { x: number; z: number }; // Başdoğum noktası (Karus için)
  baslangicElmorad: { x: number; z: number }; // Başdoğum noktası (Elmorad için)
  kapilar: KapiInfo[];
  npcler: NpcInfo[];
  canavarBolgeleri: CanavarBolgesi[];
  guvenliNoktalar: { x: number; z: number }[]; // Şehir noktaları (kan kaybı yok)
}

/**
 * Tüm harita bilgilerini JSON dosyasından oku.
 * @param jsonYolu donusturulmus/botlar/harita-*.json yolu
 * @param bolgelerJsonYolu donusturulmus/web/harita/bolgeler.json yolu
 */
export function haritaBilgisiAc(
  jsonYolu: string,
  bolgelerJsonYolu: string,
): HaritaBilgisiAPI | null {
  try {
    if (!fs.existsSync(jsonYolu)) return null;

    const json = JSON.parse(fs.readFileSync(jsonYolu, 'utf8')) as {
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
    };

    // Güvenli noktalar: Luferson (1), El Morad (2) ve başka şehirler
    const guvenli = new Set<string>();
    const ekle = (x: number, z: number) => {
      guvenli.add(`${Math.round(x)},${Math.round(z)}`);
    };

    // Başdoğum noktaları
    ekle(json.baslangic[0], json.baslangic[1]);
    ekle(json.baslangicElmorad[0], json.baslangicElmorad[1]);

    // Kapı konumları (şehirler)
    for (const k of json.kapilar) {
      ekle(k.x, k.z);
    }

    // NPC konumları (şehir NPC'leri)
    if (json.npcler) {
      for (const n of json.npcler) {
        if ([5, 8].includes(n.tur)) {
          // tur 5 = market, 8 = quest giver
          ekle(n.x, n.z);
        }
      }
    }

    const guvenliNoktalar = Array.from(guvenli)
      .map((s) => {
        const [x, z] = s.split(',').map(Number);
        return { x, z };
      });

    return {
      ad: json.ad,
      bolgeAdi: json.bolgeAdi || json.ad,
      boyut: json.boyut,
      baslangic: { x: json.baslangic[0], z: json.baslangic[1] },
      baslangicElmorad: { x: json.baslangicElmorad[0], z: json.baslangicElmorad[1] },
      kapilar: json.kapilar.map((k) => ({
        id: k.id,
        ad: k.ad,
        hedefBolge: k.bolge,
        x: k.x,
        z: k.z,
        maliyet: k.ucret,
        millet: k.millet,
      })),
      npcler: json.npcler || [],
      canavarBolgeleri: json.canavarBolgeleri || [],
      guvenliNoktalar,
    };
  } catch (e) {
    console.error(`Harita bilgisi açılamadı: ${jsonYolu}`, e);
    return null;
  }
}

/**
 * Harita bölgelerini (canavar seviyesi, bölge adı) merkezi cache'ten oku.
 * @return Map<zone_id, { ad, haritaAdi, minLvl, maxLvl }>
 */
export function bolgeleriBilgisiAc(
  bolgelerJsonYolu: string,
): Map<
  number,
  { ad: string; haritaAdi: string; dusukSeviye: number; yuksekSeviye: number; deneyimKaybi?: boolean }
> {
  const bolge = new Map<
    number,
    { ad: string; haritaAdi: string; dusukSeviye: number; yuksekSeviye: number; deneyimKaybi?: boolean }
  >();

  try {
    if (fs.existsSync(bolgelerJsonYolu)) {
      const json = JSON.parse(fs.readFileSync(bolgelerJsonYolu, 'utf8')) as Record<
        string,
        {
          ad: string;
          bolgeAdi: string;
          enDusukSeviye: number;
          enYuksekSeviye: number;
          deneyimKaybi?: boolean;
        }
      >;

      for (const [bolgeNo, veri] of Object.entries(json)) {
        bolge.set(Number(bolgeNo), {
          ad: veri.ad,
          haritaAdi: veri.bolgeAdi,
          dusukSeviye: veri.enDusukSeviye,
          yuksekSeviye: veri.enYuksekSeviye,
          deneyimKaybi: veri.deneyimKaybi,
        });
      }
    }
  } catch (e) {
    console.error('Bölgeler bilgisi açılamadı', e);
  }

  return bolge;
}

/**
 * Güvenli noktalara yakın olup olmadığını kontrol et (kan kaybı yok).
 * @param haritaBilgisi harita bilgisi
 * @param x konumu x
 * @param z konumu z
 * @param yakinlik metre cinsinden (varsayılan 20)
 */
export function guvenliMi(
  haritaBilgisi: HaritaBilgisiAPI,
  x: number,
  z: number,
  yakinlik: number = 20,
): boolean {
  return haritaBilgisi.guvenliNoktalar.some(
    (p) => Math.hypot(p.x - x, p.z - z) <= yakinlik,
  );
}

/**
 * Kapılar arası minimum mesafeyi bul (iki kıtada kapılar için).
 * @return Map<hedefBolge, { kapı, mesafe }>
 */
export function kapilariBagla(
  haritaBilgisi: HaritaBilgisiAPI,
): Map<number, { kapiAdi: string; maliyet: number; millet: number }> {
  const bag = new Map<number, { kapiAdi: string; maliyet: number; millet: number }>();

  for (const kapi of haritaBilgisi.kapilar) {
    if (!bag.has(kapi.hedefBolge)) {
      bag.set(kapi.hedefBolge, {
        kapiAdi: kapi.ad,
        maliyet: kapi.maliyet,
        millet: kapi.millet,
      });
    }
  }

  return bag;
}
