// "Traveller" eşya değişimi (KnightEmpire'a özel; orijinalde bu pencere yok, oyunun süslü çerçevesi ve ulusun taş düğmeleriyle çizilir).
// Satır: istenen → verilen; "Değiştir" → onay → sunucu cevabı. Paket ve sunucu kuralları: kopru/protokol/degisim.ts, docs/protokol.md 0xF1.
import { DEGISIM_SONUCU, type DegisimKaydi } from '../../../kopru/protokol/degisim.ts';
import { onayKutusu } from './davetPenceresi';
import { cerceveVerisi, tasDugme, ulusRenkleri } from './mastermindPenceresi';
import { UiPencere } from './orijinal';
import type { EsyaTanimi } from '../oyun/veri';

/** Client → sunucu; cevaplar OyunArayuzu'nun degisimListesi / degisimSonucu yöntemlerine gelir. */
export interface DegisimIstekleri {
  listeIste(): void;
  uygula(npcKimligi: number, kayit: DegisimKaydi): void;
}

export interface DegisimKancalari {
  kok: HTMLElement; istek: DegisimIstekleri;
  envanter: () => (EsyaTanimi | null)[];
  esya: (no: number) => EsyaTanimi;
  ipucu: (e: EsyaTanimi, ev: MouseEvent) => void; ipucuGizle: () => void;
  mesaj: (m: string) => void; olcek: () => number; kapandi: () => void;
}

/** Çantada değişime sayılan adet (sunucu KeDegisimUygula): yalnız çanta; yığılmayanın her yuvası 1; kullanılmış "kâğıt" (tip 255) sayılmaz. */
export function eldeki(canta: (EsyaTanimi | null)[], no: number): number {
  let n = 0;
  for (const e of canta) {
    if (!e || (e.sunucuNo ?? e.no) !== no || (e.tip === 255 && (e.suru ?? e.dayanim ?? 0) < (e.dayanim ?? 0))) continue;
    n += e.sayilabilir && e.tip !== 255 ? e.adet ?? 1 : 1;
  }
  return n;
}

const eleman = (stil: Partial<CSSStyleDeclaration>, yazi = ''): HTMLDivElement => {
  const d = document.createElement('div'); Object.assign(d.style, stil); d.textContent = yazi; return d;
};
const EN = 440, BOY = 440;

