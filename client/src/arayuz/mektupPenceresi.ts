// Mektup pencereleri (re_mailsystem: yeni / kayıtlı / yaz; re_mailsystem_read). Protokol burada değil: istekler `MektupIstekleri` ile gider,
// cevaplar `listeGeldi`, `metinGeldi`, `gonderildi`, `esyaSonucu`, `silindi` ile gelir. Sunucu: WIZ_SHOPPING_MALL / STORE_LETTER (LetterHandler.cpp).
// İletiler orijinal tablodan (Texts_us 12400-12428).
import type { UiPencere } from './orijinal';

/** `tarih`: yy*10000 + aa*100 + gg. */
export interface Mektup { no: number; konu: string; gonderen: string; tarih: number; kalanGun: number; esya: { no: number; adet: number; altin: number } | null }
export interface MektupIstekleri {
  /** Yeni (alt 2) ya da kayıtlı (alt 3) mektup listesi. */
  liste(eski: boolean): void;
  /** Metni iste (alt 5); sunucu mektubu okundu sayar. */
  oku(no: number): void;
  /** Ekli eşyayı/parayı al (alt 4). */
  esyaAl(no: number): void;
  /** En çok 5 mektup sil (alt 7). */
  sil(nolar: number[]): void;
  /** Yazılı mektup yolla (alt 6, tür 1). Sunucu eşya eklemeyi kapatmış. */
  yolla(alici: string, konu: string, metin: string): void;
}
export interface MektupBaglami {
  istek: () => MektupIstekleri | undefined;
  benimAd: () => string;
  esya: (no: number) => { ad: string; simge: string } | null;
  /** Kutuda en çok kaç mektup durur (10; premium 20). */
  azami: () => number;
  /** Okuma penceresini aç / kapat (re_mailsystem_read) ve yazma sekmesine dönmek için ana pencereyi aç. */
  okumaAc: () => void; okumaKapat: () => void; anaAc: () => void;
  onayla: (soru: string, evet: () => void) => void;
  mesaj: (m: string) => void;
  yok: () => void;
}

const SATIR = 5;
export const ALICI_SINIRI = 20, KONU_SINIRI = 31, METIN_SINIRI = 128, POSTA_UCRETI = 1000;
type Sekme = 'yeni' | 'eski' | 'yaz';

export const mektupTarihi = (t: number): string => `20${String(Math.floor(t / 10000) % 100).padStart(2, '0')}-${String(Math.floor(t / 100) % 100).padStart(2, '0')}-${String(t % 100).padStart(2, '0')}`;
/** Gönderme sonucu → orijinal ileti (kodlar ReqLetterSend). */
export const gonderimIletisi = (sonuc: number): string => ({ [-3]: 'You do not have enough money for postage.', [-6]: 'You cannot send a letter to yourself. ', [-32]: 'You cannot send this item. ' })[sonuc] ?? 'Failed sending letter.';

export class MektupPenceresi {
  private sekme: Sekme = 'yeni';
  private listeler: Record<'yeni' | 'eski', Mektup[]> = { yeni: [], eski: [] };
  private sayfa = 0;
  private isaretli = new Set<number>();
  private okunan: { m: Mektup; metin: string | null } | null = null;
  private p: UiPencere | null = null;
  private okuma: UiPencere | null = null;
  private alici = document.createElement('input');
  private konu = document.createElement('input');
  private metin = document.createElement('textarea');
  private bekleyenGonderim = 0;

  constructor(private b: MektupBaglami) {}

