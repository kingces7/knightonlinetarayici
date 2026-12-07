// Av alanları ve zorlanma (bot beyni): seviyeye uygun canavar doğuş noktası seçimi, aynı yere yığılmama, zorlanınca o türü bir süre bırakma.
// Doğuş noktaları sunucunun yerleşim tablosundan (K_NPCPOS1098 + K_MONSTER) yönetmen açılışında okunur; botlar yine yalnız gördükleri canavara vurur.
import fs from 'node:fs';
import path from 'node:path';
import { BOT_KLASORU, dosyaYazAtomik, sqlCalistir } from './ortak.ts';

export interface AvNoktasi { bolge: number; x: number; z: number; protoNo: number; seviye: number; adet: number }

/** Botlar arası nokta doluluğu (yönetmen sağlar). */
export interface AvOrtak { noktalar: AvNoktasi[]; doluluk(n: AvNoktasi): number; al(n: AvNoktasi, bot: string): void; birak(n: AvNoktasi, bot: string): void }

/** Botun kasacağı en düşük canavar seviyesi: 5 alt (daha düşükleri yeni başlayanlara kalır). */
export const altSeviye = (seviye: number): number => Math.max(1, seviye - 5);
/** Bir noktada aynı anda kasacak bot sayısı: canavarın yarısı kadar. */
export const noktaKapasitesi = (n: AvNoktasi): number => Math.max(1, Math.ceil(n.adet / 2));

/** Seviyeye uygun en iyi nokta: yakın, boş ve canavarı botun bir seviye altına yakın olan. Uygun yoksa null. */
export function noktaSec(
  noktalar: readonly AvNoktasi[],
  k: { bolge: number; x: number; z: number; seviye: number; uygun: (n: AvNoktasi) => boolean; doluluk: (n: AvNoktasi) => number },
): AvNoktasi | null {
  let en: AvNoktasi | null = null, enPuan = Infinity;
  for (const n of noktalar) {
    if (n.bolge !== k.bolge || n.seviye < altSeviye(k.seviye) || n.seviye > k.seviye + 1) continue;
    const dolu = k.doluluk(n) / noktaKapasitesi(n);
    // puan metre cinsindendir: dolu nokta çok uzaktaymış gibi sayılır
    const puan = Math.hypot(n.x - k.x, n.z - k.z) + (dolu >= 1 ? 1000 * dolu : 100 * dolu) + 10 * Math.abs(k.seviye - 1 - n.seviye);
    if (puan < enPuan && k.uygun(n)) { en = n; enPuan = puan; }
  }
  return en;
}

/** Zorlanma ölçütü (kullanıcı kararı 2026-12-07): destek yok, yalnız tür bir süre (3 dk) bırakılır. */
export const ZORLANMA = { olum: 3, pencereMs: 600_000, kacirma: 3, yasakMs: 180_000 } as const;

export class Zorlanma {
  readonly #olumler = new Map<number, number[]>();
  readonly #kacirma = new Map<number, number>();
  readonly #yasak = new Map<number, number>();

