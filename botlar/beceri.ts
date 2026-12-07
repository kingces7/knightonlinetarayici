// Bot skill'leri: sınıfa göre saldırı, kendini iyileştirme, güçlendirme ve koşu hızı. Veri tarayıcı oyununun dosyalarından okunur
// (beceriler.json: ad, sayfa, gereken seviye/puan, silah şartı; oyuncu.json: sunucunun MAGIC tabloları).
import fs from 'node:fs';
import path from 'node:path';
import { silahEngeli, yenidenAtisAraligi } from '../kopru/protokol/beceri.ts';
import { DONUSTURULMUS } from './ortak.ts';

export type BeceriTuru = 'saldiri' | 'iyilestirme' | 'guc' | 'hiz';
export interface BotBecerisi {
  no: number; ad: string; tur: BeceriTuru; sayfa: number; seviye: number; msp: number; silah?: string;
  tip: number; moral: number; hazirlik: number; yenidenKullanim: number; menzil: number;
  buffTuru: number; sure: number; // güçlendirme ve zamana yayılan iyileştirme süresi (sn)
  hiz?: number; // koşu hızı skill'inde yüzde (150 = bir buçuk kat)
}
interface Kayit { no: number; ad: string; sayfa?: number; seviye: number; silah?: string; tuketim?: number }
interface Kural {
  msp: number; tip: number; moral?: number; hazirlik?: number; yenidenKullanim: number; menzil?: number;
  tip3?: { ilk: number; sureli: number; sure: number; yaricap: number }; tip4?: { turu: number; sure: number; yaricap?: number; hiz?: number };
}

/** Oyunda olmayan skill'ler (kullanıcı kararı). */
const YASAK = /^(anger explosion|magic blade)$/i;
/** Sunucu çantada "Spell of … Blast" eşyası ister (MAGIC.UseItem 370001000-3; istemci tablosunda yok). Botlar bu eşyayı almaz. */
const ESYA_ISTEYEN = /^(fire|ice|thunder) blast$/i;

function turu(k: Kural): BeceriTuru | null {
  const m = k.moral ?? 0;
  if (k.tip3?.yaricap || k.tip4?.yaricap) return null; // alan skill'i
  if (k.tip === 1) return m === 7 ? 'saldiri' : null;
  if (k.tip === 3 && k.tip3) {
    if (m === 7) return k.tip3.ilk < 0 || k.tip3.sureli < 0 ? 'saldiri' : null;
    return (m === 1 || m === 2) && (k.tip3.ilk > 0 || k.tip3.sureli > 0) ? 'iyilestirme' : null;
  }
  if (k.tip !== 4 || !k.tip4 || (m !== 1 && m !== 2) || !(k.tip4.sure > 0)) return null;
  return k.tip4.turu !== 6 ? 'guc' : (k.tip4.hiz ?? 0) > 100 ? 'hiz' : null; // 6: koşu hızı
}

/** shortcut: ok/taş harcayan, alan, parti, ışınlanma ve gizlenme skill'leri botlarda yok; istenirse eklenir. */
export function becerileriHazirla(liste: readonly Kayit[], kurallar: Record<string, Kural>): BotBecerisi[] {
  const nolar = new Set(liste.map((b) => b.no));
  return liste.flatMap((b) => {
    const k = kurallar[String(b.no)];
    // no − 80000'i de olan satır sunucunun iç eşidir (client de göstermez)
    // 300000 üstü: eşya (parşömen) skill'i
    if (!k || b.no >= 300000 || b.tuketim || YASAK.test(b.ad) || ESYA_ISTEYEN.test(b.ad) || nolar.has(b.no - 80000)) return [];
    const tur = turu(k);
    if (!tur) return [];
    return [{
      no: b.no, ad: b.ad, tur, sayfa: b.sayfa ?? 0, seviye: b.seviye, msp: k.msp, silah: b.silah,
      tip: k.tip, moral: k.moral ?? 0, hazirlik: k.hazirlik ?? 0, yenidenKullanim: k.yenidenKullanim, menzil: k.menzil ?? 0,
      buffTuru: k.tip4?.turu ?? 0, sure: tur === 'guc' || tur === 'hiz' ? k.tip4!.sure : tur === 'iyilestirme' && k.tip3!.sureli > 0 ? k.tip3!.sure : 0,
      ...(tur === 'hiz' ? { hiz: k.tip4!.hiz } : {}),
    }];
  });
}

export function becerileriOku(): BotBecerisi[] {
  try {
    const oku = (...p: string[]) => JSON.parse(fs.readFileSync(path.join(DONUSTURULMUS, 'web', ...p), 'utf8'));
    return becerileriHazirla(oku('beceri', 'beceriler.json'), oku('oyun', 'oyuncu.json').beceri);
  } catch (e) { console.error(`[beceri] skill verisi okunamadı, botlar yalnız düz vurur: ${(e as Error).message.slice(0, 200)}`); return []; }
}

/** Sınıfın skill sayfaları: sınıf kodu × 10 (temel); terfiliyse ağaçlar +5…+8. */
export function sinifBecerileri(hepsi: readonly BotBecerisi[], sinif: number): BotBecerisi[] {
  const taban = sinif * 10;
  const liste = hepsi.filter((b) => b.sayfa === taban || (sinif % 100 > 4 && b.sayfa >= taban + 5 && b.sayfa <= taban + 8));
  // Sprint herkesin (kullanıcı kararı): sayfasında hız skill'i olmayan sınıf ulusunun savaşçı Sprint'ini kullanır (sunucu yaması herkes-sprint.patch)
  if (!liste.some((b) => b.tur === 'hiz')) liste.push(...hepsi.filter((b) => b.no === Math.floor(sinif / 100) * 100000 + 1002));
  return liste;
}

export interface BeceriDurumu { seviye: number; puanlar: readonly number[]; mana: number; sag: number; sol: number } // sag/sol: eldeki eşya türü

/** Seviyesi (ağaç sayfasında ağaç puanı), manası ve silahı yeten en yüksek seviyeli skill. */
export function beceriSec(liste: readonly BotBecerisi[], tur: BeceriTuru, d: BeceriDurumu, uygun: (b: BotBecerisi) => boolean = () => true): BotBecerisi | null {
  let en: BotBecerisi | null = null;
  for (const b of liste) {
    const agac = b.sayfa % 10;
    if (b.tur !== tur || (agac >= 5 ? d.puanlar[agac] ?? 0 : d.seviye) < b.seviye || d.mana < b.msp || silahEngeli(b.silah, d.sag, d.sol) !== null || !uygun(b)) continue;
    if (!en || b.seviye > en.seviye) en = b;
  }
  return en;
}

/** Aynı skill'in yeniden kullanılabilmesi için etkiden sonra beklenecek süre (ms). */
export const beceriBeklemesi = (b: BotBecerisi, sinif: number): number => Math.max(1000, yenidenAtisAraligi(b.no, b, sinif) * 1000 + 300, b.tur === 'iyilestirme' ? b.sure * 1000 : 0);
