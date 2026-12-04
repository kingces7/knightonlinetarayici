-- Ad kuralları (bold bulgusu 8, 2026-11-22; bugger 2026-12-05). Yalnız YENİ karakter/klan ve ad değiştirme; mevcut adlara ve girişe dokunmaz.
--   Karakter adı: 4-20, A-Z a-z 0-9 _. Klan adı: 1-20 (aynı karakterler). Yasaklı sözcük yok. "GM" ile başlayan ad yalnız GM hesabına/karakterine.
--   Tetikleyicilerin GM yetkisi verdiği adlar ("admin": TR_USERDATA_YONETICI; GM_TANRI_ADLARI: TR_USERDATA_TANRI_GM) da yalnız GM hesabına açık.
--   Önce gm-tanri-karakterleri.sql çalıştırılmış olmalı (GM_TANRI_ADLARI tablosu).
--   Liste client'takiyle aynı (kopru/protokol/olustur.ts YASAKLI_SOZCUKLER; birim testi karşılaştırır).
--   Derleme ve yeniden başlatma GEREKMEZ: yordamlar hemen geçerli. Eski tanımlar KE_YEDEK_AD_YORDAM tablosunda; geri almak için ad-kurallari-geri.sql.
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\ad-kurallari.sql
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
CREATE OR ALTER FUNCTION dbo.KE_AD_YASAK(@ad varchar(50), @gmSerbest bit, @enAz int) RETURNS bit AS
BEGIN
  IF DATALENGTH(@ad) < @enAz OR DATALENGTH(@ad) > 20 OR PATINDEX('%[^A-Za-z0-9_]%', @ad COLLATE Latin1_General_BIN) > 0 RETURN 1;
  DECLARE @n varchar(50) = LOWER(REPLACE(@ad, '_', '') COLLATE Latin1_General_CI_AS); -- Latin1: Turkce harmanlamada I -> ı olmasin
  IF @gmSerbest = 0 AND LEFT(@n, 2) = 'gm' RETURN 1;
  IF @gmSerbest = 0 AND (@ad COLLATE Latin1_General_CI_AS = 'admin' -- adi GM yapan adlar
    OR EXISTS (SELECT 1 FROM dbo.GM_TANRI_ADLARI g WHERE g.strAd COLLATE Latin1_General_CI_AS = @ad COLLATE Latin1_General_CI_AS)) RETURN 1;
  SET @n = TRANSLATE(@n, '013457', 'oieast');
  IF EXISTS (SELECT 1 FROM (VALUES
    ('fuck'),('shit'),('bitch'),('cunt'),('nigger'),('nigga'),('faggot'),('whore'),('slut'),('penis'),('vagina'),('pussy'),('porn'),
    ('orospu'),('orosbu'),('siktir'),('sikis'),('sikerim'),('sikeyim'),('yarrak'),('yarak'),('amcik'),('aminako'),('amk'),('pezevenk'),('kahpe'),('gotveren'),('ibne'),('gavat'),('kaltak')
  ) y(k) WHERE CHARINDEX(y.k, @n COLLATE Latin1_General_CI_AS) > 0) RETURN 1;
  RETURN 0;
END
GO
-- Hesap GM sayilir: karakterlerinden biri GM (Authority 0) ise ya da hesap adi GM yapan adlardan biriyse (o karakter silinse de /swap admin calissin).
CREATE OR ALTER FUNCTION dbo.KE_GM_HESAP(@hesap varchar(21)) RETURNS bit AS
BEGIN
  RETURN CASE WHEN EXISTS (SELECT 1 FROM ACCOUNT_CHAR a
    CROSS APPLY (VALUES (a.strCharID1), (a.strCharID2), (a.strCharID3), (a.strCharID4)) v(c)
    JOIN USERDATA u ON u.strUserID = v.c WHERE a.strAccountID = @hesap AND u.Authority = 0)
    OR @hesap COLLATE Latin1_General_CI_AS = 'admin' OR EXISTS (SELECT 1 FROM dbo.GM_TANRI_ADLARI g WHERE g.strAd COLLATE Latin1_General_CI_AS = @hesap COLLATE Latin1_General_CI_AS)
    THEN 1 ELSE 0 END;
