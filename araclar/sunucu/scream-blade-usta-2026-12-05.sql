-- Kullanici karari (2026-12-05): usta Scream ve Blade/Echo skill'leri "tablodaki gibi" calissin.
-- 1) Scream (106802/206802): vurus + yavaslatma (Type2 = 4), oyuncuya tutma sansi %25 (icelightrate 2500, eskisi 3500). Etki satiri (MAGIC_TYPE4) aynen.
-- 2) Blade of hate (x725/x735), Blade of Hell (x760), berserk Echo (x775): sunucuda alan buyusu (Type1 = 3) yerine tablo/novice gibi silah vurusu (Type1 = 1).
--    Moral 10 degismez, yani novice gibi ALAN silah vurusu. MAGIC_TYPE1 satirlari zaten var (Hit 150/200/250/300, novice ile ayni); eklenen satir yok.
-- Skill Editor'un *_EDITOR_YEDEK tablolarina dokunulmaz.
-- Uygulama sonrasi: GM sohbete +reloadmagics, ardindan araclar\sunucu\oyuncu-disa-aktar.ps1 ve sayfa yenileme.
-- Geri alma:
--   UPDATE m SET m.Type1 = y.Type1, m.Type2 = y.Type2, m.icelightrate = y.icelightrate FROM MAGIC m JOIN MAGIC_YEDEK_SCREAMBLADE_20261205 y ON y.MagicNum = m.MagicNum;
IF OBJECT_ID('MAGIC_YEDEK_SCREAMBLADE_20261205') IS NULL SELECT * INTO MAGIC_YEDEK_SCREAMBLADE_20261205 FROM MAGIC WHERE MagicNum IN (106802, 206802, 106725, 106735, 106760, 106775, 206725, 206735, 206760, 206775);
GO
UPDATE MAGIC SET Type2 = 4, icelightrate = 2500 WHERE MagicNum IN (106802, 206802) AND Type1 = 1;
UPDATE MAGIC SET Type1 = 1 WHERE MagicNum IN (106725, 106735, 106760, 106775, 206725, 206735, 206760, 206775) AND Type1 = 3 AND Type2 = 0
  AND MagicNum IN (SELECT iNum FROM MAGIC_TYPE1);
GO
SELECT MagicNum, Type1, Type2, Moral, icelightrate FROM MAGIC WHERE MagicNum IN (106802, 206802, 106725, 106735, 106760, 106775, 206725, 206735, 206760, 206775) ORDER BY MagicNum;
