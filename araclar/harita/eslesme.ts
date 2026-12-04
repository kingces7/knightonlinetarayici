// Client haritası (.gtd) ile sunucu haritası (.smd) aynı harita mı? Yükseklik ızgaralarını karşılaştırır.
// Sunucu paketindeki .smd dosyalarının çoğu başka haritanın kopyasıdır; yanlış .smd'den gelen çarpışma/kapı verisi
// client haritasına uymaz (rapor: docs/raporlar/2026-11-19-harita-hata-raporu-fast.md, H-2).

/**
 * İstemci haritası → sunucu haritası (.smd) eşleşmesi. İstemci adıyla aynı olmayanlar burada (anahtar küçük harf).
 * Burada olmayan harita `<ad>.smd` varsayılır (bulunamazsa ya da uyuşmazsa sunucu verisi yazılmaz).
 * Her satır `ZONE_INFO1098.strZoneSmdName` (bölgenin gerçekten kullandığı dosya) ile client `Zones.csv`'deki `.gtd`
 * eşleştirilip yükseklik benzerliğiyle ölçüldü (2026-11-19).
 */
export const SUNUCU_HARITASI: Record<string, string> = {
  ronark: '1098freezone_b.smd', // bölge 71; USKO 1298 freezone_b ile %89,6 (aşağıdaki USKO_HARITALARI)
  karus2004: '1098karus2004.smd', // %81,9
  elmo2004: '1098elmo2004.smd', // %90,3
  moradon: '1098moradon_0826.smd', // %85,2 (x/z yer değiştirmiş)
  moradon_xmas: '1098moradon_0826.smd', // %100
  '14th_oldmoradon': 'old_moradon.smd', // %98,6
  war_a: '1098war_a.smd', // bölge 30; %73
  freezone_a: '1098freezone_a.smd', // bölge 72; %99,7 (bozuk çarpışma üçgenleri atlanır)
  newfreezone_b: 'freezone_b.smd', // bölge 113; %50,9 (eşiğin hemen üstünde)
  warfreezone_a_event2012: 'freezone_a.smd', // bölge 115; %80
  // Aşağıdakiler bölge tablosundan değil, yalnız yükseklik benzerliğinden (tek aday, diğerleri < %90): client Zones tablosu bu
  // bölgeler için başka .gtd gösteriyor (75 → itemzone_a.gtd %13; 51-55 → clanfight_b/_d.gtd %25), yani asıl eşleşme burada.
  freezone_new: 'itemzone_a.smd', // %100 (sonraki aday %88)
  clanfight_c: 'clanfight_b.smd', // %100
  clanfight: 'clanfight_b.smd', // %98,9
  // Eslant: sunucu iki ulusun Eslant kapısını da bölge 11'e (k_eslant) yönlendirir (UserObjectSystem.cpp SelectWarpList); e_eslant yalnız 8 baytta (çıkış karosu olay no 1231) farklıdır, kullanılmaz.
  eslantzone: 'k_eslant.smd',
};

/**
 * Çarpışma yüzleri sunucu .smd'si yerine client'ın kendi `.opd` dosyasından yazılan haritalar. `old_moradon.smd`, client'ın görünen
 * nesnelerinden farklı (eski) bir yerleşimdir: köprüler farklı yerde/boyda (görünmez duvar), merdivenlerin ve bir binanın çarpışması yok.
 * Ayrıntı: docs/raporlar/2026-11-21-moradon-carpisma-fast.md
 * `moradon` (1098): .smd yüzlerinin %53'ü hiçbir görünen nesneye ait değil (.opd'de %4); kullanıcı kararı 2026-12-04.
 */
export const CARPISMA_OPD = new Set<string>(['14th_oldmoradon', 'moradon','karus2004', 'eslantzone', 'freezone_b', 'newfreezone_b', 'dungeon_a', 'freezone_a_event2012', 'warfreezone_a_event2012', 'freezone_a', 'battlezone_b', 'battlezone_d', 'battlezone_e', 'battlezone_e_fl', 'in_dungeon01', 'in_dungeon02', 'in_dungeon03', 'dungeon_b1th']);

/**
 * Client .opd'sindeki görünmez bariyerlerden açılanlar (kullanıcı kararı); her satır bariyerin iki ucu (x0, z0, x1, z1).
 * 14th_oldmoradon (2026-12-05): kale merdiveninin ağzını kapatan duvar. Kanal kıyısını ayrı duvarlar korumaya devam eder.
 */
