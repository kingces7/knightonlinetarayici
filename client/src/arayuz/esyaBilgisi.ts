// Orijinal eşya bilgisi penceresi (client UIImageTooltipDlg::CalcTooltipStringNumAndWrite): satır sırası ve metinler orijinalden (Texts_us.tbl 2501-2530, 4501-4564).
// Sıra (kullanıcının oyun ekran görüntülerine göre): ad (ortalı; yükseltilmişse mor) → tür → ırk → meslek (uymuyorsa kırmızı) → saldırı gücü/hızı/menzil → dayanıklılık → savunma →
//       gereken seviye/güç/dayanıklılık/çeviklik/zekâ/büyü gücü (yetmeyen kırmızı) → Item Grade (yeşil) → fiyat. Ağırlık ve zırh/silah açıklaması gösterilmez.
import { aciklamaIsle, aciklamaIngilizce, FLASH_ETKISI, FLASH_ORTAK } from './esyaAciklama';
import { vergiliTutar } from '../../../kopru/protokol/magaza.ts';
import { priestSilahi } from '../oyun/silahKurali';
import { bolgeVergisi, esyaBuyuluMu, esyaDegeriUygula, satisFiyati, esyaEkAlanlari, esyaNadirMi, esyaUniqueMi, esyaUretimMi, esyaYukseltmeMi, type EsyaTanimi } from '../oyun/veri';

export interface OyuncuOzeti { altin?: number; seviye: number; sinif: number; irk: number; stat: { str: number; sta: number; dex: number; int: number; cha: number } }

/** Eşya türü (Item.Kind) → orijinal tür yazısı (IDS_ITEM_CLASS_*). */
export const TUR_YAZISI: Record<number, string> = {
  91: 'Earring', 92: 'Necklace', 93: 'Ring', 94: 'Belt', 11: 'Dagger', 21: 'One-handed Sword', 22: 'Two-handed Sword', 31: 'Axe', 32: 'Two-handed Axe', 41: 'Club', 42: 'Two-handed Club', 51: 'Spear', 52: 'Long Spear',
  60: 'Shield', 70: 'Bow', 71: 'Crossbow', 110: 'Staff', 210: 'Warrior Armor', 220: 'Rogue Armor', 230: 'Magician Armor', 240: 'Priest Armor',
};
/** IDS_CLASS_KINDOF_* (1304-1315): eşyanın istediği meslek yazısı; oyuncu sınıfının taban kodları sunucu ItemClassAvailable'dan. */
const MESLEK_YAZISI = ['Warrior', 'Rogue', 'Magician', 'Priest', 'Offensive Warrior', 'Defensive Warrior', 'Archer', 'Assassin', 'Offensive Magician', 'Pet Magician', 'Healing Priest', 'Cursing Priest']; // oyunun kullandığı Texts.tbl
const MESLEK_TABAN: Record<number, number[]> = { 1: [1, 5, 6], 2: [2, 7, 8], 3: [3, 9, 10], 4: [4, 11, 12], 5: [5, 6], 6: [6], 7: [7, 8], 8: [8], 9: [9, 10], 10: [10], 11: [11, 12], 12: [12] };
const IRK_YAZISI: Record<number, string> = { 1: 'Arch Tuarek', 2: 'Tuarek', 3: 'Wrinkle Tuarek', 4: 'Puri Tuarek', 11: 'Barbarian', 12: 'Male El Moradian', 13: 'Female El Moradian' };
/** Eşya sınıfı (Item_Org sütun 36): 1 düşük, 2 orta, 3 yüksek (5: yüksek sınıfın yükseltme çeşidi). IDS_TOOLTIP_LOW/MIDDLE/HIGH_CLASS (4562-4564). */
export const ESYA_SINIFI_YAZISI: Record<number, string> = { 1: 'low Class', 2: 'middle Class', 3: 'high Class', 5: 'high Class' }; // Texts.tbl 4562-4564 (küçük harfle); 5 = yüksek sınıfın yükseltme/unique çeşidi
const MAVI = '#6aa9ff', AKSA = '#ffffff', KIRMIZI = '#ff4545', YESIL = '#7fff00', MOR = '#c98be0', ALTIN = '#ffe03a';
/** Orijinal bonus satırı yazıları (Texts_us): veritabanı alanı → satır başlığı. */
const EK_YAZISI: Record<string, string> = {
  FireDamage: 'Flame Damage', IceDamage: 'Glacier Damage', LightningDamage: 'Lightning Damage', PoisonDamage: 'Poison Damage', HPDrain: 'HP Recovery', MPDamage: 'MP Damage', MPDrain: 'MP Recovery',
  DaggerAc: 'Defense Ability (Dagger)', SwordAc: 'Defense Ability (Sword)', ClubAc: 'Defense Ability (Club)', AxeAc: 'Defense Ability (Ax)', SpearAc: 'Defense Ability (Spear)', BowAc: 'Defense Ability (Arrow)', JamadarAc: 'Defense Ability (Jamadar)',
  StrB: 'Strength Bonus', StaB: 'Health Bonus', DexB: 'Dexterity Bonus', IntelB: 'Intelligence Bonus', ChaB: 'Magic Power Bonus', MaxHpB: 'HP Bonus', MaxMpB: 'MP Bonus',
  FireR: 'Resistance to Flame', ColdR: 'Resistance to Glacier', LightningR: 'Resistance to Lightning', MagicR: 'Resistance to Magic', PoisonR: 'Resistance to Poison', CurseR: 'Resistance to Curse',
};

