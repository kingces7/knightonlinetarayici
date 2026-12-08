// Sekme ↔ otopilot süreci iletileri. Oyun paketleri ayrıca ikili [opcode][gövde] olarak gider.
import { WIZ } from './opcode.ts';

/** Otopilotun sekmeye gönderttirebildiği paketler. Satış, eşya giyme, stat/skill puanı, terfi, kapı, sohbet, takas ve harita geçişi listede yok. */
const OTOPILOT_GONDERIR = new Set<number>([WIZ.HAREKET, WIZ.SALDIRI, WIZ.HEDEF_CAN, WIZ.BECERI, WIZ.KUTU_AC, WIZ.ESYA_AL, WIZ.ESYA_ALIM_SATIM, WIZ.ESYA_TAMIR,
  WIZ.YENIDEN_DOGUS, WIZ.DURUM_DEGISTI, WIZ.PARTI, WIZ.PARTI_PANOSU, WIZ.NPC_LISTESI, WIZ.KULLANICI_LISTESI]);
export const otopilotGonderebilir = (op: number, govde: Uint8Array): boolean => OTOPILOT_GONDERIR.has(op) && (op !== WIZ.ESYA_ALIM_SATIM || govde[0] === 1); // 1 = alım

type Yigin = { no: number; adet: number } | null;

/** Elle oynanan karakterin devir anındaki durumu. `ustunde`/`dayanim`: 14 giyili yuva; `parti`: lider başta, partide değilse boş. */
export interface DevirDurumu {
  x: number; z: number; can: number; canMax: number; mana: number; manaMax: number; seviye: number; altin: number; sinif: number; olu: boolean;
  canta: Yigin[]; ustunde: Yigin[]; dayanim: number[]; skill: number[];
  parti: { id: number; ad: string; seviye: number; can: number; enCokCan: number }[];
  /** Oyuncu parti davetlerini kapatmış (Command > Party > Block party). */
  partiKapali: boolean;
}

/** Otopilotun sekmeye yazdığı durum; `son`: karakter geri veriliyor. */
export interface OtopilotGeri { x: number; z: number; altin: number; canta: Yigin[]; dayanim: number[] }
export type OtopilotIletisi = ({ tur: 'durum'; son: boolean } & OtopilotGeri) | { tur: 'hata'; metin: string };
