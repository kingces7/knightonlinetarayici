// Örs (eşya yükseltme): orijinal re_ItemUpgrade penceresi (CUIItemUpgrade). Eşya soldaki yuvaya, parşömen ortadaki 3×3 ızgaraya sürüklenir
// ya da sağ tıkla konur. Onaydan sonra 31 karelik örs animasyonu oynar (zamanlama KnightOnline.exe'den: 0,1 sn tik, 0,5 sn giriş ve çıkış),
// sonuç animasyonun sonunda yazılır. Kurallar ve paketler oyun mantığında (oyun/yukseltme.ts, OrsIslemleri).
import { UiPencere } from './orijinal';
import { yuvaSurukle } from './yuvaSurukle';
import { ortayaYerlestir, yuvaCiz } from './pazarPenceresi';
import { ORS_ONAY_SORUSU, type OrsIslemleri, type OrsSonucu } from '../oyun/yukseltme';
import type { EsyaTanimi } from '../oyun/veri';

const UYMUYOR = 'The items required for upgrade does not match. '; // Texts_us 6704
const TIK_MS = 100, GIRIS_TIK = 5, SON_KARE = 30, CIKIS_TIK = 5;

export interface OrsKancalari {
  kok: HTMLElement;
  istek: OrsIslemleri;
  envanter: () => (EsyaTanimi | null)[]; altin: () => number;
  ipucu: (e: EsyaTanimi, ev: MouseEvent) => void; ipucuGizle: () => void;
  mesaj: (m: string) => void;
  /** Yükseltme sonucunu sohbete yazar (başarı/yanma renkli). */
  sonucYaz: (s: OrsSonucu) => void;
  /** Evet/Hayır kutusu; dönen söz kutuyu kapatan işlevi verir. */
  onayla: (soru: string, cevap: (evet: boolean) => void) => Promise<() => void>;
  olcek: () => number; altBos: () => number;
  sohbetAc: () => void;
  kapandi: () => void;
}

type Yuva = { k: 'canta' | 'izgara'; i: number } | { k: 'esya' | 'sonuc' };

export class YukseltmePenceresi {
  private p: UiPencere | null = null;
  private kapali = false;
  /** Çanta yuvaları: yükseltilecek eşya ve parşömen (`kare`: 3×3 ızgaradaki yeri). */
  private esya: number | null = null;
  private parsomen: { canta: number; kare: number } | null = null;
  /** Sonuç yuvasında görünen: önizleme ya da yükselen eşya. */
  private sonucEsya: EsyaTanimi | null = null;
  private soru: Promise<() => void> | null = null;
  private anim: ReturnType<typeof setInterval> | null = null;
  private tik = 0;
  private cevap: OrsSonucu | null = null;
  private yazildi = false;
  private imza = '';

  constructor(private k: OrsKancalari) {
    void UiPencere.yukle('re_itemupgrade').then((p) => this.kur(p)).catch((e) => { console.warn('Örs penceresi açılamadı', e); this.k.mesaj('Örs penceresi açılamadı.'); this.kapat(); });
  }

  /** Sunucunun cevabı. false: bu pencere bir istek beklemiyordu (iletiyi çağıran yazsın). */
  sonuc(s: OrsSonucu): boolean {
    if (!this.anim || this.cevap) return false;
    this.cevap = s;
    if (s.kod !== 0 && s.kod !== 1) { this.k.sonucYaz(s); this.yazildi = true; this.animBitir(); this.ciz(); } // ret: animasyon hemen kesilir, eşyalar yerinde kalır
    return true;
  }

  kapat(): void {
    if (this.kapali) return;
    this.kapali = true;
    void this.soru?.then((kapat) => kapat()); this.soru = null;
    if (this.cevap && !this.yazildi) this.k.sonucYaz(this.cevap); // animasyon bitmeden kapatıldı: sonuç yine de yazılır
    this.animBitir(); this.k.ipucuGizle(); this.p?.el.remove(); this.p = null;
    this.k.kapandi();
  }

