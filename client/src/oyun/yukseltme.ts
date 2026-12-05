// Örs (eşya yükseltme) — oyun mantığı ile pencere arasındaki sözleşme. Mantık: bugger; pencere: ross.
// Kurallar sunucuyla aynı (GameServer/ItemUpgradeSystem.cpp); paketler kopru/protokol/yukseltme.ts.
import { ORS_KODU, ORS_PARSOMENLERI, ORS_REVERSE, ORS_TAKI_PARSOMENI, ORS_TAKI_TRINASI, ORS_TRINALARI, orsKurali, orsSiralari, orsUygula, takiSiralari, yukseltmeIstegi, type OrsPaketi, type OrsVerisi } from '../../../kopru/protokol/yukseltme.ts';
import { type EsyaTanimi, esyaBulSunucu } from './veri';

/** Seçimin ön denetimi: tamamsa sunucuda çıkacak eşya ve ücret; değilse oyuncuya gösterilecek ileti. */
export type OrsDenetimi =
  | { tamam: true; yeni: EsyaTanimi; ucret: number }
  | { tamam: false; neden: string };

/** Sunucunun cevabı. Pencereye verildiğinde envanter ve para ZATEN güncellenmiştir. */
export interface OrsSonucu {
  basarili: boolean;
  /** Sunucu kodu: 0 eşya yandı, 1 yükseldi, 2 şu an yapılamaz, 3 para yetmiyor, 4 uymuyor, 5 kiralık/mühürlü/bağlı. */
  kod: number;
  /** Orijinal ileti (İngilizce). */
  metin: string;
  /** Yükseltilen eşyanın çanta yuvası (sunucu eşya listesi yollamadıysa −1). */
  yuva: number;
  /** Yuvadaki yeni hâl; yandıysa ya da değişmediyse null. */
  yeni: EsyaTanimi | null;
}

/**
 * Mantığın pencereye verdiği işlemler (OyunArayuzu bağlamasında `b.ors`). Yuva = çanta dizini 0–27 (oyuncu.envanter).
 * `parsomenYuvalari`: bir parşömen, isteğe bağlı bir de Trina (sıra önemli değil; mantık ayırır).
 * Pencere tarafı (OyunArayuzu): `orsAc()` = örs penceresini aç (sunucu onay verdi); `orsSonucu(s: OrsSonucu)` = cevap geldi.
 * Kapatma pencerenindir (Esc / çarpı); sunucuya bir şey yollanmaz.
 */
export interface OrsIslemleri {
  /** Çantadaki bu eşya parşömen mi (sağ tıkta hangi yuvaya konacağını seçmek için). */
  parsomenMi(yuva: number): boolean;
  /** Çantadaki bu eşya Trina mı (parşömenin yanındaki ikinci malzeme). */
  trinaMi(yuva: number): boolean;
  denetle(esyaYuvasi: number, parsomenYuvalari: number[]): OrsDenetimi;
  /** null = istek sunucuya gitti, cevap `orsSonucu` ile gelir; yazı = gitmedi, nedeni göster. */
  yukseltmeDene(esyaYuvasi: number, parsomenYuvalari: number[]): string | null;
  /** Takı penceresi: takı parşömeni / Accessory Trina mı. */
  takiParsomeniMi(yuva: number): boolean;
  takiTrinasiMi(yuva: number): boolean;
  /** `takiYuvalari`: üç takı yuvası (ayrı çanta yuvaları, aynı takı); `malzemeYuvalari`: takı parşömeni + isteğe bağlı Accessory Trina. */
  takiDenetle(takiYuvalari: number[], malzemeYuvalari: number[]): OrsDenetimi;
  /** `yukseltmeDene` gibi; cevapta `yuva` = ilk takının yuvası. Başarısızlıkta üç takı da gider. */
  takiDene(takiYuvalari: number[], malzemeYuvalari: number[]): string | null;
}