  /** Bu türe öldü. true: tür şimdi yasaklandı. */
  oldum(protoNo: number, simdi = Date.now()): boolean {
    const l = [...(this.#olumler.get(protoNo) ?? []).filter((t) => simdi - t < ZORLANMA.pencereMs), simdi];
    this.#olumler.set(protoNo, l);
    return l.length >= ZORLANMA.olum && this.#yasakla(protoNo, simdi);
  }
  /** Süresinde öldüremedi. true: tür şimdi yasaklandı. */
  kacirdim(protoNo: number, simdi = Date.now()): boolean {
    const n = (this.#kacirma.get(protoNo) ?? 0) + 1;
    this.#kacirma.set(protoNo, n);
    return n >= ZORLANMA.kacirma && this.#yasakla(protoNo, simdi);
  }
  oldurdum(protoNo: number): void { this.#kacirma.delete(protoNo); }
  yasakli(protoNo: number, simdi = Date.now()): boolean { return (this.#yasak.get(protoNo) ?? 0) > simdi; }
  /** Yasaklı türü varken bot daha kolay canavar arar ve daha erken dinlenir. */
  zorda(simdi = Date.now()): boolean { return [...this.#yasak.values()].some((t) => t > simdi); }
  #yasakla(protoNo: number, simdi: number): true {
    this.#yasak.set(protoNo, simdi + ZORLANMA.yasakMs); this.#olumler.delete(protoNo); this.#kacirma.delete(protoNo);
    return true;
  }
}

/**
 * Av hakkı: başkasının savaştığı canavara bot vurmaz. Korunan oyuncuda (kullanıcı ve partisi) kural kesindir:
 * vurduğu ya da ona saldıran canavara kimse dokunmaz, avlandığı yerin çevresinden canavar seçilmez.
 */
export const AV_HAKKI = { baskasiMs: 10_000, korunanMs: 20_000, avMs: 60_000, yaricap: 20 } as const;

export class AvHakki {
  readonly #vurus = new Map<number, Map<number, number>>(); // canavar → (oyuncu → son savaş zamanı)
  readonly #avci = new Map<number, number>(); // oyuncu → son savaş zamanı

  kaydet(canavar: number, oyuncu: number, simdi: number): void {
    let m = this.#vurus.get(canavar);
    if (!m) this.#vurus.set(canavar, (m = new Map()));
    m.set(oyuncu, simdi); this.#avci.set(oyuncu, simdi);
  }
  sil(canavar: number): void { this.#vurus.delete(canavar); }
  temizle(): void { this.#vurus.clear(); this.#avci.clear(); }

  /** Partimizden olmayan biri şu an bu canavarla savaşıyor mu. */
  baskasinda(canavar: number, simdi: number, bizden: (oyuncu: number) => boolean): boolean {
    for (const [o, t] of this.#vurus.get(canavar) ?? []) if (simdi - t < AV_HAKKI.baskasiMs && !bizden(o)) return true;
    return false;
  }
  /** Korunan oyuncu bu canavarla savaşıyor mu. */
  korunaninCanavari(canavar: number, simdi: number, korunan: (oyuncu: number) => boolean): boolean {
    for (const [o, t] of this.#vurus.get(canavar) ?? []) if (simdi - t < AV_HAKKI.korunanMs && korunan(o)) return true;
    return false;
  }
  /** Nokta, avlanmakta olan korunan bir oyuncunun yerinde mi. */
  korunanYeri(x: number, z: number, simdi: number, korunan: (oyuncu: number) => boolean, konum: (oyuncu: number) => { x: number; z: number } | undefined, yaricap: number = AV_HAKKI.yaricap): boolean {
    for (const [o, t] of this.#avci) {
      if (simdi - t >= AV_HAKKI.avMs || !korunan(o)) continue;
      const k = konum(o);
      if (k && Math.hypot(k.x - x, k.z - z) < yaricap) return true;
    }
    return false;
  }
}

const NOKTA_DOSYASI = path.join(BOT_KLASORU, 'av-noktalari.json');
/** Botların gidebildiği bölgeler: Luferson, El Morad, Moradon. */
export const AV_BOLGELERI = [1, 2, 21] as const;

/** Doğuş noktaları: veritabanından okunur ve dosyaya saklanır; okunamazsa saklanan dosya, o da yoksa boş (botlar eskisi gibi yakında arar). */
export function avNoktalariOku(): AvNoktasi[] {
  try {
    // RegTime > 600 sn: boss türü (saatlerce doğmaz), av noktası sayılmaz
    const satirlar = sqlCalistir(`SET NOCOUNT ON; SELECT p.ZoneID, p.LeftX, p.TopZ, p.NpcID, m.sLevel, p.NumNPC FROM K_NPCPOS1098 p JOIN K_MONSTER m ON m.sSid = p.NpcID WHERE p.ZoneID IN (${AV_BOLGELERI.join(',')}) AND m.sLevel > 0 AND m.iExp > 0 AND p.NumNPC > 0 AND p.RegTime <= 600;`);
    const l = satirlar.map((s) => s.split('|').map(Number)).filter((a) => a.length === 6 && a.every(Number.isFinite))
      .map(([bolge, x, z, protoNo, seviye, adet]) => ({ bolge, x, z, protoNo, seviye, adet }));
    if (l.length) { dosyaYazAtomik(NOKTA_DOSYASI, JSON.stringify(l)); return l; }
  } catch (e) { console.error(`[av] doğuş noktaları veritabanından okunamadı: ${(e as Error).message.slice(0, 200)}`); }
  try { return JSON.parse(fs.readFileSync(NOKTA_DOSYASI, 'utf8')) as AvNoktasi[]; } catch { return []; }
}
