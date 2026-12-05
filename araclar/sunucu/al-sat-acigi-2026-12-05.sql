-- Al-sat acigi (fast, 2026-12-05; mudur onayi): coinle alinan magazada (GM Market, grup 999000) satis fiyati alistan yuksek 3 esya vardi:
--   510599000 Drop Scroll (alis 200, satis 500), 518011000 / 518012000 Magpie Transformation Scroll (alis 50, satis 500).
-- Sunucu GM Market alisinda GM denetimi yapmiyor (NPCHandler.cpp ItemTrade): al-sat ile sinirsiz coin uretilebiliyordu.
-- Cozum: sabit satis fiyati kaldirilir; satis otomatik olur (alis / 6; premium alis / 4). Alis fiyati degismez.
-- Yedek: ITEM_ALSAT_YEDEK_20261205. Geri alma:
--   UPDATE i SET i.SellNpcType = y.SellNpcType, i.SellNpcPrice = y.SellNpcPrice FROM ITEM i JOIN ITEM_ALSAT_YEDEK_20261205 y ON y.Num = i.Num;
-- Oyuna yansimasi: GM sohbete +reload_item (ya da GameServer yeniden baslatma). Calistirma:
--   sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -i al-sat-acigi-2026-12-05.sql  (tekrar calistirilabilir)
SET NOCOUNT ON; SET XACT_ABORT ON;
IF OBJECT_ID('ITEM_ALSAT_YEDEK_20261205') IS NULL
  SELECT Num, BuyPrice, SellNpcType, SellNpcPrice INTO ITEM_ALSAT_YEDEK_20261205 FROM ITEM WHERE Num IN (510599000, 518011000, 518012000);
UPDATE ITEM SET SellNpcType = 0, SellNpcPrice = 0 WHERE Num IN (510599000, 518011000, 518012000) AND SellNpcType = 1 AND SellNpcPrice > BuyPrice;
SELECT Num, BuyPrice, SellPrice, SellNpcType, SellNpcPrice FROM ITEM WHERE Num IN (510599000, 518011000, 518012000);
