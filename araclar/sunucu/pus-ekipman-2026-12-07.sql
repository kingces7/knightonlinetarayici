-- Power Up Store'a "Ekipman" kategorisi (kullanici karari 2026-12-07; bugger). 37 urun, FIYATSIZ (0; fiyat girilene kadar satilmaz), sure 30 gun.
-- DIKKAT: yalniz yamalar/pus-magaza.patch + pus-cash.patch ile derlenen sunucuyla birlikte calistirilir. Eski sunucu 0 fiyatli urunu BEDAVA satar.
-- Yenicari yok. Geri alma: DELETE FROM PUS_ITEMS WHERE Category = 6; DELETE FROM PUS_CATEGORY WHERE ID = 6;
SET NOCOUNT ON; SET XACT_ABORT ON;
IF EXISTS (SELECT 1 FROM PUS_CATEGORY WHERE ID = 6) BEGIN SELECT 'Ekipman kategorisi zaten var, degistirilmedi' AS bilgi; RETURN; END
IF OBJECT_ID('PUS_ITEMS_YEDEK_2026_12_07') IS NULL SELECT * INTO PUS_ITEMS_YEDEK_2026_12_07 FROM PUS_ITEMS;
IF OBJECT_ID('PUS_CATEGORY_YEDEK_2026_12_07') IS NULL SELECT * INTO PUS_CATEGORY_YEDEK_2026_12_07 FROM PUS_CATEGORY;

DECLARE @u TABLE (sira int IDENTITY(1,1), no int NOT NULL);
INSERT @u (no) VALUES
  -- Valkyrie, Gryphon, Bahamut: kask ve omuzluk (HP, AC, EXP, NOAH)
  (508013318),(508013319),(508013320),(508013321),(508011441),(508011442),(508011443),(508011444),
  (508473453),(508473454),(508473455),(508473456),(508471453),(508471454),(508471455),(508471456),
  (508053466),(508053467),(508053468),(508053469),(508051466),(508051467),(508051468),(508051469),
  -- Pathos' Glove: 4 saldiri + 4 savunma
  (502573462),(503573463),(504573464),(505573465),(511573471),(512573472),(513573473),(514573474),
  -- Dovmeler (Peddler Hemes'in verdigi surumler): Solar, Lunar, Stella, Nimbus, War
  (810431970),(810432971),(810433972),(810434973),(814664796);

BEGIN TRANSACTION;
INSERT PUS_CATEGORY (ID, Categoryname, Description, CategoryID, status) VALUES (6, 'Ekipman', 'Ekipman', 6, 1);
INSERT PUS_ITEMS (ID, ItemID, strItemName, strItemTitle, Price, SendType, BuyCount, strItemDesc, Category, PriceType)
  SELECT 100 + u.sira, i.Num, i.strName, i.strName, 0, 1, 1, '30 gunluk', 6, 0 FROM @u u JOIN ITEM i ON i.Num = u.no;
IF (SELECT COUNT(*) FROM PUS_ITEMS WHERE Category = 6) <> 37 BEGIN ROLLBACK; THROW 50000, '37 urun eklenemedi (ITEM tablosunda eksik numara)', 1; END
COMMIT;
SELECT COUNT(*) AS ekipman_urunu FROM PUS_ITEMS WHERE Category = 6;
