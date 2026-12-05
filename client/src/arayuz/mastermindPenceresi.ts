// Mastermind NPC penceresi (usta olma; kullanıcı kararı): ekranın sağında, oyunun ödül penceresi (re_el_quest_requital).
// Başlık + istenen her eşya için soluk simgeli bir satır + "Wake Up". Yuva yalnız görseldir: eşya çantadan taşınmaz, sunucu Wake Up'ta alır.
import { UiPencere } from './orijinal';
import { kosulAl, ustaAnahtari } from '../oyun/ustaKosulu';
import { esyaTablo, tumEsyalariYukle, type EsyaTanimi } from '../oyun/veri';
import { MESLEK_YAZISI } from './ustalikPanosu';

type CantaEsyasi = { no: number; sunucuNo?: number; adet?: number } | null | undefined;
export interface MastermindKancalari { uyandir: () => void; kapat: () => void; ipucu: (el: HTMLElement, e: EsyaTanimi) => void }

export const MASTERMIND_GENISLIK = 246;
// pencere dosyası: üst kenar 11, eşya satırı 48, alt düğme bölümü 40; başlık bölümü bizim
const UST = 11, BASLIK = 122, SATIR = 48, ALT = 40;

const yazi = (sinif: string, metin: string): HTMLDivElement => { const e = document.createElement('div'); e.className = sinif; e.textContent = metin; return e; };
const yeterli = (e: CantaEsyasi, no: number, adet: number): boolean => !!e && (e.sunucuNo ?? e.no) === no && (e.adet ?? 1) >= adet;
/** Sunucu gibi (ustaEksigi): o eşyanın çantadaki ilk yığını sayılır. */
const ilkYeterli = (canta: readonly CantaEsyasi[], no: number, adet: number): boolean => yeterli(canta.find((e) => e && (e.sunucuNo ?? e.no) === no), no, adet);

export class MastermindPenceresi {
  readonly el = yazi('ke-mm', '');
  /** Ekrandaki sol kenar: envanter bunun soluna açılır. */
  readonly sol: number;
  private p: UiPencere | null = null;
  private yuvalar: { satir: HTMLElement; simge: HTMLElement; durum: HTMLElement; no: number; adet: number; ad: string; dolu: boolean }[] = [];

  constructor(kok: HTMLElement, olcek: number, npcAdi: string, sinif: number, private k: MastermindKancalari) {
    this.sol = Math.max(0, innerWidth - MASTERMIND_GENISLIK * olcek - 6);
    this.el.style.left = `${this.sol}px`;
    kok.appendChild(this.el);
    void this.kur(olcek, npcAdi, sinif);
  }

