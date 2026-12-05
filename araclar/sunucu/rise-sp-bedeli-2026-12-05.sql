-- Karus terfi savaşçının Rise'ı (105710) SP yerine 100 can yiyordu: MAGIC.Msp = 0. Diğer üç Rise'da (106710, 205710, 206710) Msp = 50.
-- Sunucu HP bedelini yalnız Msp = 0 iken alır (MagicInstance.cpp), HP sütununa dokunmaya gerek yok.
-- Uygulama sonrası: GM sohbete +reloadmagics (ya da sunucuyu yeniden başlat), ardından araclar\sunucu\oyuncu-disa-aktar.ps1 (ipucundaki SP bedeli) ve sayfa yenileme.
-- Geri alma: UPDATE MAGIC SET Msp = 0 WHERE MagicNum = 105710;
IF OBJECT_ID('MAGIC_YEDEK_RISE_20261205') IS NULL SELECT * INTO MAGIC_YEDEK_RISE_20261205 FROM MAGIC WHERE MagicNum = 105710;
GO
UPDATE MAGIC SET Msp = 50 WHERE MagicNum = 105710 AND Msp = 0;
