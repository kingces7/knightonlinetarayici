-- Ors: enchant parsomenleri (kullanici karari 2026-12-06).
--  1) Duz yuksek parsomenler (379017000, 379026000-029000) %50; basarisizlikta esya yanar (sunucu SuccessRate'i 10000 uzerinden okur). Digerleri %100, ucret 0.
--  2) Eksik tarifler: 379017000 (STR yuksek) = Blessed STR (379022000) tarifleri; 379225000 (INT dusuk) = Blessed INT (379032000) tariflerinden dusuk sinif (ItemClass 1) esyalar.
-- Tekrar calistirmak zararsiz. GameServer yeniden baslayinca (ya da tablo yeniden yuklenince) gecerli olur.
-- Geri alma: DELETE FROM NEW_UPGRADE WHERE nReqItem IN (379017000,379225000);
--            UPDATE ITEM_UPGRADE_SETTINGS SET SuccessRate = 10000 WHERE ReqItemID1 IN (379017000,379026000,379027000,379028000,379029000) AND ReqItemID2 = 0;
SET XACT_ABORT ON;
IF OBJECT_ID('ITEM_UPGRADE_SETTINGS_YEDEK_20261206') IS NULL SELECT * INTO ITEM_UPGRADE_SETTINGS_YEDEK_20261206 FROM ITEM_UPGRADE_SETTINGS;
IF OBJECT_ID('NEW_UPGRADE_YEDEK_20261206') IS NULL SELECT * INTO NEW_UPGRADE_YEDEK_20261206 FROM NEW_UPGRADE;
BEGIN TRAN;
UPDATE ITEM_UPGRADE_SETTINGS SET SuccessRate = 5000 WHERE ReqItemID1 IN (379017000,379026000,379027000,379028000,379029000) AND ReqItemID2 = 0;
IF @@ROWCOUNT <> 5 THROW 50000, 'duz yuksek enchant icin 5 ayar satiri bekleniyordu', 1;
IF NOT EXISTS (SELECT 1 FROM NEW_UPGRADE WHERE nReqItem = 379017000)
  INSERT INTO NEW_UPGRADE (strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade)
  SELECT strNote, nOriginNumber, nstrNote, nNewNumber, 379017000, nGrade FROM NEW_UPGRADE WHERE nReqItem = 379022000 ORDER BY nIndex;
IF NOT EXISTS (SELECT 1 FROM NEW_UPGRADE WHERE nReqItem = 379225000)
  INSERT INTO NEW_UPGRADE (strNote, nOriginNumber, nstrNote, nNewNumber, nReqItem, nGrade)
  SELECT u.strNote, u.nOriginNumber, u.nstrNote, u.nNewNumber, 379225000, u.nGrade FROM NEW_UPGRADE u JOIN ITEM i ON i.Num = u.nOriginNumber
  WHERE u.nReqItem = 379032000 AND i.ItemClass = 1 ORDER BY u.nIndex;
COMMIT;
