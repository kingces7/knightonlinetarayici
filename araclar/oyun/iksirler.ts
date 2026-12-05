// Can (HP) ve mana (MP) iksirleri: sunucu veritabanındaki gerçek değerler + orijinal client'ın efekt/süre alanları → donusturulmus/web/oyun/iksir.json
//   npm run iksirler        (PowerShell'den: sqlcmd Git Bash'te bağlanmıyor)
//
// Kaynaklar (tahmin yok):
//  - Sunucu: MAGIC (ItemGroup 9 = eşya kullanımı, Type1 3, Type2 0, Moral 1 = kendine, UseItem = tüketilen eşya, CastTime/ReCastTime)
//    + MAGIC_TYPE3 (DirectType 1 = can, 2 = mana; FirstDamage = anında eklenen MUTLAK miktar; TimeDamage/Duration = süreli) + ITEM (ad, tür).
//    Uygulama: GameServer MagicInstance.cpp ExecuteType3 → HpChangeMagic/MSpChange (azami cana/manaya kırpılır; yüzde değil).
//    Bekleme: User.h PLAYER_POTION_REQUEST_INTERVAL 2400 ms, FirstDamage > 0 olan iksirler (CanCastMagic). Can ve mana ayrı sayılır (iksir-ayri.patch).
//  - Client: Data/SkillMagicTable_us.tbl (OpenKO GameDef.h __TABLE_UPC_SKILL): 4 iSelfAnimID1 (−1 = hareketsiz büyü), 7 iSelfFX1, 8 iSelfPart1,
//    12 iTargetFX, 13 iTargetPart, 20 dwExhaustItem, 21 iCastTime (×0,1 sn), 22 iReCastTime (×0,1 sn).
//    Akış (MagicSkillMng.cpp StartSkillMagicAtTargetPacket/Tick/MsgRecv_Effecting): basınca iSelfFX1 oynar, CastTime sonra MAGIC_EFFECTING yollanır,
//    sunucu onaylayınca iSelfFX1 durur ve iTargetFX oynar; bekleme ReCastTime (bütün hareketsiz büyüler tek sayaç).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { CIKTI_DIZINI } from '../ortak/yollar.ts';
import { OyunDosyalari } from '../ortak/oyunDosyalari.ts';
import { tbldenOku } from '../tbl/tablo.ts';

/** Sunucunun can/mana iksirleri arasında beklediği en kısa süre (sn): User.h PLAYER_POTION_REQUEST_INTERVAL. */
export const SUNUCU_IKSIR_ARALIGI = 2.4;

export interface Iksir {
  /** MAGIC numarası (client bunu WIZ_MAGIC_PROCESS ile yollar). */ beceri: number;
  /** Tüketilen eşya. */ esya: number; ad: string; esyaTuru: number;
  tur: 'can' | 'mana'; /** anında eklenen miktar (mutlak) */ miktar: number;
  /** süreli: toplam miktar ve süre (sn); yoksa 0 */ sureliMiktar: number; sure: number;
  /** basınca efekt ile paket arası (sn) */ hazirlik: number;
  /** client tablosunun bekleme süresi (sn) */ tabloBekleme: number;
  /** sunucunun bu iksir türünde uyguladığı en kısa aralık (sn; yoksa 0) */ sunucuBekleme: number;
  efektKendi: number | null; parcaKendi: number; efektHedef: number | null; parcaHedef: number;
}

function sql(sorgu: string): string[][] {
  const dosya = path.join(os.tmpdir(), `ke-iksir-${process.pid}.sql`);
  fs.writeFileSync(dosya, `SET NOCOUNT ON;\n${sorgu}`, 'utf8');
  try {
    const r = spawnSync('sqlcmd', ['-S', '.\\SQLEXPRESS', '-d', 'LILITH_MYKO', '-E', '-b', '-W', '-h', '-1', '-s', '|', '-i', dosya], { encoding: 'latin1', windowsHide: true });
    if (r.error) throw r.error;
    if (r.status !== 0) throw new Error(`sqlcmd: ${(r.stdout + r.stderr).slice(0, 500)}`);
    return r.stdout.split(/\r?\n/).filter((s) => s.trim()).map((s) => s.split('|').map((x) => x.trim()));
  } finally { fs.rmSync(dosya, { force: true }); }
}

