// Giriş ve karakter seçim ekranı (Aşama 4): oyunun kendi pencereleri (`co_login_us`: alttaki orijinal giriş çubuğu, `re_characterselect`) tam ekran bir katmanda gösterilir.
// Akış: hesap/şifre → sunucuya bağlan → karakter seç → oyuna gir. Gerçek bağlantı `baglan` ile dışarıdan verilir (bu dosya yalnızca arayüzdür).
import { UiPencere } from './orijinal';
import { KarakterOlustur } from './karakterOlustur';
import { YuklemeEkrani, ulusKaydet } from './yuklemeEkrani';
import type { OlusturmaAraclari } from '../ag/sunucu';
import { kurallar, IRK_MODELLERI, esyaKaynagi, tumEsyalariYukle } from '../oyun/veri';
import { SecimEkrani } from './secimEkrani';
import { tamamKutusu } from './davetPenceresi';
import { girisHatasi } from './girisHatalari';
import { sinifGrubu } from './girisSahnesi';
import { girisMuzigiBaslat, girisMuzigiDurdur } from '../oyun/girisMuzigi';
import { GirisCanavari } from './girisCanavari';
import { IRK_MESLEKLERI, YENI_KARAKTER_MESAJLARI, sinifKodu } from '../../../kopru/protokol/olustur.ts';

/** `/swap <karakter>` komutunun sessionStorage'a bıraktığı hedef: yeniden girişte bu karakter seçilir. */
export const SWAP_ANAHTARI = 'ke_swap_karakter';
/** Oyundan çıkış (Exit): yeniden açılan giriş ekranı bir kez kayıtlı şifreyle kendiliğinden giriş YAPMAZ (alanlar dolu gelir). */
export const CIKIS_ANAHTARI = 'ke_cikis';
/** Yönetici karakterin adı: hesapta yoksa `/swap admin` onu hesabın ulusunda oluşturur; GM yetkilerini veritabanı (USERDATA tetikleyicisi) verir. */
export const YONETICI_ADI = 'admin';

/** Karakter seçim ekranında gösterilecek özet (sunucu karakter listesinden). */
export interface SecimKarakteri { ad: string; seviye: number; sinif: number; }

/** Giriş iptal edildi (geri düğmesi): hata olarak gösterilmez. */
export class GirisIptal extends Error {}

export interface GirisBaglami {
  kok: HTMLElement;
  /** Sunucuya bağlanır. Karakter listesi gelince `sec` çağrılır; seçilen karakterin adı döndürülür. Hata fırlatırsa iletisi ekranda gösterilir. */
  baglan: (hesap: string, sifre: string, sec: (karakterler: SecimKarakteri[], araclar: OlusturmaAraclari) => Promise<string>) => Promise<void>;
}

/** Sınıf numarası → görünen ad (GameDef.h e_Class: 1xx Karus, 2xx El Morad). */
const SINIF_ADI: Record<number, string> = {
  101: 'Warrior', 102: 'Rogue', 103: 'Magician', 104: 'Priest', 105: 'Berserker', 106: 'Guardian', 107: 'Hunter', 108: 'Penetrator', 109: 'Sorcerer', 110: 'Necromancer', 111: 'Shaman', 112: 'Darkpriest',
  201: 'Warrior', 202: 'Rogue', 203: 'Mage', 204: 'Priest', 205: 'Blade', 206: 'Protector', 207: 'Ranger', 208: 'Assassin', 209: 'Mage', 210: 'Enchanter', 211: 'Cleric', 212: 'Druid',
};
export const sinifAdi = (no: number): string => SINIF_ADI[no] ?? `Class ${no}`;

const SAHNE_GENISLIK = 1024, SAHNE_YUKSEKLIK = 768;
const KAYIT_HESAP = 'ke_giris_hesap';
/** Kayıtlı şifre (yalnızca bu tarayıcının localStorage'ı; "Remember" açıkken): alanları doldurmak için. Silmek için adrese ?unut=1 eklenir. */
const KAYIT_SIFRE = 'ke_giris_sifre';
const oku = (k: string): string => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
/**
 * Otomatik giriş yalnız AYNI sekmenin yenilemesinde (F5, portal, /swap) ve o sekmenin kendi hesabıyla yapılır (sessionStorage).
 * localStorage bütün sekmelerde ortaktır: eskiden yeni sekme, başka sekmede oyunda olan hesapla girmeye çalışıp kilitleniyordu.
 * Sekme çoğaltmak sessionStorage'ı da kopyalar; ama yenileme işareti yalnız sayfa kapanırken (pagehide) yazılır, çalışan sekmede yoktur.
 */