/** Onay sorusu (orijinal 6705): `yukseltmeDene`'den ÖNCE pencere sorar. */
export const ORS_ONAY_SORUSU = 'The item might be destroyed while performing the upgrade.  Will you continue?';
/** Sunucu iki istek arasında 2 sn istiyor (UPGRADE_DELAY); bu sürede `yukseltmeDene` neden döndürür. */
export const ORS_BEKLEME_MS = 2200;

// ---------------------------------------------------------------- mantık

// Orijinal iletiler (Texts_us 6700–6704, 10748, 10760, 15103)
const ILETI = {
  BASARILI: 'Item upgrade succeeded.', YANDI: 'Item upgrade failed.', YAPILAMAZ: 'Cannot perform item upgrade.',
  PARA_YOK: "You don't have enough Coins.", UYMUYOR: 'The items required for upgrade does not match.',
};
/** Eşya bayrağı (sunucu ItemFlag) → ret iletisi: 1 kiralık, 3 kopya, 4 mühürlü, 8 bağlı. */
const BAYRAK_ILETISI: Record<number, string> = { 1: 'You cannot upgrade a rented item.', 3: 'Items with duplicated serial number cannot be upgraded.', 4: 'Sealed items cannot be upgraded.', 8: ILETI.YAPILAMAZ };
/** Takıya stat basan parşömenler: sunucu kapalı tutuyor. Pencere takı parşömeni sayar ki neden söylenebilsin. */
const TAKI_KAPALI = [379160000, 379161000, 379162000, 379163000, 379164000];
/** Sunucu meşgul olana cevap vermiyor: bu kadar beklenip pencere serbest bırakılır. */
const CEVAP_SURESI_MS = 5000;

export interface OrsBaglami {
  oyuncu: { envanter: (EsyaTanimi | null)[]; altin: number };
  gonder: (govde: Uint8Array) => void;
  /** Şu an örs kullanılamaz (ölü, takas, pazar, bağlantı yok). */
  engel: () => boolean;
  /** Pencereyi aç (sunucu onay verdi, kurallar yüklendi). */
  ac: () => void;
  /** Envanter güncellendikten sonra. */
  sonuc: (s: OrsSonucu) => void;
}