export class DegisimPenceresi {
  private el = eleman({ position: 'fixed', left: '50%', top: '50%', translate: '-50% -50%', width: `${EN}px`, height: `${BOY}px`, zIndex: '7500', pointerEvents: 'auto', font: '12px Verdana, "Segoe UI", sans-serif', color: '#fff', userSelect: 'none' });
  private renk = ulusRenkleri();
  private govde = eleman({ position: 'absolute', left: '14px', right: '14px', top: '82px', height: '280px', overflowY: 'auto', padding: '0 6px', scrollbarWidth: 'thin', scrollbarColor: `${this.renk.ipucu} transparent` });
  private durum = eleman({ position: 'absolute', left: '16px', right: '16px', top: '366px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: this.renk.baslik });
  private kayitlar: DegisimKaydi[] | null = null;
  private bekliyor = false;
  private soruyor = false;
  private soru: Promise<() => void> | null = null;
  private imza = '';
  private kapandi = false;

  constructor(private k: DegisimKancalari, npcAd: string, private npcKimligi: number) {
    this.el.dataset.degisim = '1';
    // çerçevenin dokusu yarı saydam: arkasına koyu zemin
    const zemin = eleman({ position: 'absolute', left: '8px', top: '46px', right: '8px', bottom: '8px', background: '#14100c' });
    const cerceve = UiPencere.kur(cerceveVerisi(EN, BOY)); cerceve.el.style.left = '0'; cerceve.el.style.top = '0';
    cerceve.tikla.set('btn_close', () => this.kapat());
    const baslik = eleman({ position: 'absolute', left: '16px', right: '16px', top: '56px', textAlign: 'center', fontWeight: '700', fontSize: '13px', color: this.renk.baslik }, `${npcAd} - Eşya Değişimi`);
    const alt = eleman({ position: 'absolute', left: '0', right: '0', bottom: '12px', display: 'flex', justifyContent: 'center' });
    alt.appendChild(tasDugme('Close', 96, 28, () => this.kapat()));
    this.el.append(zemin, cerceve.el, baslik, this.govde, this.durum, alt);
    this.el.style.zoom = String(Math.max(0.5, Math.min(k.olcek(), (innerWidth - 16) / (EN + 4), (innerHeight - 16) / BOY)));
    k.kok.appendChild(this.el);
    this.ciz();
    k.istek.listeIste();
  }

  /** Sunucudan liste. */
  liste(kayitlar: DegisimKaydi[]): void { this.kayitlar = kayitlar; this.imza = ''; this.ciz(); }

  /** Değişim cevabı. Envanter paketleri bundan önce gelir. */
  sonuc(kod: number, no: number): void {
    this.bekliyor = false;
    const k = this.kayitlar?.find((x) => x.no === no);
    const m = kod === DEGISIM_SONUCU.TAMAM ? (k ? `Değişim tamamlandı: ${this.k.esya(k.verilen).ad} ×${k.verilenAdet}` : 'Değişim tamamlandı.')
      : kod === DEGISIM_SONUCU.ESYA_YOK ? 'Required item on iventory is not available.' // Texts_us 6653 (yazım orijinal)
        : kod === DEGISIM_SONUCU.YER_YOK ? 'Çantada yer ya da ağırlık hakkın yok.'
          : kod === DEGISIM_SONUCU.DEGISTI ? 'Bu değişim güncellendi; liste yenileniyor.' : 'Şu anda eşya değiştiremezsin.';
    if (kod === DEGISIM_SONUCU.TAMAM) this.durum.textContent = m; else this.bildir(m); // başarıda bilgi penceresine orijinal "You've received the … item." düşer (çift yazım olmasın)
    if (kod === DEGISIM_SONUCU.DEGISTI) { this.kayitlar = null; this.k.istek.listeIste(); }
    this.imza = ''; this.ciz();
  }

  kapat(): void {
    if (this.kapandi) return;
    this.kapandi = true; void this.soru?.then((f) => f()); this.k.ipucuGizle(); this.el.remove(); this.k.kapandi();
  }

  private bildir(m: string): void { this.durum.textContent = m; this.k.mesaj(m); }

  private sor(k: DegisimKaydi): void {
    if (this.bekliyor || this.soruyor) return;
    if (eldeki(this.k.envanter(), k.istenen) < k.istenenAdet) { this.bildir('Required item on iventory is not available.'); return; }
    this.soruyor = true;
    this.soru = onayKutusu(document.body, `${this.k.esya(k.istenen).ad} ×${k.istenenAdet} vereceksin,\n${this.k.esya(k.verilen).ad} ×${k.verilenAdet} alacaksın.\nOnaylıyor musun?`, 'Yes', 'No', (evet) => {
      this.soruyor = false;
      if (!evet || this.kapandi) return;
      this.bekliyor = true; this.durum.textContent = ''; this.imza = ''; this.ciz();
      this.k.istek.uygula(this.npcKimligi, k);
    });
  }

  /** Her karede çağrılabilir: yalnız liste, eldeki adetler ya da bekleme durumu değişince yeniden çizer. */
  ciz(): void {
    const canta = this.k.envanter(), sahip = (this.kayitlar ?? []).map((k) => eldeki(canta, k.istenen));
    const imza = `${this.kayitlar === null}|${this.bekliyor}|${sahip.join(',')}`;
    if (imza === this.imza) return;
    this.imza = imza;
    const kaydirma = this.govde.scrollTop;
    this.k.ipucuGizle();
    if (!this.kayitlar?.length) {
      this.govde.replaceChildren(eleman({ padding: '20px', textAlign: 'center' }, this.kayitlar ? 'Şu anda değiştirilecek bir şey yok.' : 'Liste yükleniyor…'));
      return;
    }
    this.govde.replaceChildren(...this.kayitlar.map((k, i) => {
      const yeter = sahip[i]! >= k.istenenAdet;
      const satir = eleman({ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 0', borderBottom: '1px solid #ffffff22' });
      satir.dataset.kayit = String(k.no); satir.dataset.yeter = yeter ? '1' : '0';
      const not = eleman({ color: yeter ? '#9ed36a' : '#ff6a5a', fontSize: '11px' }, `${yeter ? 'Sende' : 'Eksik'}: ${sahip[i]!.toLocaleString('en-US')}/${k.istenenAdet.toLocaleString('en-US')}`);
      const b = tasDugme('Değiştir', 76, 26, () => this.sor(k), !yeter || this.bekliyor);
      satir.append(...this.taraf(k.istenen, k.istenenAdet, not), eleman({ flex: 'none', color: this.renk.baslik, fontSize: '16px' }, '→'), ...this.taraf(k.verilen, k.verilenAdet), b);
      return satir;
    }));
    this.govde.scrollTop = kaydirma;
  }

  /** İkon + ad ×adet (+ ek satır). */
  private taraf(no: number, adet: number, ek?: HTMLElement): HTMLElement[] {
    const e = { ...this.k.esya(no), sunucuNo: no, adet };
    const simge = eleman({ width: '36px', height: '36px', flex: 'none', border: '1px solid #ffffff44', backgroundImage: e.simge ? `url(${e.simge})` : '', backgroundSize: '142.22% 142.22%' });
    simge.addEventListener('mouseenter', (ev) => this.k.ipucu(e, ev)); simge.addEventListener('mouseleave', () => this.k.ipucuGizle());
    const yazi = eleman({ flex: '1', minWidth: '0', lineHeight: '14px', overflowWrap: 'break-word' });
    yazi.append(eleman({}, `${e.ad} ×${adet.toLocaleString('en-US')}`)); if (ek) yazi.appendChild(ek);
    return [simge, yazi];
  }
}
