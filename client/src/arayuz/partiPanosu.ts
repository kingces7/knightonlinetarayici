// "Seeking party" panosu (oyunun orijinal re_partyboard penceresi; Command > Party > Seeking party). Sunucu: WIZ_PARTY_BBS;
// paketler kopru/protokol/partiPanosu.ts, bu dosya yalnız arayüzdür. Sözleşme: UI → oyun `PanoIstekleri`, oyun → UI `veri(PanoListesi)`.
import { UiPencere } from './orijinal';
import { onayKutusu } from './davetPenceresi';
import type { PanoFiltresi, PanoKaydi, PanoListesi } from '../../../kopru/protokol/partiPanosu.ts';

export type { PanoFiltresi, PanoKaydi, PanoListesi };
export interface PanoIstekleri {
  iste(sayfa: number, filtre: PanoFiltresi): void;
  /** Tek oyuncu kaydolur. */
  kaydol(mesaj: string): void;
  /** Parti lideri üye arar; siniflar: 1 Warrior, 2 Rogue, 3 Mage, 4 Priest. */
  araniyor(siniflar: number[], mesaj: string): void;
  cik(): void;
}
export interface PanoBaglami {
  istek: PanoIstekleri;
  benimAd(): string;
  /** Parti lideri miyim (kayıt penceresi buna göre seçilir)? */
  lider(): boolean;
  /** Bir partide miyim (lider ya da üye)? */
  partide(): boolean;
  sinifAdi(no: number): string;
  /** Sohbet satırına "/ad " yazar. */
  ozelYaz(ad: string): void;
  davet(ad: string): void;
  olcek(): number;
  /** Henüz karşılığı olmayan düğme. */
  yok(): void;
}

const SATIR = 12;
/** Menüden açılışta Register adımı atlanınca kayda yazılan mesaj (sunucu sınırı 15 karakter). */
const VARSAYILAN_MESAJ = 'Parti arıyorum';
const MESLEK = ['', 'Warrior', 'Rogue', 'Magician', 'Priest'];
/** Süzgeç listesi sırası (pencere dosyasındaki yazılar) → sunucu değeri. */
const DURUM_DEGERI: PanoFiltresi['durum'][] = [0, 2, 3];
const BOLGE_DEGERI = [0, 1, 2, 21, 11, 12, 71, 72, 61, 62, 63, 64, 30, 73, 86];
const BOLGE_ADI: Record<number, string> = {
  1: 'Luferson Castle', 2: 'EL Morad Castle', 21: 'Moradon', 22: 'Moradon', 23: 'Moradon', 24: 'Moradon', 25: 'Moradon', 11: 'Karus Islant', 12: 'El Morad Islant',
  13: 'Karus Islant', 14: 'Karus Islant', 15: 'El Morad Islant', 16: 'El Morad Islant', 71: 'Colony Zone', 72: 'Ardream', 61: 'Napaies Gorge', 62: 'Alseids Prairie',
  63: 'Niads Corridor', 64: 'Nereids Island', 30: 'Delos', 73: 'Ronark Land Base', 86: 'Under the Castle',
};

export class PartiPanosu {
  private liste: PanoListesi = { sayfa: 0, toplamSayfa: 0, kayitlar: [] };
  private filtre: PanoFiltresi = { durum: 0, seviye: 0, bolge: 0 };
  private secili = -1;
  private kaydirma = 0;
  private kutu: (() => void) | null = null; // açık alt pencere (mesaj girişi / onay)
  private otoKayit = false; // menüden açıldı: ilk liste gelince kayıtlı değilsem kaydol
  acik = false;

  private constructor(private b: PanoBaglami, private p: UiPencere, private kok: HTMLElement) {}

  static async olustur(b: PanoBaglami, kok: HTMLElement): Promise<PartiPanosu> {
    const p = await UiPencere.yukle('re_partyboard');
    const pano = new PartiPanosu(b, p, kok); pano.kur(); return pano;
  }

