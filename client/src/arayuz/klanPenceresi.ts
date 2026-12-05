// Klan penceresi (re_el_clan_window): üye listesi ve yönetim düğmeleri. Protokol (WIZ_KNIGHTS_PROCESS) burada değil: veri `veri()` ile gelir, istekler `KlanIstekleri` ile gider.
// Yetkiler sunucuyla aynı (KnightsManager.cpp, klan-atma.patch): davet ve atma lider/yardımcı (yardımcı, lideri ve yardımcıları atamaz); atama ve devir yalnız lider.
import { cubukParcalari } from './mesajListesi';
import { ulusDokusu, type UiPencere } from './orijinal';

/** Sunucunun görev numaraları (GameDef.h): 1 lider, 2 yardımcı, 3 üye, 4 subay, 5 çırak. Adlar Texts_us 2714-2720. */
export const KLAN_GOREVI = { LIDER: 1, YARDIMCI: 2 } as const;
const GOREV_ADI: Record<number, string> = { 1: 'Leader', 2: 'Assistant Leader', 3: 'Member', 4: 'Staff Officer', 5: 'Apprentice' };
export const gorevAdi = (g: number): string => GOREV_ADI[g] ?? 'none';

/** `saat`: son girişten bu yana geçen saat (çevrimiçiyse 0). `sinif`: 1xx Karus, 2xx El Morad. */
export interface KlanUyesi { ad: string; gorev: number; seviye: number; sinif: number; cevrimici: boolean; saat: number }
/** Üye listesi cevabı (alt 13). */
export interface KlanListesi { azami: number; uyeler: KlanUyesi[] }
/** Oyuncunun kendi klanı (giriş bilgisi / kurma / katılma). */
export interface KlanBilgisi { ad: string; derece: number; gorev: number }
export interface KlanIstekleri {
  /** Kendi klanı; klansızsa null. */
  bilgi(): KlanBilgisi | null;
  /** Üye listesi iste (alt 13); cevap `klanListesiGoster` ile verilir. */
  liste(): void;
  /** Seçili oyuncuyu klana davet et (alt 2). Seçili oyuncu yoksa iletiyi bu işlev yazar. */
  davet(): void;
  /** Klandan ayrıl (alt 3). Lider ayrılırsa sunucu klanı dağıtır; onay pencerede alınır. */
  ayril(): void;
  /** Üyeyi at (alt 4). */
  at(ad: string): void;
  /** Yardımcı lider yap (alt 10). */
  yardimci(ad: string): void;
  /** Liderliği yardımcıya devret (alt 63). */
  devret(ad: string): void;
}

export interface KlanPenceresiBaglami {
  istek: () => KlanIstekleri | undefined;
  benimAd: () => string;
  sinifAdi: (no: number) => string;
  /** Evet/Hayır sorusu; evet seçilirse `evet` çalışır. */
  onayla: (soru: string, evet: () => void) => void;
  partiDavet: (ad: string) => void;
  ozelYaz: (ad: string) => void;
  mesaj: (m: string) => void;
  yok: () => void;
}

const SATIR = 5;
const RENK = { cevrimici: '#5adf5a', cevrimdisi: '#9a9a9a' } as const;
/** Sınıf simgesi (class_0-4 Karus, 5-9 El Morad): savaşçı, rogue, büyücü, rahip, kurian. */
export const sinifSimgesi = (sinif: number): number => {
  const k = sinif % 100;
  const is = [1, 5, 6].includes(k) ? 0 : [2, 7, 8].includes(k) ? 1 : [3, 9, 10].includes(k) ? 2 : [4, 11, 12].includes(k) ? 3 : 4;
  return (sinif >= 200 ? 5 : 0) + is;
};
/** Orijinal sıralama: lider, sonra yardımcılar, sonra gelen sırayla ötekiler. */
export const uyeSirala = (uyeler: KlanUyesi[]): KlanUyesi[] => {
  const onde = (u: KlanUyesi) => (u.gorev === KLAN_GOREVI.LIDER ? 0 : u.gorev === KLAN_GOREVI.YARDIMCI ? 1 : 2);
  return [...uyeler].sort((a, b) => onde(a) - onde(b));
};

export class KlanPenceresi {
  private liste: KlanListesi | null = null;
  private ilk = 0;
  private secili: string | null = null;
  private p: UiPencere | null = null;

  constructor(private b: KlanPenceresiBaglami) {}

  veri(liste: KlanListesi | null): void {
    this.liste = liste && { azami: liste.azami, uyeler: uyeSirala(liste.uyeler) };
    this.ciz();
  }

  /** Pencere her açıldığında: üye listesi yeniden istenir. */
  acildi(): void {
    const i = this.b.istek();
    if (i?.bilgi()) i.liste(); else this.liste = null;
    this.ciz();
  }

