// Genel pencere yöneticisi: oyunun orijinal arayüz pencerelerinden (re_*.json, araclar/arayuz "hepsi") herhangi birini açar.
// Her pencere: sürüklenir, tıklayınca öne gelir, kapatma düğmesi (btn_close/cancel/exit…) çalışır, Esc en üsttekini kapatır,
// ekrana sığmıyorsa küçültülür. Pencereye özel davranış (veri bağlama) `davranis` tablosuna eklenir; olmayanlar orijinal görünümüyle açılır.
import { UiPencere, arayuzOlcegi } from './orijinal';

/** Kapatma düğmesi kimlikleri (büyük/küçük harf duyarsız). */
const KAPAT = /^(btn_?)?(close|cancel|exit|x|no|ok)\d*$|close/i;

/** Sekme düğmeleri (karakter/görev/dost/klan/unvan çerçevesi): düğme kimliği → açılacak pencere. */
const SEKME: Record<string, string> = { btn_friends: 're_el_page_friend', btn_clan: 're_el_clan_window', btn_title: 're_title_window', btn_quest: 're_el_page_quest' };

/**
 * Sahibi (ya da oyuncu X ile) kapatana kadar açık kalan pencereler: parti listesi. Haritaya tıklayıp yürümek (hepsiniKapat) ve Esc kapatmaz,
 * hep en üsttedir, sürüklendiği yerde kalır. İlk açılışta orijinaldeki gibi sağ üste konur (GameProcMain: SetPos(ekran - genişlik, 0)).
 */
const SABIT = new Set(['re_el_party']);
const SABIT_Z = '7000'; // genel pencerelerin (2000+) üstünde, mesaj kutularının (8500) altında

/** Envanter gibi sağ kenardan kayarak açılan pencereler. */
const SAGDAN = new Set(['re_el_cmdlist']);

export interface GenelBaglam {
  kok: HTMLElement;
  /** Alt çubuğun (görev çubuğu) kapladığı yükseklik: pencereler bunun altına inmez. */
  altBos: () => number;
  mesaj: (m: string) => void;
  /** Pencere açılmadan hemen önce çağrılır (ör. sağdaki pencereler birbirini kapatsın). */
  acilirken?: (ad: string) => void;
  /** Sağdan açılan pencerelerin (envanter, skill) şu anki GÖRÜNEN üst kenarı (ekran pikseli); Command da aynı yerden açılsın diye. Yoksa null. */
  sagUst?: () => number | null;
}

/** Pencereye özel bağlama: açılırken bir kez çağrılır (düğme tıklamaları, gizlenecek parçalar, metinler). */
export type Davranis = (p: UiPencere, kapat: () => void) => void;

export class GenelPencereler {
  private acikPencereler = new Map<string, UiPencere>();
  private onbellek = new Map<string, Promise<UiPencere | null>>();
  private z = 2000;
  private sayac = 0;
  readonly davranis = new Map<string, Davranis>();
  /** Şablonu kurmadan önce değiştirmesi gereken pencerenin kendi yükleyicisi. */
  readonly yukleyici = new Map<string, () => Promise<UiPencere>>();
  /** Pencere HER açıldığında çalışır (ilk kuruluşta değil): seçimleri/içeriği sıfırlamak için. */
  readonly acilista = new Map<string, (p: UiPencere) => void>();
  /** Pencere HER açıldığında, varsayılan yerleşim uygulandıktan sonra çalışır (sabit konumlu pencereler için). */
  readonly acildi = new Map<string, (p: UiPencere) => void>();
  /** Pencere HER kapandığında çalışır (ör. mini harita kapanınca skill çubuğu eski yerine döner). */
  readonly kapaninca = new Map<string, (p: UiPencere) => void>();

  constructor(private b: GenelBaglam) {}

  /** Yüklenmiş pencere (açık olmasa da). */
  pencere(ad: string): UiPencere | undefined { return this.acikPencereler.get(ad); }
  /** Pencere açık mı? */
  acik(ad: string): boolean { return this.acikPencereler.has(ad); }
  /** Açık pencere sayısı (Esc davranışı için). */
  get sayi(): number { return this.acikPencereler.size; }

  /** Pencereyi önceden yükler (açılınca bekleme/titreme olmasın). */
  onYukle(ad: string): void { void this.yukle(ad); }

  private async yukle(ad: string): Promise<UiPencere | null> {
    let o = this.onbellek.get(ad);
    if (!o) {
      o = (this.yukleyici.get(ad)?.() ?? UiPencere.yukle(ad)).then((p) => this.kur(p)).catch((e) => { console.warn(`Pencere açılamadı: ${ad}`, e); return null; });
      this.onbellek.set(ad, o);
    }
    return o;
  }

