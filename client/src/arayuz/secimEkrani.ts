// Karakter seçim ekranı (ID/şifre + sunucu seçiminden sonra): tam ekran 3B taht odası (GirisSahnesi) + oyunun ORİJİNAL karakter seçme arayüzü
// (re_ka_characterselect / re_el_characterselect: üstte Delete, sağda Character ID / Level / Class, altta Back, Exit ve ◀ ▶).
// Orijinal GameProcCharacterSelect: karakter Enter ya da ekranın ortasındaki dikdörtgene (genişliğin %36-64'ü, yüksekliğin %44-86'sı) tıklanınca seçilir; ←/→ karakter değiştirir, Esc çıkar.
// 3B sahne 16:9'luk 1280×720; arayüz (1024×768 tasarım) yüksekliğe sığacak biçimde ortalanır.
import { GirisSahnesi, type TahtaKarakteri } from './girisSahnesi';
import { UiPencere } from './orijinal';

const W = 1280, H = 720;
const NICK_RENGI = '#efe3c2'; // krem pastel
export type SecimDugmesi = 'start' | 'create' | 'back' | 'exit' | 'left' | 'right' | 'delete';

export class SecimEkrani {
  readonly el = document.createElement('div');
  private sahne = document.createElement('div');
  private uiKatman = document.createElement('div');
  private ui: UiPencere | null = null;
  private bos = true;
  private uiUlus: 'ka' | 'el' | null = null;
  private durumYazisi = document.createElement('div');
  private gs: GirisSahnesi | null = null;
  private ulus: 'ka' | 'el' = 'ka';
  private yenidenBoyutla = () => this.yerlestir();
  readonly tikla: Record<SecimDugmesi, () => void> = { start: () => undefined, create: () => undefined, back: () => undefined, exit: () => undefined, left: () => undefined, right: () => undefined, delete: () => this.durum('Deleting characters is not available yet.') };