const SEKME_GIRIS = 'ke_sekme_giris', SEKME_YENILEME = 'ke_sekme_yenileme';
const sekmeYenilendi = (() => { try { const v = sessionStorage.getItem(SEKME_YENILEME) === '1'; sessionStorage.removeItem(SEKME_YENILEME); return v; } catch { return false; } })();
globalThis.addEventListener?.('pagehide', () => { try { sessionStorage.setItem(SEKME_YENILEME, '1'); } catch { /* depolama kapalı */ } });
const sekmeGirisi = (): { hesap: string; sifre: string } | null => {
  try { const k = JSON.parse(sessionStorage.getItem(SEKME_GIRIS) ?? 'null') as { hesap: string; sifre: string } | null; return k ? { hesap: k.hesap, sifre: atob(k.sifre) } : null; } catch { return null; }
};
/** Bu sayfa açılışında kayıtlı sekme hesabıyla kendiliğinden giriş yapılacak mı (F5, portal, /swap)? */
export const otomatikGirisVar = (): boolean => { try { return sekmeYenilendi && !new URLSearchParams(location.search).has('unut') && !sessionStorage.getItem(CIKIS_ANAHTARI) && !!sekmeGirisi(); } catch { return false; } };
/** "Zaten oyunda" yanıtında otomatik yeniden deneme sayısı (0,6 sn arayla): eski oturumun sunucuda kapanması 1-2 sn sürer. */
const OTOMATIK_DENEME = 8;

export class GirisEkrani {
  private katman = document.createElement('div');
  private sahne = document.createElement('div');
  private giris: UiPencere | null = null;
  private secimUi!: SecimEkrani; private secimUlus: 'ka' | 'el' = 'ka';
  private canavar: Promise<GirisCanavari | null> | null = null; private ekran: 'giris' | 'secim' = 'giris';
  private durumYazisi = document.createElement('div');
  /** Otomatik girişte (F5, /swap, portal) giriş paneli ve seçim sahnesi gösterilmez; yerine bu yazı çıkar (ekranda titreme/yanıp sönme olmasın). */
  private ortaYazi = document.createElement('div');
  private sahneGizle(): void {
    this.sahne.style.visibility = 'hidden';
    Object.assign(this.ortaYazi.style, { position: 'absolute', inset: '0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffe46b', font: 'bold 16px Verdana, Arial, sans-serif', textShadow: '0 1px 3px #000, 0 0 6px #000', pointerEvents: 'none' });
    this.ortaYazi.textContent = 'Oyuna giriliyor…';
    if (!this.ortaYazi.isConnected) this.katman.appendChild(this.ortaYazi);
  }
  /** Otomatik giriş yarıda kalırsa (hata, karakter yok, birden çok karakter) normal ekran geri gelir. */
  private sahneAc(): void { this.sahne.style.visibility = ''; this.ortaYazi.remove(); }
  private idKutusu!: HTMLInputElement;
  private sifreKutusu!: HTMLInputElement;
  private hatirla = true;
  private mesgul = false;
  /** Kayıtlı hesapla otomatik girişte karakter seçimi de atlanır (tek karakter varsa doğrudan oyuna girilir). */
  private otomatik = false;
  /** Otomatik giriş "zaten oyunda" diye beklerken Login'e basıldı: bekleme bitince alanlardaki hesapla girilir. */
  private bekliyor = false; private sonraGiris = false;
  private yenidenBoyutla = () => this.yerlestir();

  constructor(private b: GirisBaglami) {}

