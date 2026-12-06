SET NOCOUNT ON;
SET XACT_ABORT ON;
-- Takida 2. ve 3. bonus (kullanici kararlari 2026-12-06). ors-taki-2026-12-06.sql'den SONRA.
-- 3 ayni bonuslu taki + ilk bonusun Accessory Enchant parsomeni (ek statin parsomeni): +1 -> +2 -> +3. Her basamak %5, 10M;
-- tutmazsa 3 taki + parsomen + ucret gider. Compound ile bonuslu taki basilmaz. INT+INT hatti: 13 -> 16 -> 19 (yeni ...692, ...693).
-- Ekler: 16 ITEM satiri, 115 tarif, 10 ayar satiri; eski 29 "+Compound" tarifi parsomen degistirir (toplam 8 seri x 9 hat x 2 = 144).
-- Tekrar calistirmak zararsiz. GameServer yeniden baslayinca gecerli olur (sunucu yamasi ors-taki-bonus2.patch ile birlikte);
-- sonra araclar'da npm run esya-ek ve oyuncu-disa-aktar.ps1.
-- Yedek: NEW_UPGRADE_TAKI2_YEDEK_20261206, ITEM_UPGRADE_SETTINGS_TAKI2_YEDEK_20261206. Geri alma dosyanin sonunda.

CREATE TABLE #aile (k int PRIMARY KEY);
INSERT #aile VALUES (310110),(310150),(320110),(320150),(330110),(330150),(340110),(340150);

IF OBJECT_ID('NEW_UPGRADE_TAKI2_YEDEK_20261206') IS NULL
  SELECT * INTO NEW_UPGRADE_TAKI2_YEDEK_20261206 FROM NEW_UPGRADE WHERE nReqItem BETWEEN 379159000 AND 379164000;
IF OBJECT_ID('ITEM_UPGRADE_SETTINGS_TAKI2_YEDEK_20261206') IS NULL
  SELECT * INTO ITEM_UPGRADE_SETTINGS_TAKI2_YEDEK_20261206 FROM ITEM_UPGRADE_SETTINGS;

BEGIN TRAN;

-- INT+INT (+2), (+3): INT hattinin ...662 / ...663 satirlarinin kopyasi, saglik yerine zeka (14+2=16, 16+3=19).
IF EXISTS (SELECT 1 FROM ITEM i JOIN #aile a ON i.Num IN (a.k * 1000 + 692, a.k * 1000 + 693)
           WHERE i.StaB <> 0 OR i.IntelB <> CASE i.Num % 1000 WHEN 692 THEN 16 ELSE 19 END)
  THROW 50000, '...692 / ...693 numarasinda baska bir esya var', 1;
