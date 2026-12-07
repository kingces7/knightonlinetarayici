// Botların parti davranışı: gelen davete 1–4 sn sonra evet/hayır, kendi aralarında parti kurma, kullanıcıya seyrek davet.
// Burada parti durumu ve kararlar tutulur; yürüme ve savaş durum-makinesi.ts'te.
import { partiPaketi } from '../kopru/protokol/parti.ts';

const DK = 60_000;
/** Davet kabul olasılığı (kullanıcı kararı: %50); seviye farkı 15'i geçiyorsa üçte biri. */
export function kabulOlasiligi(seviyeFarki: number): number { return Math.abs(seviyeFarki) > 15 ? 0.5 / 3 : 0.5; }
/** Partide kalma süresi (ms): sonra ayrılıp başka yere gider. */
export const PARTI_SURESI = [10 * DK, 30 * DK] as const;
/** Yolladığımız davete bu kadar sürede kimse katılmazsa parti dağıtılır. */
export const DAVET_SABRI = 30_000;
const rastgele = (a: number, b: number) => a + Math.random() * (b - a);

export class BotPartisi {
  /** Cevap bekleyen (bize gelen) davet. */
  davet: { kimden: number; zaman: number } | null = null;
  /** Partide peşinden gittiğimiz oyuncu; yoksa -1. */
  izlenen = -1;
  /** Partiyi biz kurduk (lider biziz). */
  kurucu = false;
  bitis = 0;
  /** İzlenenin son vurduğu canavar. */
  liderHedefi: { id: number; zaman: number } | null = null;
  readonly uyeler = new Map<number, { can: number; enCok: number }>();
  #kabul = -1; // evet dediğimiz davet: sunucu üye listesini yollayınca partideyiz
  #beklenen = -1; // parti kuran bot arkadaşımız: onun davetine hep evet
  #davetim: { kime: number; izle: boolean; zaman: number } | null = null;

  get partide(): boolean { return this.izlenen >= 0 || this.kurucu; }
  /** Partide ya da arada: yeni davet/kurulum yapılmaz. */
  get mesgul(): boolean { return this.partide || this.davet !== null || this.#kabul >= 0; }
  /** Kurduğumuz partiye süresinde kimse katılmadı. */
  yalnizKaldi(simdi: number): boolean { return this.kurucu && !this.uyeler.size && !!this.#davetim && simdi - this.#davetim.zaman > DAVET_SABRI; }
  /** Yolladığımız davetin sahibi (cevap gelmediyse); yoksa -1. */
  get davetEttigim(): number { return this.#davetim?.kime ?? -1; }

  bekle(lider: number): void { this.#beklenen = lider; }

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
      case 'davet': this.davet = { kimden: p.kimlik, zaman: simdi + rastgele(1000, 4000) }; return 'davet';
      case 'uye': {
        this.uyeler.set(p.uye.id, { can: p.uye.can, enCok: p.uye.enCokCan });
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
      case 'cikti':
        this.uyeler.delete(p.id);
        return this.partide && (p.id === this.izlenen || p.id === ben) ? 'bitti' : null;
      case 'dagildi': { const vardi = this.partide; this.sifirla(); return vardi ? 'bitti' : null; } // davet geri çekilince de bu gelir
      default: return null;
    }
  }

  /** Zamanı gelen davetin cevabı (true = katıl); zamanı gelmediyse ya da davet yoksa null. */
  cevap(simdi: number, olu: boolean, seviyeFarki: number, zar = Math.random()): boolean | null {
    const d = this.davet;
    if (!d || simdi < d.zaman) return null;
    const kabul = !olu && (d.kimden === this.#beklenen || zar < kabulOlasiligi(seviyeFarki));
    this.davet = null; this.#beklenen = -1; this.#kabul = kabul ? d.kimden : -1;
    return kabul;
  }

  sifirla(): void {
    this.davet = null; this.#kabul = -1; this.#beklenen = -1; this.#davetim = null;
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
  defter: DavetDefteri;
}

export interface TakimAdayi { bolge: number; ulus: number; seviye: number; x: number; z: number }
/** Rastgele bir lider ve ona en yakın, seviyesi yakın 1–4 bot (2–5 kişilik parti); uygun kimse yoksa null. */
export function takimSec<T extends TakimAdayi>(adaylar: readonly T[], zar: () => number = Math.random): T[] | null {
  if (adaylar.length < 2) return null;
  const lider = adaylar[Math.floor(zar() * adaylar.length)];
  const uzak = (a: T) => Math.hypot(a.x - lider.x, a.z - lider.z);
  const uyeler = adaylar.filter((a) => a !== lider && a.bolge === lider.bolge && a.ulus === lider.ulus && Math.abs(a.seviye - lider.seviye) <= 8 && uzak(a) < 120)
    .sort((a, b) => uzak(a) - uzak(b)).slice(0, 1 + Math.floor(zar() * 4));
  return uyeler.length ? [lider, ...uyeler] : null;
}