function main(): number {
  const satirlar = sql(`SELECT m.MagicNum, m.UseItem, RTRIM(i.strName), i.Kind, m.CastTime, m.ReCastTime, t.DirectType, t.FirstDamage, t.TimeDamage, t.Duration
FROM MAGIC m JOIN MAGIC_TYPE3 t ON t.iNum = m.MagicNum JOIN ITEM i ON i.Num = m.UseItem
WHERE m.ItemGroup = 9 AND m.Type1 = 3 AND m.Type2 = 0 AND m.Moral = 1 AND m.UseItem <> 0 AND t.DirectType IN (1, 2)
  AND (t.FirstDamage > 0 OR (t.TimeDamage > 0 AND t.Duration > 0)) AND i.Kind IN (97, 254, 255)
ORDER BY t.DirectType, t.FirstDamage, m.MagicNum;`);
  const od = new OyunDosyalari();
  const tablo = new Map<number, (string | number)[]>();
  for (const s of tbldenOku(od.oku('Data/SkillMagicTable_us.tbl'), 'windows-1252').satirlar) tablo.set(Number(s[0]), s);
  od.kapat();
  // Hız parşömenleri (eşyalı saldırı hızı büyüsü, BuffType 5): client bunları iksir yolundan değil normal skill yolundan atar. Yalnız sunucunun kendine uyguladıkları alınır:
  //  Moral 1 (31 = MORAL_SIEGE_WEAPON: yalnız kuşatma silahına dönüşmüşken) ve AttackSpeed ≥ 100 (altı sunucuda debuff sayılır: kendine atılınca eşya harcanır, hiçbir şey olmaz).
  //  Bugünkü veride ikisi de elenir (490135 Moral 31, 490052 hız 80). Kullanıcı kararı (2026-12-05): hızlandıran iksir oyunda olmayacak; veri DÜZELTİLMEZ, liste boş kalır.
  const parsomenler = sql(`SELECT m.MagicNum, m.UseItem, RTRIM(i.strName), m.CastTime, m.ReCastTime, t.AttackSpeed, t.Duration
FROM MAGIC m JOIN MAGIC_TYPE4 t ON t.iNum = m.MagicNum JOIN ITEM i ON i.Num = m.UseItem
WHERE m.ItemGroup = 9 AND m.Type1 = 4 AND t.BuffType = 5 AND m.Moral = 1 AND t.AttackSpeed >= 100 ORDER BY m.MagicNum;`).map(([no, esya, ad, cast, recast, hiz, sure]) => {
    const t = tablo.get(Number(no)) ?? [];
    return { beceri: Number(no), esya: Number(esya), ad, anim: Number(t[4]) || 0, hazirlik: Number(cast), yenidenKullanim: Number(recast), sure: Number(sure), saldiriHizi: Number(hiz),
      efektKendi: Number(t[7]) || null, parcaKendi: Number(t[8]) || 0, efektHedef: Number(t[12]) || null, parcaHedef: Number(t[13]) || 0 };
  });
  const iksirler: Iksir[] = [];
  const eksik: string[] = [];
  for (const [no, esya, ad, tur, cast, recast, yon, ilk, sureli, sure] of satirlar) {
    const ilkM = Number(ilk);
    let t = tablo.get(Number(no));
    if (!t) {
      // Client tablosunda olmayan (sonradan eklenmiş) iksir: süreler sunucunun MAGIC satırından (aynı birim, ×0,1 sn), efektler tablodaki düzenden:
      // can ≤ 180 → 2601/601, büyük can → 2602/602; mana ≤ 480 → 2601/701, büyük mana → 2601/702 (ör. Water of grace 360 → 602, Potion of sagacity 480 → 701).
      const can = Number(yon) === 1, buyuk = can ? ilkM > 180 : ilkM > 480;
      t = []; t[7] = can && ilkM >= 720 ? 2602 : 2601; t[8] = 0; t[12] = can ? (buyuk ? 602 : 601) : (buyuk ? 702 : 701); t[13] = 0; t[21] = Number(cast); t[22] = Number(recast);
      eksik.push(`${no} (${ad}): client skill tablosunda yok → süreler sunucudan (${cast}/${recast}), efekt varsayılan ${t[7]} → ${t[12]}`);
    } else if (Number(t[20]) !== Number(esya)) eksik.push(`${no}: client tablosundaki eşya ${t[20]} ≠ sunucu ${esya} (sunucununki kullanıldı)`);
    iksirler.push({
      beceri: Number(no), esya: Number(esya), ad, esyaTuru: Number(tur), tur: Number(yon) === 1 ? 'can' : 'mana',
      miktar: Math.max(0, ilkM), sureliMiktar: Number(sureli) > 0 ? Number(sureli) : 0, sure: Number(sureli) > 0 ? Number(sure) : 0,
      hazirlik: Number(t[21]) / 10, tabloBekleme: Number(t[22]) / 10, sunucuBekleme: ilkM > 0 ? SUNUCU_IKSIR_ARALIGI : 0,
      efektKendi: Number(t[7]) || null, parcaKendi: Number(t[8]) || 0, efektHedef: Number(t[12]) || null, parcaHedef: Number(t[13]) || 0,
    });
  }
  const cikti = path.join(CIKTI_DIZINI, 'web', 'oyun', 'iksir.json');
  fs.writeFileSync(cikti, JSON.stringify({ sunucuAraligi: SUNUCU_IKSIR_ARALIGI, iksirler, parsomenler }, null, 1));
  console.log(`${iksirler.length} iksir, ${parsomenler.length} hız parşömeni -> ${cikti}`);
  console.log('| Eşya | Ad | Tür | Anında | Süreli | MAGIC | Hazırlık | Bekleme (tablo / sunucu) | Efekt (kendi → hedef) |');
  console.log('|---|---|---|---|---|---|---|---|---|');
  for (const i of iksirler) console.log(`| ${i.esya} | ${i.ad} | ${i.tur === 'can' ? 'HP' : 'MP'} | ${i.miktar || '–'} | ${i.sureliMiktar ? `${i.sureliMiktar} / ${i.sure} sn` : '–'} | ${i.beceri} | ${i.hazirlik} sn | ${i.tabloBekleme} / ${i.sunucuBekleme || '–'} sn | ${i.efektKendi} → ${i.efektHedef} |`);
  if (eksik.length) { console.log('\nUyarılar:'); for (const e of eksik) console.log(`  ${e}`); }
  const fx = [...new Set([...iksirler, ...parsomenler].flatMap((i) => [i.efektKendi, i.efektHedef]).filter((x): x is number => !!x))].sort((a, b) => a - b);
  console.log(`\nGereken efektler (npm run efekt -- …): ${fx.join(' ')}`);
  return 0;
}

try { process.exit(main()); } catch (e) { console.log('HATA: ' + (e as Error).stack); process.exit(1); }
