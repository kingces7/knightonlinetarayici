// Botların parti davranışı: gelen davete 1–4 sn sonra evet/hayır, kendi aralarında uzaktan parti kurma ve toplanma, kullanıcıya davet.
// Burada parti durumu ve kararlar tutulur; yürüme, savaş ve ışınlanma isteği durum-makinesi.ts'te, takım kurma yonetmen.ts'te.
import { partiPaketi } from '../kopru/protokol/parti.ts';

const DK = 60_000;
/** Davet kabul olasılığı (kullanıcı kararı: %60; bot daveti ve kullanıcı daveti aynı). */
export const KABUL_ORANI = 0.6;
/** Botların kurduğu partide en büyük seviye farkı (kullanıcı kararı: 5). Kullanıcının daveti bu kurala bağlı değil. */
export const SEVIYE_FARKI = 5;
/** Sunucunun parti sınırı (MAX_PARTY_USERS). */
export const PARTI_SINIRI = 8;
/** Partide kalma süresi (ms): sonra ayrılıp başka yere gider. */
export const PARTI_SURESI = [10 * DK, 30 * DK] as const;
/** Yolladığımız davete bu kadar sürede kimse katılmazsa parti dağıtılır. */
export const DAVET_SABRI = 30_000;
const rastgele = (a: number, b: number) => a + Math.random() * (b - a);

export class BotPartisi {
  /** Cevap bekleyen (bize gelen) davet. */
  davet: { kimden: number; ad: string; zaman: number } | null = null;
  /** Partide peşinden gittiğimiz oyuncu; yoksa -1. */
  izlenen = -1;
  /** Partiyi biz kurduk (lider biziz). */
  kurucu = false;
  bitis = 0;
  /** İzlenenin son vurduğu canavar. */
  liderHedefi: { id: number; zaman: number } | null = null;
  /** Parti üyeleri (kendimiz dahil). */
  readonly uyeler = new Map<number, { ad: string; seviye: number; can: number; enCok: number }>();
  #kabul = -1; // evet dediğimiz davet: sunucu üye listesini yollayınca partideyiz
  #davetim: { kime: number; izle: boolean; zaman: number } | null = null;

