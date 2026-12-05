// Skill penceresi (K) için El Morad Savaşçı'nın temel skillerini ve simgelerini çıkarır.
//   npm run beceriler   -> donusturulmus/web/beceri/beceriler.json + ikon/<no>.png
// Kaynak: Data/SkillMagicTable_us.tbl (sütunlar: 0 numara, 2 ad, 3 açıklama, 15 gereken seviye, 16 skill sayfası kodu, 17 MP).
// Animasyon: tablonun 5. sütunu (iSelfAnimID1) = oyuncu iskeletindeki animasyon numarası (ör. 153 = dribble, 154 = shoot, 24 = magic4).
// Simge: UI/skillicon_<simge no>_<sayfa kodu>.dxt; simge no = tablonun 33. sütunu (32. indeks, ör. 101002) son 2 hanesi. Numaranın son 2 hanesi DEĞİL:
// Stroke (201001) tablodaki 101002 → kılıç simgesi, Sprint (201002) 101001 → koşan figür. Aynı sayı skill penceresindeki sırayı da verir.
import fs from 'node:fs';
import path from 'node:path';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { tbldenOku, type Hucre } from '../tbl/tablo.ts';
import { dxtOku, rgbayaCevir } from '../doku/dxt.ts';
import { pngKodla } from '../ortak/png.ts';

/** Dört sınıfın temel skill sayfaları: El Morad Warrior/Rogue/Mage/Priest = 2010/2020/2030/2040, Karus = 1010–1040. */
const SAYFALAR = [2010, 2020, 2030, 2040, 1010, 1020, 1030, 1040];
/** Terfi sonrası (novice/master) skill sayfaları: 1050–1129 ve 2050–2129 (sayfa = ulus × 1000 + sınıf kodu × 10 + ağaç; 5/6/7/8 = novice/master özel ağaçları). */
const terfiSayfasi = (p: number) => (p >= 1050 && p <= 1129) || (p >= 2050 && p <= 2129);

export function simgeAdaylari(simgeNo: number, sayfa: number): string[] {
  const nn = String(simgeNo % 100).padStart(2, '0');
  const kendi = Math.floor(simgeNo / 100); // simge numarasının sınıf sayfası (104004 → 1040)
  return [`UI/skillicon_${nn}_${sayfa}.dxt`, `UI/skillicon_${nn}_${kendi}.dxt`, `UI/skillicon_${nn}_1010.dxt`];
}

/**
 * Skill'in elde silah şartı: orijinal client CMagicSkillMng::CheckValidSkillMagic (tablo sütunu 19 = dwNeedItem = sunucu MAGIC.ItemGroup; sütun 26/27 = Type1/Type2).
 * 'yok' şart yok · 'yakin' ellerden birinde yakın dövüş silahı (eşya Kind 11, 21, 22, 31, 32, 41, 42, 51, 52; Myko'da ayrıca 181 = rahip topuzu, sunucu isMace) · 'grup:N' ellerden birinde Kind/10 = N olan eşya (1 hançer, 7 yay, 11 asa)
 * 'ikiTek' İKİ elde de tek elli kılıç/balta/topuz (21, 31, 41) · 'ciftElli' sağ elde 22, 32, 42 ya da 52
 */
export function silahKurali(sayfa: number, esyaGrubu: number, tip1: number, tip2: number): string {
  const vurus = tip1 === 1 || tip2 === 1;
  // Sayfa kuralı yalnız vuruş skill'inde (sunucu da yalnız Type1'de bakar): savunma ağacındaki Binding, Provoke, Descent, Sacrifice kalkanla atılır.
  if (vurus && (sayfa === 1055 || sayfa === 2055)) return 'ikiTek';
  if (vurus && (sayfa === 1056 || sayfa === 2056)) return 'ciftElli';
  if (esyaGrubu === 9) return 'yok';
  if (esyaGrubu !== 0) return `grup:${esyaGrubu}`;
  return vurus ? 'yakin' : 'yok';
}

