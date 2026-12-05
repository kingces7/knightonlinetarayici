-- Usta "Leg cutting" (Karus 106520, El Morad 206520) rakibi yavaşlatmıyordu: MAGIC.Type2 = 0; novice kopyasında (105520/205520) ve client skill tablosunda 4.
-- Etki satırı (MAGIC_TYPE4: BuffType 40, hız 50, 10 sn) ve tutma şansı (icelightrate 1500) novice ile zaten aynı; yalnız tür alanı eksik.
-- Skill Editor'ün *_EDITOR_YEDEK tablolarına dokunulmaz.
-- Uygulama sonrası: GM sohbete +reloadmagics, ardından araclar\sunucu\oyuncu-disa-aktar.ps1 (client'ın yavaşlatma listesi) ve sayfa yenileme.
-- Geri alma: UPDATE MAGIC SET Type2 = 0 WHERE MagicNum IN (106520, 206520);
IF OBJECT_ID('MAGIC_YEDEK_LEGCUTTING_20261205') IS NULL SELECT * INTO MAGIC_YEDEK_LEGCUTTING_20261205 FROM MAGIC WHERE MagicNum IN (106520, 206520);
GO
UPDATE MAGIC SET Type2 = 4 WHERE MagicNum IN (106520, 206520) AND Type1 = 1 AND Type2 = 0;
