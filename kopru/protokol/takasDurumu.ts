// Takas durumu (client tarafı, saf mantık; testli). Envanter sunucu "bitti(başarılı)" diyene kadar DEĞİŞMEZ; verilenler burada izlenir.
// Sunucunun zayıf noktaları client'ta kapatılır: fazla satır (sunucu eşyayı düşüp listeye koymuyor: kaybolur) ve aynı yığılabilir eşyanın iki
// yuvadan eklenmesi (sunucu tek satırda birleştirip yalnız ilk yuvaya geri veriyor).
import { TAKAS_COIN, TAKAS_COIN_YUVASI, type TakasAlinan } from './takas.ts';

export const TAKAS_SATIR_SINIRI = 9; // takas penceresinin yuva sayısı (sunucunun takas günlüğü de 9 öğelik; sunucu sınırı 12-13)
export type TakasAsamasi = 'yok' | 'istek' /* gönderdik, cevap bekliyoruz */ | 'davet' /* bize geldi */ | 'acik';
/** Eklenen bir parça: `yuva` çanta yuvası (coin 255). */
export interface TakasVerilen { yuva: number; no: number; adet: number; sayilabilir: boolean }
/** Eklenmek istenen eşyanın takas için gereken bilgisi. */
export interface TakasEsyaBilgisi { sunucuNo?: number; no: number; adet?: number; sayilabilir?: boolean; tip?: number }

export class TakasDurumu {
  asama: TakasAsamasi = 'yok';
  karsi = 0;
  verilen: TakasVerilen[] = [];
  /** Sunucu cevabı beklenen tek ekleme (cevap gelmeden yenisi gönderilmez). */
  bekleyen: TakasVerilen | null = null;
  onayladim = false;

  sifirla(): void { this.asama = 'yok'; this.karsi = 0; this.verilen = []; this.bekleyen = null; this.onayladim = false; }
  baslat(asama: 'istek' | 'davet' | 'acik', karsi = this.karsi): void { this.sifirla(); this.asama = asama; this.karsi = karsi; }

  private satirSayisi(): number { return new Set(this.verilen.filter((v) => v.no !== TAKAS_COIN).map((v) => (v.sayilabilir ? `n${v.no}` : `y${v.yuva}`))).size; }

  /** `yuva` 'coin' ise `elde` oyuncunun coin'i. Uygunsa bekleyen eklemeyi döndürür (gönderilecek), değilse oyuncuya yazılacak neden. */
  ekle(yuva: number | 'coin', adet: number, elde: TakasEsyaBilgisi | number | null): TakasVerilen | string {
    if (this.asama !== 'acik' || this.onayladim) return 'Onayladıktan sonra takasa bir şey eklenemez.';
    if (this.bekleyen) return 'Önceki ekleme bekleniyor.';
    if (!Number.isInteger(adet) || adet < 1) return 'Geçersiz miktar.';
    if (yuva === 'coin') {
      const verilmis = this.verilen.reduce((t, v) => t + (v.no === TAKAS_COIN ? v.adet : 0), 0);
      if (typeof elde !== 'number' || adet > elde - verilmis) return 'You don\'t have enough Coins.';
      return (this.bekleyen = { yuva: TAKAS_COIN_YUVASI, no: TAKAS_COIN, adet, sayilabilir: true });
    }
    const e = typeof elde === 'object' ? elde : null;
    if (!e) return 'O yuvada eşya yok.';
    const no = e.sunucuNo ?? e.no;
    // Neyin takas edileceğine sunucu karar verir (açık liste KE_TAKAS_ACIK). Evcil hayvan ve Cypher Ring burada kapalı: sunucu pakete ek veri koyar, okunmuyor.
    if (e.tip === 151 || no === 800112000) return 'This item cannot be traded';
    const ayniYuva = this.verilen.filter((v) => v.yuva === yuva).reduce((t, v) => t + v.adet, 0);
    if (adet > (e.sayilabilir ? e.adet ?? 1 : 1) - ayniYuva) return 'Bu eşyadan o kadar kalmadı.';
    if (e.sayilabilir && this.verilen.some((v) => v.no === no && v.yuva !== yuva)) return 'Aynı eşya başka bir yuvadan zaten eklendi.';
    const yeniSatir = e.sayilabilir ? !this.verilen.some((v) => v.no === no) : true;
    if (yeniSatir && this.satirSayisi() >= TAKAS_SATIR_SINIRI) return `Takasa en çok ${TAKAS_SATIR_SINIRI} eşya konabilir.`;
    return (this.bekleyen = { yuva, no, adet, sayilabilir: !!e.sayilabilir });
  }

  eklemeSonucu(basarili: boolean): void { if (basarili && this.bekleyen) this.verilen.push(this.bekleyen); this.bekleyen = null; }
}

/**
 * Başarılı takasın envantere uygulanışı: önce verdiklerimiz düşer, sonra gelenler yerleşir (sunucu boşalan yuvayı yeniden kullanabilir).
 * `yeni(no, adet, dayanim)`: boş yuvaya gelen eşyanın client kaydı. `coin`: sunucunun bildirdiği yeni toplam.
 */
export function takasUygula<T extends TakasEsyaBilgisi>(envanter: (T | null)[], verilen: TakasVerilen[], alinan: TakasAlinan[], yeni: (no: number, adet: number, dayanim: number) => T): void {
  for (const v of verilen) {
    if (v.no === TAKAS_COIN) continue;
    const e = envanter[v.yuva]; if (!e) continue;
    const kalan = v.sayilabilir ? (e.adet ?? 1) - v.adet : 0;
    if (kalan > 0) e.adet = kalan; else envanter[v.yuva] = null;
  }
  for (const a of alinan) {
    if (a.no === TAKAS_COIN || a.yuva >= envanter.length) continue;
    const e = envanter[a.yuva];
    if (e && (e.sunucuNo ?? e.no) === a.no && e.sayilabilir) e.adet = (e.adet ?? 1) + a.adet;
    else envanter[a.yuva] = yeni(a.no, a.adet, a.dayanim);
  }
}
