// TASLAK sözleşme (ross): arayüzün çekirdekten beklediği şey. bugger kendi arayüzünü bildirince bu dosya ona göre uyarlanır;
// arayüz kodu çekirdeğe yalnız `DuzenleyiciCekirdegi` üzerinden bağlanır.
export type OgeTuru = 'nesne' | 'npc' | 'canavar';
export type Arac = 'sec' | 'tasi' | 'dondur' | 'olcekle' | 'yayilma';
export type Vec3 = [number, number, number];
export type CekirdekOlayi = 'secimDegisti' | 'degisti' | 'aracDegisti' | 'kaydedildi' | 'hata';

/** Canavar doğma bölgesi: x1,z1 – x2,z2 dikdörtgeni (metre), `adet` canavar, `dogma` saniyede bir yeniden doğar. */
export interface CanavarBolgesi { x1: number; z1: number; x2: number; z2: number; adet: number; dogma: number }

export interface SeciliOge {
  tur: OgeTuru;
  id: string;
  ad: string;
  /** Canavar bölgesinde kullanılmaz (bölge alanları `bolge`de). */
  konum: Vec3;
  /** Euler açısı, derece (quaternion çevirisini çekirdek yapar). NPC için yalnız y (yön) anlamlı. */
  donus: Vec3;
  olcek: Vec3;
  /** Yalnız `tur === 'canavar'`. */
  bolge?: CanavarBolgesi;
  /** NPC / canavarda: TÜRÜN adı ve (canavarda) boyu; değişiklik bütün haritaları etkiler. `yer` = doğuş satırı, `adet` = canavar sayısı, `ayniAdli` = aynı adlı başka tür (etkilenmez). */
  turBilgi?: { sid: number; ad: string; boyut?: number; yer?: number; adet?: number; ayniAdli: number; degisti: boolean; /** sid veritabanında birden çok satırda: değiştirilemez */ cift?: boolean };
  /** Yalnız `tur === 'nesne'` ve çarpışma verisi yüklüyse: nesnenin duvarının ne kadar kesin bilindiği ("Duvar: kesin / şablon / yaklaşık / yok"). */
  duvar?: 'kesin' | 'sablon' | 'yaklasik' | 'yok';
  /** Duvarın yüz sayıları: o = client (kırmızı; ekranda ve panelde yalnız bu). s = sunucu: çizilmez ve panelde yazılmaz (sunucu çarpışmayı kullanmıyor). `duvar` client duvarına göredir. */
  duvarYuz?: { s: number; o: number };
}
export interface KutuphaneOgesi { ornek: string; ad?: string }
export interface ListeOgesi { id: string; ad: string; ayrinti?: string }
/** NPC / canavar TÜRÜ (veritabanındaki tanım): `sid` + orijinal ad (+ canavarda seviye). */
export interface TurOgesi { sid: number; ad: string; seviye?: number }

export interface DuzenleyiciCekirdegi {
  readonly secili: SeciliOge | null;
  readonly arac: Arac;
  readonly kirli: boolean;
  readonly geriAlinabilir: boolean;
  readonly yinelenebilir: boolean;
  /** Son hata iletisi (Türkçe); 'hata' olayı gelince gösterilir (geçersiz sayı, kayıt başarısız, henüz olmayan özellik). */
  readonly sonHata?: string;
  /** Kayıtlı düzenleme dosyasında sunucuya henüz uygulanmamış NPC / canavar işlem sayıları (dosyanın `npc` ve `canavar` dizi uzunlukları; yükleme ve kayıttan sonra güncel). */
  readonly bekleyen?: { npc: number; canavar: number; tur?: number };
  turDegistir?(d: { ad?: string; boyut?: number }): void;
  /** Çarpışma gösterimi (veri yüklüyse): hiçbir nesneye ait olmayan duvarlar gri gösteriliyor mu; açıp kapatmak için `sahipsizGoster`. `sahipsizYuz` = o duvarların yüz sayıları (o client: yalnız bu çizilir ve yazılır; s sunucu: gizli). */
  readonly sahipsizAcik?: boolean;
  readonly sahipsizYuz?: { s: number; o: number };
  sahipsizGoster?(acik: boolean): void;
  /** Uçan kameranın hızı (m/sn); ikisi de yoksa arayüz "Kamera hızı" kaydırıcısını göstermez. */
  readonly kameraHizi?: number;
  kameraHiziAyarla?(hiz: number): void;
  sec(tur: OgeTuru, id: string): void;
  /** Kamerayı seçili öğeye götürür. */
  odakla?(): void;
  /** Seçili öğeyi panoya alır; adını döndürür (seçim yoksa null). */
  kopyala?(): string | null;
  /** Panodakinin kopyasını zemin noktasına koyar; pano boşsa false. */
  yapistir?(yer?: [number, number]): boolean;
  /** Çoğaltma kipi: haritada her tıklama seçilinin bir kopyasını koyar. `cogalt` açar (adı döndürür) ya da açıksa kapatır. */
  readonly cogaltmaAcik?: boolean;
  cogalt?(): string | null;
  cogaltmaBitir?(): void;
  aracSec(arac: Arac): void;
  uygula(degisiklik: Partial<Pick<SeciliOge, 'konum' | 'donus' | 'olcek' | 'bolge'>>): void;
  /** Kütüphaneden haritaya yeni nesne ekler; `yer` (x, z) verilmezse kameranın baktığı zemine. */
  ekle(ornek: string, yer?: [number, number]): void;
  /** NPC türünü haritaya koyar: çekirdek bakılan noktaya koyar ya da "tıkla" yerleştirme kipine geçer (karar çekirdeğin). Yeni NPC seçili olur. */
  npcKoy(sid: number, yer?: [number, number]): void;
  /** Ekran noktasının altındaki zemin (x, z); yoksa null. Listeden sürükle-bırak için. */
  zeminNoktasi(ex: number, ey: number): [number, number] | null;
  /** Sürüklerken imlecin altında yarı saydam nesne; `yer` null: gizli, `ornek` null: kaldır. */
  onizle(ornek: string | null, yer?: [number, number] | null): void;
  /** Yeni canavar bölgesi ekler; yeni bölge seçili olur. */
  canavarBolgeEkle(sid: number, bolge: CanavarBolgesi): void;
  /** Kamera ortasında baktığı zemin noktası (x, z); yoksa null. Bölge formunu doldurmak için. */
  bakilanNokta?(): [number, number] | null;
  /** Seçili öğeyi kaldırır (nesne silinir, NPC/bölge kaldırılır). */
  sil(): void;
  /** Haritadaki öğe sürüklenip `icinde` dediği ekran noktasına bırakılırsa silinir; `durum` sürüklerken geri bildirim içindir. */
  silmeAlani: { icinde(ex: number, ey: number): boolean; durum(surukleniyor: boolean, icinde: boolean): void } | null;
  kaydet(): Promise<void>;
  geriAl(): void;
  yinele(): void;
  kutuphane(): KutuphaneOgesi[];
  onizlemeUrl?(ornek: string): string | undefined;
  /** Türler (yeni koymak için; veriyi fast sağlar). */
  npcTurleri(): TurOgesi[];
  canavarTurleri(): TurOgesi[];
  /** Haritada şu an duran NPC'ler ve canavar bölgeleri. */
  npcler(): ListeOgesi[];
  canavarlar(): ListeOgesi[];
  /** Olaya abone olur; dönen işlev aboneliği kaldırır. */
  ac(olay: CekirdekOlayi, islev: () => void): () => void;
}