  /** Ekranı açar; yüklenemezse false (çağıran oyunu doğrudan gösterir). */
  async ac(): Promise<boolean> {
    try {
      this.giris = await UiPencere.yukle('co_login_us'); // orijinal giriş çubuğu (araclar: npm run arayuz -- co_login_us)
    } catch (e) { console.warn('Giriş ekranı yüklenemedi', e); return false; }
    // pointerEvents: kök (#arayuz) `pointer-events: none` olduğu için katman ve çocukları bunu devralırdı: karakter seçim sahnesinin ok/Start/Create düğmeleri tıklanamıyordu (yalnız Enter çalışıyordu)
    Object.assign(this.katman.style, { position: 'fixed', inset: '0', background: '#000', zIndex: '9000', overflow: 'hidden', pointerEvents: 'auto' });
    Object.assign(this.sahne.style, { position: 'absolute', left: '0', top: '0', width: `${SAHNE_GENISLIK}px`, height: `${SAHNE_YUKSEKLIK}px`, transformOrigin: '0 0', background: 'url(/arayuz/doku/giris_orijinal_arka.png) center / cover' }); // 3B sahne dönüştürülmemişse görünen sabit resim
    this.katman.appendChild(this.sahne);
    this.girisKur(this.giris);
    this.secimKur();
    this.durumKur();
    this.sahne.append(this.giris.el, this.durumYazisi);
    this.secimUi = new SecimEkrani(this.katman); // karakter seçim ekranı (tam ekran 3B taht odası): karakterSec'te gösterilir
    this.b.kok.appendChild(this.katman);
    document.body.dataset.girisAcik = '1'; // performans (bold): katman oyun kanvasını tamamen örter; main.ts döngüsü bu sürece oyun sahnesini çizmez/güncellemez
    addEventListener('resize', this.yenidenBoyutla);
    this.yerlestir();
    this.idKutusu.focus();
    if (new URLSearchParams(location.search).has('unut')) { try { localStorage.removeItem(KAYIT_SIFRE); sessionStorage.removeItem(SEKME_GIRIS); } catch { /* depolama kapalı */ } }
    else {
      let cikildi = false; try { cikildi = !!sessionStorage.getItem(CIKIS_ANAHTARI); sessionStorage.removeItem(CIKIS_ANAHTARI); } catch { /* depolama kapalı */ }
      const sekme = sekmeYenilendi && !cikildi ? sekmeGirisi() : null;
      if (sekme) { // bu sekme yenilendi: kendi hesabıyla otomatik giriş (Exit'ten hemen sonra hariç)
        this.idKutusu.value = sekme.hesap; this.sifreKutusu.value = sekme.sifre;
        this.otomatik = true; this.sahneGizle(); setTimeout(() => void this.girisYap(), 150);
      } else {
        try { sessionStorage.removeItem(SWAP_ANAHTARI); } catch { /* depolama kapalı */ }
        if (this.idKutusu.value && oku(KAYIT_SIFRE)) try { this.sifreKutusu.value = atob(oku(KAYIT_SIFRE)); } catch { /* bozuk kayıt */ } // yalnız doldurulur: Enter yeter
      }
    }
    if (!this.otomatik) void this.sahneyeGec('giris'); // otomatik girişte sahne hiç gösterilmez, yüklenmez
    return true;
  }

  /** Ekrana göre sahne ve müzik. Canavar sahnesi dönüştürülmemişse iki ekranda da eski görsel + Intro_Sound kalır. */
  private async sahneyeGec(ekran: 'giris' | 'secim'): Promise<void> {
    this.ekran = ekran;
    if (ekran === 'secim' && !this.canavar) { // giriş sahnesi hiç yüklenmedi (otomatik giriş): yalnız müzik için indirilmez
      const yol = await GirisCanavari.secimMuzigiYolu();
      if (this.ekran === ekran && this.katman.isConnected) void girisMuzigiBaslat(yol);
      return;
    }
    const c = await (this.canavar ??= GirisCanavari.yukle());
    if (this.ekran !== ekran || !this.katman.isConnected) return;
    if (!c) { void girisMuzigiBaslat(); return; }
    if (!c.el.isConnected) this.sahne.prepend(c.el);
    if (ekran === 'giris') c.baslat(); else { c.durdur(); void girisMuzigiBaslat(c.secimMuzigi); }
  }

  /** Taht odasından oyuna girerken gösterilen yükleme ekranı. */
  private yukleme: YuklemeEkrani | null = null;
  private yuklemeyiKapat(): void { this.yukleme?.kapat(); this.yukleme = null; }

  kapat(): void {
    // Bekleyen sunucu seçimi iptal edilir: yoksa söz askıda kalır ve listenin tuş dinleyicisi oyunda Enter/Esc'i yutar
    const karar = this.sunucuKarari; this.sunucuKarari = null; karar?.(false);
    this.yuklemeyiKapat();
    this.uyariKapat?.();
    girisMuzigiDurdur();
    void this.canavar?.then((c) => c?.kapat()); this.canavar = null; // pencere dinleyicisi bu nesneyi tuttuğu için sahne ayrıca bırakılır
    this.secimTemizle();
    removeEventListener('resize', this.yenidenBoyutla);
    this.katman.remove();
    delete document.body.dataset.girisAcik;
  }

  /** 1024×768'lik sahneyi pencereye orantılı sığdırır (kenarlar siyah). */
  private yerlestir(): void {
    const ol = Math.min(innerWidth / SAHNE_GENISLIK, innerHeight / SAHNE_YUKSEKLIK);
    this.sahne.style.scale = String(ol);
    this.sahne.style.left = `${(innerWidth - SAHNE_GENISLIK * ol) / 2}px`;
    this.sahne.style.top = `${(innerHeight - SAHNE_YUKSEKLIK * ol) / 2}px`;
  }

