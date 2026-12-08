// Otopilot oturumu: kullanıcının arka plandaki sekmesindeki karakteri botlar gibi oynatır (aynı BotBeyni).
// Sunucu bağlantısı, şifreleme ve paket sırası sekmede kalır: sekme sunucudan gelen oyun paketlerini buraya yollar, beynin istediği
// paketleri kendisi gönderir. Hesap adı ve şifre buraya hiç gelmez. WebSocket kapısı: kopru/src/otopilot.ts.
//
// İletiler. İkili (her iki yönde): [opcode][gövde]. Metin (JSON): sekme → `giris`, `devral`, `dur`; otopilot → `durum`, `hata`.
// Beyin sekme görünürken yalnız izler (hiç paket yollamaz); `devral` ile oynamaya başlar, `dur` ile bırakır.
import type { Paket } from '../kopru/protokol/kanal.ts';
import type { BenimBilgim } from '../kopru/protokol/paketler.ts';
import type { DevirDurumu } from '../kopru/protokol/otopilot.ts';
import { BotBeyni, TIK_MS, type BeyinBaglantisi, type OrtakHedefler } from './durum-makinesi.ts';
import type { AvOrtak } from './av.ts';
import type { BotBecerisi } from './beceri.ts';
import type { PazarVerisi } from './esya.ts';
import { DavetDefteri, SEVIYE_FARKI, type Sosyal } from './parti.ts';
import { ULUS_ADI, hataYaz, type BotHesabi, type Meslek, type Ulus } from './ortak.ts';
import type { PanelSatiri } from './telemetri.ts';

/** Otopilotun kendi parti daveti: bu aralıkla, bu olasılıkla; partisi bu boyu geçmez. */
const DAVET_ARASI = 30_000, DAVET_OLASILIGI = 0.3, PARTI_BOYU = 4;
/** Sekmeye durum bu kadar tikte bir yazılır (1 sn). */
const DURUM_TIKI = Math.round(1000 / TIK_MS);

export type SekmeIletisi =
  | { tur: 'giris'; benim: Omit<BenimBilgim, 'deneyim' | 'azamiDeneyim'> & { deneyim: string; azamiDeneyim: string }; bolge: number }
  | { tur: 'devral'; anlik: DevirDurumu }
  | { tur: 'dur' };

/** Bütün oturumların paylaştığı veri. */
export interface OtopilotOrtami {
  av: AvOrtak; pazar: PazarVerisi; beceriler: readonly BotBecerisi[];
  /** Kullanıcının karakter adları (küçük harf). */
  kullaniciAdlari(): ReadonlySet<string>;
  /** Oyundaki botlar (yönetmenin canlı özeti); okunamazsa boş. */
  botlar(): ReadonlyArray<Pick<PanelSatiri, 'adı' | 'ırkı' | 'seviye'>>;
  oturumlar: Set<OtopilotOturumu>;
  defter: DavetDefteri;
}

const ortak: OrtakHedefler = { kacBot: () => 0, al: () => {}, birak: () => {} }; // botların hedefleri bilinmez: başkasının savaşını beyin paketlerden görür

/** Karakter bilgisinden beynin istediği hesap kaydı (hesap adı ve şifre boş: kullanılmaz). */
export function hesapKur(m: BenimBilgim): BotHesabi {
  const k = m.sinif % 100;
  const s = m.statlar;
  return {
    id: `otopilot-${m.ad}`, hesap: '', sifre: '', karakter: m.ad, ulus: m.ulus as Ulus, irk: m.irk, sinif: m.sinif,
    meslek: (k <= 4 ? k : Math.ceil((k - 4) / 2)) as Meslek,
    statlar: { str: s.str.deger, sta: s.sta.deger, dex: s.dex.deger, int: s.int.deger, cha: s.cha.deger },
    kisilik: { cesaret: 0.6, merak: 0.5, sosyallik: 0.5, sabir: 0.5, acgozluluk: 0.5 },
  };
}

/** Davet edilecek bot: aynı ulus, seviye farkı kurala uyar, partide değil. */
export function davetAdayi(botlar: ReturnType<OtopilotOrtami['botlar']>, ulus: Ulus, seviye: number, uyeler: ReadonlySet<string>, zar = Math.random()): string | null {
  const uygun = botlar.filter((b) => b.ırkı === ULUS_ADI[ulus] && Math.abs(b.seviye - seviye) <= SEVIYE_FARKI && !uyeler.has(b.adı));
  return uygun.length ? uygun[Math.floor(zar * uygun.length)].adı : null;
}

export class OtopilotOturumu {
  beyin: BotBeyni<BeyinBaglantisi> | null = null;
  etkin = false;
  #tik: ReturnType<typeof setInterval> | null = null;
  #sayac = 0;
  #sonDavet = 0;
  readonly #o: OtopilotOrtami;
  readonly #yolla: (veri: Uint8Array | string) => void;

  constructor(o: OtopilotOrtami, yolla: (veri: Uint8Array | string) => void) {
    this.#o = o; this.#yolla = yolla;
    o.oturumlar.add(this);
  }