  /** Command > Clan > "Quit clan" (pencerede ayrıl düğmesi yok, orijinalde de). */
  ayril(): void {
    const i = this.b.istek();
    if (!i) { this.b.yok(); return; }
    const k = i.bilgi();
    if (!k) { this.b.mesaj('This user is not in the clan. '); return; }
    this.b.onayla(k.gorev === KLAN_GOREVI.LIDER ? 'Do you want to disband the Knights?' : 'Do you want to quit the Knights?', () => i.ayril());
  }

  /** "Join" düğmesi ve Command > Clan > "Join clan": seçili oyuncu davet edilir. */
  davet(): void {
    const i = this.b.istek();
    if (!i) { this.b.yok(); return; }
    const g = i.bilgi()?.gorev;
    if (g !== KLAN_GOREVI.LIDER && g !== KLAN_GOREVI.YARDIMCI) { this.b.mesaj('You do not have the authority. '); return; }
    i.davet();
  }

  /** "Ban" düğmesi: listede seçili üye. Command > Clan > "Ban from clan": dünyada seçili oyuncu, yoksa listedeki. Lider ve yardımcı. */
  at(ad?: string): void { this.uyeIslemi((i, kim) => this.b.onayla(`Do you want to ban ${kim} from clan?`, () => i.at(kim)), true, ad); }

  private uyeIslemi(is: (i: KlanIstekleri, ad: string) => void, yardimciDa = false, ad: string | null = this.secili): void {
    const i = this.b.istek();
    if (!i) { this.b.yok(); return; }
    const g = i.bilgi()?.gorev;
    if (g !== KLAN_GOREVI.LIDER && !(yardimciDa && g === KLAN_GOREVI.YARDIMCI)) { this.b.mesaj('You do not have the authority. '); return; }
    if (!ad) { this.b.mesaj('Önce bir oyuncuya tıkla ya da klan listesinden bir üye seç.'); return; }
    if (ad.toLowerCase() === this.b.benimAd().toLowerCase()) { this.b.mesaj('You cannot choose yourself. '); return; }
    is(i, ad);
  }

  bagla(p: UiPencere): void {
    this.p = p;
    // açılır kutular (duyuru, not, atma onayı) kullanılmıyor; img_symbol'ün altında duyuru yazısı derece satırıyla çakışıyor
    p.gizleDesen(/^(group_notice|group_memo|group_purge|text_notice|scrollbar_notice|skill_on)$/);
    for (let i = 0; i < SATIR; i++) {
      p.tikla.set(`btn_selected${i}`, () => { this.secili = this.uye(i)?.ad ?? null; this.ciz(); });
      // seçim resmi satır yazılarının ALTINDA kalsın (dosyada üstte); yazılar tıklamayı yutmasın
      const g = p.alan(`grp_member_list_${i}`), d = p.alan(`btn_selected${i}`);
      if (g && d) { g.parentElement!.insertBefore(d, g); g.style.pointerEvents = 'none'; }
    }
    const sayfa = (yon: number) => { this.ilk += yon * SATIR; this.ciz(); };
    const cubuk = p.alan('scrollbar_list'); // yatay çubuk: sol/sağ ok = sayfa
    const oklar = cubuk ? [...cubuk.children].filter((e): e is HTMLElement => e.classList.contains('ui-t1')).sort((a, b) => (parseFloat(a.style.left) || 0) - (parseFloat(b.style.left) || 0)) : [];
    oklar.forEach((ok, n) => { ok.style.pointerEvents = 'auto'; ok.style.cursor = 'pointer'; ok.addEventListener('click', () => sayfa(n === 0 ? -1 : 1)); });
    const parcalar = cubukParcalari(cubuk); if (parcalar) parcalar.yol.style.display = 'none';
    p.el.addEventListener('wheel', (e) => { e.preventDefault(); this.ilk += e.deltaY > 0 ? 1 : -1; this.ciz(); }, { passive: false });

    p.tikla.set('btn_clan_refresh', () => { const i = this.b.istek(); if (!i) this.b.yok(); else if (i.bilgi()) i.liste(); else this.b.mesaj('This user is not in the clan. '); });
    const seciliyle = (is: (ad: string) => void) => () => { if (this.secili) is(this.secili); else this.b.mesaj('Önce klan penceresindeki listeden bir üye seç.'); };
    p.tikla.set('btn_Clan_party', seciliyle((ad) => this.b.partiDavet(ad)));
    p.tikla.set('btn_clan_whisper', seciliyle((ad) => this.b.ozelYaz(ad)));
    p.tikla.set('btn_clan_admit', () => this.davet());
    p.tikla.set('btn_clan_remove', () => this.at());
    p.tikla.set('btn_clan_appoint', () => this.uyeIslemi((i, ad) => this.b.onayla(`${ad} yardımcı lider yapılsın mı?`, () => i.yardimci(ad))));
    p.tikla.set('btn_clan_transfer', () => this.uyeIslemi((i, ad) => this.b.onayla(`Would you like to pass leadership to ${ad}?`, () => i.devret(ad))));
    for (const id of ['btn_bank', 'btn_clan_save', 'btn_clan_ladder_point', 'btn_clan_point', 'btn_clan_union', 'btn_force']) p.tikla.set(id, () => this.b.yok());
    // dar yerler: görev sütunu 42 px, bağlı sayısı sağdaki düğmelerin altına giriyor
    for (const id of ['text_duty', 'text_current_member_count']) for (const e of p.bul(id)) Object.assign(e.style, { fontSize: '9px', letterSpacing: '-0.2px' });
    this.ciz();
  }