END
GO
-- Yordamlarin kendi ad denetiminden hemen once tek satir eklenir (donus kodlari yordamin "bu ad kullanilamaz" kodu).
BEGIN TRAN;
IF OBJECT_ID('KE_YEDEK_AD_YORDAM') IS NULL CREATE TABLE KE_YEDEK_AD_YORDAM (yordam sysname NOT NULL PRIMARY KEY, tanim nvarchar(max) NOT NULL);
DECLARE @ekler TABLE (yordam sysname, capa nvarchar(200), ek nvarchar(500));
INSERT INTO @ekler VALUES
  (N'CREATE_NEW_CHAR', N'IF (dbo.IsValidCharacters(@strCharID) = 1)', N'IF dbo.KE_AD_YASAK(@strCharID, dbo.KE_GM_HESAP(@strAccountID), 4) = 1 RETURN 5'),
  (N'CHANGE_NEW_ID', N'IF (dbo.IsValidCharacters(@NewCharID) = 1)', N'IF dbo.KE_AD_YASAK(@NewCharID, dbo.KE_GM_HESAP(@AccountID), 4) = 1 RETURN 1'),
  (N'CHARACTER_SELECT_NAME_CHANGE', N'IF (dbo.IsValidCharacters(@NewCharID) = 1)', N'IF dbo.KE_AD_YASAK(RTRIM(@NewCharID), dbo.KE_GM_HESAP(RTRIM(@AccountID)), 4) = 1 RETURN 0'),
  (N'CHANGE_NEW_CLANID', N'IF dbo.IsValidCharacters(@strNewClanID) = 1 RETURN 1', N'DECLARE @keGm bit = CASE WHEN EXISTS (SELECT 1 FROM USERDATA WHERE strUserID = @strUserID AND Authority = 0) THEN 1 ELSE 0 END; IF dbo.KE_AD_YASAK(RTRIM(@strNewClanID), @keGm, 1) = 1 RETURN 1'),
  (N'CREATE_KNIGHTS', N'IF (@sClanID = @KarusClanID OR @sClanID = @HumanClanID) RETURN 6', N'DECLARE @keGm bit = CASE WHEN EXISTS (SELECT 1 FROM USERDATA WHERE strUserID = @strChief AND Authority = 0) THEN 1 ELSE 0 END; IF dbo.KE_AD_YASAK(RTRIM(@strKnightsName), @keGm, 1) = 1 RETURN 3');

DECLARE @yordam sysname, @capa nvarchar(200), @ek nvarchar(500), @tanim nvarchar(max), @ileti nvarchar(300);
DECLARE c CURSOR LOCAL FAST_FORWARD FOR SELECT yordam, capa, ek FROM @ekler;
OPEN c; FETCH NEXT FROM c INTO @yordam, @capa, @ek;
WHILE @@FETCH_STATUS = 0
BEGIN
  SET @tanim = OBJECT_DEFINITION(OBJECT_ID(@yordam));
  IF @tanim IS NULL BEGIN SET @ileti = N'Yordam yok: ' + @yordam; THROW 50001, @ileti, 1; END
  IF CHARINDEX(N'KE_AD_YASAK', @tanim) = 0
  BEGIN
    IF CHARINDEX(@capa, @tanim) = 0 OR CHARINDEX(N'CREATE PROCEDURE', @tanim) = 0 BEGIN SET @ileti = N'Beklenen satir yok: ' + @yordam; THROW 50002, @ileti, 1; END
    IF NOT EXISTS (SELECT 1 FROM KE_YEDEK_AD_YORDAM WHERE yordam = @yordam) INSERT INTO KE_YEDEK_AD_YORDAM VALUES (@yordam, @tanim);
    SET @tanim = STUFF(@tanim, CHARINDEX(@capa, @tanim), 0, @ek + NCHAR(13) + NCHAR(10));
    SET @tanim = STUFF(@tanim, CHARINDEX(N'CREATE PROCEDURE', @tanim), 6, N'ALTER');
    EXEC sys.sp_executesql @tanim;
    PRINT N'Guncellendi: ' + @yordam;
  END
  FETCH NEXT FROM c INTO @yordam, @capa, @ek;
END
CLOSE c; DEALLOCATE c;
COMMIT;