  private kur(p: UiPencere): void {
    if (this.kapali) return;
    this.p = p; p.el.dataset.ors = '1'; p.el.style.zIndex = '7500';
    for (const e of p.bul('group_fx')) e.style.pointerEvents = 'none';
    this.animGorunumu(-1, false);
    for (const ad of ['mousedown', 'mouseup', 'contextmenu', 'wheel']) p.el.addEventListener(ad, (e) => e.stopPropagation());
    p.el.addEventListener('contextmenu', (e) => e.preventDefault());
    p.tikla.set('btn_close', () => this.kapat()); p.tikla.set('btn_cancel', () => this.kapat());
    p.tikla.set('btn_review', () => this.onizle()); p.tikla.set('btn_ok', () => this.onayBas()); p.tikla.set('Chat', () => this.k.sohbetAc());
    const yuvalar = this.yuvalar();
    for (const [el, y] of yuvalar) el.oncontextmenu = (ev) => { ev.preventDefault(); ev.stopPropagation(); this.sagTik(y); };
    yuvaSurukle<{ y: Yuva; el: HTMLElement }>(p.el, {
      yuvaBul: (hedef) => { const el = hedef instanceof Element ? hedef.closest<HTMLElement>('.ui-t9') : null, y = el ? yuvalar.get(el) : undefined; return el && y ? { y, el } : null; },
      kaynakEleman: ({ y, el }) => (this.anim || y.k === 'sonuc' || !el.style.backgroundImage ? null : el),
      birak: (kaynak, hedef) => this.birak(kaynak.y, hedef?.y ?? null),
    });
    p.surukle(); this.k.kok.appendChild(p.el);
    this.ciz(); ortayaYerlestir(p, this.k);
  }

  /** Pencerenin yuva elemanları → ne oldukları. */
  private yuvalar(): Map<HTMLElement, Yuva> {
    const m = new Map<HTMLElement, Yuva>(), ekle = (id: string, y: Yuva) => { const el = this.p?.alan(id); if (el) m.set(el, y); };
    for (let i = 0; i < 28; i++) ekle(`a_slot_${i}`, { k: 'canta', i });
    for (let i = 0; i < 9; i++) ekle(`a_m_${i}`, { k: 'izgara', i });
    ekle('a_upgrade', { k: 'esya' }); ekle('a_result', { k: 'sonuc' });
    return m;
  }

  /** Çantadaki eşyayı yerine koyar: parşömen ızgaraya, diğerleri eşya yuvasına. */
  private koy(canta: number, kare?: number): void {
    if (this.anim || !this.k.envanter()[canta]) return;
    if (this.k.istek.parsomenMi(canta)) this.parsomen = { canta, kare: kare ?? this.parsomen?.kare ?? 0 };
    else this.esya = canta;
    this.sonucEsya = null; this.ciz();
  }

  private cikar(y: Yuva): void {
    if (this.anim) return;
    if (y.k === 'esya') this.esya = null;
    else if (y.k === 'izgara' && this.parsomen?.kare === y.i) this.parsomen = null;
    else return;
    this.sonucEsya = null; this.ciz();
  }

  private sagTik(y: Yuva): void {
    this.k.ipucuGizle();
    if (y.k === 'canta') { if (this.esya !== y.i) this.koy(y.i); } else this.cikar(y);
  }

  private birak(kaynak: Yuva, hedef: Yuva | null): void {
    if (kaynak.k === 'canta') {
      if (!hedef || (hedef.k !== 'esya' && hedef.k !== 'izgara')) return;
      if (this.k.istek.parsomenMi(kaynak.i) !== (hedef.k === 'izgara')) return; // eşya ızgaraya, parşömen eşya yuvasına konmaz
      this.koy(kaynak.i, hedef.k === 'izgara' ? hedef.i : undefined);
    } else if (kaynak.k === 'izgara' && hedef?.k === 'izgara') {
      if (this.parsomen?.kare === kaynak.i) { this.parsomen.kare = hedef.i; this.ciz(); }
    } else if (!hedef || hedef.k === 'canta') this.cikar(kaynak); // çantaya ya da dışarı bırakıldı
  }

  private onizle(): void {
    if (this.anim) return;
    if (this.esya === null || !this.parsomen) { this.k.mesaj(UYMUYOR); return; }
    const d = this.k.istek.denetle(this.esya, [this.parsomen.canta]);
    if (!d.tamam) { this.k.mesaj(d.neden); return; }
    this.sonucEsya = d.yeni; this.ciz();
  }

