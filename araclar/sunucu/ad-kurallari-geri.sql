-- ad-kurallari.sql'i geri alır: yordamları KE_YEDEK_AD_YORDAM'daki eski tanımlarına döndürür ve yardımcı fonksiyonları siler.
-- Çalıştırma:  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\ad-kurallari-geri.sql
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
BEGIN TRAN;
DECLARE @tanim nvarchar(max);
DECLARE c CURSOR LOCAL FAST_FORWARD FOR SELECT tanim FROM KE_YEDEK_AD_YORDAM;
OPEN c; FETCH NEXT FROM c INTO @tanim;
WHILE @@FETCH_STATUS = 0
BEGIN
  SET @tanim = STUFF(@tanim, CHARINDEX(N'CREATE PROCEDURE', @tanim), 6, N'ALTER');
  EXEC sys.sp_executesql @tanim;
  FETCH NEXT FROM c INTO @tanim;
END
CLOSE c; DEALLOCATE c;
DROP FUNCTION IF EXISTS dbo.KE_AD_YASAK;
DROP FUNCTION IF EXISTS dbo.KE_GM_HESAP;
DROP TABLE KE_YEDEK_AD_YORDAM;
COMMIT;
