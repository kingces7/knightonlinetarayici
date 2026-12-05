-- Ors: butun Reduce parsomenleri %100 (kullanici karari 2026-12-06). Yalniz duz Reduce 379019000 %50'deydi.
-- Geri alma: UPDATE ITEM_UPGRADE_SETTINGS SET SuccessRate = 5000 WHERE ReqItemID1 = 379019000 AND ReqItemID2 = 0;
-- GameServer yeniden baslayinca gecerli olur. Tekrar calistirmak zararsiz.
UPDATE ITEM_UPGRADE_SETTINGS SET SuccessRate = 10000 WHERE ReqItemID1 = 379019000 AND ReqItemID2 = 0;
SELECT ReqItemID1, SuccessRate FROM ITEM_UPGRADE_SETTINGS WHERE ReqItemID1 IN (379019000,379024000,379213000,379228000);