  // ---------------------------------------------------------------- giriş penceresi
  private girisKur(p: UiPencere): void {
    // Orijinal GameProcLogIn: pencere ekranın altına ortalanır (ay ve canavar açıkta kalır)
    p.el.style.left = `${(SAHNE_GENISLIK - p.boyut[0]) / 2}px`; p.el.style.top = `${SAHNE_YUKSEKLIK - p.boyut[1]}px`;
    // Orijinal UILogin::Load: bildirim kutuları, premium, telif ve yayıncı logoları gizlenir; sunucu listesi giriş yapılınca açılır
    for (const id of ['Group_Notice_1', 'Group_Notice_2', 'Group_Notice_3', 'premium', 'Text_Rights', 'Img_Daum', 'Img_MGame']) p.gizle(id);
    this.sunucuListesiKur(p);
    this.idKutusu = this.kutuKoy(p, 'Edit_ID', 'text');
    this.sifreKutusu = this.kutuKoy(p, 'Edit_PW', 'password');
    try { this.idKutusu.value = localStorage.getItem(KAYIT_HESAP) ?? ''; } catch { /* depolama kapalı */ }
    const gonder = () => void this.girisYap();
    p.tikla.set('Btn_Login', gonder);
    p.tikla.set('Btn_Cancel', () => { this.uyariKapat?.(); this.sifreKutusu.value = ''; this.idKutusu.value = ''; this.idKutusu.focus(); }); // orijinalde oyundan çıkar; tarayıcıda alanları temizler
    p.tikla.set('Btn_Option', () => this.uyar('Ayarlar henüz yok.'));
    p.tikla.set('Btn_Join', () => this.uyar('Kayıt olma henüz yok.'));
    for (const k of [this.idKutusu, this.sifreKutusu]) k.addEventListener('keydown', (e) => { if (e.key === 'Enter') gonder(); else if (e.key === 'Tab') { e.preventDefault(); (k === this.idKutusu ? this.sifreKutusu : this.idKutusu).focus(); } }); // Tab: ID ↔ Password (orijinal FocusCircular)
  }