  constructor(ust: HTMLElement) {
    Object.assign(this.el.style, { position: 'absolute', inset: '0', background: '#000', overflow: 'hidden', display: 'none' });
    Object.assign(this.sahne.style, { position: 'absolute', left: '0', top: '0', width: `${W}px`, height: `${H}px`, transformOrigin: '0 0', overflow: 'hidden', background: 'transparent', zIndex: '3' }); // 3B tuval pencerenin tamamını kaplar (siyah şerit yok); bu kutu yalnız 16:9'luk arayüz katmanıdır
    // vinyet: kenarlar karanlık, merkez loş
    const vinyet = document.createElement('div');
    Object.assign(vinyet.style, { position: 'absolute', inset: '0', pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 52%, rgba(0,0,0,0) 38%, rgba(0,0,0,.55) 72%, rgba(0,0,0,.92) 100%), linear-gradient(rgba(0,0,0,.45), rgba(0,0,0,0) 20%, rgba(0,0,0,0) 70%, rgba(0,0,0,.85))', zIndex: '2' });
    // orijinal arayüz katmanı (re_*_characterselect) ve orta tıklama alanı
    Object.assign(this.uiKatman.style, { position: 'absolute', left: `${(W - 1024 * (H / 768)) / 2}px`, top: '0', width: '1024px', height: '768px', transformOrigin: '0 0', transform: `scale(${H / 768})`, zIndex: '4', pointerEvents: 'none' });
    Object.assign(this.durumYazisi.style, { position: 'absolute', left: '0', top: '640px', width: '100%', textAlign: 'center', color: '#ffe46b', font: 'bold 13px Verdana, Arial, sans-serif', textShadow: '0 1px 3px #000, 0 0 6px #000', zIndex: '3', pointerEvents: 'none' });
    // üstte ortada tam ekran düğmesi + sağ üstte tam ekran simgesi (Fullscreen API)
    const tam = document.createElement('div'); tam.textContent = '⛶ Tam ekran için tıkla';
    Object.assign(tam.style, { position: 'absolute', left: '540px', top: '6px', width: '200px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #8f6128', borderRadius: '8px', background: 'rgba(10,8,6,.8)', color: '#ffe9a8', font: '600 11px Verdana, Arial, sans-serif', cursor: 'pointer', zIndex: '3' });
    tam.addEventListener('click', () => this.tamEkranDegistir());
    // fare: tahtın/karakterin üstüne gelince karakter kameraya bakar; tıklama `tahtTikla` ile bildirilir (arayüz düğmelerinin üstündeyken sayılmaz; arayüz katmanı tuvalin üstünü kapladığı için olaylar buradan dinlenir)
    const sahneFare = (e: MouseEvent) => { const gs = this.gs; if (!gs) return null; const r = gs.tuval.getBoundingClientRect(); const dugme = (e.target as HTMLElement | null)?.closest?.('[data-id^=btn_]'); return dugme ? null : { gs, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }; };
    this.el.addEventListener('pointermove', (e) => { const f = sahneFare(e); if (!f) { this.gs?.fareAyrildi(); this.el.style.cursor = ''; return; } this.el.style.cursor = f.gs.fareHareket(f.x, f.y) >= 0 ? 'pointer' : ''; });
    this.el.addEventListener('pointerleave', () => this.gs?.fareAyrildi());
    this.el.addEventListener('click', (e) => { const f = sahneFare(e); if (!f) return; const i = f.gs.tahtBul(f.x, f.y); if (i >= 0) this.tahtTikla(i); });
    this.el.append(vinyet); this.sahne.append(this.uiKatman, this.durumYazisi); void tam; // "Tam ekran için tıkla" etiketi kaldırıldı: orijinal Delete düğmesinin üstüne biniyordu; sağ üstteki simge kalır
    const simge = document.createElement('div'); simge.textContent = '⛶'; simge.title = 'Fullscreen';
    Object.assign(simge.style, { position: 'absolute', right: '8px', top: '8px', width: '24px', height: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid #555', borderRadius: '4px', background: 'rgba(0,0,0,.6)', color: '#ddd', font: '16px Arial', cursor: 'pointer', zIndex: '4' });
    simge.addEventListener('click', () => this.tamEkranDegistir());
    this.el.append(this.sahne, simge); ust.appendChild(this.el);
    this.tus = (e: KeyboardEvent) => {
      if (this.el.style.display === 'none' || e.target instanceof HTMLInputElement) return;
      const k = e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : e.key === 'Escape' ? 'exit' : null;
      if (k) { e.preventDefault(); this.tikla[k](); }
    };
  }
  private tus: (e: KeyboardEvent) => void;

  /** Orijinal arayüz dosyasını yükler (ulusa göre kırmızı/mavi) ve düğmelerini bağlar. */
  private async arayuzuKur(ulus: 'ka' | 'el'): Promise<void> {
    const p = await UiPencere.yukle(ulus === 'ka' ? 're_ka_characterselect' : 're_el_characterselect');
    if (this.uiUlus !== ulus) return; // bu arada başka ulus açıldı
    this.ui?.el.remove(); this.ui = p; p.el.style.left = '0'; p.el.style.top = '0';
    p.gizle('logo'); p.gizle('Group_Bottom_Img'); p.gizle('btn_create');
    // Myko dosyasında "Delete" düğmesinin kimliği btn_start'tır (görünmez gerçek btn_start 0 boyutludur)
    for (const id of ['btn_start', 'btn_back', 'btn_exit', 'btn_left', 'btn_right']) for (const e of p.bul(id)) e.style.pointerEvents = 'auto';
    p.tikla.set('btn_start', () => this.tikla.delete());
    p.tikla.set('btn_back', () => this.tikla.back());
    p.tikla.set('btn_exit', () => this.tikla.exit());
    p.tikla.set('btn_left', () => this.tikla.left());
    p.tikla.set('btn_right', () => this.tikla.right());
    // Orijinalde Create yoktur; boş tahtta görünür: Delete düğmesinin kopyası, aynı hizada solunda (boş tahta tıklamak/Enter de aynı işi yapar)
    this.yeniDugme = null;
    const sil = p.bul('btn_start').find((e) => e.offsetWidth > 50) ?? p.bul('btn_start')[1];
    if (sil) {
      const y = sil.cloneNode(true) as HTMLElement; y.dataset.id = 'btn_yeni'; y.style.left = `${(parseFloat(sil.style.left) || 0) - 200}px`; y.style.pointerEvents = 'auto';
      for (const t of y.querySelectorAll('*')) if (t.childNodes.length === 1 && t.firstChild?.nodeType === 3 && /Delete/.test(t.textContent ?? '')) t.textContent = 'Create';
      y.addEventListener('click', () => this.tikla.create()); sil.parentElement?.appendChild(y); this.yeniDugme = y;
      // Kullanıcı isteği (orijinal yerleşimden sapma): Create ve Delete sağda, Character ID/Level/Class bloğunun (x 666-847, y 362-447) üstünde alt alta
      for (const [e, ust] of [[y, 262], [sil, 302]] as const) Object.assign(e.style, { left: '664px', top: `${ust}px` });
    }
    this.uiKatman.replaceChildren(p.el); this.bilgiYaz();
  }
  private yeniDugme: HTMLElement | null = null;
  private bilgiMetni = { ad: '', seviye: '' as number | string, sinif: '' };
  private bilgiYaz(): void {
    const p = this.ui, b = this.bilgiMetni; if (!p) return;
    p.metin('str_id', b.ad || 'Empty slot'); p.metin('str_lev', b.ad ? b.seviye : ''); p.metin('str_job', b.ad ? b.sinif : '');
    for (const e of p.bul('str_id')) { e.style.color = NICK_RENGI; e.querySelectorAll<HTMLElement>('*').forEach((c) => { c.style.color = NICK_RENGI; }); } // karakter adı: gözü yormayan krem pastel
    if (this.yeniDugme) this.yeniDugme.style.display = b.ad ? 'none' : ''; // Create yalnız boş tahtta
  }

  private tamEkranDegistir(): void {
    try { if (document.fullscreenElement) void document.exitFullscreen(); else void document.documentElement.requestFullscreen(); } catch { /* tarayıcı izin vermedi */ }
  }

  private yerlestir(): void {
    // Arayüz katmanı pencerenin tamamı; orijinal 1024×768 tasarım, pencereye sığacak biçimde (en küçük oran) ölçeklenip ortalanır
    this.sahne.style.width = `${innerWidth}px`; this.sahne.style.height = `${innerHeight}px`; this.sahne.style.scale = '1'; this.sahne.style.left = '0'; this.sahne.style.top = '0';
    const u = Math.min(innerWidth / 1024, innerHeight / 768);
    Object.assign(this.uiKatman.style, { transform: `scale(${u})`, left: `${(innerWidth - 1024 * u) / 2}px`, top: `${(innerHeight - 768 * u) / 2}px` });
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
  gizle(): void { this.el.style.display = 'none'; this.gs?.durdur(); removeEventListener('resize', this.yenidenBoyutla); removeEventListener('keydown', this.tus, true); }
  kapat(): void { this.gizle(); this.gs?.kapat(); this.gs = null; this.el.remove(); }

  bilgi(ad: string, seviye: number | string, sinif: string): void {
    this.bos = !ad; this.bilgiMetni = { ad, seviye, sinif }; this.bilgiYaz();
  }
  durum(m: string): void { this.durumYazisi.textContent = m; }
  oklariGoster(_g: boolean): void { /* orijinalde oklar her zaman görünür */ }
  /** Tahtlardaki karakterler: [orta, sol, sağ] için ırk + giysi görünüm kaynakları (boş tahtta null). Yalnız seçili tahttaki görünür. */
  tahtlar(karakterler: (TahtaKarakteri | null)[]): void { this.gs?.tahtlariAyarla(karakterler); }
  /** Kamerayı tahta çevirir (0 orta, 1 sol, 2 sağ). */
  tahtaGit(i: number): void { this.gs?.tahtaGit(i); }
  /** Seçili karakter tahttan kalkar; bitince çözülür (oyuna girilir). */
  kalkVeGir(): Promise<void> { return this.gs?.kalkVeGir() ?? Promise.resolve(); }
  /** Sahnede bir tahta tıklandı (girisEkrani bağlar). */
  tahtTikla: (slot: number) => void = () => undefined;
}
