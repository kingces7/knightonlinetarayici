// Skill Editor'ün ayarlanabilir alanları: tek tanım; sayfa (giris.ts) ve veri tarafı (araclar/oyun/skill-duzenle.ts) birlikte kullanır.
// Yalnız sunucunun gerçekten okuduğu sütunlar burada (docs/bilgi/skill-alanlari.md). Sınırlar sunucudaki C++ sayı tipine göredir (aşan değer taşar).
// ekran = ham × carpan.

export type Bolum = 'temel' | 'hasar' | 'etki';
export interface AlanTanimi { ad: string; tablo: string; sutun: string; enAz: number; enCok: number; carpan: number; birim: string; bolum: Bolum; ipucu?: string }

const alan = (bolum: Bolum, tablo: string, sutun: string, ad: string, enAz: number, enCok: number, birim = '', ipucu?: string, carpan = 1): AlanTanimi => ({ ad, tablo, sutun, enAz, enCok, carpan, birim, bolum, ipucu });
const temel = (sutun: string, ad: string, enAz: number, enCok: number, birim?: string, ipucu?: string, carpan?: number) => alan('temel', 'MAGIC', sutun, ad, enAz, enCok, birim, ipucu, carpan);
const hasar = (t: number, sutun: string, ad: string, enAz: number, enCok: number, birim?: string, ipucu?: string) => alan('hasar', `MAGIC_TYPE${t}`, sutun, ad, enAz, enCok, birim, ipucu);
const buff = (sutun: string, ad: string, enAz: number, enCok: number, birim?: string, ipucu?: string) => alan('etki', 'MAGIC_TYPE4', sutun, ad, enAz, enCok, birim, ipucu);
const BAYT = 255, SAYI = 32767, CARPAN_IPUCU = '0 = değiştirme.';