  // ---------------------------------------------------------------- sunucu seçimi (orijinal sunucu listesi paneli)
  private swapVarMi(): boolean { try { return !!sessionStorage.getItem(SWAP_ANAHTARI); } catch { return false; } }
  private sunucuAcilis = 0;
  private sunucuKarari: ((tamam: boolean) => void) | null = null;
  /**
   * Oyunun kendi sunucu listesi paneli (co_login_us / Group_ServerList): tek sunucu "ATAKUM".
   * Açılışta hiçbiri seçili değildir; sol tık seçer (yeşil), Enter yalnız seçiliyse girer; Connect ve çift tık doğrudan girer; Esc geri.
   */
  private sunucuListesiKur(p: UiPencere): void {
    p.gizle('Group_ServerList');
    // Orijinal OpenServerList: liste ekranın sol üst köşesinde açılır (pencerenin kendisi altta)
    for (const e of p.bul('Group_ServerList')) { e.style.left = `${-parseFloat(p.el.style.left)}px`; e.style.top = `${-parseFloat(p.el.style.top)}px`; }
    const satir = document.createElement('div');
    satir.textContent = 'ATAKUM'; satir.dataset.sunucu = 'ATAKUM';
    Object.assign(satir.style, { font: 'bold 12px Verdana, Arial, sans-serif', lineHeight: '18px', padding: '0 4px', cursor: 'pointer' });
    p.alan('List_Server')?.appendChild(satir);
    let secili = false;
    // Orijinal CN3UIList::Render: seçili satırın çevresine yalnız yeşil çizgi (0xff00ff00); yazı rengi değişmez
    satir.style.color = '#fff';
    const sec = (v: boolean) => { secili = v; satir.style.outline = v ? '1px solid #00ff00' : ''; satir.style.outlineOffset = '-1px'; };
    sec(false);
    const bitir = (tamam: boolean) => { const k = this.sunucuKarari; this.sunucuKarari = null; sec(false); p.gizle('Group_ServerList'); if (k) k(tamam); };
    const baglan = () => { if (secili) bitir(true); };
    satir.addEventListener('click', () => sec(true));
    satir.addEventListener('dblclick', () => { sec(true); baglan(); });
    p.tikla.set('Btn_Connect', () => { sec(true); setTimeout(baglan, 150); }); // kullanıcı isteği: Connect seçim yapılmadan da girer; yeşil çerçeve bir an görünür
    addEventListener('keydown', (e) => {
      if (!this.sunucuKarari || performance.now() - this.sunucuAcilis < 300) return; // şifre kutusundaki Enter paneli açan olayın kendisidir
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); baglan(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); bitir(false); }
    }, true);
  }
  private sunucuSec(): Promise<boolean> {
    const p = this.giris!;
    this.sunucuAcilis = performance.now();
    p.gizle('Group_LogIn'); p.goster('Group_ServerList'); this.yukleniyor(false);
    // Orijinal OpenServerList/Tick: liste yukarıdan hızla inip yavaşlayarak durur (~0,44 sn)
    for (const e of p.bul('Group_ServerList')) e.animate([{ transform: 'translateY(-100%)' }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.33,1,.68,1)' });
    return new Promise<boolean>((coz) => {
      this.sunucuKarari = (t) => { p.goster('Group_LogIn'); coz(t); };
    });
  }

  /** Giriş çubuğundaki yazı alanının üstüne gerçek bir <input> koyar. */
  private kutuKoy(p: UiPencere, id: string, tur: 'text' | 'password'): HTMLInputElement {
    const alan = p.alan(id); if (!alan) throw new Error(`Alan yok: ${id}`);
    const i = document.createElement('input'); i.type = tur; i.maxLength = 30; i.spellcheck = false; i.autocomplete = tur === 'password' ? 'current-password' : 'username';
    Object.assign(i.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', boxSizing: 'border-box', padding: '0 5px', background: 'transparent', border: '0', outline: '0', color: '#fff', font: '13px Verdana, Arial, sans-serif', pointerEvents: 'auto', userSelect: 'text' });
    alan.style.pointerEvents = 'auto'; alan.replaceChildren(); alan.appendChild(i); // UIF'teki örnek yazı ("******") silinir
    return i;
  }

  private durumKur(): void {
    Object.assign(this.durumYazisi.style, { position: 'absolute', left: '312px', bottom: '60px', width: '400px', textAlign: 'center', color: '#ffe46b', font: 'bold 12px Verdana, Arial, sans-serif', textShadow: '0 1px 3px #000, 0 0 6px #000', pointerEvents: 'none', minHeight: '18px' });
  }
  /** Karakter seçim ekranının (ve otomatik girişteki orta yazının) iletisi. */
  private durum(m: string): void { this.secimUi?.durum(m); if (m && this.ortaYazi.isConnected) this.ortaYazi.textContent = m; }
  /** Giriş çubuğunun üstünde yalnız bekleme yazısı görünür (kullanıcı isteği); iletiler mesaj kutusundadır (`uyar`). */
  private yukleniyor(v: boolean): void { this.durumYazisi.textContent = v ? 'Loading...' : ''; if (v && this.ortaYazi.isConnected) this.ortaYazi.textContent = 'Loading...'; }

  private uyariKapat: (() => void) | null = null;
  /** Giriş ekranı iletisi: orijinal mesaj kutusu; OK, Enter ya da Esc kapatır. */
  private uyar(m: string): void {
    this.yukleniyor(false); this.uyariKapat?.();
    let kutuKaldir: () => void = () => {}, kapandi = false;
    const tus = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(); } };
    const kapat = () => {
      if (kapandi) return; kapandi = true; removeEventListener('keydown', tus, true); kutuKaldir(); this.uyariKapat = null;
      if (this.katman.isConnected) (this.idKutusu.value ? this.sifreKutusu : this.idKutusu).focus();
    };
    this.uyariKapat = kapat; addEventListener('keydown', tus, true);
    void tamamKutusu(this.katman, '', m, kapat).then((k) => { if (kapandi) k(); else kutuKaldir = k; });
  }

  private async girisYap(): Promise<void> {
    if (this.mesgul) { if (this.bekliyor) this.sonraGiris = true; return; }
    this.uyariKapat?.();
    const hesap = this.idKutusu.value.trim(), sifre = this.sifreKutusu.value;
    if (!hesap || !sifre) { this.uyar('Kullanıcı adını ve şifreni yaz.'); (hesap ? this.sifreKutusu : this.idKutusu).focus(); return; }
    // Sunucu seçimi (orijinal Group_ServerList_01): otomatik giriş (F5) ve /swap ile karakter değişimi bu ekranı atlar
    if (!this.otomatik && !this.swapVarMi()) {
      this.mesgul = true;
      const tamam = await this.sunucuSec();
      this.mesgul = false;
      if (!tamam) { this.idKutusu.focus(); return; }
    }
    this.mesgul = true; this.idKutusu.disabled = this.sifreKutusu.disabled = true; this.yukleniyor(true);
    // Otomatik giriş "zaten oyunda" diye beklerken kullanıcı bir şey yaparsa (yazma, tıklama, Esc) yeniden deneme hemen bırakılır
    let birakti = false;
    const kullanici = (e: Event) => { if (!(e instanceof KeyboardEvent) || !(e.ctrlKey || e.metaKey || /^(F\d+|Shift|Control|Alt|Meta)$/.test(e.key))) birakti = true; };
    addEventListener('keydown', kullanici, true); addEventListener('pointerdown', kullanici, true);
    try {
      // /swap ve portal: sayfa yenilenirken eski oturum sunucuda hemen kapanmaz ("already in the game"); kapanana kadar sınırlı sayıda yeniden denenir
      for (let deneme = 0; ; deneme++) {
        try { await this.b.baglan(hesap, sifre, (k, a) => this.karakterSec(k, a)); break; }
        catch (e) {
          if (birakti || deneme >= OTOMATIK_DENEME || !/already in the game/i.test((e as Error).message ?? '') || !(this.otomatik || this.swapVarMi())) throw e;
          if (deneme >= 2) { this.sahneAc(); this.girisGoster(); this.idKutusu.disabled = this.sifreKutusu.disabled = false; } // uzadı: alanlar görünür, başka hesap yazılabilir
          this.bekliyor = true;
          this.yukleniyor(true); await new Promise((r) => setTimeout(r, 600)); // önceki oturum kapanıyor; harita geçişinde sabit bekleme yok: kısa aralıkla yeniden denenir
          if (birakti) throw new GirisIptal();
        }
      }
      try {
        if (this.hatirla) { localStorage.setItem(KAYIT_HESAP, hesap); localStorage.setItem(KAYIT_SIFRE, btoa(sifre)); sessionStorage.setItem(SEKME_GIRIS, JSON.stringify({ hesap, sifre: btoa(sifre) })); }
        else { localStorage.removeItem(KAYIT_HESAP); localStorage.removeItem(KAYIT_SIFRE); sessionStorage.removeItem(SEKME_GIRIS); }
      } catch { /* depolama kapalı */ }
      this.kapat();
    } catch (e) {
      this.sahneAc(); this.girisGoster(); this.otomatik = false;
      this.yukleniyor(false);
      this.idKutusu.disabled = this.sifreKutusu.disabled = false; // kapalı kutuya odak verilemez
      if (!birakti) { this.sifreKutusu.value = ''; this.sifreKutusu.focus(); } // kullanıcı yazmaya başladıysa alanlarına dokunulmaz
      if (!(e instanceof GirisIptal)) this.uyar(girisHatasi((e as Error).message ?? ''));
    } finally {
      removeEventListener('keydown', kullanici, true); removeEventListener('pointerdown', kullanici, true);
      this.mesgul = this.bekliyor = false; this.idKutusu.disabled = this.sifreKutusu.disabled = false;
      if (this.sonraGiris) { this.sonraGiris = false; void this.girisYap(); }
    }
  }

  // ---------------------------------------------------------------- karakter seçimi
  private karakterIstegi: { coz: (ad: string) => void; hata: (e: Error) => void } | null = null;

  private secimKur(): void {
    const ui = this.secimUi;
    void ui;
  }

  private girisGoster(): void {
    document.body.classList.remove('ulus-el'); // imleç: ulus belli değil (stil.css)
    this.yuklemeyiKapat(); this.secimUi.gizle(); this.sahne.style.display = ''; this.giris!.goster('Group_LogIn'); this.giris!.el.style.display = '';
    void this.sahneyeGec('giris');
  }

  /** Bağlantı açıkken karakter oluşturma ekranını açar; oluşturulan karakterin adı ya da iptalde null. */
  private async olusturAc(araclar: OlusturmaAraclari, yuva: number): Promise<string | null> {
    this.secimUi.gizle(); this.giris!.gizle('Group_LogIn');
    this.sahne.style.visibility = 'hidden'; // oluşturma ekranı kendi tam ekran katmanını açar
    try { return await new KarakterOlustur({ kok: this.b.kok, araclar, baslangic: kurallar?.yeniKarakter ?? {}, yuva }).ac(); }
    finally { this.sahne.style.visibility = ''; this.secimUi.goster(this.secimUlus); document.body.classList.toggle('ulus-el', this.secimUlus === 'el'); }
  }

  /** `/swap` ile bırakılan hedef karakter adı (bir kez okunur ve silinir); yoksa boş. */
  private swapHedefi(): string {
    try { const a = sessionStorage.getItem(SWAP_ANAHTARI) ?? ''; sessionStorage.removeItem(SWAP_ANAHTARI); return a; } catch { return ''; }
  }

  /** Hedef karakter hesapta varsa seçer; "admin" ise ve yoksa hesabın ulusunda oluşturup seçer. Olmazsa iletiyi gösterir, seçim ekranı kullanıcıda kalır. */
  private async swapYap(hedef: string, araclar: OlusturmaAraclari, coz: (ad: string) => void): Promise<boolean> {
    try {
      let yuvalar = await araclar.yenile();
      let bulunan = yuvalar.find((y) => y.ad && y.ad.toLowerCase() === hedef.toLowerCase())?.ad;
      if (!bulunan && hedef.toLowerCase() === YONETICI_ADI) {
        const ilk = yuvalar.find((y) => y.ad), yuva = yuvalar.findIndex((y) => !y.ad);
        if (!ilk || yuva < 0) { this.durum(ilk ? 'Yönetici karakteri için boş yuva yok.' : 'Önce bir karakter oluştur.'); return false; }
        const izinli = IRK_MESLEKLERI[ilk.irk] ?? [1], meslek = (izinli.includes(1) ? 1 : izinli[0]) as 1 | 2 | 3 | 4, sinif = sinifKodu(ilk.irk, meslek);
        const t = kurallar?.yeniKarakter?.[String(ilk.irk * 10000 + sinif)];
        const stat = t ? { str: t.str, sta: t.sta, dex: t.dex, int: t.int, cha: t.cha } : { str: 60, sta: 60, dex: 60, int: 60, cha: 60 };
        stat.str += 300 - (stat.str + stat.sta + stat.dex + stat.int + stat.cha); // kalan bonus puan güce
        this.durum('Yönetici karakteri oluşturuluyor…');
        const kod = await araclar.olustur({ yuva, ad: YONETICI_ADI, irk: ilk.irk, sinif, yuz: ilk.yuz, sac: ilk.sac, ...stat });
        if (kod !== 0) { this.durum(YENI_KARAKTER_MESAJLARI[kod] ?? `Yönetici karakteri oluşturulamadı (kod ${kod}).`); return false; }
        yuvalar = await araclar.yenile();
        bulunan = yuvalar.find((y) => y.ad && y.ad.toLowerCase() === YONETICI_ADI)?.ad;
      }
      if (bulunan) { this.durum('Oyuna giriliyor…'); coz(bulunan); return true; }
      this.durum(`"${hedef}" karakteri bu hesapta bulunamadı.`);
      return false;
    } catch (e) { this.durum(girisHatasi((e as Error).message ?? '')); return false; }
  }

  // ---------------------------------------------------------------- karakter seçim ekranı (SecimEkrani)
  private secimTusu: ((e: KeyboardEvent) => void) | null = null;
  private secimTemizle(): void {
    if (this.secimTusu) { removeEventListener('keydown', this.secimTusu, true); this.secimTusu = null; }
    this.secimUi?.kapat();
  }

  private karakterSec(ilk: SecimKarakteri[], araclar: OlusturmaAraclari): Promise<string> {
    const ui = this.secimUi;
    return new Promise<string>((coz, hata) => {
      type Satir = SecimKarakteri & { irk?: number; esyalar?: { no: number }[] };
      let liste: Satir[] = ilk, sira = 0; // sira: seçili tahtın numarası (0 orta, 1 sol, 2 sağ; orijinal GameProcCharacterSelect: üç tahtta en çok üç karakter)
      const irkler = new Map<string, number>(); // karakter adı → ırk (3B modeli için)
      const tahtalar = (): (Satir | null)[] => { const d = liste.filter((k) => k.ad); return [0, 1, 2].map((i) => d[i] ?? null); }; // tahtlar yuvaların sırasıyla dolar
      const irkiOf = (k: Satir) => irkler.get(k.ad.toLowerCase()) ?? k.irk ?? (k.sinif < 200 ? 1 : 12);
      // oyundaki kıyafetler: sunucu (DBAgent::LoadCharInfo) yuvaları artan yuva numarasıyla gönderir: baş(1), göğüs(4), omuz(5), sağ el(6), sol el(8), bacak(10), eldiven(12), ayak(13)
      const giyim = (k: Satir): Record<string, number> => { const e = k.esyalar ?? [], kay = (i: number) => (e[i]?.no ? esyaKaynagi(e[i].no) : 0); return { bas: kay(0), govde: kay(1), bacak: kay(5), el: kay(6), ayak: kay(7) }; };
      const goster = () => {
        const t = tahtalar(), k = t[sira];
        this.secimUlus = (t.find((x) => x) ?? { sinif: araclar.ulus === 2 ? 201 : 101 }).sinif < 200 ? 'ka' : 'el';
        ui.goster(this.secimUlus); this.sahne.style.display = 'none'; // giriş resmi yerine 3B oda
        document.body.classList.toggle('ulus-el', this.secimUlus === 'el'); // imleç rengi
        void this.sahneyeGec('secim');
        ui.tahtlar(t.map((x) => (x ? { irk: irkiOf(x), grup: sinifGrubu(x.sinif), kaynaklar: giyim(x) } : null))); ui.tahtaGit(sira);
        ui.bilgi(k?.ad ?? '', k?.seviye ?? '', k ? sinifAdi(k.sinif) : ''); ui.oklariGoster(true);
      };
      const olustur = async () => {
        if (tahtalar().every((x) => x)) { this.durum('You cannot create anymore characters.'); return; }
        const yuva = liste.findIndex((k) => !k.ad);
        if (yuva < 0 || yuva > 2) { this.durum('You cannot create anymore characters.'); return; }
        const ad = await this.olusturAc(araclar, yuva);
        if (!ad) return;
        const l = await araclar.yenile(); for (const y of l) if (y.ad) irkler.set(y.ad.toLowerCase(), y.irk);
        liste = l.map((y) => ({ ad: y.ad, seviye: y.seviye, sinif: y.sinif, irk: y.irk, esyalar: y.esyalar }));
        sira = Math.max(0, tahtalar().findIndex((k) => k && k.ad.toLowerCase() === ad.toLowerCase())); goster(); this.durum('');
      };
      ui.tikla.create = () => void olustur();
      ui.tikla.back = () => this.karakterIstegi?.hata(new GirisIptal());
      ui.tikla.exit = () => this.karakterIstegi?.hata(new GirisIptal());
      // Orijinal DoJobLeft/DojobRight: ortadan sola, sağdan ortaya (◀); ortadan sağa, soldan ortaya (▶). Boş tahtlar da seçilebilir.
      ui.tikla.left = () => { const yeni = sira === 0 ? 1 : sira === 2 ? 0 : 1; if (yeni !== sira) { sira = yeni; goster(); } };
      ui.tikla.right = () => { const yeni = sira === 0 ? 2 : sira === 1 ? 0 : 2; if (yeni !== sira) { sira = yeni; goster(); } };
      // Start/Enter/karakter tıklaması: karakter tahttan kalkar (orijinal "selected" animasyonu), ardından oyuna girilir; boş tahtta karakter oluşturma açılır.
      // Kalkış sürerken ikinci Enter/tık animasyonu atlar. Ekrana yazı çıkmaz (kullanıcı kararı): doğrudan yükleme ekranı.
      let kalkiyor = false;
      const baslat = async () => {
        if (kalkiyor) { ui.atla(); return; } // ◀ ▶ ile boş tahta geçilmiş olsa da kalkış sürerken oluşturma ekranı açılmaz
        const k = tahtalar()[sira];
        if (!k) { void olustur(); return; }
        kalkiyor = true;
        this.durum('');
        try { await ui.kalkVeGir(); } catch { /* sahne yoksa doğrudan gir */ }
        ulusKaydet(Math.floor(k.sinif / 100)); // yükleme ekranı bu karakterin ulusuyla (sınıf 1xx Karus, 2xx El Morad)
        this.yukleme ??= new YuklemeEkrani(); this.yukleme.ilerle(0.6, ''); // giriş bitince (kapat) ya da giriş ekranına dönünce kapanır
        coz(k.ad);
      };
      ui.tikla.start = () => void baslat();
      ui.tahtTikla = (i) => { if (kalkiyor) { ui.atla(); return; } if (i !== sira) { sira = i; goster(); } else void baslat(); }; // başka tahta tıklanınca kamera oraya döner; seçili tahtın karakterine tıklanınca kalkıp girer
      if (this.secimTusu) removeEventListener('keydown', this.secimTusu, true); // "Back" sonrası yeniden girişte eski dinleyici kalmasın (Enter boş tahtta karakter oluşturmayı açıyordu)
      this.secimTusu = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.repeat && this.sahne.style.visibility !== 'hidden' && ui.el.style.display !== 'none' && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); e.stopPropagation(); void baslat(); } };
      addEventListener('keydown', this.secimTusu, true);
      void araclar.yenile().then((l) => { for (const y of l) if (y.ad) irkler.set(y.ad.toLowerCase(), y.irk); liste = l.map((y) => ({ ad: y.ad, seviye: y.seviye, sinif: y.sinif, irk: y.irk, esyalar: y.esyalar })); goster(); void tumEsyalariYukle().then(goster); }).catch(() => undefined);
      this.karakterIstegi = { coz, hata: (e) => { this.karakterIstegi = null; hata(e); } };
      // Giriş çubuğu gizlenir
      this.giris!.gizle('Group_LogIn');
      this.durum('');
      const swap = this.swapHedefi();
      if (swap) { void this.swapYap(swap, araclar, coz).then((tamam) => { if (!tamam) { this.sahneAc(); goster(); } }); return; } // /swap: seçim ekranı atlanır; olmazsa normal seçim ekranı kalır
      if (this.otomatik && liste.filter((k) => k.ad).length === 1) { this.durum('Oyuna giriliyor…'); coz(liste.find((k) => k.ad)!.ad); return; } // F5 otomatik giriş: tek karakter doğrudan oyuna girer
      this.sahneAc(); goster(); // otomatik giriş burada kaldıysa (birden çok karakter ya da boş hesap) seçim ekranı görünür
      if (!liste.some((k) => k.ad)) void olustur(); // boş hesap: doğrudan karakter oluşturma ekranı
    });
  }
}