  // ---------------------------------------------------------------- sunucudan gelenler
  listeGeldi(eski: boolean, liste: Mektup[] | null): void {
    if (!liste) { this.b.mesaj('Mektup listesi alınamadı.'); return; }
    this.listeler[eski ? 'eski' : 'yeni'] = liste; this.ciz();
  }
  metinGeldi(no: number, metin: string | null): void {
    if (this.okunan?.m.no !== no) return;
    if (metin === null) { this.b.mesaj('Mektup açılamadı.'); this.b.okumaKapat(); return; }
    this.okunan.metin = metin; this.okumaCiz();
  }
  gonderildi(sonuc: number): void {
    clearTimeout(this.bekleyenGonderim); this.bekleyenGonderim = 0;
    if (sonuc !== 1) { this.b.mesaj(gonderimIletisi(sonuc)); return; }
    this.alici.value = this.konu.value = this.metin.value = '';
    this.b.mesaj('Mektup gönderildi.');
    this.sec('yeni');
  }
  /** alt 4 cevabı: 1 alındı, -5 ağırlık, diğerleri alınamadı. */
  esyaSonucu(sonuc: number): void {
    if (sonuc !== 1) { this.b.mesaj(sonuc === -5 ? "Couldn't receive the item because of exceeded weight. " : "Couldn't receive the item. "); return; }
    if (this.okunan) { this.okunan.m.esya = null; this.okumaCiz(); this.ciz(); }
    this.b.istek()?.liste(false); // eki alınan mektup "New letter"dan hemen düşsün (zarf simgesi de)
  }
  silindi(nolar: number[] | null): void {
    if (!nolar) { this.b.mesaj('Mektup silinemedi.'); return; }
    for (const k of ['yeni', 'eski'] as const) this.listeler[k] = this.listeler[k].filter((m) => !nolar.includes(m.no));
    for (const n of nolar) this.isaretli.delete(n);
    if (this.okunan && nolar.includes(this.okunan.m.no)) this.b.okumaKapat();
    this.ciz();
  }

  // ---------------------------------------------------------------- ana pencere
  /** Pencere her açıldığında: yeni mektuplar sekmesi, liste yenilenir. */
  acildi(): void { this.sec('yeni'); }

  private sec(sekme: Sekme): void {
    this.sekme = sekme; this.sayfa = 0; this.isaretli.clear();
    if (sekme !== 'yaz') this.b.istek()?.liste(sekme === 'eski');
    this.ciz();
  }

  bagla(p: UiPencere): void {
    this.p = p;
    p.tikla.set('btn_receive_item', () => this.sec('yeni'));
    p.tikla.set('btn_remove_item', () => this.sec('eski'));
    p.tikla.set('btn_mailsend', () => { if (this.sekme === 'yaz') this.yolla(); else this.sec('yaz'); }); // aynı kimlik: "Write letter" sekmesi ve "Send" düğmesi
    for (const [id, yon] of [['btn_pre', -1], ['btn_next', 1], ['btn_remove_pre', -1], ['btn_remove_next', 1]] as const) p.tikla.set(id, () => { this.sayfa += yon; this.isaretli.clear(); this.ciz(); });
    p.tikla.set('btn_remove_check_all', () => {
      const s = this.sayfadakiler('eski'), hepsi = s.every((m) => this.isaretli.has(m.no));
      for (const m of s) if (hepsi) this.isaretli.delete(m.no); else this.isaretli.add(m.no);
      this.ciz();
    });
    p.tikla.set('btn_remove_delete', () => {
      const nolar = [...this.isaretli].slice(0, SATIR);
      if (!nolar.length) { this.b.mesaj('Önce silinecek mektupları işaretle.'); return; }
      this.sil(nolar);
    });
    p.tikla.set('btn_address_list', () => this.b.yok()); // adres defteri yok

    for (let i = 0; i < SATIR; i++) {
      for (const [grup, alan, kod] of [[`group_mail0${i}`, 'area_mail', 'yeni'], [`group_remove_mail0${i}`, 'area_remove_mail', 'eski']] as const) {
        const g = p.alan(grup), a = g?.querySelector<HTMLElement>(`:scope > [data-id="${alan}"]`);
        if (g) g.style.pointerEvents = 'none'; // satır grubu en üstten kendi satırına kadar uzanır: üsttekilerin tıklamasını yutmasın
        if (a) { Object.assign(a.style, { pointerEvents: 'auto', cursor: 'pointer' }); a.addEventListener('click', () => { const m = this.sayfadakiler(kod)[i]; if (m) this.ac(m); }); }
      }
      const kutu = p.alan(`group_remove_mail0${i}`)?.querySelector<HTMLElement>(':scope > [data-id="btn_check"]'); // satırların kutuları aynı kimlikte: tek tek bağlanır
      if (kutu) {
        const im = document.createElement('div'); im.className = 'ke-isaret'; im.textContent = '✔';
        Object.assign(im.style, { position: 'absolute', inset: '0', display: 'none', textAlign: 'center', font: 'bold 15px Verdana, sans-serif', color: '#7dfc32', textShadow: '0 1px 2px #000', pointerEvents: 'none' });
        kutu.appendChild(im); kutu.style.pointerEvents = 'auto';
        kutu.addEventListener('click', () => { const m = this.sayfadakiler('eski')[i]; if (!m) return; if (!this.isaretli.delete(m.no)) this.isaretli.add(m.no); this.ciz(); });
      }
    }
    this.yazmaKur(p);
    this.ciz();
  }

