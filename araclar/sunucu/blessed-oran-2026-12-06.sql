-- Blessed oranlari (kullanici karari 2026-12-06; plan: docs/raporlar/2026-12-06-bold-blessed-plan.md; hazirlik: docs/raporlar/2026-12-06-bugger-blessed-hazirlik.md).
-- HENUZ UYGULANMADI. Sirasi: (1) bu SQL (sunucu kapaliyken ya da hemen once), (2) blessed-oran.patch'li GameServer'in kurulumu/yeniden baslatma.
-- Yeni sunucu keGrup sutunu olmadan hicbir oran yukleyemez; eski sunucu ise bu SQL'den sonra gruplari bilmedigi icin yanlis (son eslesen) satiri alir: iki adim ayni yeniden baslatmada olmali.
-- Geri alma: ITEM_UPGRADE_SETTINGS_BLESSED_YEDEK_20261206 ve NEW_UPGRADE_BLESSED_YEDEK_20261206 tablolarindan geri yukle (en alttaki "GERI ALMA" bolumu).
-- (Iki parca: sutun eklenmeden onceki ve sonraki toplu islemler ayri olmali; GO ile bolunur.)
SET NOCOUNT ON;

-- 0) Yedek (varsa dokunulmaz)
IF OBJECT_ID('ITEM_UPGRADE_SETTINGS_BLESSED_YEDEK_20261206') IS NULL SELECT * INTO ITEM_UPGRADE_SETTINGS_BLESSED_YEDEK_20261206 FROM ITEM_UPGRADE_SETTINGS;
IF OBJECT_ID('NEW_UPGRADE_BLESSED_YEDEK_20261206') IS NULL SELECT * INTO NEW_UPGRADE_BLESSED_YEDEK_20261206 FROM NEW_UPGRADE;

-- 1) keGrup sutunu: 0 = her esya (blessed disindaki bugunku satirlar), 1 orta/dusuk sinif, 3 yuksek sinif (ItemType 5), 4 unique silah/kalkan (ItemType 4), 2 digerleri (sinif 0/4/7/8, unique taki)
IF COL_LENGTH('ITEM_UPGRADE_SETTINGS', 'keGrup') IS NULL
  EXEC('ALTER TABLE ITEM_UPGRADE_SETTINGS ADD keGrup tinyint NOT NULL CONSTRAINT DF_ITEM_UPGRADE_SETTINGS_keGrup DEFAULT 0');
GO

SET NOCOUNT ON;
SET XACT_ABORT ON;
IF EXISTS (SELECT 1 FROM ITEM_UPGRADE_SETTINGS WHERE ReqItemID1 = 379021000 AND keGrup IN (1, 3, 4)) THROW 50001, 'blessed oranlari zaten uygulanmis', 1;
BEGIN TRAN;