/** Bonus satırı. İsabet ve kaçınma yüzde yazılır, eksi değerde cümle değişir (Texts_us 4534/4535, 4515/4516). */
function bonusYazisi(alan: string, deger: number): string {
  const yuzde = alan === 'Hitrate' ? 'Attack Power' : alan === 'Evasionrate' ? 'Dodging Rate' : '';
  if (yuzde) return `${deger > 0 ? 'Increase' : 'Decrease'} ${yuzde} by ${Math.abs(deger)}%`;
  return EK_YAZISI[alan] ? `${EK_YAZISI[alan]} : ${deger}` : '';
}

function satir(metin: string, renk = AKSA, ortali = false): HTMLElement {
  const d = document.createElement('div'); d.textContent = metin; d.style.color = renk;
  if (ortali) d.style.textAlign = 'center';
  return d;
}

/** Görünen ad (+N ekiyle), sınıfı ve ad rengi: bilgi kutusu başlığı ve yükseltme duyurusu. */
export function esyaAdi(e: EsyaTanimi) {
  // Orijinal renkler (sınıfı ne olursa olsun): yükseltilmiş eşya (+N ya da ITEM.ItemType = 5; +10 takıda ad eksiz kalır) → mor ad + "(Upgrade Item)";unique eşya (ITEM.ItemType = 4) → sarı ad + "(Unique Item)"; unique önceliklidir.
  const unique = esyaUniqueMi(e), arti = unique ? 0 : (e.sunucuNo ?? e.no) % 10; // unique eşyada son haneler özel koddur, yükseltme değildir
  const adMetni = arti > 0 && !e.sunucuAdi && !/\(\+\d+\)/.test(e.ad) ? `${e.ad}(+${arti})` : e.ad;
  const nadir = !unique && esyaNadirMi(e), buyulu = !unique && !nadir && esyaBuyuluMu(e), uretim = !unique && esyaUretimMi(e); // Rare = sarı, Magic = mavi, Craft = yeşil (yükseltilemez)
  const yukseltme = !unique && !nadir && !buyulu && !uretim && (esyaYukseltmeMi(e) || /\(\+\d+\)\s*$/.test(adMetni));
  const renk = unique || nadir ? ALTIN : buyulu ? MAVI : uretim ? YESIL : yukseltme ? MOR : AKSA;
  return { adMetni, renk, unique, nadir, buyulu, uretim, yukseltme };
}

