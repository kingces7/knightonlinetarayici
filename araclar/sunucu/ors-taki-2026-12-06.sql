SET NOCOUNT ON;
SET XACT_ABORT ON;
-- Takı birleştirme ve bonus (kullanıcı kararları 2026-12-06). 8 stat takısı serisi (ad başına tek seri), 5 stat (STR/HP/DEX/INT/MP).
-- Seriler: 310110, 320110, 330110, 340110 (Ruby Earring, Golden Pendant, Sapphire Ring, Linen Belt) + 310150, 320150, 330150, 340150
-- (Pearl Earring, Topaz Pendant, Red Pearl Ring, Low Fur Belt). İkiz seriler 310430, 320330, 330430, 340330 bilerek tarifsiz.
--  1) Birleştirme (379159000): +6->+7 %35 5M, +7->+8 %25 15M, +8->+9 %10 45M, +9->+10 %2 135M.
--  2) Bonus (379160000-164000) +10 takıya: %5, 10M. Ana stat 12 + bir stat +1.
--     INT takı + INT parşömeni -> INT 13 (yeni eşya ...691); INT takı + HP parşömeni -> HP +1 (...661).
--  Tutmayınca 3 takı + parşömen + ücret gider (sunucunun bugünkü davranışı).
-- Ekler: 8 ITEM satırı, tarifler (toplam 160 birleştirme + 72 bonus), 1 ayar satırı; 3 + 5 ayar satırı güncellenir.
-- Tekrar çalıştırmak zararsız. GameServer yeniden başlayınca geçerli olur; sonra araclar'da npm run esya-ek ve oyuncu-disa-aktar.ps1.
-- Yedek: NEW_UPGRADE_TAKI_YEDEK_20261206, ITEM_UPGRADE_SETTINGS_TAKI_YEDEK_20261206. Geri alma dosyanın sonunda.

CREATE TABLE #aile (k int PRIMARY KEY);
INSERT #aile VALUES (310110),(310150),(320110),(320150),(330110),(330150),(340110),(340150);

IF OBJECT_ID('NEW_UPGRADE_TAKI_YEDEK_20261206') IS NULL
  SELECT * INTO NEW_UPGRADE_TAKI_YEDEK_20261206 FROM NEW_UPGRADE WHERE nReqItem BETWEEN 379159000 AND 379164000;
IF OBJECT_ID('ITEM_UPGRADE_SETTINGS_TAKI_YEDEK_20261206') IS NULL
  SELECT * INTO ITEM_UPGRADE_SETTINGS_TAKI_YEDEK_20261206 FROM ITEM_UPGRADE_SETTINGS;

BEGIN TRAN;