  private kur(): void {
    const p = this.p;
    p.el.style.display = 'none'; p.el.dataset.pano = '';
    p.surukle();
    p.tikla.set('btn_close', () => this.kapat());
    p.tikla.set('btn_search', () => this.iste(0));
    p.tikla.set('btn_page_down', () => { if (this.liste.sayfa > 0) this.iste(this.liste.sayfa - 1); });
    p.tikla.set('btn_page_up', () => { if (this.liste.sayfa + 1 < this.liste.toplamSayfa) this.iste(this.liste.sayfa + 1); });
    // Orijinal düğmeler: Refresh, Register, Change (kaydı güncelle), Close Seeking, Private, Add Party
    p.tikla.set('btn_refresh', () => this.iste(this.liste.sayfa));
    p.tikla.set('btn_add', () => this.kayitAc());
    p.tikla.set('btn_adjust', () => this.kayitAc());
    p.tikla.set('btn_delete', () => this.silmeSor());
    p.tikla.set('btn_whisper', () => this.secilen(this.secili, (k) => this.b.ozelYaz(k.ad)));
    p.tikla.set('btn_party', () => this.secilen(this.secili, (k) => this.b.davet(k.ad)));
    p.tikla.set('btn_autosearch', () => this.b.yok()); // "Auto Entry": sunucuda karşılığı yok
    // sayfada 22 kayıt gelebilir, pencerede 12 satır var: tekerlek kaydırır
    p.el.addEventListener('wheel', (ev) => { ev.preventDefault(); const enCok = Math.max(0, this.liste.kayitlar.length - SATIR); this.kaydirma = Math.max(0, Math.min(enCok, this.kaydirma + Math.sign(ev.deltaY))); this.ciz(); }, { passive: false });
    for (let i = 0; i < SATIR; i++) {
      const satir = p.bul(`btn_${String(i).padStart(2, '0')}`)[0]; if (!satir) continue;
      satir.addEventListener('click', () => { if (this.liste.kayitlar[this.kaydirma + i]) { this.secili = this.kaydirma + i; this.ciz(); } });
      satir.addEventListener('dblclick', () => this.secilen(this.kaydirma + i, (k) => this.b.ozelYaz(k.ad)));
      satir.addEventListener('contextmenu', (ev) => { ev.preventDefault(); this.secili = this.kaydirma + i; this.ciz(); this.secilen(this.kaydirma + i, (k) => this.b.davet(k.ad)); });
    }
    this.suzgecKur('group_state', 'btn_state', 'text_state', ['All', 'Private', 'Party'], (i) => { this.filtre.durum = DURUM_DEGERI[i] ?? 0; });
    this.suzgecKur('group_level', 'btn_level', 'text_level', null, (i) => { this.filtre.seviye = i; });
    this.suzgecKur('group_location', 'btn_location', 'text_location', null, (i) => { this.filtre.bolge = BOLGE_DEGERI[i] ?? 0; });
    this.kok.appendChild(p.el);
  }

  /** Açılır süzgeç listesi: düğme açar/kapatır, satıra tıklamak seçer. `adlar` verilmezse pencere dosyasındaki yazılar kullanılır. */
  private suzgecKur(grup: string, dugme: string, yazi: string, adlar: string[] | null, sec: (i: number) => void): void {
    const p = this.p, g = p.bul(grup)[0]; if (!g) return;
    g.style.display = 'none'; g.style.zIndex = '5';
    const secenekler: HTMLElement[] = [];
    for (let i = 0; i < 20; i++) {
      const e = g.querySelector<HTMLElement>(`[data-id="img_Choice${i}"]`); if (!e) continue;
      const span = e.querySelector('span'); if (span && adlar?.[i]) span.textContent = adlar[i];
      Object.assign(e.style, { pointerEvents: 'auto', cursor: 'pointer' }); secenekler[i] = e;
      e.addEventListener('click', () => { sec(i); p.metin(yazi, span?.textContent ?? ''); g.style.display = 'none'; });
    }
    p.metin(yazi, secenekler[0]?.querySelector('span')?.textContent ?? 'All');
    p.tikla.set(dugme, () => { const acikti = g.style.display !== 'none'; for (const o of ['group_state', 'group_level', 'group_location']) { const x = p.bul(o)[0]; if (x) x.style.display = 'none'; } g.style.display = acikti ? 'none' : ''; });
  }