export function orsSistemi(b: OrsBaglami): OrsIslemleri & { paket: (p: OrsPaketi) => void } {
  let npcId = 0, kural: ReturnType<typeof orsKurali> | null = null, yukleniyor: Promise<void> | null = null;
  let bekleyen: ReturnType<typeof setTimeout> | null = null, sonIstek = -Infinity;
  const yukle = () => (yukleniyor ??= fetch('/oyun/ors.json')
    .then(async (y) => { kural = orsKurali(await y.json() as OrsVerisi); })
    .catch((e: unknown) => { yukleniyor = null; console.warn('ors.json okunamadı (araclar/sunucu/oyuncu-disa-aktar.ps1)', e); }));
  const no = (e: EsyaTanimi) => e.sunucuNo ?? e.no;
  const bayrakli = (e: EsyaTanimi & { bayrak?: number }) => BAYRAK_ILETISI[e.bayrak ?? 0];

  const turu = (yuva: number, liste: readonly number[]) => { const e = b.oyuncu.envanter[yuva]; return !!e && liste.includes(no(e)); };
  // Reverse de parşömen sayılır: pencerede parşömen yerine otursun, denetle nedenini söylesin
  const parsomenMi = (yuva: number) => turu(yuva, ORS_PARSOMENLERI) || turu(yuva, [ORS_REVERSE]), trinaMi = (yuva: number) => turu(yuva, ORS_TRINALARI);
  const yuvadakiNo = (y: number) => { const e = b.oyuncu.envanter[y]; return e ? no(e) : 0; };
  type Siralar = ReturnType<typeof orsSiralari>;
  const ret = (neden: string): OrsDenetimi => ({ tamam: false, neden });

  /** `s`: sunucuya gidecek sıra; `p`: parşömenin sıradaki yeri (Trina varsa hemen ardında). */
  const denetleSira = (s: Siralar, p: number): OrsDenetimi => {
    if (!kural) return ret(ILETI.YAPILAMAZ);
    if (!s) return ret(ILETI.UYMUYOR);
    const engel = s.map((x) => bayrakli(b.oyuncu.envanter[x.yuva]!)).find(Boolean); if (engel) return ret(engel);
    const r = kural(s[0].no, s[p].no, s[p + 1]?.no);
    if (!r) return ret(ILETI.UYMUYOR);
    if (b.oyuncu.altin < r.ucret) return ret(ILETI.PARA_YOK);
    return { tamam: true, yeni: esyaBulSunucu(r.yeni), ucret: r.ucret };
  };
  const siralar = (esyaYuvasi: number, malzemeler: number[]) => orsSiralari(yuvadakiNo, esyaYuvasi, malzemeler);
  const takiSirasi = (takilar: number[], malzemeler: number[]) => takiSiralari(yuvadakiNo, takilar, malzemeler);
  const denetle = (esyaYuvasi: number, parsomenYuvalari: number[]): OrsDenetimi =>
    parsomenYuvalari.some((y) => turu(y, [ORS_REVERSE])) ? ret('Reverse parşömeni şimdilik kapalı.') : denetleSira(siralar(esyaYuvasi, parsomenYuvalari), 1);
  const takiDenetle = (takilar: number[], malzemeler: number[]): OrsDenetimi =>
    malzemeler.some((y) => turu(y, TAKI_KAPALI)) ? ret('Bu takı parşömeni şimdilik kapalı.') : denetleSira(takiSirasi(takilar, malzemeler), 3);

  /** Ön denetimden geçen isteği yollar; null = gitti, yazı = gitmeme nedeni. */
  const dene = (denetim: () => OrsDenetimi, s: () => Siralar, alt: 2 | 3): string | null => {
    if (b.engel()) return ILETI.YAPILAMAZ;
    if (bekleyen !== null || performance.now() - sonIstek < ORS_BEKLEME_MS) return 'Biraz bekle.';
    const d = denetim();
    if (!d.tamam) return d.neden;
    b.gonder(yukseltmeIstegi(npcId, s()!, alt));
    sonIstek = performance.now();
    bekleyen = setTimeout(() => { bekleyen = null; b.sonuc({ basarili: false, kod: ORS_KODU.MESGUL, metin: ILETI.YAPILAMAZ, yuva: -1, yeni: null }); }, CEVAP_SURESI_MS);
    return null;
  };

  return {
    parsomenMi,
    trinaMi,
    denetle,
    yukseltmeDene: (esyaYuvasi, parsomenYuvalari) => dene(() => denetle(esyaYuvasi, parsomenYuvalari), () => siralar(esyaYuvasi, parsomenYuvalari), 2),
    takiParsomeniMi: (yuva) => turu(yuva, [ORS_TAKI_PARSOMENI, ...TAKI_KAPALI]),
    takiTrinasiMi: (yuva) => turu(yuva, [ORS_TAKI_TRINASI]),
    takiDenetle,
    takiDene: (takilar, malzemeler) => dene(() => takiDenetle(takilar, malzemeler), () => takiSirasi(takilar, malzemeler), 3),
    paket(p) {
      if (p.tur === 'ac') { npcId = p.npcId; void yukle().then(() => { if (kural) b.ac(); }); return; }
      if (bekleyen !== null) { clearTimeout(bekleyen); bekleyen = null; }
      orsUygula(b.oyuncu.envanter, p.kod, p.esyalar, esyaBulSunucu);
      const asil = p.esyalar[0], basarili = p.kod === ORS_KODU.BASARILI;
      const metin = basarili ? ILETI.BASARILI : p.kod === ORS_KODU.YANDI ? ILETI.YANDI : p.kod === ORS_KODU.PARA_YOK ? ILETI.PARA_YOK : p.kod === ORS_KODU.UYMUYOR && asil ? ILETI.UYMUYOR : ILETI.YAPILAMAZ;
      b.sonuc({ basarili, kod: p.kod, metin, yuva: asil?.yuva ?? -1, yeni: basarili && asil ? b.oyuncu.envanter[asil.yuva] : null });
    },
  };
}
