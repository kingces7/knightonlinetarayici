// Skill Editor önizlemesinin kuralları (DOM/WebGL yok; testi araclar/oyun/skill-onizleme.test.ts): sınıf, seçilebilir ırklar, giyilen set ve silah, kukla gereği.
import { IRK_MESLEKLERI, irkUlusu } from '../../../kopru/protokol/olustur.ts';
import { beceriDusmana } from '../../../kopru/protokol/digerSavas.ts';

/** Skill sayfası = ulus × 1000 + sınıf kodu × 10 + ağaç; kod 1–4 temel meslek, 5–12 terfiler. Sayfası olmayan (eşya, canavar) skill'de 0. */
export function sayfaSinifi(sayfa = 0): { ulus: number; meslek: number } {
  const ulus = Math.floor(sayfa / 1000), kod = Math.floor((sayfa % 1000) / 10);
  return { ulus, meslek: !kod ? 0 : kod <= 4 ? kod : Math.floor((kod - 5) / 2) + 1 };
}
export const secilebilirIrklar = (ulus: number, meslek: number): number[] =>
  Object.keys(IRK_MESLEKLERI).map(Number).filter((i) => (!ulus || irkUlusu(i) === ulus) && (!meslek || IRK_MESLEKLERI[i].includes(meslek)));
export const varsayilanMeslek = (irk: number): number => (IRK_MESLEKLERI[irk]?.includes(1) ? 1 : IRK_MESLEKLERI[irk]?.[0] ?? 1);

/** Sınıfın Full Plate / cübbe seti (görünüm kaynağının ilk 4 hanesi): savaşçı, rogue, büyücü, rahip. */
export const ZIRH: Record<number, number> = { 1: 2040, 2: 2440, 3: 2100, 4: 2840 };
const KILIC = 1111453000, IKI_EL = 127410000, HANCER = 128410000, YAY = 180410000, ASA = 182410000, TOPUZ = 191310000, KALKAN = 136690000;
/** Eşya numarası → silah türü. */
export const SILAH_TURU: Record<number, number> = { [KILIC]: 21, [IKI_EL]: 22, [HANCER]: 11, [YAY]: 70, [ASA]: 110, [TOPUZ]: 181, [KALKAN]: 60 };
/** Skill'in silah şartına (beceriler.json `silah`) uyan, sınıfa özgü silahlar. Yay sol elde taşınır. */
export function silahSec(meslek: number, sart?: string): { sag?: number; sol?: number } {
  if (meslek === 2) return sart === 'grup:7' ? { sol: YAY } : { sag: HANCER, sol: HANCER };
  if (meslek === 3) return { sag: ASA };
  if (meslek === 4) return { sag: TOPUZ, sol: KALKAN };
  return sart === 'ciftElli' ? { sag: IKI_EL } : sart === 'ikiTek' ? { sag: KILIC, sol: KILIC } : { sag: KILIC };
}
/** Kime atılır: düşman (7, düşman alanı 10 ve yakın dövüş/okçuluk), dost (2–4) ya da kullananın kendisi (kukla gerekmez). */
export const hedefTuru = (tip: number, moral: number): 'dusman' | 'dost' | 'kendi' =>
  (beceriDusmana(tip, moral) || moral === 7 || moral === 10 ? 'dusman' : [2, 3, 4].includes(moral) ? 'dost' : 'kendi');
