// Başka oyuncuların savaşı (bölge yayını): saldırı (WIZ_ATTACK 0x08) ve skill (WIZ_MAGIC_PROCESS 0x31) paketlerinin "ne oldu" olarak yorumlanması.
// Sunucu bu paketleri SendToRegion ile bölgedeki herkese (saldıran dahil) yollar; client, saldıran/skill kullanan başkası ise onun animasyonunu ve vurulanın tepkisini oynatır.
// Kaynak: GameServer/AttackHandler.cpp (CUser::Attack sonu: `result << bResult << GetSocketID() << tid << unknown`), MagicInstance.cpp (skill alt komutları).
import { SALDIRI_SONUCU } from './savas.ts';
import { BECERI_KOMUTU } from './beceri.ts';

export interface SaldiriYorumu {
  /** Vuruş ıskaladı (hasar yok, darbe animasyonu yok). */
  iska: boolean;
  /** Vuruş hedefi öldürdü (ölüm animasyonu WIZ_DEAD ile gelir; ayrıca darbe animasyonu oynatılmaz). */
  hedefOldu: boolean;
  /** Hedef vuruldu ve yaşıyor: hedefte darbe animasyonu oynar. */
  darbe: boolean;
}

/** `WIZ_ATTACK` sonuç alanını (ISKA 0, ISABET 1, HEDEF_OLDU 2, HEDEF_OLDU_TAMAM 3, BUYU_HEDEF_OLDU 4) yorumlar. */
export function saldiriYorumu(sonuc: number): SaldiriYorumu {
  const hedefOldu = sonuc === SALDIRI_SONUCU.HEDEF_OLDU || sonuc === SALDIRI_SONUCU.HEDEF_OLDU_TAMAM || sonuc === SALDIRI_SONUCU.BUYU_HEDEF_OLDU;
  const iska = sonuc === SALDIRI_SONUCU.ISKA;
  return { iska, hedefOldu, darbe: !iska && !hedefOldu };
}

export type BeceriFazi = 'hazirlik' | 'ucus' | 'etki' | 'ret' | 'iptal' | 'tur' | null;
/** Skill paketinin alt komutu: hazırlık (1), uçuş (2), etki (3), ret (4), buff türü (5 → 'tur'), iptal (6). Bilinmeyen komut null. */
export function beceriFazi(komut: number): BeceriFazi {
  switch (komut) {
    case BECERI_KOMUTU.HAZIRLAMA: return 'hazirlik';
    case BECERI_KOMUTU.UCUS: return 'ucus';
    case BECERI_KOMUTU.ETKI: return 'etki';
    case BECERI_KOMUTU.BASARISIZ: return 'ret';
    case BECERI_KOMUTU.BUFF_TURU: return 'tur';
    case BECERI_KOMUTU.IPTAL: return 'iptal';
    default: return null;
  }
}

/**
 * Skill düşmana mı vuruyor (hedef darbe animasyonu oynar)? Yakın dövüş (tip 1) ve okçuluk (tip 2) her zaman; büyü hasarı (tip 3) yalnız düşman hedefliyse (moral 7).
 * (Kendi karakterimizdeki hedef seçimiyle aynı kural: main.ts sunucuBecerisi.)
 */
export function beceriDusmana(tip: number, moral: number): boolean { return tip === 1 || tip === 2 || (tip === 3 && moral === 7); }

/**
 * Skill animasyonu hangi fazda oynar? Okçuluk (tip 2) ve hazırlık süresi olan skill'lerde hazırlıkta; anlık skill'lerde (hazırlık 0) yalnız yakın dövüş (tip 1) etkide (orijinal MagicSkillMng: diğer anlık skill'ler yalnız ETKİ paketi yollar).
 * `hazirlik` skill tablosundaki hazırlık süresidir (0,1 sn birimi).
 */
export function beceriAnimFazi(tip: number, hazirlik: number): 'hazirlik' | 'etki' | null {
  if (tip === 2 || hazirlik > 0) return 'hazirlik';
  return tip === 1 ? 'etki' : null;
}