  /** Sunucudan sekmeye gelen oyun paketi. */
  paket(p: Paket): void {
    try { this.beyin?.paketIsle(p); }
    catch (e) { hataYaz(`paket:${p.opcode}`, `[otopilot] paket 0x${p.opcode.toString(16)} işlenemedi: ${(e as Error).message}`); }
  }

  ileti(m: SekmeIletisi): void {
    if (m.tur === 'giris') this.#giris(m);
    else if (m.tur === 'devral') this.#devral(m.anlik);
    else if (m.tur === 'dur') this.#dur();
  }

  kapat(): void {
    this.etkin = false; // sekme gitti: beyin artık bir şey yollayamaz
    if (this.#tik) clearInterval(this.#tik);
    this.#tik = null;
    this.beyin?.durdur();
    this.#o.oturumlar.delete(this);
  }

  #giris(m: Extract<SekmeIletisi, { tur: 'giris' }>): void {
    const benim = { ...m.benim, deneyim: BigInt(m.benim.deneyim), azamiDeneyim: BigInt(m.benim.azamiDeneyim) } as BenimBilgim;
    const baglanti = {
      kapandi: false, dinleyici: null, kuyruguBosalt: () => [],
      gonder: (op: number, govde: Uint8Array = new Uint8Array(0)) => {
        if (!this.etkin) return; // sekme görünürken beyin yalnız izler
        const v = new Uint8Array(govde.length + 1); v[0] = op; v.set(govde, 1);
        this.#yolla(v);
      },
    };
    try {
      this.beyin = new BotBeyni(hesapKur(benim), baglanti, benim, m.bolge, () => {}, ortak, this.#o.av, this.#o.pazar, this.#o.beceriler, this.#sosyal());
      this.beyin.otopilot = true;
      console.log(`[otopilot] ${benim.ad} bağlandı (bölge ${m.bolge})`);
    } catch (e) {
      console.error(`[otopilot] ${benim.ad} için beyin kurulamadı: ${(e as Error).message}`);
      this.#yolla(JSON.stringify({ tur: 'hata', metin: 'Otomatik oynama bu haritada çalışmıyor.' }));
    }
  }

  #devral(anlik: DevirDurumu): void {
    const b = this.beyin;
    if (!b || this.etkin) return;
    b.devral(anlik);
    this.etkin = true; this.#sonDavet = Date.now();
    this.#tik = setInterval(() => {
      try { b.tik(); this.#davet(b); if (++this.#sayac % DURUM_TIKI === 0) this.#durumYolla(false); }
      catch (e) { hataYaz(`tik:${(e as Error).message}`, `[otopilot] [${b.h.karakter}] tik hatası: ${(e as Error).stack ?? e}`); }
    }, TIK_MS);
    console.log(`[otopilot] ${b.h.karakter} devralındı`);
  }

  #dur(): void {
    const b = this.beyin;
    if (!b || !this.etkin) return;
    if (this.#tik) clearInterval(this.#tik);
    this.#tik = null;
    b.devret(); // "durdu", "kalktı" paketleri sekme hâlâ kabul ederken gider
    this.etkin = false;
    this.#durumYolla(true);
    console.log(`[otopilot] ${b.h.karakter} geri verildi`);
  }

  #durumYolla(son: boolean): void { this.#yolla(JSON.stringify({ tur: 'durum', son, ...this.beyin!.devirCikisi() })); }

  /** Boştaysa ya da kendi partisinde yer varsa arada bir bot çağırır (botların kendi aralarında yaptığı gibi). */
  #davet(b: BotBeyni<BeyinBaglantisi>): void {
    const simdi = Date.now(), p = b.parti;
    if (simdi - this.#sonDavet < DAVET_ARASI) return;
    this.#sonDavet = simdi;
    const yerVar = p.kurucu && p.uyeler.size > 1 && p.uyeler.size < PARTI_BOYU;
    if (b.partiKapali || b.durum === 'oldu' || !(b.partiyeUygun || yerVar) || Math.random() >= DAVET_OLASILIGI) return;
    const ad = davetAdayi(this.#o.botlar(), b.h.ulus, b.seviye, new Set([...p.uyeler.values()].map((u) => u.ad)));
    if (ad) b.partiDavet(ad, -1);
  }

  /** Kullanıcının öteki karakteri ve onun partisi korunur; davet sıklığı kuralı ona da uyar. */
  #sosyal(): Sosyal {
    const o = this.#o;
    const digerleri = () => [...o.oturumlar].flatMap((x) => (x !== this && x.beyin ? [x.beyin] : []));
    const kullanici = (ad: string) => ad.toLowerCase() !== this.beyin?.h.karakter.toLowerCase() && o.kullaniciAdlari().has(ad.toLowerCase());
    return {
      kullanici,
      korunan: (ad) => kullanici(ad) || digerleri().some((b) => [...b.parti.uyeler.values()].some((u) => u.ad === ad)),
      partideki: (ad) => digerleri().some((b) => b.h.karakter === ad && b.parti.uyeler.size > 1),
      cevrimici: () => digerleri().map((b) => ({ ad: b.h.karakter, seviye: b.seviye, ulus: b.h.ulus })),
      defter: o.defter,
    };
  }
}