/**
 * Orijinal tablodaki açık hataların düzeltmesi (skill no → alanlar).
 * x740 Return to life: can iyileştirmesi; Karus'ta hiç görseli yoktu, El Morad ustası kılıç sallıyordu. Buff'lar gibi hareketsiz, Restoration'ın efektiyle (kullanıcı kararı).
 * 105755: Karus tablosunda Frenzy'nin adı "Hate", açıklaması saldırı metni.
 */
const IYILESTIRME = { efektKendi: 2601, parcaKendi: 7012, efektHedef: 601, parcaHedef: -1, anim: 18, vurusAnim: undefined };
const TABLO_DUZELTME: Record<number, Record<string, unknown>> = {
  105740: IYILESTIRME, 106740: IYILESTIRME, 205740: IYILESTIRME, 206740: IYILESTIRME,
  105755: { ad: 'Frenzy', aciklama: 'Absorbs damage from MP for 20 seconds' },
};
// Kullanıcı kararı "1298'deki gibi" (2026-12-05): resmî 1298 USKO tablosundan farklı olanlar. Piercing balta vuruşu; Priest'in Tiny healing (x002),
// Resist poison (x007), Brightness (x008) ve Karus temel Light healing (104006) hazırlık hareketleri.
const PRIEST_SAYFALARI = [104, 111, 112, 204, 211, 212];
for (const [sira, anim] of [[2, 16], [7, 16], [8, 17]]) for (const s of PRIEST_SAYFALARI) TABLO_DUZELTME[s * 1000 + sira] = { anim };
TABLO_DUZELTME[104006] = { anim: 18 };
for (const s of [101, 105, 106, 201, 205, 206]) TABLO_DUZELTME[s * 1000 + 9] = { anim: 114, vurusAnim: 114 };

/**
 * SkillMagicTable satırı → beceriler.json kaydı. Skill Editor de canavar/eşya skill önizlemesi için kullanır (araclar/oyun/skill-duzenle.ts).
 * kayit() satırı çevirir; duzelt() sonrasında parıltı ve hasar yüzdesi düzeltmesini uygular.
 */
export function beceriKayitlari(od: OyunDosyalari) {
  // Yakın dövüş skill'lerinin (Type 1, CastTime 0) animasyonu ana tablodaki iSelfAnimID1 DEĞİL, skill_magic_1.tbl'deki iAct[0] numarasıdır (orijinal MagicSkillMng::StartSkillMagicAtTargetPacket → AnimationAdd(iAct[i])).
  // Sütunlar: 0 numara, 6 kombo sayısı, 9..11 iAct. Numara oyuncu iskeletindeki animasyon numarasıdır (ör. 126 = skill_spear_A, 128 = skill_sword01_A).
  const tip1 = new Map<number, number>();
  const kombolar = new Map<number, number[]>(); // orijinal: iNumCombo kadar animasyon art arda (iAct[0..2]) oynar (MagicSkillMng.cpp AnimationAdd döngüsü)
  const hasarYuzde = new Map<number, number>(); // skill_magic_1 sütun 3: silah hasarının yüzdesi (açıklamadaki "Inflict N% damage")
  for (const s of tbldenOku(od.oku('Data/skill_magic_1.tbl'), 'windows-1252').satirlar) if (Number(s[6]) >= 1 && Number(s[9]) > 0) { tip1.set(Number(s[0]), Number(s[9])); kombolar.set(Number(s[0]), [s[9], s[10], s[11]].slice(0, Math.max(1, Math.min(3, Number(s[6])))).map(Number).filter((x) => x > 0)); hasarYuzde.set(Number(s[0]), Number(s[3])); }
  const okSayisi = new Map<number, number>(); // skill_magic_2 sütun 5 (iNumArrow): çoklu ok yelpazesi (Multiple shot 3, Arrow shower 5)
  for (const s of tbldenOku(od.oku('Data/skill_magic_2.tbl'), 'windows-1252').satirlar) if (Number(s[5]) > 1) okSayisi.set(Number(s[0]), Number(s[5]));
  const kayit = (s: Hucre[], simge: string | null) => {
    const no = Number(s[0]), SAYFA = Number(s[16]), simgeNo = Number(s[32]) > 0 ? Number(s[32]) : no;
    const ad = String(s[2] || s[1]).trim();
    // Vuruş animasyonu (iAct) yalnız istemci tablosunda türü 1 olan skill'de oynar (sunucu türü farklı olabilir: 106725 Blade of hate sunucuda 3)
    const vurus = Number(s[26]) === 1 || Number(s[27]) === 1 ? tip1.get(no) : undefined;
    return { no, ad: ad.charAt(0).toUpperCase() + ad.slice(1), aciklama: String(s[3]).replace(/\|\s*/g, ' ').trim(), seviye: Number(s[15]), msp: Number(s[17]), sayfa: SAYFA, sira: simgeNo % 100, anim: Number(s[21]) === 0 && vurus !== undefined ? vurus : Number(s[4]), vurusAnim: vurus, kombo: (kombolar.get(no)?.length ?? 0) > 1 ? kombolar.get(no) : undefined, efektKendi: Number(s[7]) || null, parcaKendi: Number(s[8]), efektKendi2: Number(s[9]) || undefined, efektHedef: Number(s[12]) || null, parcaHedef: Number(s[13]), efektUcan: Number(s[11]) || null, okSayisi: okSayisi.get(no), simge, silah: silahKurali(SAYFA, Number(s[19]), Number(s[26]), Number(s[27])), tuketim: Number(s[20]) || undefined };
  };
  // Kullanıcı kararı: yakın dövüş skill'lerinde (Stroke, Slash, Crash, Piercing — tüm sınıflar) kendinde parıltı yok; tablodaki 2601 heal_cast yalnızca iyileştirme skill'lerinde kalır.
  const duzelt = (b: Record<string, unknown>) => {
    if (tip1.has(Number(b.no)) && b.efektKendi === 2601) b.efektKendi = null;
    if (hasarYuzde.has(Number(b.no))) b.hasarYuzde = hasarYuzde.get(Number(b.no));
    Object.assign(b, TABLO_DUZELTME[Number(b.no)]);
    return b;
  };
  return { satirlar: tbldenOku(od.oku('Data/SkillMagicTable_us.tbl'), 'windows-1252').satirlar, kayit, duzelt };
}