SELECT * INTO #int FROM ITEM WHERE Num IN (SELECT a.k * 1000 + b.o FROM #aile a CROSS JOIN (VALUES (662),(663)) b(o));
UPDATE #int SET Num = Num + 30, IntelB = IntelB + StaB, StaB = 0;
INSERT INTO ITEM SELECT * FROM #int y WHERE NOT EXISTS (SELECT 1 FROM ITEM i WHERE i.Num = y.Num);
IF (SELECT COUNT(*) FROM ITEM i JOIN #aile a ON (i.Num = a.k * 1000 + 692 AND i.IntelB = 16) OR (i.Num = a.k * 1000 + 693 AND i.IntelB = 19)) <> 16
  THROW 50000, '16 INT+INT takisi beklenirdi', 1;

-- Istenen tarifler: hat (ilk bonusun sonucu) ve parsomeni; iki basamak.
CREATE TABLE #tarif (kaynak int PRIMARY KEY, sonuc int, parsomen int);
INSERT #tarif
SELECT a.k * 1000 + h.o + g.g, a.k * 1000 + h.o + g.g + 1, h.parsomen
FROM #aile a CROSS JOIN (VALUES
  (501, 379161000),                                                                        -- STR + HP
  (551, 379160000), (561, 379162000), (571, 379163000), (581, 379164000),                  -- HP + STR, DEX, INT, MP
  (611, 379161000),                                                                        -- DEX + HP
  (661, 379161000), (691, 379163000),                                                      -- INT + HP, INT
  (711, 379161000)                                                                         -- MP + HP
) h(o, parsomen) CROSS JOIN (VALUES (0),(1)) g(g);
IF (SELECT COUNT(*) FROM #tarif) <> 144 THROW 50000, '144 tarif beklenirdi', 1;
IF EXISTS (SELECT 1 FROM #tarif t WHERE NOT EXISTS (SELECT 1 FROM ITEM i WHERE i.Num = t.kaynak AND i.ItemType = 5 AND i.byGrade IN (1, 2))
                                     OR NOT EXISTS (SELECT 1 FROM ITEM i WHERE i.Num = t.sonuc AND i.ItemType = 5 AND i.byGrade IN (2, 3)))
  THROW 50000, 'tarifteki esya ITEM''da yok ya da derecesi yanlis', 1;
-- Bonuslu takinin istenen listede olmayan Compound / Enchant tarifi olmamali (sessizce acik kalmasin).
IF EXISTS (SELECT 1 FROM NEW_UPGRADE u JOIN ITEM i ON i.Num = u.nOriginNumber
           WHERE u.nReqItem BETWEEN 379159000 AND 379164000 AND i.ItemType = 5 AND i.byGrade IN (1, 2)
             AND NOT EXISTS (SELECT 1 FROM #tarif t WHERE t.kaynak = u.nOriginNumber AND t.sonuc = u.nNewNumber))
  THROW 50000, 'listede olmayan bonuslu taki tarifi var', 1;

-- Orijinal "+ Compound" tarifleri ilk bonusun parsomenine cevrilir.
UPDATE u SET nReqItem = t.parsomen
FROM NEW_UPGRADE u JOIN #tarif t ON t.kaynak = u.nOriginNumber
WHERE u.nReqItem = 379159000;
IF @@ROWCOUNT NOT IN (0, 29) THROW 50000, 'cevrilecek 29 Compound tarifi beklenirdi', 1;

INSERT INTO NEW_UPGRADE (strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade)
SELECT a.strName, t.kaynak, b.strName, t.sonuc, t.parsomen, a.byGrade
FROM #tarif t JOIN ITEM a ON a.Num = t.kaynak JOIN ITEM b ON b.Num = t.sonuc
WHERE NOT EXISTS (SELECT 1 FROM NEW_UPGRADE u WHERE u.nOriginNumber = t.kaynak AND u.nReqItem = t.parsomen)
ORDER BY t.parsomen, t.kaynak;
IF (SELECT COUNT(*) FROM NEW_UPGRADE u JOIN #tarif t ON t.kaynak = u.nOriginNumber AND u.nReqItem BETWEEN 379159000 AND 379164000) <> 144
  THROW 50000, 'her bonuslu takiya tek tarif beklenirdi', 1;
IF (SELECT COUNT(*) FROM NEW_UPGRADE u JOIN #tarif t ON t.kaynak = u.nOriginNumber AND u.nReqItem = t.parsomen AND u.nNewNumber = t.sonuc) <> 144
  THROW 50000, 'tariflerin parsomeni / sonucu listeyle ayni degil', 1;

-- Oran ve ucret: ilk bonusun (+10) satiriyla ayni.
INSERT INTO ITEM_UPGRADE_SETTINGS (ReqItemID1, ReqItemName1, ReqItemID2, ReqItemName2, UpgradeNote, ItemType, ItemRate, ItemGrade, ItemReqCoins, SuccessRate)
SELECT s.ReqItemID1, s.ReqItemName1, s.ReqItemID2, s.ReqItemName2, s.UpgradeNote, s.ItemType, s.ItemRate, g.g, 10000000, 500
FROM ITEM_UPGRADE_SETTINGS s CROSS JOIN (VALUES (1),(2)) g(g)
WHERE s.ReqItemID1 BETWEEN 379160000 AND 379164000 AND s.ReqItemID2 = 0 AND s.ItemType = 5 AND s.ItemGrade = 10
  AND NOT EXISTS (SELECT 1 FROM ITEM_UPGRADE_SETTINGS v WHERE v.ReqItemID1 = s.ReqItemID1 AND v.ReqItemID2 = 0 AND v.ItemType = 5 AND v.ItemGrade = g.g);
IF (SELECT COUNT(*) FROM ITEM_UPGRADE_SETTINGS WHERE ReqItemID1 BETWEEN 379160000 AND 379164000 AND ReqItemID2 = 0 AND ItemType = 5
      AND ItemGrade IN (1, 2) AND ItemReqCoins = 10000000 AND SuccessRate = 500) <> 10
  THROW 50000, '10 ayar satiri beklenirdi', 1;

COMMIT;

SELECT 'INT+INT esya', i.Num, i.IntelB, i.StaB, i.strName FROM ITEM i JOIN #aile a ON i.Num IN (a.k * 1000 + 692, a.k * 1000 + 693) WHERE a.k = 310110;
SELECT 'tarif', u.nReqItem, COUNT(*) FROM NEW_UPGRADE u JOIN #tarif t ON t.kaynak = u.nOriginNumber AND t.parsomen = u.nReqItem GROUP BY u.nReqItem ORDER BY u.nReqItem;
SELECT 'ayar', ReqItemID1, ItemGrade, ItemReqCoins, SuccessRate FROM ITEM_UPGRADE_SETTINGS
WHERE ReqItemID1 BETWEEN 379160000 AND 379164000 AND ItemType = 5 ORDER BY ReqItemID1, ItemGrade;
DROP TABLE #aile; DROP TABLE #tarif; DROP TABLE #int;

/* GERI ALMA:
DELETE FROM ITEM WHERE Num IN (310110692,310150692,320110692,320150692,330110692,330150692,340110692,340150692,
                               310110693,310150693,320110693,320150693,330110693,330150693,340110693,340150693);
DELETE FROM NEW_UPGRADE WHERE nReqItem BETWEEN 379159000 AND 379164000;
SET IDENTITY_INSERT NEW_UPGRADE ON;
INSERT INTO NEW_UPGRADE (nIndex, strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade)
SELECT nIndex, strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade FROM NEW_UPGRADE_TAKI2_YEDEK_20261206;
SET IDENTITY_INSERT NEW_UPGRADE OFF;
DELETE FROM ITEM_UPGRADE_SETTINGS WHERE ReqItemID1 BETWEEN 379160000 AND 379164000 AND ItemType = 5 AND ItemGrade IN (1, 2);
*/
