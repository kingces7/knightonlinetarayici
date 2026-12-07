// Skill paketleri (WIZ_MAGIC_PROCESS 0x31, WIZ_MSP_CHANGE 0x18). Kaynak: GameServer/MagicProcess.cpp (MagicPacket), MagicInstance.cpp; client: WarFare/MagicSkillMng.cpp.
// Gerçek Myko sunucusuyla doğrulandı (ornekler/myko-beceri.json: seviye 2 savaşçı Stroke kullanıyor).
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

/** Skill alt komutları (`e_SubPacket_Magic`). */
export const BECERI_KOMUTU = { HAZIRLAMA: 1, UCUS: 2, ETKI: 3, BASARISIZ: 4, BUFF_TURU: 5, IPTAL: 6 } as const;
/** Sunucunun reddetme kodları (`e_SkillMagicFailMsg`, `data[3]` içinde eksi `i16`). */
// Orijinal MsgRecv_Fail yalnız bu üç kodda ileti yazar (Texts_us 4002, 4004, 3015); -101 (uçan efekti söndür) ve -102 (kombo bitti) sessizdir.
export const BECERI_HATALARI: Record<number, string> = { [-100]: 'Casting failed', [-103]: '%s failed', [-104]: '%s Missed.' };
/** Mana yerine SP kullanan sınıflar (warrior ve rogue kolları): iletilerde "SP" yazılır. */
export const spSinifi = (sinif: number): boolean => [1, 2, 5, 6, 7, 8].includes(sinif % 100);

/**
 * Skill'in elde silah şartı (beceriler.json `silah`; orijinal client CMagicSkillMng::CheckValidSkillMagic). Sunucuda genel silah denetimi yok: client uygular.
 * `sag`/`sol`: eldeki eşyaların türü (ITEM.Kind; boş el 0). Kalkan (60) hiçbir şarta sayılmaz. Temel saldırı skill değildir, etkilenmez.
 * Dönüş: skill kullanılabiliyorsa null, yoksa oyuncuya gösterilecek ileti. 'yok' (büyü, buff…) ve bilinmeyen değer şart koymaz.
 */
export function silahEngeli(sart: string | undefined, sag: number, sol: number): string | null {
  const eller = [sag, sol], tekEl = [21, 31, 41], grup = Number(sart?.startsWith('grup:') ? sart.slice(5) : NaN);
  // orijinal: Kind 10-59 (herhangi bir elde) ya da SAĞ elde asa (Kind/10 = 11); 181 = Myko rahip topuzu
  const yakinVar = eller.some((t) => (t >= 10 && t < 60) || t === 181) || Math.floor(sag / 10) === 11;
  if (sart === 'yakin') return yakinVar ? null : 'Skill failed - Improper item';
  // ikiTek/ciftElli: Myko sunucusunun kuralı (MagicInstance.cpp 1055/1056; orijinal client'tan gevşek: boş el ve kalkan serbest) + silahsızken skill yok (kullanıcı kuralı)
  const ikiTekEl = [21, 22, 31, 32, 41, 42, 51, 52, 60, 181];
  if (sart === 'ikiTek') return yakinVar && eller.every((t) => t === 0 || ikiTekEl.includes(t)) ? null : 'Skill failed - Improper item';
  if (sart === 'ciftElli') return yakinVar && sol === 0 && [0, 21, 22, 31, 32, 51, 52, 60, 181].includes(sag) ? null : 'Skill failed - Improper item';
  if (!Number.isNaN(grup)) return eller.some((t) => Math.floor(t / 10) === grup) ? null : 'Skill failed - Improper item';
  return null;
}

/**
 * Sunucunun AYNI skill'i yeniden kabul etmesi için önceki ETKİ'den sonra geçmesi gereken süre (sn). MagicInstance.cpp:
 * skill beklemesi ReCastTime × 90 ms; savaşçı ve rahibin anlık düşman yakın dövüşünde × 102; ayrıca skill türü beklemesi (anlık yakın dövüş 650, diğerleri 575, asa saldırısı 800 ms; buff ve ok yok).
 */
export function yenidenAtisAraligi(no: number, v: { tip: number; moral?: number; hazirlik?: number; yenidenKullanim: number }, sinif: number): number {
  const yakinSinif = [1, 5, 6, 4, 11, 12].includes(sinif % 100); // savaşçı ve rahip kolları
  const carpan = yakinSinif && v.tip === 1 && v.moral === 7 && !v.hazirlik ? 0.102 : 0.09;
  const tur = /^(109|110|209|210)[567](42|72)$/.test(String(no)) ? 0.8 : v.tip === 1 && !v.hazirlik ? 0.65 : [1, 3, 5, 6, 7].includes(v.tip) ? 0.575 : 0;
  return Math.max(v.yenidenKullanim * carpan, tur);
}

