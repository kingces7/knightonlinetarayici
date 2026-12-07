// Takasa, pazara, bankaya ve NPC'ye satışa AÇILAN eşyalar (kullanıcı kararı 2026-12-07): eskiden takas dışı olup oyunda elde edilebilenler.
// "Elde edilebilir" tanımı Item Editor'ünkidir (esya-duzenle.ts). Sonuç KE_TAKAS_ACIK'a yazılır; sunucu açılışta ve +reloaddrops ile okur.
// Çalıştır: node araclar/oyun/takas-listesi.ts   (sunucu başlatma betiği ve düzenleyiciler kendiliğinden çalıştırır)
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { sqlSorguAsync } from '../tarama/sql.ts';
import { eldeKapanisi, kaynaklar } from './esya-duzenle.ts';

// Elde edilebilse de KAPALI kalanlar: premium/sistem eşyaları, oto toplama/maden/balık ve paralı hizmet eşyaları.
const KAPALI = [`ISNULL(Kind, 0) IN (151, 170, 171, 172, 173, 174, 250, 253)`,
  ...['%VIP%', '%Premium%', '%Automatic%', '%Genie%', '%Seal%', '%Oreads%', '%Driads%', 'Offline Merchant%', 'Merchant Eye%', 'Extra Inv%'].map((a) => `ISNULL(strName, '') LIKE '${a}'`)].join(' OR ');

/** Listeyi baştan yazan tek işlem (ya hep ya hiç). Boş küme yazılmaz: okuma bozulursa eldeki liste kalsın. */
export function takasSql(elde: Iterable<number>): string {
  const nolar = [...new Set(elde)].filter((n) => Number.isInteger(n) && n > 0 && n <= 2_147_483_647);
  if (!nolar.length) throw new Error('Elde edilebilen eşya bulunamadı; takas listesi değiştirilmedi.');
  const ekle: string[] = []; // sqlcmd: tek INSERT en çok 1000 satır
  for (let i = 0; i < nolar.length; i += 1000) ekle.push(`INSERT INTO #e VALUES ${nolar.slice(i, i + 1000).map((n) => `(${n})`).join(',')};`);
  return `SET XACT_ABORT ON;
IF OBJECT_ID('dbo.KE_TAKAS_ACIK') IS NULL CREATE TABLE dbo.KE_TAKAS_ACIK (nNum int NOT NULL PRIMARY KEY);
IF OBJECT_ID('dbo.KE_TAKAS_SURELI') IS NULL CREATE TABLE dbo.KE_TAKAS_SURELI (nNum int NOT NULL PRIMARY KEY);
CREATE TABLE #e (no int NOT NULL);
${ekle.join('\n')}
BEGIN TRAN;
DELETE FROM dbo.KE_TAKAS_ACIK;
INSERT INTO dbo.KE_TAKAS_ACIK (nNum) SELECT DISTINCT Num FROM ITEM
  WHERE (Race = 20 OR Num BETWEEN 900000001 AND 999999999) AND Num IN (SELECT no FROM #e) AND NOT (${KAPALI});
-- Süreli hâliyle de takas ve pazara açık olanlar: yalnız Power Up Store ekipmanı (kullanıcı kararı 2026-12-07)
DELETE FROM dbo.KE_TAKAS_SURELI;
IF OBJECT_ID('dbo.KE_PUS_EKIPMAN') IS NOT NULL
  INSERT INTO dbo.KE_TAKAS_SURELI (nNum) SELECT nNum FROM dbo.KE_TAKAS_ACIK WHERE nNum IN (SELECT nNum FROM dbo.KE_PUS_EKIPMAN);
COMMIT;
SELECT COUNT(*) FROM dbo.KE_TAKAS_ACIK;`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { dogrudan, tarifler } = await kaynaklar();
  const r = await sqlSorguAsync(takasSql(eldeKapanisi(dogrudan, tarifler)));
  console.log(`Takas listesi: ${r[0][0]} eşya açık (KE_TAKAS_ACIK).`);
}