const ACILAN_BARIYERLER: Record<string, [number, number, number, number][]> = {
  '14th_oldmoradon': [[375.9, 457.5, 434.2, 405.5]],
};

/** `.opd` yüzlerinden (üçgen başına 9 float) açılan bariyerlerin üçgenlerini çıkarır: köşeleri bariyerin iki ucunda olan sonsuz yükseklikli üçgenler. */
export function bariyerleriAc(harita: string, yuzler: Float32Array): Float32Array {
  const bariyerler = ACILAN_BARIYERLER[harita.toLowerCase()];
  if (!bariyerler) return yuzler;
  const kalan: number[] = [];
  for (let o = 0; o < yuzler.length; o += 9) {
    const v = yuzler.subarray(o, o + 9), ys = [v[1], v[4], v[7]];
    const acik = Math.max(...ys) - Math.min(...ys) > 1000 && bariyerler.some(([x0, z0, x1, z1]) =>
      [0, 3, 6].every((i) => Math.hypot(v[i] - x0, v[i + 2] - z0) < 0.1 || Math.hypot(v[i] - x1, v[i + 2] - z1) < 0.1));
    if (!acik) kalan.push(...v);
  }
  return new Float32Array(kalan);
}

export interface IzgaraKaynak { boyut: number; yukseklik: Float32Array }

export interface YukseklikEslesmesi {
  gtdBoyut: number;
  smdBoyut: number;
  boyutAyni: boolean;
  /** .smd[i] ≈ .gtd[i] olan hücre oranı (0-1): aynı sıra. */
  ayniSira: number;
  /** .smd[z*N+x] ≈ .gtd[x*N+z] olan hücre oranı: x/z yer değiştirmiş. */
  devrik: number;
  /** İyi olan yön ('-' = boyut farklı, karşılaştırılamadı). */
  yon: 'ayni' | 'devrik' | '-';
  /** İyi olan yönün oranı (boyut farklıysa 0). */
  oran: number;
}

/** İki hücrenin yüksekliği bu kadar metreden azsa "aynı" sayılır. */
export const YUKSEKLIK_TOLERANSI = 1;
/** Bundan düşük benzerlik (ya da farklı boyut) = uyuşmuyor. Sağlıklı eşleşmeler %73-100 çıkıyor (rapor H-2). */
export const ESLESME_ESIGI = 0.5;

export function yukseklikEslesmesi(gtd: IzgaraKaynak, smd: IzgaraKaynak): YukseklikEslesmesi {
  const N = gtd.boyut;
  if (N !== smd.boyut) return { gtdBoyut: N, smdBoyut: smd.boyut, boyutAyni: false, ayniSira: 0, devrik: 0, yon: '-', oran: 0 };
  let ayni = 0, devrik = 0;
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
    const g = gtd.yukseklik[x * N + z];
    if (Math.abs(g - smd.yukseklik[x * N + z]) < YUKSEKLIK_TOLERANSI) ayni++;
    if (Math.abs(g - smd.yukseklik[z * N + x]) < YUKSEKLIK_TOLERANSI) devrik++;
  }
  const n = N * N, a = ayni / n, d = devrik / n;
  return { gtdBoyut: N, smdBoyut: smd.boyut, boyutAyni: true, ayniSira: a, devrik: d, yon: d > a ? 'devrik' : 'ayni', oran: Math.max(a, d) };
}

/** Eşleşme güvenilir mi (boyut aynı ve benzerlik eşiğin üstünde)? */
export function eslesmeGuvenilir(e: YukseklikEslesmesi): boolean {
  return e.boyutAyni && e.oran >= ESLESME_ESIGI;
}

/** Kullanıcıya gösterilecek kısa neden (güvenilmezse). */
export function eslesmeNedeni(e: YukseklikEslesmesi): string {
  if (!e.boyutAyni) return `ızgara boyu farklı (client ${e.gtdBoyut}, sunucu ${e.smdBoyut})`;
  return `yükseklik benzerliği %${(e.oran * 100).toFixed(1)} (eşik %${ESLESME_ESIGI * 100})`;
}

/**
 * Myko istemcisinde okunamayan (.lilith) haritalar: çıktı adı → resmî USKO 1298 istemcisindeki harita adı (yollar.ts USKO_DIZINI).
 * Arazi, doku ve nesneler oradan; çarpışma ve kapılar sunucu .smd'sinden gelir (kullanıcı kararı, 2026-12-04).
 */
export const USKO_HARITALARI: Record<string, string> = { ronark: 'freezone_b' };