  private kur(p: UiPencere): UiPencere {
    p.el.style.display = 'none';
    if (SAGDAN.has(p.ad)) { p.el.classList.add('kayan', 'kapali'); p.el.style.setProperty('--kay', '150px'); }
    p.surukle();
    if (!SABIT.has(p.ad)) p.el.addEventListener('pointerdown', () => { p.el.style.zIndex = String(++this.z); });
    // Kapatma düğmeleri: kimliğinden tanınır
    const kapat = () => this.kapat(p.ad);
    for (const el of p.tumDugmeler()) { const id = el.dataset.id ?? ''; if (KAPAT.test(id) && !p.tikla.has(id)) p.tikla.set(id, kapat); }
    for (const el of p.tumDugmeler()) { const id = el.dataset.id ?? ''; const hedef = SEKME[id]; if (hedef && hedef !== p.ad && !p.tikla.has(id)) p.tikla.set(id, () => { void this.ac(hedef).then((tamam) => { if (tamam) { const o = this.acikPencereler.get(hedef)!; o.el.style.left = p.el.style.left; o.el.style.top = p.el.style.top; kapat(); } }); }); }
    this.davranis.get(p.ad)?.(p, kapat);
    this.b.kok.appendChild(p.el);
    return p;
  }

  /** Pencereyi açar (açıksa öne getirir). Yüklenemezse false. */
  async ac(ad: string): Promise<boolean> {
    const p = await this.yukle(ad); if (!p) return false;
    if (!this.acikPencereler.has(ad)) {
      this.b.acilirken?.(ad);
      this.acikPencereler.set(ad, p);
      this.acilista.get(ad)?.(p);
      const bos = this.b.altBos();
      const [sl, st, sr, sb] = p.sinir();
      const ol = Math.max(0.35, Math.min(arayuzOlcegi(), (innerWidth - 16) / (sr - sl), (innerHeight - bos - 8) / (sb - st)));
      p.olcekAyarla(ol);
      const [l2, t2, r2, b2] = p.sinir();
      const gw = (r2 - l2) * ol, gh = (b2 - t2) * ol, kay = (this.sayac++ % 6) * 26;
      if (SAGDAN.has(ad)) { // envanter gibi: sağ kenara yaslı, sağdan kayarak gelir
        p.el.style.left = `${innerWidth - r2 * ol}px`; // görünen resim sağ kenara tam oturur
        const ust = this.b.sagUst?.() ?? 70 + t2 * ol; // envanter/skill ile aynı görünen üst kenar
        p.el.style.top = `${Math.max(-t2 * ol, Math.min(innerHeight - bos - b2 * ol, ust - t2 * ol))}px`;
        p.el.style.display = ''; void p.el.offsetWidth;
        p.el.classList.remove('kapali');
      } else if (SABIT.has(ad)) {
        if (!p.el.style.left) { p.el.style.left = `${innerWidth - r2 * ol}px`; p.el.style.top = `${-t2 * ol}px`; } // sonraki açılışlarda oyuncunun sürüklediği yer korunur
        p.el.style.display = '';
      } else {
        p.el.style.left = `${Math.max(-l2 * ol, Math.min(innerWidth - r2 * ol, (innerWidth - gw) / 2 - l2 * ol + kay - 60))}px`;
        p.el.style.top = `${Math.max(-t2 * ol, Math.min(innerHeight - bos - b2 * ol, (innerHeight - bos - gh) / 2 - t2 * ol + kay - 60))}px`;
        p.el.style.display = '';
      }
      this.acildi.get(ad)?.(p); // varsayılan yerleşimden SONRA: pencereye özel sabit konum
    }
    p.el.style.zIndex = SABIT.has(ad) ? SABIT_Z : String(++this.z);
    return true;
  }

  kapat(ad: string): void {
    const p = this.acikPencereler.get(ad); if (!p) return;
    this.acikPencereler.delete(ad);
    this.kapaninca.get(ad)?.(p);
    if (SAGDAN.has(ad)) { p.el.classList.add('kapali'); setTimeout(() => { if (!this.acikPencereler.has(ad)) p.el.style.display = 'none'; }, 300); }
    else p.el.style.display = 'none';
  }

  async degistir(ad: string): Promise<void> { if (this.acik(ad)) this.kapat(ad); else await this.ac(ad); }

  /** Açık olan bütün genel pencereleri kapatır (sabit pencereler kalır). */
  hepsiniKapat(): void { for (const ad of [...this.acikPencereler.keys()]) if (!SABIT.has(ad)) this.kapat(ad); }

  /** Esc: en üstteki genel pencereyi kapatır; kapattıysa true. */
  enUsttekiniKapat(): boolean {
    let son: UiPencere | null = null;
    for (const p of this.acikPencereler.values()) if (!SABIT.has(p.ad) && (!son || Number(p.el.style.zIndex) > Number(son.el.style.zIndex))) son = p;
    if (!son) return false;
    this.kapat(son.ad); return true;
  }
}
