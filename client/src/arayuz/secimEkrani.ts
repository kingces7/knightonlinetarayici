// Karakter seçim ekranı (ID/şifre + sunucu seçiminden sonra): tam ekran 3B taht odası (GirisSahnesi) + ORİJİNAL USKO 1298 arayüzü
// (usko_ka/el_characterselect_us). Yerleşim ve davranış orijinal UICharacterSelect.cpp + GameProcCharacterSelect.cpp (kullanıcı kararı: tamamen orijinal):
// Delete üstte, ◀ Exit ▶ altta, Back gizli, Create yok (boş tahtta ortaya tıklama ya da Enter oluşturur); bilgi yazısı yalnız fare ortadaki karakterin üstündeyken.
import { GirisSahnesi, type TahtaKarakteri } from './girisSahnesi';
import { UiPencere } from './orijinal';
import { onayKutusu, tamamKutusu } from './davetPenceresi';

const W = 1280, H = 720;
/** Orijinal DoProcPreselect kutusu: ekran genişliğinin %36-64'ü, yüksekliğinin %44-86'sı (seçili tahttaki karakter). */
const ortada = (x: number, y: number) => x > 0.36 && x < 0.64 && y > 0.44 && y < 0.86;
export type SecimDugmesi = 'start' | 'create' | 'back' | 'exit' | 'left' | 'right' | 'delete';

export class SecimEkrani {
  readonly el = document.createElement('div');
  private sahne = document.createElement('div');
  private uiKatman = document.createElement('div');
  private ui: UiPencere | null = null;
  private uiUlus: 'ka' | 'el' | null = null;
  private durumYazisi = document.createElement('div');
  private gs: GirisSahnesi | null = null;
  private ulus: 'ka' | 'el' = 'ka';
  private yenidenBoyutla = () => this.yerlestir();
  readonly tikla: Record<SecimDugmesi, () => void> = { start: () => undefined, create: () => undefined, back: () => undefined, exit: () => undefined, left: () => undefined, right: () => undefined, delete: () => this.silmeUyarisi() };