  private onayBas(): void {
    if (this.anim || this.soru) return;
    if (this.esya === null || !this.parsomen) { this.k.mesaj(UYMUYOR); return; }
    const d = this.k.istek.denetle(this.esya, [this.parsomen.canta]);
    if (!d.tamam) { this.k.mesaj(d.neden); return; }
    const esya = this.esya, parsomen = this.parsomen.canta;
    this.soru = this.k.onayla(ORS_ONAY_SORUSU, (evet) => {
      this.soru = null;
      // kutu açıkken yuvalar değiştiyse eski soruya göre yükseltilmez
      if (!evet || this.kapali || this.anim || this.esya !== esya || this.parsomen?.canta !== parsomen) return;
      this.sonucEsya = null; this.ciz(); // çanta animasyon boyunca bu görünümde kalır (sonucu önceden göstermesin)
      const neden = this.k.istek.yukseltmeDene(esya, [parsomen]);
      if (neden !== null) { this.k.mesaj(neden); return; }
      this.k.ipucuGizle(); this.tik = 0; this.cevap = null; this.yazildi = false;
      this.animGorunumu(-1, true);
      this.anim = setInterval(() => this.adim(), TIK_MS);
    });
  }

  private adim(): void {
    const kare = ++this.tik - GIRIS_TIK;
    if (kare <= 0) return;
    if (kare <= SON_KARE) { this.animGorunumu(kare, true); return; }
    if (!this.cevap) { this.tik--; return; } // cevap gecikti: son karede bekler
    if (kare === SON_KARE + 1) {
      this.animGorunumu(-1, true);
      for (const id of ['a_upgrade', ...Array.from({ length: 9 }, (_, i) => `a_m_${i}`)]) yuvaCiz(this.k, this.p?.alan(id), null);
      this.k.sonucYaz(this.cevap); this.yazildi = true;
      return;
    }
    if (kare < SON_KARE + 1 + CIKIS_TIK) return;
    this.sonucEsya = this.cevap.yeni; this.esya = null; this.parsomen = null;
    this.animBitir(); this.ciz();
  }

  private animBitir(): void {
    if (this.anim) clearInterval(this.anim);
    this.anim = null; this.imza = ''; this.animGorunumu(-1, false);
  }

  /** `kare`: gösterilen animasyon karesi (−1: hiçbiri); `ortu`: gri örtü. */
  private animGorunumu(kare: number, ortu: boolean): void {
    this.p?.goster('img_cover', ortu);
    for (let i = 0; i <= SON_KARE; i++) this.p?.goster(`group_img_load_${i}`, i === kare);
  }

  /** Her karede de çağrılır (yalnız değişince çizer); animasyon sürerken dokunmaz. */
  ciz(): void {
    const p = this.p; if (!p || this.anim) return;
    const env = this.k.envanter();
    if (this.esya !== null && !env[this.esya]) this.esya = null;
    if (this.parsomen && !env[this.parsomen.canta]) this.parsomen = null;
    const imza = JSON.stringify([env.map((e) => e && [e.sunucuNo ?? e.no, e.adet, e.simge]), this.esya, this.parsomen, this.sonucEsya?.sunucuNo ?? this.sonucEsya?.no, this.k.altin()]);
    if (imza === this.imza) return;
    this.imza = imza;
    for (let i = 0; i < 28; i++) {
      let e = env[i];
      if (e && i === this.esya) e = null;
      else if (e && i === this.parsomen?.canta) { const kalan = (e.adet ?? 1) - 1; e = kalan > 0 ? { ...e, adet: kalan } : null; }
      yuvaCiz(this.k, p.alan(`a_slot_${i}`), e);
    }
    yuvaCiz(this.k, p.alan('a_upgrade'), this.esya === null ? null : env[this.esya]);
    for (let i = 0; i < 9; i++) yuvaCiz(this.k, p.alan(`a_m_${i}`), this.parsomen?.kare === i ? { ...env[this.parsomen.canta]!, adet: 1 } : null);
    yuvaCiz(this.k, p.alan('a_result'), this.sonucEsya);
    p.para('text_gold', this.k.altin().toLocaleString('en-US'));
  }
}
