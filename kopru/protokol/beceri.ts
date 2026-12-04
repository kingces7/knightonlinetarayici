// Skill paketleri (WIZ_MAGIC_PROCESS 0x31, WIZ_MSP_CHANGE 0x18). Kaynak: GameServer/MagicProcess.cpp (MagicPacket), MagicInstance.cpp; client: WarFare/MagicSkillMng.cpp.
// Gerçek Myko sunucusuyla doğrulandı (ornekler/myko-beceri.json: seviye 2 savaşçı Stroke kullanıyor).
import { PaketOkuyucu, PaketYazici } from './ikili.ts';

/** Skill alt komutları (`e_SubPacket_Magic`). */
export const BECERI_KOMUTU = { HAZIRLAMA: 1, UCUS: 2, ETKI: 3, BASARISIZ: 4, BUFF_TURU: 5, IPTAL: 6 } as const;
/** Sunucunun reddetme kodları (`e_SkillMagicFailMsg`, `data[3]` içinde eksi `i16`). */
export const BECERI_HATALARI: Record<number, string> = { [-100]: 'Casting failed.', [-101]: 'The skill was cancelled.', [-102]: 'The combo ended.', [-103]: 'The skill failed.', [-104]: 'The skill missed.' };

/**
 * Skill'in elde silah şartı (beceriler.json `silah`; orijinal client CMagicSkillMng::CheckValidSkillMagic). Sunucuda genel silah denetimi yok: client uygular.
 * `sag`/`sol`: eldeki eşyaların türü (ITEM.Kind; boş el 0). Kalkan (60) hiçbir şarta sayılmaz. Temel saldırı skill değildir, etkilenmez.
 * Dönüş: skill kullanılabiliyorsa null, yoksa oyuncuya gösterilecek ileti. 'yok' (büyü, buff…) ve bilinmeyen değer şart koymaz.
 */
export function silahEngeli(sart: string | undefined, sag: number, sol: number): string | null {
  const eller = [sag, sol], tekEl = [21, 31, 41], grup = Number(sart?.startsWith('grup:') ? sart.slice(5) : NaN);
  // orijinal: Kind 10-59 (herhangi bir elde) ya da SAĞ elde asa (Kind/10 = 11); 181 = Myko rahip topuzu
  const yakinVar = eller.some((t) => (t >= 10 && t < 60) || t === 181) || Math.floor(sag / 10) === 11;
  if (sart === 'yakin') return yakinVar ? null : 'Bu beceri için elinde bir yakın dövüş silahı olmalı.';
  // ikiTek/ciftElli: Myko sunucusunun kuralı (MagicInstance.cpp 1055/1056; orijinal client'tan gevşek: boş el ve kalkan serbest) + silahsızken skill yok (kullanıcı kuralı)
  const ikiTekEl = [21, 22, 31, 32, 41, 42, 51, 52, 60, 181];
  if (sart === 'ikiTek') return yakinVar && eller.every((t) => t === 0 || ikiTekEl.includes(t)) ? null : 'Bu beceri için elinde kılıç, balta, gürz ya da mızrak olmalı.';
  if (sart === 'ciftElli') return yakinVar && sol === 0 && [0, 21, 22, 31, 32, 51, 52, 60, 181].includes(sag) ? null : 'Bu beceri için sol elin boş, sağ elinde kılıç, balta ya da mızrak olmalı.';
  if (!Number.isNaN(grup)) return eller.some((t) => Math.floor(t / 10) === grup) ? null : `Bu beceri için elinde ${grup === 1 ? 'bir hançer' : grup === 7 ? 'bir yay ya da arbalet' : grup === 11 ? 'bir asa' : 'uygun bir silah'} olmalı.`;
  return null;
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

/** `WIZ_MSP_CHANGE (0x18)`: kendi manamız — `i16 azami, i16 mana`. */
export function manaDegisti(govde: Uint8Array): { enCok: number; mana: number } { const o = new PaketOkuyucu(govde); return { enCok: o.i16(), mana: o.i16() }; }