  private iste(sayfa: number): void { this.b.istek.iste(sayfa, { ...this.filtre }); }

  /** Pencereyi açar ve ilk sayfayı ister. */
  goster(): void {
    this.acik = true;
    const p = this.p;
    p.el.style.display = '';
    p.olcekAyarla(1);
    const [sl, st, sr, sb] = p.sinir(), o = Math.max(0.5, Math.min(this.b.olcek(), (innerWidth - 16) / (sr - sl), (innerHeight - 100) / (sb - st)));
    p.olcekAyarla(o);
    Object.assign(p.el.style, { left: `${(innerWidth - (sr - sl) * o) / 2 - sl * o}px`, top: `${Math.max(0, (innerHeight - (sb - st) * o) / 2 - 40) - st * o}px`, zIndex: '6000' });
    this.ciz(); this.iste(0);
  }

  /** Command > Party > Seeking party: pano açılır; partide değilsem ve listede yoksam Register adımı olmadan "parti arıyorum" kaydı açılır. Değiştirmek için Change. */
  ac(): void { this.otoKayit = !this.b.partide(); this.goster(); }

  kapat(): void { this.acik = false; this.otoKayit = false; this.altKapat(); this.p.el.style.display = 'none'; }

  /** Esc: önce alt pencereyi, sonra panoyu kapatır. */
  esc(): void { if (this.kutu) this.altKapat(); else this.kapat(); }

  private altKapat(): void { this.kutu?.(); this.kutu = null; }

  /** Sunucudan gelen liste. */
  veri(l: PanoListesi): void {
    if (l.sayfa !== this.liste.sayfa) { this.kaydirma = 0; }
    this.liste = l;
    this.kaydirma = Math.min(this.kaydirma, Math.max(0, l.kayitlar.length - SATIR));
    this.secili = l.kayitlar.length ? Math.max(0, Math.min(this.secili, l.kayitlar.length - 1)) : -1; // orijinal: veri varsa ilk satır seçili
    this.ciz();
    if (this.otoKayit) { // shortcut: yalnız ilk sayfaya bakar; kayıtlı olup sonraki sayfadaysam mesajım varsayılana döner (sayfada 21 kayıt, pratikte olmaz)
      this.otoKayit = false;
      const ben = this.b.benimAd().toLowerCase();
      if (!this.b.partide() && !l.kayitlar.some((k) => k.ad.toLowerCase() === ben)) this.b.istek.kaydol(VARSAYILAN_MESAJ);
    }
  }

  private secilen(i: number, is: (k: PanoKaydi) => void): void {
    const k = this.liste.kayitlar[i]; if (!k || k.ad.toLowerCase() === this.b.benimAd().toLowerCase()) return; // kendine mesaj/davet yok (orijinal)
    is(k);
  }

  private ciz(): void {
    const p = this.p, yaz = (hucre: number, t: string) => p.metin(`text_${String(hucre).padStart(2, '0')}`, t);
    for (let i = 0; i < SATIR; i++) {
      const no = this.kaydirma + i, k = this.liste.kayitlar[no];
      const aranan = (k?.arananSiniflar ?? []).map((m) => MESLEK[m] ?? '').filter(Boolean).join(', ');
      const sutun = k ? [String(this.liste.sayfa * 22 + no + 1), k.lider ? 'Party' : 'Private', k.mesaj, k.ad, k.lider ? aranan : this.b.sinifAdi(k.sinif), BOLGE_ADI[k.bolge] ?? `Zone ${k.bolge}`, String(k.seviye), k.lider ? String(k.uyeSayisi) : ''] : [];
      for (let c = 0; c < 8; c++) yaz(c * SATIR + i, sutun[c] ?? '');
      const satir = p.bul(`btn_${String(i).padStart(2, '0')}`)[0];
      if (satir) { satir.style.outline = k && no === this.secili ? '1px solid #00ff00' : ''; satir.style.outlineOffset = '-1px'; } // orijinal: seçili satır yeşil çerçeve
    }
    for (const e of p.bul('string_page')) { const s = e.querySelector('span'); if (s) s.textContent = `${this.liste.sayfa + 1} / ${Math.max(1, this.liste.toplamSayfa)}`; }
  }