export const ALANLAR = {
  mana: temel('Msp', 'Mana', 0, SAYI),
  menzil: temel('Range', 'Menzil', 0, 1000, 'm'),
  menzilOk: alan('temel', 'MAGIC_TYPE2', 'AddRange', 'Menzil (yayın menzilinin)', 0, 1000, '%', 'Oyun ekranı ok skill’ini 35 m’den uzağa atmaz.'),
  isabet: alan('temel', 'MAGIC_TYPE2', 'HitRate', 'İsabet', 0, 10000),
  etkiSansi: temel('icelightrate', 'Yavaşlatma / sersemletme tutma şansı', 0, 10000, '%', 'Yalnız rakip oyuncuya. Boş ya da 0 = hiç tutmaz. Hedefin direnci en çok 3 puan düşürür.', 0.01),
  bekleme: temel('ReCastTime', 'Tekrar kullanım süresi', 0, SAYI, 'sn', 'Sunucu 0,09 saniyelik adımlarla sayar: yazdığınız değer en yakın adıma yuvarlanır.', 0.09),
  // 0 ↔ sıfır dışı geçişi sunucunun menzil/doğrulama mantığını değiştirir: yalnız hazırlıklı skill'de görünür, 0 yapılamaz.
  hazirlik: temel('CastTime', 'Hazırlık (cast) süresi', 1, 255, 'sn', 'Sunucu 0,1 saniyelik adımlarla sayar; 0 yapılamaz.', 0.1),

  t1Vurus: hasar(1, 'Hit', 'Vuruş gücü (silah hasarının)', 0, SAYI, '%', 'Oyundaki açıklama metni (“Inflict N% damage”) değişmez.'),
  t1Ek: hasar(1, 'AddDamage', 'Ek hasar (düz)', 0, SAYI, '', 'Oyuncuya karşı üçte biri uygulanır (savaş bölgesinde yarısı).'),
  t1User: hasar(1, 'AddDmgPercToUser', 'Oyuncuya hasar çarpanı', 0, SAYI, '%', CARPAN_IPUCU),
  t1Npc: hasar(1, 'AddDmgPercToNpc', 'Canavara hasar çarpanı', 0, SAYI, '%', CARPAN_IPUCU),
  t1Alan: hasar(1, 'Range', 'Alan yarıçapı', 1, 1000, 'm'),
  t2Hasar: hasar(2, 'AddDamage', 'Ok hasarı', 0, SAYI, '%', 'Yüzdedir, düz sayı değil.'),
  t2User: hasar(2, 'AddDmgPercToUser', 'Oyuncuya hasar çarpanı', 0, SAYI, '%', CARPAN_IPUCU),
  t2Npc: hasar(2, 'AddDmgPercToNpc', 'Canavara hasar çarpanı', 0, SAYI, '%', CARPAN_IPUCU),
  t3Ilk: hasar(3, 'FirstDamage', 'Anlık hasar / iyileştirme', -32768, SAYI, '', 'Eksi sayı hasar, artı sayı iyileştirme.'),
  t3Sureli: hasar(3, 'TimeDamage', 'Süreli toplam hasar / iyileştirme', -32768, SAYI, '', 'Süre boyunca 2 saniyede bir parça parça. Eksi hasar, artı iyileştirme.'),
  t3Sure: hasar(3, 'Duration', 'Süreli etkinin süresi', 0, BAYT, 'sn', '0 = süreli etki yok.'),
  t3User: hasar(3, 'AddDmgPercToUser', 'Oyuncuya anlık miktar çarpanı', 0, SAYI, '%', CARPAN_IPUCU),
  t3Npc: hasar(3, 'AddDmgPercToNpc', 'Canavara anlık miktar çarpanı', 0, SAYI, '%', CARPAN_IPUCU),
  t3Alan: hasar(3, 'Radius', 'Alan yarıçapı', 1, BAYT, 'm'),
  t7Hasar: alan('hasar', 'MAGIC_TYPE7', 'shDamage', 'Hasar (düz can kaybı)', 0, SAYI, '', 'Bu değer +reloadmagics ile yenilenmez: sunucuyu yeniden başlatmak gerekir.'),

  t4Sure: buff('Duration', 'Etki süresi', 0, SAYI, 'sn'),
  t4Alan: buff('Radius', 'Etki alanı yarıçapı', 1, BAYT, 'm'),
  t4Hiz: buff('Speed', 'Hız', 0, BAYT, '%', '100 = olağan hız.'),
  t4SaldiriHizi: buff('AttackSpeed', 'Saldırı hızı', 0, BAYT, '%', '100 = olağan.'),
  t4AC: buff('AC', 'Savunma', -32768, SAYI),
  t4ACPct: buff('ACPct', 'Savunma yüzdesi', 0, SAYI, '%'),
  t4Attack: buff('Attack', 'Saldırı gücü', 0, BAYT, '%', '100 = olağan.'),
  t4MagicAttack: buff('MagicAttack', 'Büyü gücü', 0, BAYT, '%', '100 = olağan.'),
  t4MaxHP: buff('MaxHP', 'Azami can', 0, SAYI),
  t4MaxHPPct: buff('MaxHPPct', 'Azami can yüzdesi', 0, SAYI, '%'),
  t4MaxMP: buff('MaxMP', 'Azami mana', 0, SAYI),
  t4MaxMPPct: buff('MaxMPPct', 'Azami mana yüzdesi', 0, SAYI, '%'),
  t4Str: buff('Str', 'STR', -128, 127),
  t4Sta: buff('Sta', 'HP (stat)', -128, 127),
  t4Dex: buff('Dex', 'DEX', -128, 127),
  t4Intel: buff('Intel', 'INT', -128, 127),
  t4Cha: buff('Cha', 'MP (stat)', -128, 127),
  t4FireR: buff('FireR', 'Ateş direnci', 0, BAYT),
  t4ColdR: buff('ColdR', 'Buz direnci', 0, BAYT),
  t4LightningR: buff('LightningR', 'Şimşek direnci', 0, BAYT),
  t4MagicR: buff('MagicR', 'Büyü direnci', 0, BAYT),
  t4DiseaseR: buff('DiseaseR', 'Lanet direnci', 0, BAYT),
  t4PoisonR: buff('PoisonR', 'Zehir direnci', 0, BAYT),
  t4ExpPct: buff('ExpPct', 'Deneyim / ganimet yüzdesi', 0, SAYI, '%'),
  t4SpecialAmount: buff('SpecialAmount', 'Özel miktar', 0, SAYI),
  t4HitRate: buff('HitRate', 'Hedefin isabeti', 0, BAYT, '%', 'Skill’in isabeti değil; etki sürerken verilen isabet.'),
  t4AvoidRate: buff('AvoidRate', 'Hedefin kaçınması', 0, SAYI, '%'),
} satisfies Record<string, AlanTanimi>;
export type Alan = keyof typeof ALANLAR;
export const ALAN_SIRASI = Object.keys(ALANLAR) as Alan[];
export const BOLUM_ADI: Record<Bolum, string> = { temel: 'Kullanım', hasar: 'Hasar / iyileştirme', etki: 'Süreli etki (buff / debuff)' };