  private yazmaKur(p: UiPencere): void {
    for (const [id, el, sinir] of [['edit_receivername', this.alici, ALICI_SINIRI], ['edit_subject', this.konu, KONU_SINIRI], ['edit_text', this.metin, METIN_SINIRI]] as const) {
      const alan = p.alan(id); if (!alan) continue;
      alan.replaceChildren(); alan.style.pointerEvents = 'auto'; alan.appendChild(el);
      el.maxLength = sinir; el.spellcheck = false; el.autocomplete = 'off';
      Object.assign(el.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', boxSizing: 'border-box', padding: '2px 5px', background: 'transparent', border: '0', outline: '0', resize: 'none', color: '#fff', font: '12px Verdana, Arial, sans-serif', userSelect: 'text' });
      // yazarken oyun tuşları çalışmasın (textarea main.ts'in girdi süzgecine girmez); Esc yazma alanından çıkar
      el.addEventListener('keydown', (e) => { e.stopPropagation(); if ((e as KeyboardEvent).key === 'Escape') el.blur(); });
      el.addEventListener('keyup', (e) => e.stopPropagation());
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
    }
    p.gizle('scroll');
    p.metin('str_mailmoney', `Postage: ${POSTA_UCRETI}coins`); p.metin('str_count', '');
    const ek = p.alan('group_mailsend')?.querySelector<HTMLElement>(':scope > [data-id="area_item"]');
    if (ek) { Object.assign(ek.style, { pointerEvents: 'auto', cursor: 'pointer' }); ek.addEventListener('click', () => this.b.mesaj('You cannot send this item. ')); } // eşya eklemek sunucuda kalıcı olarak kapalı (Texts_us 12421)
  }

  private yolla(): void {
    const i = this.b.istek(); if (!i) { this.b.yok(); return; }
    if (this.bekleyenGonderim) return; // cevap beklenirken ikinci kez gönderilmez (ücret iki kez alınmasın)
    const alici = this.alici.value.trim(), konu = this.konu.value.trim(), metin = this.metin.value.trim();
    if (!alici) { this.b.mesaj('There is no receive target.'); return; }
    if (alici.toLowerCase() === this.b.benimAd().toLowerCase()) { this.b.mesaj(gonderimIletisi(-6)); return; }
    if (!konu || !metin) { this.b.mesaj('Konu ve mektup metni boş bırakılamaz.'); return; }
    this.bekleyenGonderim = window.setTimeout(() => { this.bekleyenGonderim = 0; this.b.mesaj(gonderimIletisi(0)); }, 8000);
    i.yolla(alici, konu, metin);
  }

  private sayfadakiler(kod: 'yeni' | 'eski'): Mektup[] { return this.listeler[kod].slice(this.sayfa * SATIR, this.sayfa * SATIR + SATIR); }

  private sil(nolar: number[]): void {
    const i = this.b.istek(); if (!i) { this.b.yok(); return; }
    this.b.onayla(nolar.length > 1 ? `${nolar.length} mektup silinsin mi?` : 'Mektup silinsin mi?', () => i.sil(nolar));
  }

  private esyaCiz(alan: HTMLElement | null | undefined, sayi: HTMLElement | null | undefined, m: Mektup): void {
    const e = m.esya?.no ? this.b.esya(m.esya.no) : null;
    if (alan) Object.assign(alan.style, { backgroundImage: e?.simge ? `url("${e.simge}")` : '', backgroundSize: '64px 64px', backgroundRepeat: 'no-repeat', backgroundPosition: '0 0' });
    if (alan) alan.title = [e?.ad ?? '', m.esya?.altin ? `${m.esya.altin} coins` : ''].filter(Boolean).join(' + ');
    sayi?.classList.add('ui-adet');
    const s = sayi?.querySelector('span'); if (s) s.textContent = m.esya && m.esya.adet > 1 ? String(m.esya.adet) : '';
  }

  ciz(): void {
    const p = this.p; if (!p) return;
    p.goster('group_receive_item', this.sekme === 'yeni'); p.goster('group_remove_item', this.sekme === 'eski'); p.goster('group_mailsend', this.sekme === 'yaz');
    if (this.sekme === 'yaz') return;
    const kod = this.sekme, liste = this.listeler[kod], sayfaSayisi = Math.max(1, Math.ceil(liste.length / SATIR));
    this.sayfa = Math.max(0, Math.min(this.sayfa, sayfaSayisi - 1));
    p.metin(kod === 'yeni' ? 'str_page' : 'str_remove_page', `${this.sayfa + 1}/${sayfaSayisi}`);
    p.metin('str_mailcount', `Letter ${this.listeler.yeni.length}/${this.b.azami()}`);
    const sayfadakiler = this.sayfadakiler(kod);
    for (let i = 0; i < SATIR; i++) {
      const g = p.alan(kod === 'yeni' ? `group_mail0${i}` : `group_remove_mail0${i}`); if (!g) continue;
      const m = sayfadakiler[i];
      g.style.display = m ? '' : 'none';
      if (!m) continue;
      const bul = (id: string) => g.querySelector<HTMLElement>(`:scope > [data-id="${id}"]`);
      const yaz = (id: string, deger: string) => { const s = bul(id)?.querySelector('span'); if (s) s.textContent = deger; };
      const on = kod === 'yeni' ? '' : 'remove_';
      yaz(`str_${on}subject`, m.konu);
      yaz(kod === 'yeni' ? 'str_sendretext' : 'str_remove_sender', `Sender: ${m.gonderen}`);
      yaz(`str_${on}date`, `${kod === 'yeni' ? 'Received' : 'Pick-up'} Date : ${mektupTarihi(m.tarih)}`);
      yaz('str_eliminateday', `${m.kalanGun} Day`);
      this.esyaCiz(bul(`area_${on}item`), bul('str_count'), m);
      const im = bul('btn_check')?.querySelector<HTMLElement>('.ke-isaret'); if (im) im.style.display = this.isaretli.has(m.no) ? '' : 'none';
    }
  }

  // ---------------------------------------------------------------- okuma penceresi
  private ac(m: Mektup): void {
    const i = this.b.istek(); if (!i) { this.b.yok(); return; }
    this.okunan = { m, metin: null };
    this.b.okumaAc(); this.okumaCiz();
    i.oku(m.no);
  }

  okumaBagla(p: UiPencere): void {
    this.okuma = p;
    p.tikla.set('btn_remail', () => {
      const m = this.okunan?.m; if (!m) return;
      this.b.okumaKapat(); this.b.anaAc(); this.sec('yaz');
      this.alici.value = m.gonderen; this.konu.value = `Re: ${m.konu}`.slice(0, KONU_SINIRI); this.metin.value = '';
    });
    p.tikla.set('btn_receive_item', () => { const m = this.okunan?.m; if (m?.esya) this.b.istek()?.esyaAl(m.no); });
    p.tikla.set('btn_remove', () => { if (this.okunan) this.sil([this.okunan.m.no]); });
    const t = p.alan('str_mailtext'); if (t) Object.assign(t.style, { display: 'block', overflow: 'auto', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', pointerEvents: 'auto' });
    p.gizle('scroll');
    this.okumaCiz();
  }

  private okumaCiz(): void {
    const p = this.okuma, o = this.okunan; if (!p || !o) return;
    p.metin('str_sendername', o.m.gonderen); p.metin('str_mailsubject', o.m.konu); p.metin('str_mailtext', o.metin ?? '…');
    this.esyaCiz(p.alan('area_mailitem'), p.alan('str_itemcount'), o.m);
    // "Accept" ile "Delete" dosyada aynı yerde: ekli mektupta önce eşya alınır
    p.goster('btn_receive_item', !!o.m.esya); p.goster('btn_remove', !o.m.esya);
  }
}