-- INT 13 takısı: HP1 + INT12 satırının (...661) kopyası.
IF EXISTS (SELECT 1 FROM ITEM i JOIN #aile a ON i.Num = a.k * 1000 + 691 WHERE i.StaB <> 0 OR i.IntelB <> 13)
  THROW 50000, '...691 numarasında başka bir eşya var', 1;
SELECT * INTO #int13 FROM ITEM WHERE Num IN (SELECT k * 1000 + 661 FROM #aile);
UPDATE #int13 SET Num = Num + 30, StaB = 0, IntelB = 13;
INSERT INTO ITEM SELECT * FROM #int13 y WHERE NOT EXISTS (SELECT 1 FROM ITEM i WHERE i.Num = y.Num);
IF (SELECT COUNT(*) FROM ITEM i JOIN #aile a ON i.Num = a.k * 1000 + 691) <> 8 THROW 50000, '8 INT 13 takısı beklenirdi', 1;

-- İstenen tarifler: (kaynak, sonuç, parşömen).
CREATE TABLE #tarif (kaynak int, sonuc int, parsomen int, PRIMARY KEY (kaynak, parsomen));
INSERT #tarif
SELECT a.k * 1000 + z.o + g.g, a.k * 1000 + z.o + g.g + 1, 379159000
FROM #aile a CROSS JOIN (VALUES (0),(10),(20),(30),(70)) z(o) CROSS JOIN (VALUES (6),(7),(8),(9)) g(g);
INSERT #tarif
SELECT a.k * 1000 + b.kaynak, a.k * 1000 + b.sonuc, b.parsomen
FROM #aile a CROSS JOIN (VALUES
  (10, 501, 379161000),                        -- STR +10 + HP
  (20, 551, 379160000), (20, 561, 379162000),  -- HP +10 + STR, DEX
  (20, 571, 379163000), (20, 581, 379164000),  -- HP +10 + INT, MP
  (30, 611, 379161000),                        -- DEX +10 + HP
  (40, 661, 379161000), (40, 691, 379163000),  -- INT +10 + HP, INT
  (80, 711, 379161000)                         -- MP +10 + HP
) b(kaynak, sonuc, parsomen);
IF (SELECT COUNT(*) FROM #tarif) <> 232 THROW 50000, '232 tarif beklenirdi', 1;
IF EXISTS (SELECT 1 FROM #tarif t WHERE NOT EXISTS (SELECT 1 FROM ITEM i WHERE i.Num = t.kaynak AND i.ItemType = 5)
                                     OR NOT EXISTS (SELECT 1 FROM ITEM i WHERE i.Num = t.sonuc AND i.ItemType = 5))
  THROW 50000, 'tarifteki eşya ITEM''da yok', 1;

-- Var olan satırlardan yalnız INT+INT'in sonucu değişir (4 aile: ...661 -> ...691).
UPDATE u SET nNewNumber = t.sonuc, nstrNote = i.strName
FROM NEW_UPGRADE u JOIN #tarif t ON t.kaynak = u.nOriginNumber AND t.parsomen = u.nReqItem JOIN ITEM i ON i.Num = t.sonuc
WHERE u.nNewNumber <> t.sonuc;
IF @@ROWCOUNT NOT IN (0, 4) THROW 50000, 'beklenmeyen tarif güncellemesi', 1;

INSERT INTO NEW_UPGRADE (strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade)
SELECT a.strName, t.kaynak, b.strName, t.sonuc, t.parsomen, a.byGrade
FROM #tarif t JOIN ITEM a ON a.Num = t.kaynak JOIN ITEM b ON b.Num = t.sonuc
WHERE NOT EXISTS (SELECT 1 FROM NEW_UPGRADE u WHERE u.nOriginNumber = t.kaynak AND u.nReqItem = t.parsomen)
ORDER BY t.parsomen, t.kaynak;
IF (SELECT COUNT(*) FROM NEW_UPGRADE u JOIN #tarif t ON t.kaynak = u.nOriginNumber AND t.parsomen = u.nReqItem) <> 232
  THROW 50000, 'her (takı, parşömen) için tek tarif beklenirdi', 1;

-- Oran ve ücret (SuccessRate 10000 = %100).
IF NOT EXISTS (SELECT 1 FROM ITEM_UPGRADE_SETTINGS WHERE ReqItemID1 = 379159000 AND ReqItemID2 = 0 AND ItemType = 5 AND ItemGrade = 6)
  INSERT INTO ITEM_UPGRADE_SETTINGS (ReqItemID1, ReqItemName1, ReqItemID2, ReqItemName2, UpgradeNote, ItemType, ItemRate, ItemGrade, ItemReqCoins, SuccessRate)
  SELECT ReqItemID1, ReqItemName1, ReqItemID2, ReqItemName2, UpgradeNote, ItemType, ItemRate, 6, ItemReqCoins, SuccessRate
  FROM ITEM_UPGRADE_SETTINGS WHERE ReqItemID1 = 379159000 AND ReqItemID2 = 0 AND ItemType = 5 AND ItemGrade = 7;
UPDATE s SET ItemReqCoins = y.ucret, SuccessRate = y.oran
FROM ITEM_UPGRADE_SETTINGS s JOIN (VALUES (6, 5000000, 3500), (7, 15000000, 2500), (8, 45000000, 1000), (9, 135000000, 200)) y(derece, ucret, oran)
  ON s.ItemGrade = y.derece
WHERE s.ReqItemID1 = 379159000 AND s.ReqItemID2 = 0 AND s.ItemType = 5;
IF @@ROWCOUNT <> 4 THROW 50000, 'birleştirme için 4 ayar satırı beklenirdi', 1;
UPDATE ITEM_UPGRADE_SETTINGS SET ItemReqCoins = 10000000, SuccessRate = 500
WHERE ReqItemID1 BETWEEN 379160000 AND 379164000 AND ReqItemID2 = 0 AND ItemType = 5 AND ItemGrade = 10;
IF @@ROWCOUNT <> 5 THROW 50000, 'bonus için 5 ayar satırı beklenirdi', 1;

COMMIT;

SELECT 'INT13 eşya', COUNT(*) FROM ITEM i JOIN #aile a ON i.Num = a.k * 1000 + 691;
SELECT 'tarif', u.nReqItem, COUNT(*) FROM NEW_UPGRADE u JOIN #tarif t ON t.kaynak = u.nOriginNumber AND t.parsomen = u.nReqItem GROUP BY u.nReqItem ORDER BY u.nReqItem;
SELECT 'ayar', ReqItemID1, ItemGrade, ItemReqCoins, SuccessRate FROM ITEM_UPGRADE_SETTINGS
WHERE ReqItemID1 BETWEEN 379159000 AND 379164000 AND ItemType = 5 AND ItemGrade BETWEEN 6 AND 10 ORDER BY ReqItemID1, ItemGrade;
DROP TABLE #aile; DROP TABLE #tarif; DROP TABLE #int13;

/* GERI ALMA:
DELETE FROM ITEM WHERE Num IN (310110691,310150691,320110691,320150691,330110691,330150691,340110691,340150691);
DELETE FROM NEW_UPGRADE WHERE nReqItem BETWEEN 379159000 AND 379164000;
SET IDENTITY_INSERT NEW_UPGRADE ON;
INSERT INTO NEW_UPGRADE (nIndex, strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade)
SELECT nIndex, strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade FROM NEW_UPGRADE_TAKI_YEDEK_20261206;
SET IDENTITY_INSERT NEW_UPGRADE OFF;
DELETE FROM ITEM_UPGRADE_SETTINGS WHERE ReqItemID1 BETWEEN 379159000 AND 379164000;
INSERT INTO ITEM_UPGRADE_SETTINGS SELECT * FROM ITEM_UPGRADE_SETTINGS_TAKI_YEDEK_20261206 WHERE ReqItemID1 BETWEEN 379159000 AND 379164000;
*/