-- 2) Degistirilecek satirlar: Blessed Upgrade (379021000), Blessed Item Upgrade (379152000: artik 379021000'in takma adi) ve Trina + Blessed (700002000 + 379021000).
--    Bugunku Blessed ve Trina+Blessed satirlari "digerleri" grubuna (keGrup 2) kopyalanir; 379152000 satirlari silinir.
SELECT * INTO #eskiBlessed FROM ITEM_UPGRADE_SETTINGS WHERE ReqItemID1 = 379021000 AND ReqItemID2 = 0 AND keGrup = 0;
SELECT * INTO #eskiTrinaBlessed FROM ITEM_UPGRADE_SETTINGS WHERE ReqItemID1 = 700002000 AND ReqItemID2 = 379021000 AND keGrup = 0;
DECLARE @ad1 varchar(100) = (SELECT TOP 1 ReqItemName1 FROM #eskiBlessed), @tn1 varchar(100) = (SELECT TOP 1 ReqItemName1 FROM #eskiTrinaBlessed), @tn2 varchar(100) = (SELECT TOP 1 ReqItemName2 FROM #eskiTrinaBlessed);

DELETE FROM ITEM_UPGRADE_SETTINGS WHERE (ReqItemID1 = 379021000 AND ReqItemID2 = 0 AND keGrup = 0) OR (ReqItemID1 = 700002000 AND ReqItemID2 = 379021000 AND keGrup = 0) OR ReqItemID1 = 379152000;

-- 3) Grup 2 (digerleri): bugunku oranlarin kopyasi
INSERT INTO ITEM_UPGRADE_SETTINGS (ReqItemID1, ReqItemName1, ReqItemID2, ReqItemName2, UpgradeNote, ItemType, ItemRate, ItemGrade, ItemReqCoins, SuccessRate, keGrup)
SELECT ReqItemID1, ReqItemName1, ReqItemID2, ReqItemName2, UpgradeNote, ItemType, ItemRate, ItemGrade, ItemReqCoins, SuccessRate, 2 FROM #eskiBlessed
UNION ALL
SELECT ReqItemID1, ReqItemName1, ReqItemID2, ReqItemName2, UpgradeNote, ItemType, ItemRate, ItemGrade, ItemReqCoins, SuccessRate, 2 FROM #eskiTrinaBlessed;

-- 4) Grup 1, 3, 4: yeni oranlar. SuccessRate 10000 = %100. Ucret: bugunku basamak ucretleri; +7 -> +8 = 750.000 (mudur).
--    (grup, ItemType, derece = kaynak seviye, oran, Trina'li oran, ucret)
--    Grup 3 (yuksek, ItemType 5): kullanici karari 100/100/90/70/45/10/2; Trina+Blessed +5->+6 %65, +6->+7 %50, +7->+8 %5 (kullanici); 1.-4. basamak ONERI: %100 (yeni temel x bugunku Trina/temel carpani 1-2, en cok %100).
--    Grup 1 (orta/dusuk, ItemType 5): Blessed ile +6'ya kadar %100, +6->+7 %80 (kullanici); +7->+8 = orta parsomenin (379205000) +7 orani %6 + 2 puan = %8 (kullanici).
--      Trina + Blessed: KULLANICI KARARI "orta ve dusuk siniflarda Trina etkisiz": bu grup icin Trina'li satir YOK (trinali NULL). Sunucu Trina + Blessed denemesinde eslesme bulamaz ("uymuyor") ve hicbir sey harcanmaz (Trina bosa gitmez).
--    Grup 4 (unique silah/kalkan, ItemType 4): Blessed +1->+8: 100/100/90/60/40/8/1,7 (kullanici). Trina'li: ONERI = yuksek sinif karari carpanlari (g5 65/45, g6 50/10, g7 5/2), en cok %100; kullanici "unique ve high classta gecis yuzdesini arttirsin" dedi.
DECLARE @oran TABLE (grup tinyint, tur tinyint, derece smallint, oran int, trinali int NULL, ucret int);
INSERT INTO @oran VALUES
 (3,5,1,10000,10000, 25000),(3,5,2,10000,10000, 35000),(3,5,3, 9000,10000, 75000),(3,5,4, 7000,10000,240000),(3,5,5, 4500, 6500,240000),(3,5,6, 1000, 5000,750000),(3,5,7,  200,  500,750000),
 (1,5,1,10000,NULL,  25000),(1,5,2,10000,NULL,  35000),(1,5,3,10000,NULL,  75000),(1,5,4,10000,NULL, 240000),(1,5,5,10000,NULL, 240000),(1,5,6, 8000,NULL, 750000),(1,5,7,  800,NULL, 750000),
 (4,4,1,10000,10000, 25000),(4,4,2,10000,10000, 35000),(4,4,3, 9000,10000, 75000),(4,4,4, 6000,10000,240000),(4,4,5, 4000, 5800,240000),(4,4,6,  800, 4000,750000),(4,4,7,  170,  425,750000);

INSERT INTO ITEM_UPGRADE_SETTINGS (ReqItemID1, ReqItemName1, ReqItemID2, ReqItemName2, UpgradeNote, ItemType, ItemRate, ItemGrade, ItemReqCoins, SuccessRate, keGrup)
SELECT 379021000, @ad1, 0, '', CASE WHEN tur = 4 THEN 'Uniq Item Upgrade' ELSE 'Normal Item Upgrade' END, tur, CASE WHEN tur = 4 THEN 33 ELSE 3 END, derece, ucret, oran, grup FROM @oran
UNION ALL
SELECT 700002000, @tn1, 379021000, @tn2, CASE WHEN tur = 4 THEN 'Uniq Item Upgrade' ELSE 'Normal Item Upgrade' END, tur, CASE WHEN tur = 4 THEN 33 ELSE 3 END, derece, ucret, trinali, grup FROM @oran WHERE trinali IS NOT NULL;

-- 5) Eksik tarif (kullanici karari: EKLENSIN, 2026-12-06): yuksek aile (ItemType 5, +0 sinifi 3) +7 -> +8 Blessed tarifi yok; +8 esyasi ayni Kind ve sinif 3 olarak var (30 esya: Black/Red Chitin zirhlari).
--    +6 -> +7 eksigi olan 32 yuksek esyanin +7'si rebirth sinifi (4): kapali kalir, eklenmez. nIndex kimlik (identity) sutunudur.
INSERT INTO NEW_UPGRADE (strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade)
SELECT b.strName, b.Num, n.strName, n.Num, 379021000, 7
FROM ITEM b JOIN ITEM n ON n.Num = b.Num + 1 AND n.ItemType = b.ItemType AND n.Kind = b.Kind JOIN ITEM a ON a.Num = b.Num - (b.Num % 10)
WHERE b.Num % 10 = 7 AND b.ItemType = 5 AND a.ItemClass = 3 AND n.ItemClass = 3
  AND NOT EXISTS (SELECT 1 FROM NEW_UPGRADE u WHERE u.nOriginNumber = b.Num AND u.nReqItem = 379021000);

COMMIT TRAN;

-- Kontrol (sonuc)
SELECT ReqItemID1, ReqItemID2, keGrup, ItemType, ItemGrade, ItemReqCoins, SuccessRate FROM ITEM_UPGRADE_SETTINGS WHERE ReqItemID1 IN (379021000, 700002000, 379152000) AND (ReqItemID1 <> 700002000 OR ReqItemID2 = 379021000) ORDER BY ReqItemID1, keGrup, ItemType, ItemGrade;

/* GERI ALMA (elle):
BEGIN TRAN;
DELETE FROM ITEM_UPGRADE_SETTINGS;  -- dikkat: tum satirlar yedekten geri gelir
-- (keGrup sutunu kalir; eski sunucu sutunlari tek tek sectigi icin zarar vermez)
INSERT INTO ITEM_UPGRADE_SETTINGS (ReqItemID1, ReqItemName1, ReqItemID2, ReqItemName2, UpgradeNote, ItemType, ItemRate, ItemGrade, ItemReqCoins, SuccessRate) SELECT ReqItemID1, ReqItemName1, ReqItemID2, ReqItemName2, UpgradeNote, ItemType, ItemRate, ItemGrade, ItemReqCoins, SuccessRate FROM ITEM_UPGRADE_SETTINGS_BLESSED_YEDEK_20261206;
COMMIT TRAN;
(NEW_UPGRADE icin: eklenen tarifler nIndex > yedekteki en buyuk nIndex olanlardir; DELETE FROM NEW_UPGRADE WHERE nIndex > (SELECT MAX(nIndex) FROM NEW_UPGRADE_BLESSED_YEDEK_20261206);)
*/