  get partide(): boolean { return this.izlenen >= 0 || this.kurucu; }
  /** Partide ya da arada: yeni davet/kurulum yapılmaz. */
  get mesgul(): boolean { return this.partide || this.davet !== null || this.#kabul >= 0; }
  /** Kurduğumuz partiye süresinde kimse katılmadı. */
  yalnizKaldi(simdi: number): boolean { return this.kurucu && !this.uyeler.size && !!this.#davetim && simdi - this.#davetim.zaman > DAVET_SABRI; }
  /** Yolladığımız davetin sahibi (cevap gelmediyse); yoksa -1. */
  get davetEttigim(): number { return this.#davetim?.kime ?? -1; }

  /** Biz davet yolladık. `izle`: katılırsa peşinden gidilecek (kullanıcı); botlar arası partide üyeler bizi izler. */
  davetGonderildi(kime: number, izle: boolean, simdi: number): void {
    this.kurucu = true; this.bitis = simdi + rastgele(...PARTI_SURESI);
    this.#davetim = { kime, izle, zaman: simdi };
  }

  /**
   * WIZ_PARTY paketi. 'davet': bize davet geldi; 'katildi': birinin partisine girdik; 'devret': davet ettiğimiz kullanıcı geldi (liderliği ona ver);
   * 'reddedildi': davetimiz tutmadı; 'bitti': partimiz bitti.
   */
  paket(govde: Uint8Array, ben: number, simdi: number): 'davet' | 'katildi' | 'devret' | 'reddedildi' | 'bitti' | null {
    const p = partiPaketi(govde);
    switch (p.tur) {
      case 'davet': this.davet = { kimden: p.kimlik, ad: p.ad, zaman: simdi + rastgele(1000, 4000) }; return 'davet';
      case 'uye': {
        this.uyeler.set(p.uye.id, { ad: p.uye.ad, seviye: p.uye.seviye, can: p.uye.can, enCok: p.uye.enCokCan });
        if (p.uye.id === this.#kabul) { this.izlenen = this.#kabul; this.#kabul = -1; this.bitis = simdi + rastgele(...PARTI_SURESI); return 'katildi'; }
        if (this.izlenen < 0 && p.uye.id !== ben) this.kurucu = true; // başkasının partisine girmediysek lider biziz
        const d = this.#davetim;
        if (!d || p.uye.id !== d.kime) return null;
        this.#davetim = null;
        if (!d.izle) return null;
        this.izlenen = d.kime; this.kurucu = false; this.bitis = simdi + rastgele(...PARTI_SURESI);
        return 'devret';
      }
      case 'hata': {
        const d = this.#davetim;
        if (!d) return null;
        this.#davetim = null;
        if (!this.uyeler.size) this.kurucu = false;
        return 'reddedildi';
      }
      case 'can': { const u = this.uyeler.get(p.id); if (u) { u.can = p.can; u.enCok = p.enCokCan; } return null; }
      case 'seviye': { const u = this.uyeler.get(p.id); if (u) u.seviye = p.seviye; return null; }
      case 'cikti':
        this.uyeler.delete(p.id);
        return this.partide && (p.id === this.izlenen || p.id === ben) ? 'bitti' : null;
      // davet geri çekilince ya da tek davetimiz reddedilince de bu gelir: o zaman ortada parti yoktu
      case 'dagildi': { const vardi = this.izlenen >= 0 || this.uyeler.size > 0; this.sifirla(); return vardi ? 'bitti' : null; }
      default: return null;
    }
  }

  /** Zamanı gelen davetin cevabı (true = katıl); zamanı gelmediyse ya da davet yoksa null. `uygun`: seviye kuralı tutuyor. */
  cevap(simdi: number, olu: boolean, uygun: boolean, zar = Math.random()): boolean | null {
    const d = this.davet;
    if (!d || simdi < d.zaman) return null;
    const kabul = !olu && uygun && zar < KABUL_ORANI;
    this.davet = null; this.#kabul = kabul ? d.kimden : -1;
    return kabul;
  }

  sifirla(): void {
    this.davet = null; this.#kabul = -1; this.#davetim = null;
    this.izlenen = -1; this.kurucu = false; this.liderHedefi = null; this.uyeler.clear();
  }
}

/** Botların kullanıcıya davet sıklığı (kullanıcı kararı): aynı bot aynı karaktere 3 dk'da bir; iki botun daveti arasında en az 30 sn. */
export class DavetDefteri {
  readonly #bot = new Map<string, number>();
  readonly #kisi = new Map<string, number>();
  uygun(bot: string, kisi: string, simdi: number): boolean { return simdi >= (this.#bot.get(`${bot}|${kisi}`) ?? 0) && simdi >= (this.#kisi.get(kisi) ?? 0); }
  yollandi(bot: string, kisi: string, simdi: number): void { this.#bot.set(`${bot}|${kisi}`, simdi + 3 * DK); this.#kisi.set(kisi, simdi + DK / 2); }
}

/** Yönetmenin botlara verdiği ortak bilgi. */
export interface Sosyal {
  /** Kullanıcının karakteri mi. */
  kullanici(ad: string): boolean;
  /** Kullanıcının karakteri ya da onun partisindeki bot: bunların avına dokunulmaz. */
  korunan(ad: string): boolean;
  /** Bu kullanıcı karakteri bir botla partide mi (partideyken davet yollanmaz). */
  partideki(ad: string): boolean;
  /** Oyundaki kullanıcı karakterleri (uzaktan davet için). */
  cevrimici(): ReadonlyArray<{ ad: string; seviye: number; ulus: number }>;
  defter: DavetDefteri;
}

/** Seviyeler arası en büyük fark kurala uyuyor mu. */
export function seviyeUygun(seviyeler: readonly number[]): boolean { return Math.max(...seviyeler) - Math.min(...seviyeler) <= SEVIYE_FARKI; }

export interface TakimAdayi { ulus: number; seviye: number }
/** Rastgele bir lider ve onunla aynı ulustan 1–4 bot (haritanın neresinde olurlarsa olsunlar), seviye farkı kurala uyar; yoksa null. */
export function takimSec<T extends TakimAdayi>(adaylar: readonly T[], zar: () => number = Math.random): T[] | null {
  if (adaylar.length < 2) return null;
  const lider = adaylar[Math.floor(zar() * adaylar.length)];
  const boy = 2 + Math.floor(zar() * 4);
  const takim = [lider];
  const fark = (a: T) => Math.abs(a.seviye - lider.seviye);
  for (const a of adaylar.filter((a) => a !== lider && a.ulus === lider.ulus).sort((a, b) => fark(a) - fark(b))) {
    if (takim.length < boy && seviyeUygun([...takim, a].map((u) => u.seviye))) takim.push(a);
  }
  return takim.length > 1 ? takim : null;
}

export interface PartiYeri { bolge: number; seviye: number; x: number; z: number }
/** Bu kadar yakın olanlar aynı yerde sayılır (m). */
const YANINDA = 50;
const yaninda = (a: PartiYeri, b: PartiYeri) => a.bolge === b.bolge && Math.hypot(a.x - b.x, a.z - b.z) <= YANINDA;

/**
 * Botların partisinde kim kimin yanına ışınlanır (kullanıcı kararı): azınlık çoğunluğun yanına; eşitlikte (iki kişide hep)
 * düşük seviyeli yüksek seviyelinin yanına. Herkes aynı yerdeyse null.
 */
export function toplanma<T extends PartiYeri>(uyeler: readonly T[]): { hedef: T; gidecekler: T[] } | null {
  if (uyeler.length < 2) return null;
  const kalabalik = (u: T) => uyeler.filter((v) => yaninda(u, v)).length;
  const hedef = uyeler.reduce((en, u) => ((kalabalik(u) - kalabalik(en) || u.seviye - en.seviye) > 0 ? u : en));
  const gidecekler = uyeler.filter((u) => !yaninda(u, hedef));
  return gidecekler.length ? { hedef, gidecekler } : null;
}
