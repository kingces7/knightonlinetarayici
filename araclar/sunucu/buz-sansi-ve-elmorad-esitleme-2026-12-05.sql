-- bugger, kullanici karari (2026-12-05): skill envanterinin A sinifi.
-- 1) Yavaslatma sansi bos 9 buz buyusu (iki ulus): tekli (Moral 7) 1000 = %10, alan (Moral 10) 700 = %7. Yalniz bos/0 olan yazilir.
-- 2) El Morad = Karus: Return to life 206740 (tur, menzil, bekleme), Ice burst 210633 (bekleme),
--    Ice comet 210651 (basari, yavaslatma sansi), Inevitable murderous 206821 (hazirlik). Degerler Karus satirindan okunur.
-- Pain killer ve Outrage: kullanici "kalsin" dedi, dokunulmaz. Skill Editor'un *_EDITOR_YEDEK tablolarina ve gecmisine dokunulmaz.
-- Uygulama sonrasi: GM sohbete +reloadmagics, ardindan araclar\sunucu\oyuncu-disa-aktar.ps1 ve sayfa yenileme.
-- Geri alma:
--   UPDATE m SET m.Type1 = y.Type1, m.Type2 = y.Type2, m.[Range] = y.[Range], m.CastTime = y.CastTime, m.ReCastTime = y.ReCastTime,
--     m.SuccessRate = y.SuccessRate, m.icelightrate = y.icelightrate FROM MAGIC m JOIN MAGIC_YEDEK_BUZ_ELMORAD_20261205 y ON y.MagicNum = m.MagicNum;
SET XACT_ABORT ON;
IF OBJECT_ID('MAGIC_YEDEK_BUZ_ELMORAD_20261205') IS NULL
  SELECT * INTO MAGIC_YEDEK_BUZ_ELMORAD_20261205 FROM MAGIC WHERE MagicNum IN (
    103007, 110007, 110603, 110609, 110635, 110657, 110645, 110660, 110671,
    203007, 210007, 210603, 210609, 210635, 210657, 210645, 210660, 210671,
    206740, 210633, 210651, 206821);
GO
SET XACT_ABORT ON;
BEGIN TRAN;
UPDATE MAGIC SET icelightrate = 1000 WHERE Moral = 7 AND ISNULL(icelightrate, 0) = 0
  AND MagicNum IN (103007, 110007, 110603, 110609, 110635, 110657, 203007, 210007, 210603, 210609, 210635, 210657);
UPDATE MAGIC SET icelightrate = 700 WHERE Moral = 10 AND ISNULL(icelightrate, 0) = 0
  AND MagicNum IN (110645, 110660, 110671, 210645, 210660, 210671);
UPDATE e SET e.Type1 = k.Type1, e.Type2 = k.Type2, e.[Range] = k.[Range], e.ReCastTime = k.ReCastTime FROM MAGIC e JOIN MAGIC k ON k.MagicNum = 106740 WHERE e.MagicNum = 206740;
UPDATE e SET e.ReCastTime = k.ReCastTime FROM MAGIC e JOIN MAGIC k ON k.MagicNum = 110633 WHERE e.MagicNum = 210633;
UPDATE e SET e.SuccessRate = k.SuccessRate, e.icelightrate = k.icelightrate FROM MAGIC e JOIN MAGIC k ON k.MagicNum = 110651 WHERE e.MagicNum = 210651;
UPDATE e SET e.CastTime = k.CastTime FROM MAGIC e JOIN MAGIC k ON k.MagicNum = 106821 WHERE e.MagicNum = 206821;
COMMIT;
GO
SELECT MagicNum, Moral, Type1, Type2, [Range], CastTime, ReCastTime, SuccessRate, icelightrate FROM MAGIC
WHERE MagicNum IN (SELECT MagicNum FROM MAGIC_YEDEK_BUZ_ELMORAD_20261205) ORDER BY MagicNum;