/** BuffType → sunucunun o türde okuduğu sütunlar (MagicProcess.cpp GrantType4Buff). Listede olmayan türde sayı düzenlenmez. */
export const BUFF_ALANLARI: Record<number, Alan[]> = Object.fromEntries(([
  [[1], ['t4MaxHP', 't4MaxHPPct', 't4MaxMP', 't4MaxMPPct']], [[2, 14], ['t4AC', 't4ACPct']], [[4, 13, 19], ['t4Attack']], [[5], ['t4SaldiriHizi']],
  [[6, 22, 40, 47], ['t4Hiz']], [[7], ['t4Str', 't4Sta', 't4Dex', 't4Intel', 't4Cha']], [[8, 24], ['t4FireR', 't4ColdR', 't4LightningR', 't4MagicR', 't4DiseaseR', 't4PoisonR']],
  [[9], ['t4HitRate', 't4AvoidRate']], [[10], ['t4MagicAttack']], [[11], ['t4ExpPct', 't4SpecialAmount']], [[12, 15, 16], ['t4ExpPct']], [[28], ['t4ACPct', 't4Hiz']], [[41], ['t4AC']],
] as [number[], Alan[]][]).flatMap(([turler, alanlar]) => turler.map((t) => [t, alanlar])));

/** Veritabanındaki ham değerler. Anahtar yoksa alan o skill'de etkisizdir/yoktur; null: boş hücre (yalnız etkiSansi: hiç tutmaz). */
export type Degerler = Partial<Record<Alan, number | null>>;

export type Grup = 'oyuncu' | 'canavar' | 'esya';
export interface SkillBilgisi {
  no: number; grup: Grup; tip: number; tip2: number; moral: number; hazirlik: number; menzil: number; degerler: Degerler;
  /** Ekranda gri gösterilen, değiştirilemeyen satırlar: [ad, neden]. */
  etkisiz: [string, string][];
  /** MAGIC_TYPE3.DirectType 2: miktarlar can değil mana. */
  mana?: boolean;
  /** MAGIC_TYPE2.HitType (yalnız ok skill'i): isabetin anlamı buna bağlı. */
  isabetTuru?: number;
  /** Canavar/eşya skill'i: ad, simge ve kullananlar veritabanından gelir (oyuncu skill'inde beceriler.json). */
  ad?: string; simge?: string; model?: number; kullanan?: string[]; kullananAdedi?: number;
  /** Canavar/eşya skill'inin beceriler.json biçimindeki önizleme kaydı (skill tablosunda varsa). */
  onizleme?: Record<string, unknown>;
}

/** Giriş kutusundaki yazı ↔ ham değer. Boş kutu = null. */
export const ekranYazisi = (a: Alan, ham: number | null | undefined): string => (ham === null || ham === undefined ? '' : String(Math.round(ham * ALANLAR[a].carpan * 100) / 100).replace('.', ','));
export function hamDeger(a: Alan, yazi: string): number | null {
  const t = ALANLAR[a], y = yazi.trim().replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(y)) return null;
  const ham = Math.round(Number(y) / t.carpan);
  return ham >= t.enAz && ham <= t.enCok ? ham : null;
}
/** Geçmiş, kopya listesi ve CSV için okunur hâl. */
export function yaziDegeri(a: Alan, ham: number | null | undefined): string {
  if (ham === undefined) return '—';
  if (ham === null) return 'boş';
  const birim = ALANLAR[a].birim, y = ekranYazisi(a, ham);
  return birim === '%' ? `%${y}` : birim ? `${y} ${birim}` : y;
}

/** 01–04 başlangıç, 05–12 terfi (sayfa = ulus × 1000 + meslek × 10 + ağaç): 1 Warrior, 2 Rogue, 3 Mage, 4 Priest. */
export const sinifAilesi = (sayfa: number): number => { const kod = Math.floor(sayfa / 10) % 100; return kod <= 4 ? kod : Math.floor((kod - 3) / 2); };
export const kademe = (sayfa: number): number => { const kod = Math.floor(sayfa / 10) % 100; return kod <= 4 ? 0 : kod % 2 ? 1 : 2; };

/**
 * Aynı skill'in öteki kopyaları: aynı ad, sınıf ailesi ve sayfa içi numara; Karus/El Morad. Novice ↔ Master birbirinin kopyasıdır;
 * temel sınıfınkiler ayrıdır (değerleri bilerek farklı: ör. Spark temelde 7, terfide 15 mana).
 */
export function kopyalar<B extends { no: number; ad: string; sayfa: number }>(skill: B, hepsi: B[]): B[] {
  const anahtar = (b: B) => `${sinifAilesi(b.sayfa)}|${kademe(b.sayfa) > 0}|${b.ad.toLowerCase()}|${b.no % 1000}`;
  return hepsi.filter((b) => b.no !== skill.no && anahtar(b) === anahtar(skill));
}
