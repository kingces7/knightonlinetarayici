// 50 botun ulus/sınıf/ırk dağılımı (kullanıcı kararı, docs/botlar/MIMARI.md):
// 25 Karus + 25 El Morad; her ulusta Warrior 7, Rogue 6, Mage 6, Priest 6; ırklar sınıfın izin verdiği ırklara sırayla yayılır.
// Irk/sınıf kuralları sunucudan: GameServer CharacterSelectionHandler.cpp `NewCharValid` (kopru/protokol/olustur.ts IRK_MESLEKLERI ile aynı).
import { IRK_MESLEKLERI, irkUlusu, sinifKodu } from '../kopru/protokol/olustur.ts';
import type { Cinsiyet, Rastgele } from './adlar.ts';
import type { BotHesabi, Kisilik, Meslek, Ulus } from './ortak.ts';

/** 50'den az bot istenirse meslek × ulus gruplarından sırayla seçer (1 bot = Karus Warrior; 8 bot = her ulus × meslekten biri). */
export function botSec(botlar: BotHesabi[], adet: number): BotHesabi[] {
  const gruplar = new Map<string, BotHesabi[]>();
  for (const b of botlar) { const k = `${b.meslek}-${b.ulus}`; const l = gruplar.get(k); if (l) l.push(b); else gruplar.set(k, [b]); }
  const sirali = [...gruplar.keys()].sort();
  const hedef = Math.min(adet, botlar.length), secilen: BotHesabi[] = [];
  for (let tur = 0; secilen.length < hedef; tur++) {
    for (const k of sirali) { const b = gruplar.get(k)![tur]; if (b && secilen.length < hedef) secilen.push(b); }
  }
  return secilen;
}

export const SINIF_ADEDI: Record<Meslek, number> = { 1: 7, 2: 6, 3: 6, 4: 6 };

/** Bir ulusta bu mesleği seçebilen ırklar (artan sırayla). */
export function izinliIrklar(ulus: Ulus, meslek: Meslek): number[] {
  return Object.keys(IRK_MESLEKLERI).map(Number).filter((r) => irkUlusu(r) === ulus && IRK_MESLEKLERI[r].includes(meslek)).sort((a, b) => a - b);
}

/** Irkın cinsiyeti (ad seçimi için): 13 Human Female ve 4 Puri Tuarek kadın; 2 Tuarek ve 3 Wrinkle Tuarek erkek; 1 Arch Tuarek, 11 Barbarian, 12 Human Male erkek. */
export const IRK_CINSIYETI: Record<number, Cinsiyet> = { 1: 'e', 2: 'e', 3: 'e', 4: 'k', 11: 'e', 12: 'e', 13: 'k' };

/**
 * Yeni karakter taban statları (sunucu CREATE_NEW_CHAR_VALUE / client oyuncu.json `yeniKarakter`; sınıfa göre aynı) + 10 bonus puan.
 * Bonus puanı gerçek oyuncu gibi sınıfın ana statlarına dağıtılır. Toplam 300, her stat ≥ 50 (sunucu NEWCHAR_* denetimi).
 */
export const TABAN_STAT: Record<Meslek, { str: number; sta: number; dex: number; int: number; cha: number }> = {
  1: { str: 65, sta: 65, dex: 60, int: 50, cha: 50 },
  2: { str: 60, sta: 60, dex: 70, int: 50, cha: 50 },
  3: { str: 50, sta: 50, dex: 70, int: 70, cha: 50 },
  4: { str: 50, sta: 60, dex: 60, int: 70, cha: 50 },
};
const BONUS_STATLAR: Record<Meslek, Array<'str' | 'sta' | 'dex' | 'int' | 'cha'>> = { 1: ['str', 'sta'], 2: ['dex', 'str'], 3: ['int', 'cha'], 4: ['int', 'sta'] };

export function statDagit(meslek: Meslek, r: Rastgele, yol?: BotHesabi['yol']): { str: number; sta: number; dex: number; int: number; cha: number } {
  const s = { ...TABAN_STAT[meslek] };
  const [a, b] = yol === 'str' ? ['str', 'sta'] as const : BONUS_STATLAR[meslek];
  const ilk = Math.round(r() * 10); // 0..10 puan ilk ana stata, kalanı ikinciye
  s[a] += ilk; s[b] += 10 - ilk;
  return s;
}

export function kisilikUret(r: Rastgele): Kisilik {
  const d = () => Math.round((0.1 + r() * 0.8) * 100) / 100;
  return { cesaret: d(), merak: d(), sosyallik: d(), sabir: d(), acgozluluk: d() };
}

export interface BotPlani { ulus: Ulus; meslek: Meslek; irk: number; sinif: number; cinsiyet: Cinsiyet; yol?: BotHesabi['yol'] }

/** Sonradan eklenen 10 seviye 1 bot (2026-12-08, kullanıcı kararı): ulus başına Warrior 2, diğerleri 1. */
export const EK_SINIF_ADEDI: Record<Meslek, number> = { 1: 2, 2: 1, 3: 1, 4: 1 };

/** Bot planı (varsayılan ilk 50): ulus → meslek → ırk (izinli ırklar arasında sırayla). */
export function dagilimPlani(adetler: Record<Meslek, number> = SINIF_ADEDI): BotPlani[] {
  const plan: BotPlani[] = [];
  for (const ulus of [1, 2] as Ulus[]) {
    for (const meslek of [1, 2, 3, 4] as Meslek[]) {
      const irklar = izinliIrklar(ulus, meslek);
      if (!irklar.length) throw new Error(`Ulus ${ulus} için meslek ${meslek} ırkı yok`);
      for (let i = 0; i < adetler[meslek]; i++) {
        const irk = irklar[i % irklar.length];
        plan.push({ ulus, meslek, irk, sinif: sinifKodu(irk, meslek), cinsiyet: IRK_CINSIYETI[irk] ?? 'n' });
      }
    }
  }
  return plan;
}

/** 20 yeni Priest (2026-12-08, kullanıcı kararı): ulus başına 5 int (büyü) + 5 str (saldırı). */
export const priestPlani = (): BotPlani[] => dagilimPlani({ 1: 0, 2: 0, 3: 0, 4: 10 }).map((p, i) => ({ ...p, yol: i % 2 ? 'str' : 'int' }));