/** Eşya bilgisi gövdesini üretir. `satin`: mağaza penceresindeki eşya (alış fiyatı), değilse satış fiyatı. */
export function esyaBilgisiOlustur(e: EsyaTanimi, o: OyuncuOzeti | null, satin: boolean, tamir = 0): HTMLElement {
  e = esyaDegeriUygula(e); // +N eşyada savunma/saldırı/dayanıklılık ve şartlar seviyeyle artar (sunucudaki gerçek değerler)
  const kok = document.createElement('div'); kok.className = 'esya-bilgi';
  const { adMetni, renk, unique, nadir, buyulu, uretim, yukseltme } = esyaAdi(e);
  const ad = satir(adMetni, renk, true); // yığın adedi eşyanın üstünde zaten yazar: ipucu başlığında (N) yok
  ad.classList.add('baslik'); if (adMetni) kok.appendChild(ad);
  if (unique) kok.appendChild(satir('(Unique Item)', ALTIN, true));
  else if (nadir) kok.appendChild(satir('(Rare Item)', ALTIN, true));
  else if (buyulu) kok.appendChild(satir('(Magic Item)', MAVI, true));
  else if (uretim) kok.appendChild(satir('(Craft Item)', YESIL, true));
  else if (yukseltme) kok.appendChild(satir('(Upgrade Item)', MOR, true));
  if (!e.sayilabilir && TUR_YAZISI[e.tip]) kok.appendChild(satir(TUR_YAZISI[e.tip], AKSA, true));
  if (e.irk) kok.appendChild(satir(IRK_YAZISI[e.irk] ?? 'Unconfirmed race', o && o.irk !== e.irk ? KIRMIZI : AKSA, true));
  if (e.sinif) {
    const taban = o ? o.sinif % 100 : 0;
    kok.appendChild(satir(MESLEK_YAZISI[e.sinif - 1] ?? 'Unconfirmed Specialty', o && !(MESLEK_TABAN[e.sinif] ?? [e.sinif]).includes(taban) && !priestSilahi(e.sinif, e.tip, o.sinif) ? KIRMIZI : AKSA, true));
  }
  if (e.hasar) kok.appendChild(satir(`Attack Power : ${e.hasar}`));
  if (e.tur === 'silah' && e.gecikme) {
    const g = e.gecikme;
    kok.appendChild(satir(`Attack Speed : ${g <= 89 ? 'Very Fast' : g <= 110 ? 'Fast' : g <= 130 ? 'Normal' : g <= 150 ? 'Slow' : 'Very Slow'}`));
  }
  if (e.menzil) kok.appendChild(satir(`Effective Range : ${(e.menzil / 10).toFixed(2)}`));
  if (e.dayanim && e.dayanim !== 1) { kok.appendChild(satir(`Max Durability : ${e.dayanim}`)); const su = Math.min(e.suru ?? e.dayanim, e.dayanim); kok.appendChild(satir(`Current Durability : ${su}`, su <= 0 ? KIRMIZI : AKSA)); }
  if (e.savunma) kok.appendChild(satir(`Defense Ability : ${e.savunma}`));
  const gerek = (yazi: string, deger: number | undefined, sahip: number | undefined) => {
    if (deger && deger > 0) kok.appendChild(satir(`${yazi} : ${deger}`, o && (sahip ?? 0) < deger ? KIRMIZI : AKSA));
  };
  const taki = e.tip >= 91 && e.tip <= 94; // takı bonusu eşya sınıfı ne olursa olsun yazılır: client tablosunda adı "(+N)" taşımayan takılar var
  if (unique || yukseltme || nadir || buyulu || uretim || taki) for (const { alan, deger } of esyaEkAlanlari(e)) { const m = bonusYazisi(alan, deger); if (m) kok.appendChild(satir(m, YESIL)); } // bonus satırları yeşil
  gerek('Required Level', e.gerekSeviye, o?.seviye);
  gerek('Required Strength', e.gerekGuc, o?.stat.str);
  gerek('Required Health', e.gerekSta, o?.stat.sta);
  gerek('Required Dexterity', e.gerekCev, o?.stat.dex);
  gerek('Required Intelligence', e.gerekZeka, o?.stat.int);
  gerek('Required Magic Power', e.gerekBuyu, o?.stat.cha);
  const donanim = e.tur === 'silah' || e.tur === 'zirh' || e.tur === 'kalkan';
  const derece = ESYA_SINIFI_YAZISI[e.sinifDerece ?? 0];
  if (derece && donanim) kok.appendChild(satir(`Item Grade : ${derece}`, YESIL));
  if (unique) kok.appendChild(satir('Unique', YESIL)); // oyundaki sıra: şartlardan sonra, fiyattan önce; parlak yeşil
  const flash = FLASH_ETKISI[e.sunucuNo ?? e.no];
  if (flash) for (const m of [flash.etki, FLASH_ORTAK, flash.sart]) kok.appendChild(satir(m, '#d0d0d0'));
  if (e.aciklama && !donanim && !taki) { const a = document.createElement('div'); aciklamaIsle(a, aciklamaIngilizce(e.aciklama), '#d0d0d0'); a.classList.add('aciklama'); kok.appendChild(a); } // <font>/<b> işaretleri gerçek renk/kalın olur; Türkçe kısımlar İngilizceye çevrilir (esyaAciklama.ts) // silah/zırhta açıklama gösterilmez
  if (e.fiyat > 0 || satin) {
    const fiyat = !satin ? satisFiyati(e) : e.npcAlis ? vergiliTutar(e.fiyat, bolgeVergisi, e.sunucuNo ?? e.no) : e.fiyat;
    kok.appendChild(satir(`${satin ? 'Purchasing' : 'Selling'} Price : ${fiyat.toLocaleString('en-US')}${'kc' in e ? ' KC' : ''}`, satin && !('odemeYok' in e) && o && o.altin !== undefined && o.altin < fiyat ? KIRMIZI : AKSA)); // paran yetmiyorsa fiyat kırmızı (ödeyen sen değilsen olmaz)
  }
  if (tamir > 0) kok.appendChild(satir(`Repair Cost : ${tamir.toLocaleString('en-US')}`, YESIL)); // tamir modunda eşyanın tamir ücreti
  return kok;
}