  /** Register / Change: lider "üye arıyorum", tek oyuncu "parti arıyorum" penceresini açar (sunucu var olan kaydı günceller). */
  private kayitAc(): void { if (!this.kutu) void this.mesajPenceresi(this.b.lider()); }

  /** Close Seeking: orijinal onay sorusu (Texts_us 6301). */
  private silmeSor(): void {
    if (this.kutu) return;
    let kapat: (() => void) | null = null, vazgec = false;
    this.kutu = () => { vazgec = true; kapat?.(); };
    void onayKutusu(this.kok, 'Delete the request for a party from the Party Request Board.', 'Yes', 'No', (evet) => { this.kutu = null; if (evet) this.b.istek.cik(); }).then((f) => { kapat = f; if (vazgec) f(); });
  }

  /** Mesaj giriş penceresi: lider için re_partyboard_message (aranan sınıflar + mesaj), tek oyuncu için re_partyboard_message_2. */
  private async mesajPenceresi(lider: boolean): Promise<void> {
    let kapandi = false;
    this.kutu = () => { kapandi = true; };
    const p = await UiPencere.yukle(lider ? 're_partyboard_message' : 're_partyboard_message_2');
    if (kapandi) return;
    const girdi = document.createElement('input');
    const kapat = () => { p.el.remove(); this.kutu = null; };
    this.kutu = () => p.el.remove();
    const secili = new Set<number>();
    if (lider) {
      ['warrior', 'rogue', 'mage', 'priest'].forEach((ad, i) => p.tikla.set(`btn_${ad}`, () => { if (!secili.delete(i + 1)) secili.add(i + 1); p.dugmeBasili(`btn_${ad}`, secili.has(i + 1)); }));
      // dosyadaki iki başlık bozuk karakterle yazılmış (okunamayınca boş çizilir): doğrusu yazılır
      for (const e of p.el.querySelectorAll<HTMLElement>('.ui-yazi')) { const ust = Math.round(parseFloat(e.style.top)), s = e.querySelector('span'); if (s && !s.textContent && (ust === 49 || ust === 97)) s.textContent = ust === 49 ? 'Needed Party Member' : 'Message'; }
    }
    const gonder = () => {
      const m = girdi.value.trim();
      if (!m || m.length > 15 || (lider && !secili.size)) { girdi.focus(); return; }
      kapat();
      if (lider) this.b.istek.araniyor([...secili].sort(), m); else this.b.istek.kaydol(m);
    };
    p.tikla.set('btn_ok', gonder); p.tikla.set('btn_cencel', kapat); // dosyadaki kimlik böyle yazılmış
    const alan = p.alan('edit_message') ?? p.bul('edit_message')[0];
    if (alan) {
      alan.style.pointerEvents = 'auto'; alan.replaceChildren(); alan.appendChild(girdi);
      girdi.type = 'text'; girdi.maxLength = 15; girdi.spellcheck = false; girdi.autocomplete = 'off';
      Object.assign(girdi.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', boxSizing: 'border-box', padding: '0 5px', background: '#000', border: '0', outline: '0', color: '#fff', font: '13px Verdana, Arial, sans-serif', userSelect: 'text' });
      girdi.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Enter') gonder(); else if (ev.key === 'Escape') kapat(); });
      girdi.addEventListener('keyup', (ev) => ev.stopPropagation());
    }
    Object.assign(p.el.style, { position: 'fixed', left: '50%', top: '45%', translate: '-50% -50%', zIndex: '8500' });
    this.kok.appendChild(p.el); girdi.focus();
  }
}