  private uye(satir: number): KlanUyesi | undefined { return this.liste?.uyeler[this.ilk + satir]; }

  ciz(): void {
    const p = this.p; if (!p) return;
    const k = this.b.istek()?.bilgi() ?? null;
    const uyeler = k ? this.liste?.uyeler ?? [] : [];
    this.ilk = Math.max(0, Math.min(this.ilk, uyeler.length - SATIR));
    if (!uyeler.some((u) => u.ad === this.secili)) this.secili = null;

    p.metin('text_clan_name', k?.ad ?? 'No Clan');
    p.metin('text_clan_grade', k ? `Grade ${k.derece}` : '-');
    p.metin('text_clan_duty', k ? gorevAdi(k.gorev) : '-');
    const simge = p.alan('img_symbol');
    if (simge) {
      simge.style.display = k ? '' : 'none';
      if (k) simge.style.backgroundImage = `url("/arayuz/doku/${ulusDokusu('el_grade')}_${Math.max(1, Math.min(5, k.derece))}.png")`;
    }
    p.metin('text_clan_member_count', k && this.liste ? `Total users: ${uyeler.length}/${this.liste.azami}` : '');
    p.metin('text_current_member_count', k && this.liste ? `Current Connections: ${uyeler.filter((u) => u.cevrimici).length} users` : '');

    // davet/atma lider ve yardımcıya, atama/devir yalnız lidere görünür (atmayı orijinal yalnız lidere gösterir; kullanıcı kararı)
    const lider = k?.gorev === KLAN_GOREVI.LIDER, yetkili = lider || k?.gorev === KLAN_GOREVI.YARDIMCI;
    for (const id of ['btn_clan_admit', 'btn_clan_remove']) p.goster(id, yetkili);
    for (const id of ['btn_clan_appoint', 'btn_clan_transfer']) p.goster(id, lider);

    for (let i = 0; i < SATIR; i++) {
      const g = p.alan(`grp_member_list_${i}`); if (!g) continue;
      const u = k ? this.uye(i) : undefined;
      g.style.display = u ? '' : 'none';
      p.goster(`btn_selected${i}`, !!u);
      const dugme = p.alan(`btn_selected${i}`); if (dugme) dugme.title = u ? `${u.ad} · ${gorevAdi(u.gorev)} · ${this.b.sinifAdi(u.sinif)} ${u.seviye}` : '';
      p.dugmeBasili(`btn_selected${i}`, !!u && u.ad === this.secili);
      if (!u) continue;
      // her satır grubunda aynı kimlikler var: grubun içinden aranır
      const bul = (id: string) => g.querySelector<HTMLElement>(`:scope > [data-id="${id}"]`);
      const yaz = (id: string, deger: string) => {
        const el = bul(id), s = el?.querySelector('span'); if (!el || !s) return;
        s.textContent = deger;
        Object.assign(el.style, { color: u.cevrimici ? RENK.cevrimici : RENK.cevrimdisi, overflow: 'hidden', whiteSpace: 'nowrap' });
      };
      yaz('text_duty', u.gorev === KLAN_GOREVI.YARDIMCI ? 'Assist.' : u.gorev === 4 ? 'Officer' : u.gorev === 5 ? 'Trainee' : gorevAdi(u.gorev)); // sütun 42 px: kısa yazım
      yaz('text_character', u.ad);
      yaz('text_level', String(u.seviye));
      yaz('text_last_access', u.cevrimici || u.saat < 24 ? 'Today' : `${Math.floor(u.saat / 24)} Day`); // Texts_us 12400 "%d Day"
      const no = sinifSimgesi(u.sinif);
      for (let n = 0; n < 10; n++) { const r = bul(`img_class_${n}`); if (r) { r.style.display = n === no ? '' : 'none'; r.style.opacity = u.cevrimici ? '' : '0.55'; } }
    }
  }
}