  constructor(ust: HTMLElement) {
    Object.assign(this.el.style, { position: 'absolute', inset: '0', background: '#000', overflow: 'hidden', display: 'none' });
    Object.assign(this.sahne.style, { position: 'absolute', left: '0', top: '0', width: `${W}px`, height: `${H}px`, transformOrigin: '0 0', overflow: 'hidden', background: 'transparent', zIndex: '3' }); // 3B tuval pencerenin tamamını kaplar (siyah şerit yok); bu kutu yalnız 16:9'luk arayüz katmanıdır
    // orijinal arayüz katmanı (re_*_characterselect) ve orta tıklama alanı
    Object.assign(this.uiKatman.style, { position: 'absolute', left: `${(W - 1024 * (H / 768)) / 2}px`, top: '0', width: '1024px', height: '768px', transformOrigin: '0 0', transform: `scale(${H / 768})`, zIndex: '4', pointerEvents: 'none' });
    Object.assign(this.durumYazisi.style, { position: 'absolute', left: '0', top: '640px', width: '100%', textAlign: 'center', color: '#ffe46b', font: 'bold 13px Verdana, Arial, sans-serif', textShadow: '0 1px 3px #000, 0 0 6px #000', zIndex: '3', pointerEvents: 'none' });
    // üstte ortada tam ekran düğmesi + sağ üstte tam ekran simgesi (Fullscreen API)
    const tam = document.createElement('div'); tam.textContent = '⛶ Tam ekran için tıkla';
    Object.assign(tam.style, { position: 'absolute', left: '540px', top: '6px', width: '200px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #8f6128', borderRadius: '8px', background: 'rgba(10,8,6,.8)', color: '#ffe9a8', font: '600 11px Verdana, Arial, sans-serif', cursor: 'pointer', zIndex: '3' });
    tam.addEventListener('click', () => this.tamEkranDegistir());
    // fare: tahtın/karakterin üstüne gelince karakter hazırlanır (orijinal PRE_SELECT); kalkış sürerken herhangi bir tık atlar. Tıklama `tahtTikla` ile bildirilir (arayüz düğmelerinin üstündeyken sayılmaz; arayüz katmanı tuvalin üstünü kapladığı için olaylar buradan dinlenir)
    const sahneFare = (e: MouseEvent) => { const gs = this.gs; if (!gs) return null; const r = gs.tuval.getBoundingClientRect(); const dugme = (e.target as HTMLElement | null)?.closest?.('[data-id^=btn_]'); return dugme ? null : { gs, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
    this.el.addEventListener('pointermove', (e) => { const f = sahneFare(e); this.bilgiGoster(!!f && !this.kutu && ortada(f.x, f.y)); if (!f) { this.gs?.fareAyrildi(); this.el.style.cursor = ''; return; } this.el.style.cursor = f.gs.fareHareket(f.x, f.y) >= 0 ? 'pointer' : ''; });
    this.el.addEventListener('pointerleave', () => { this.bilgiGoster(false); this.gs?.fareAyrildi(); });
    this.el.addEventListener('click', (e) => { const f = sahneFare(e); if (!f || this.kutu) return; if (f.gs.kalkiyor) { this.tahtTikla(-1); return; } const i = ortada(f.x, f.y) ? this.secili : f.gs.tahtBul(f.x, f.y); if (i >= 0) this.tahtTikla(i); }); // orijinal: ortadaki kutuya tıklamak seçili tahtı seçer/oluşturur
    this.sahne.append(this.uiKatman, this.durumYazisi); void tam; // "Tam ekran için tıkla" etiketi kaldırıldı: orijinal Delete düğmesinin üstüne biniyordu; sağ üstteki simge kalır
    const simge = document.createElement('div'); simge.textContent = '⛶'; simge.title = 'Tam ekran';
    Object.assign(simge.style, { position: 'absolute', right: '8px', top: '8px', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #555', borderRadius: '4px', background: 'rgba(0,0,0,.6)', color: '#ddd', font: '16px Arial', cursor: 'pointer', zIndex: '4' });
    simge.addEventListener('click', () => this.tamEkranDegistir());
    this.el.append(this.sahne, simge); ust.appendChild(this.el);
    this.tus = (e: KeyboardEvent) => {
      if (this.el.style.display === 'none' || this.kutu || e.target instanceof HTMLInputElement) return;
      const k = e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : e.key === 'Escape' ? 'exit' : null;
      if (k) { e.preventDefault(); if (k === 'exit') this.cikisSor(); else this.tikla[k](); }
    };
    addEventListener('keydown', this.kutuTusu, true); // girisEkrani'nin Enter dinleyicisinden ÖNCE kaydolur: kutu açıkken Enter oyuna sokmasın
  }
  /** Açık mesaj kutusu (orijinal MessageBox kipseldir). */
  private kutu: { kapat: () => void; enterKapatir: boolean } | null = null;
  private kutuTusu = (e: KeyboardEvent) => {
    const k = this.kutu; if (!k || (e.key !== 'Enter' && !(e.key === 'Escape' && k.enterKapatir))) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (k.enterKapatir) k.kapat(); // onay sorusu Enter ile cevaplanmaz; Esc'i kutunun kendisi alır
  };
  private kutuKapat(): void { this.kutu?.kapat(); this.kutu = null; }
  /** Kutu eşzamansız yüklenir; yüklenirken vazgeçildiyse hemen kaldırılır. */
  private kutuAc(enterKapatir: boolean, ac: (bitti: () => void) => Promise<() => void>): void {
    if (this.kutu) return;
    let kaldir: (() => void) | null = null;
    const k = { enterKapatir, kapat: () => { if (this.kutu === k) this.kutu = null; kaldir?.(); } };
    this.kutu = k;
    void ac(() => k.kapat()).then((f) => { kaldir = f; if (this.kutu !== k) f(); }).catch(() => { this.kutu = null; });
  }
  /** Orijinal IDS_CONFIRM_EXIT_GAME (Texts_us 1502). Tarayıcıda "oyundan çıkış" = giriş ekranına dönüş. */
  private cikisSor(): void { this.kutuAc(false, (bitti) => onayKutusu(this.el, 'Are you sure you want to exit?', 'Yes', 'No', (evet) => { bitti(); if (evet) this.tikla.exit(); })); }
  /** Karakter silme henüz yok: orijinal ileti (Texts_us 1501). */
  private silmeUyarisi(): void { this.kutuAc(true, (bitti) => tamamKutusu(this.el, '', 'Character deletion has been disabled currently', bitti)); }
  private tus: (e: KeyboardEvent) => void;

  /** Orijinal arayüz dosyasını yükler (ulusa göre) ve düğmelerini bağlar. */
  private async arayuzuKur(ulus: 'ka' | 'el'): Promise<void> {
    const p = await UiPencere.yukle(`usko_${ulus}_characterselect_us`);
    if (this.uiUlus !== ulus) return; // bu arada başka ulus açıldı
    this.ui?.el.remove(); this.ui = p; Object.assign(p.el.style, { left: '0', top: '0', width: '100%', height: '100%' });
    p.gizle('bt_back'); // orijinal: SetVisible(false)
    for (const ad of ['delete', 'exit', 'left', 'right']) for (const e of p.bul(`bt_${ad}`)) e.dataset.id = `btn_${ad}`; // sayfadaki düğme adları (sahne tıklaması ve test betikleri btn_* arar); tikla/bul orijinal kimliği kullanır
    p.tikla.set('bt_delete', () => this.tikla.delete());
    p.tikla.set('bt_exit', () => this.cikisSor());
    p.tikla.set('bt_left', () => this.tikla.left());
    p.tikla.set('bt_right', () => this.tikla.right());
    this.yerler = ['bt_delete', 'bt_left', 'bt_right', 'bt_exit', 'text00'].flatMap((id) => p.bul(id).map((el) => ({ id, el, x: parseFloat(el.style.left), y: parseFloat(el.style.top), w: parseFloat(el.style.width), h: parseFloat(el.style.height) })));
    // CN3UIString: ortalama yalnız tek satırda geçerlidir; çok satırlı yazı sola ve üste yaslanır. Boyut: Arial 10 punto (96 dpi'da 13,3 px)
    for (const e of p.bul('text00')) Object.assign(e.style, { whiteSpace: 'pre', overflow: 'visible', justifyContent: 'flex-start', alignItems: 'flex-start', textAlign: 'left', fontSize: '13.33px', lineHeight: '16px', visibility: 'hidden' });
    this.uiKatman.replaceChildren(p.el); this.bilgiYaz(); this.yerlestir();
  }
  private yerler: { id: string; el: HTMLElement; x: number; y: number; w: number; h: number }[] = [];
  private bilgiMetni = { ad: '', seviye: '' as number | string, sinif: '' };
  /** Orijinal DisplayChrInfo: Texts_us 1201 (dolu taht) / 1202 (boş taht ipucu). */
  private bilgiYaz(): void {
    const b = this.bilgiMetni;
    this.ui?.metin('text00', b.ad ? `Level : ${b.seviye}\nSpecialty : ${b.sinif}\nID : ${b.ad}` : 'Left click and\nyou can create a\nnew character.');
  }
  private bilgiGoster(g: boolean): void { for (const e of this.ui?.bul('text00') ?? []) e.style.visibility = g ? '' : 'hidden'; }

  private tamEkranDegistir(): void {
    try { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen(); } catch { /* tarayıcı izin vermedi */ }
  }

  private yerlestir(): void {
    // Arayüz katmanı pencerenin tamamı; orijinal 1024×768 tasarım, pencereye sığacak biçimde (en küçük oran) ölçeklenip ortalanır
    this.sahne.style.width = `${innerWidth}px`; this.sahne.style.height = `${innerHeight}px`; this.sahne.style.scale = '1'; this.sahne.style.left = '0'; this.sahne.style.top = '0';
    const w = innerWidth, h = innerHeight, u = Math.min(w / 1024, h / 768);
    Object.assign(this.uiKatman.style, { left: '0', top: '0', width: `${w}px`, height: `${h}px`, transform: 'none' });
    // Orijinal CUICharacterSelect::Load: yatayda ekran genişliğine oranlanır; ◀ Exit ▶ alttan 10, Delete üstten 20 piksel
    for (const y of this.yerler) {
      const sol = y.id === 'text00' ? (y.x / 1024) * w : ((y.x + y.w / 2) / 1024) * w - (y.w * u) / 2;
      const ust = y.id === 'text00' ? (y.y / 768) * h : y.id === 'bt_delete' ? 20 * u : h - (10 + y.h) * u;
      Object.assign(y.el.style, { left: `${sol}px`, top: `${ust}px`, scale: String(u), transformOrigin: '0 0' });
    }
    this.gs?.boyutla(innerWidth, innerHeight); // tuval pencerenin tamamı (oran farklıysa kırpma/şerit yok; görüş açısı girisSahnesi'nde oranla ayarlanır)
  }

  /** Ekranı gösterir; `ulus` taht odasını seçer (ka = Karus, el = El Morad). */
  goster(ulus: 'ka' | 'el'): void {
    this.el.style.display = ''; addEventListener('resize', this.yenidenBoyutla); addEventListener('keydown', this.tus, true);
    if (this.uiUlus !== ulus || !this.ui) { this.uiUlus = ulus; void this.arayuzuKur(ulus); }
    if (!this.gs || this.ulus !== ulus) {
      this.gs?.kapat(); this.ulus = ulus; this.gsHazir = false;
      const gs = this.gs = new GirisSahnesi(ulus);
      Object.assign(gs.tuval.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', zIndex: '1' });
      this.el.insertBefore(gs.tuval, this.el.firstChild);
      void gs.yukle().then(() => { if (this.gs !== gs) return; this.gsHazir = true; gs.boyutla(innerWidth, innerHeight); if (this.el.style.display !== 'none') gs.baslat(); }); // yüklenirken gizlendiyse çizim başlamaz
    } else if (this.gsHazir) this.gs.baslat();
    this.yerlestir();
  }
  private gsHazir = false;
  gizle(): void { this.kutuKapat(); this.bilgiGoster(false); this.el.style.display = 'none'; this.gs?.durdur(); removeEventListener('resize', this.yenidenBoyutla); removeEventListener('keydown', this.tus, true); }
  kapat(): void { this.gizle(); removeEventListener('keydown', this.kutuTusu, true); this.gs?.kapat(); this.gs = null; this.el.remove(); }

  bilgi(ad: string, seviye: number | string, sinif: string): void {
    this.bilgiMetni = { ad, seviye, sinif }; this.bilgiYaz();
  }
  durum(m: string): void { this.durumYazisi.textContent = m; }
  oklariGoster(_g: boolean): void { /* orijinalde oklar her zaman görünür */ }
  /** Tahtlardaki karakterler: [orta, sol, sağ] için ırk + giysi görünüm kaynakları (boş tahtta null). Yalnız seçili tahttaki görünür. */
  tahtlar(karakterler: (TahtaKarakteri | null)[]): void { this.gs?.tahtlariAyarla(karakterler); }
  /** Kamerayı tahta çevirir (0 orta, 1 sol, 2 sağ). */
  tahtaGit(i: number): void { this.secili = i; this.gs?.tahtaGit(i); }
  private secili = 0;
  /** Seçili karakter tahttan kalkar; bitince çözülür (oyuna girilir). */
  kalkVeGir(): Promise<void> { return this.gs?.kalkVeGir() ?? Promise.resolve(); }
  /** Süren kalkışı atlar. */
  atla(): void { this.gs?.atla(); }
  /** Sahnede bir tahta tıklandı (girisEkrani bağlar). */
  tahtTikla: (slot: number) => void = () => undefined;
}