/**
 * Parti hedefli (MORAL 4) skill'in hedefi (orijinal MagicSkillMng, SKILLMAGIC_TARGET_PARTY): ekranda seçili oyuncu (parti üyesiyse; güçlendirmede herkes),
 * yoksa parti penceresinde seçili üye (uzakta da olsa), yoksa güçlendirmede kendin. Diğerleri (sacrifice, descent, summon friend) başka bir üye ister: null.
 */
export function partiHedefi(tip: number, benim: number, uyeler: number[], secili: number | null, penceredeki: number | null): number | null {
  const baskaUye = (id: number | null): boolean => id !== null && id !== benim && uyeler.includes(id);
  if (baskaUye(secili) || (tip === 4 && secili !== null)) return secili;
  if (baskaUye(penceredeki)) return penceredeki;
  return tip === 4 ? benim : null;
}

/**
 * Skill isteği (client → sunucu): `u8 komut, u32 skill no, u16 kullanan, u16 hedef, 7 × u16 veri`.
 * Bekleme süresi (`CastTime`) 0 olan skill'lerde doğrudan `ETKI` (3) yollanır; kullanan ve hedef soket numarası/canavar kimliğidir (kendine buff'ta ikisi aynı).
 */
export function beceriIstegi(komut: number, no: number, kullanan: number, hedef: number, veri: number[] = []): Uint8Array {
  const y = new PaketYazici().u8(komut).u32(no).u16(kullanan).u16(hedef);
  for (let i = 0; i < 7; i++) y.u16(veri[i] ?? 0);
  return y.baytlar();
}

export interface BeceriPaketi { komut: number; no: number; kullanan: number; hedef: number; veri: number[] }
/** Skill paketi (sunucu → bölge): kullananın skill'i (başarı `ETKI`, ret `BASARISIZ`; ret kodu `veri[3]`). */
export function beceriPaketi(govde: Uint8Array): BeceriPaketi {
  const o = new PaketOkuyucu(govde);
  const komut = o.u8(), no = o.u32(), kullanan = o.u16(), hedef = o.u16();
  return { komut, no, kullanan, hedef, veri: Array.from({ length: 7 }, () => o.i16()) };
}

/** WIZ_EFFECT: `u16 oyuncu, u32 skill no` (GameServer/User.cpp ShowEffect). */
export function beceriEfektiPaketi(govde: Uint8Array): { id: number; no: number } {
  const o = new PaketOkuyucu(govde);
  return { id: o.u16(), no: o.u32() };
}

/**
 * Sunucu süreli etkiyi kaldırdı (süresi doldu ya da temizlendi: Cure, bless of God): yine 0x31 ama yalnız 2 bayt `[5][u8 buff türü]` (MAGIC_TYPE4.BuffType;
 * 100 = sürekli iyileştirme, 200 = sürekli hasar bitti). Normal skill paketiyse null.
 */
export function bitenBuffTuru(govde: Uint8Array): number | null {
  return govde.length === 2 && govde[0] === BECERI_KOMUTU.BUFF_TURU ? govde[1] : null;
}

/** Type9 (MAGIC_TYPE9.StateChange) bitince gelen tür: 91 gizlenme (1 Hide, 2 Stealth), 92 göz skill'i (3 Cat's, 4 Lupine); diğerlerinde (pet, çağırma) buff simgesi yok. */
export function tip9BitisTuru(durum: number): number | undefined {
  return durum === 1 || durum === 2 ? 91 : durum === 3 || durum === 4 ? 92 : undefined;
}

/** Skill'in yeniden basılabileceği an (sn): bekleme süresi; `kilit` buff'lı skill'de (kendine hız: Sprint) etki sürdükçe de beklemede, çünkü sunucu etki varken yeniden atışı reddeder. */
export function beklemeSonu(no: number, bekleme: number | undefined, buflar: readonly { no: number; bitis: number; kilit?: boolean }[]): number {
  return Math.max(bekleme ?? 0, buflar.find((b) => b.no === no && b.kilit)?.bitis ?? 0);
}

/** Aktif buff'ların hız yüzdelerinden yürüme/koşma çarpanı (0 = hıza etkisi yok). Yavaşlatma varsa o geçer (sunucu hızlanmanın üstüne yazar: m_bSpeedAmount), yoksa en hızlısı. */
export function hizCarpaniHesapla(yuzdeler: Iterable<number>): number {
  let hizli = 100, yavas = 100;
  for (const y of yuzdeler) { if (y > 100) hizli = Math.max(hizli, y); else if (y > 0) yavas = Math.min(yavas, y); }
  return (yavas < 100 ? yavas : hizli) / 100;
}

/** `WIZ_MSP_CHANGE (0x18)`: kendi manamız — `i16 azami, i16 mana`. */
export function manaDegisti(govde: Uint8Array): { enCok: number; mana: number } { const o = new PaketOkuyucu(govde); return { enCok: o.i16(), mana: o.i16() }; }