  private async kur(olcek: number, npcAdi: string, sinif: number): Promise<void> {
    const m = sinif % 100, anahtar = m <= 4 ? sinif : ustaAnahtari(sinif); // terfisiz sınıf da şartları görür
    const [p, kosul] = await Promise.all([UiPencere.yukle('re_el_quest_requital'), kosulAl(anahtar), tumEsyalariYukle()]);
    if (!this.el.isConnected) return; // yüklenirken kapatıldı
    this.p = p;
    const istenen = kosul?.esyalar ?? [], satirSayisi = Math.max(1, istenen.length), alt = UST + BASLIK + satirSayisi * SATIR;
    for (let i = 0; i < 8; i++) {
      const g = p.bul(`group_${i}`)[0]; if (!g) continue;
      if (i >= satirSayisi) { g.style.display = 'none'; continue; }
      g.style.top = `${UST + BASLIK + i * SATIR}px`;
      const alan = g.querySelector<HTMLElement>('[data-id="area"]')!, ad = g.querySelector<HTMLElement>('[data-id="txt_first"] span')!, durum = g.querySelector<HTMLElement>('[data-id="txt_second"] span')!;
      const istek = istenen[i];
      if (!istek) { ad.textContent = 'Eşya listesi henüz hazır değil.'; durum.textContent = ''; continue; }
      const e = esyaTablo(istek.no), adi = e?.ad ?? `Item ${istek.no}`;
      ad.textContent = adi;
      if (e) { Object.assign(alan.style, { backgroundImage: `url(${e.simge})`, backgroundSize: '142.22% 142.22%', backgroundPosition: '0 0' }); this.k.ipucu(alan, e); } // simge ölçeği: envanterdeki ESYA_SIMGE; konum sıfırlanmazsa pencere dosyasının kaydırması kalır
      this.yuvalar.push({ satir: g, simge: alan, durum, no: istek.no, adet: istek.adet, ad: adi, dolu: false });
    }
    // başlık zemini: satır zemini (yan çerçeveli düz levha) dikine uzatılır
    const zemin = p.bul('group_0')[0].firstElementChild!.cloneNode(false) as HTMLElement;
    Object.assign(zemin.style, { left: '0', top: `${UST}px`, transformOrigin: '0 0', transform: `scaleY(${BASLIK / SATIR})` });
    const baslik = yazi('ke-mm-baslik', '');
    Object.assign(baslik.style, { top: `${UST}px`, height: `${BASLIK}px` });
    baslik.append(yazi('ke-mm-ad', npcAdi), yazi('ke-mm-sinif', MESLEK_YAZISI[(anahtar % 100) - 1] ?? ''),
      yazi('', kosul ? `Required Level : ${kosul.seviye}` : ''), yazi('', kosul ? `Coins : ${kosul.para.toLocaleString('en-US')}` : ''),
      yazi('ke-mm-ipucu', 'Eşyaları sürükle, Wake Up\'a bas.'));
    const kapat = yazi('ke-mm-kapat', ''); kapat.title = 'Close'; kapat.addEventListener('click', () => this.k.kapat());
    p.el.append(zemin, baslik, kapat);
    p.bul('group_bottom')[0].style.top = `${alt}px`;
    for (const s of p.el.querySelectorAll('.ui-yazi span')) if (s.textContent === 'Confirm') s.textContent = 'Wake Up';
    p.tikla.set('btn_close', () => { if (this.hazir) this.k.uyandir(); }); // pencere dosyasında alt düğmenin kimliği
    p.el.style.height = `${alt + ALT}px`;
    p.el.style.left = '0'; p.el.style.top = '0';
    p.olcekAyarla(olcek);
    this.el.style.top = `${Math.max(6, (innerHeight - (alt + ALT) * olcek) / 2 - 60)}px`;
    this.el.appendChild(p.el);
    this.ciz();
  }

  private get hazir(): boolean { return this.yuvalar.length > 0 && this.yuvalar.every((y) => y.dolu); }

  /** Bırakma hedefi: verilen eleman bir eşya satırının içindeyse satır numarası. */
  yuvaBul(h: Element): number | null { const i = this.yuvalar.findIndex((y) => y.satir.contains(h)); return i < 0 ? null : i; }

  /** Çantadan sürüklenen eşyayı yuvaya oturtur; olmazsa oyuncuya söylenecek neden döner. */
  koy(i: number, canta: readonly CantaEsyasi[], kaynak: number): string | null {
    const y = this.yuvalar[i], e = canta[kaynak]; if (!y) return null;
    if (!e || (e.sunucuNo ?? e.no) !== y.no) return `Bu yuvaya yalnız ${y.ad} konur.`;
    if (!yeterli(e, y.no, y.adet)) return `Tek yığında en az ${y.adet} adet ${y.ad} gerekli.`;
    if (!ilkYeterli(canta, y.no, y.adet)) return `Küçük ${y.ad} yığını daha önde: büyük yığını onun önüne taşı.`;
    y.dolu = true; this.ciz(); return null;
  }

  /** Her karede: oturtulan eşya çantadan gittiyse (satıldı, yok edildi, azaldı) yuva yine soluklaşır. */
  guncelle(canta: readonly CantaEsyasi[]): void {
    let degisti = false;
    for (const y of this.yuvalar) if (y.dolu && !ilkYeterli(canta, y.no, y.adet)) { y.dolu = false; degisti = true; }
    if (degisti) this.ciz();
  }

  private ciz(): void {
    for (const y of this.yuvalar) {
      y.simge.style.opacity = y.dolu ? '1' : '0.4';
      y.durum.textContent = `x ${y.adet}${y.dolu ? '  ✓' : ''}`;
      y.durum.style.color = y.dolu ? '#7ee06a' : '';
    }
    this.p?.dugmePasif('btn_close', !this.hazir);
    const d = this.p?.bul('btn_close')[0]; if (d) d.style.filter = this.hazir ? '' : 'grayscale(1) brightness(.65)';
  }

  kapat(): void { this.el.remove(); }
}