function main(): number {
  const od = new OyunDosyalari();
  const { satirlar, kayit, duzelt } = beceriKayitlari(od);
  const hedef = path.join(CIKTI_DIZINI, 'web', 'beceri');
  fs.mkdirSync(path.join(hedef, 'ikon'), { recursive: true });
  const liste: Record<string, unknown>[] = [];
  for (const s of satirlar) {
    const SAYFA = Number(s[16]);
    if ((!SAYFALAR.includes(SAYFA) && !terfiSayfasi(SAYFA)) || (Number(s[15]) <= 0 && !terfiSayfasi(SAYFA))) continue; // seviye 0 = etkinlik skilleri
    const no = Number(s[0]);
    let simge: string | null = null;
    const simgeNo = Number(s[32]) > 0 ? Number(s[32]) : no;
    for (const yol of simgeAdaylari(simgeNo, SAYFA)) {
      if (!od.var(yol)) continue;
      try {
        const d = dxtOku(od.oku(yol));
        fs.writeFileSync(path.join(hedef, 'ikon', `${no}.png`), pngKodla(d.genislik, d.yukseklik, rgbayaCevir(d)));
        simge = `ikon/${no}.png`; break;
      } catch { /* sonraki aday */ }
    }
    liste.push(kayit(s, simge));
  }
  liste.forEach(duzelt);
  liste.sort((a, b) => Number(a.sayfa) - Number(b.sayfa) || Number(a.sira) - Number(b.sira) || Number(a.no) - Number(b.no));
  fs.writeFileSync(path.join(hedef, 'beceriler.json'), JSON.stringify(liste, null, 1));
  console.log(`${liste.length} skill (sayfalar ${SAYFALAR.join(', ')}) -> ${hedef}`);
  for (const b of liste) console.log(`  ${b.no} ${b.ad} · sv.${b.seviye} · MP ${b.msp} · ${b.simge ?? 'simge yok'}`);
  od.kapat();
  return 0;
}

if (process.argv[1]?.endsWith('beceriler.ts')) { try { process.exit(main()); } catch (e) { console.log('HATA: ' + (e as Error).stack); process.exit(1); } }
