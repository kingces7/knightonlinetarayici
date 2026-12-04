-- Canavar başına birden çok zar düşüşü (kullanıcı, 2026-12-04): ZAR_DUSUSU anahtarı sSid -> (sSid, sSira).
-- Mevcut satırlar sSira = 1 olur; öbür sütunlar aynen. Yeni sunucu (zar-coklu.patch, bugger) sSira sütununu okur: BU BETİK ONDAN ÖNCE çalışmalı.
-- Eski sunucu bozulmaz (bir canavarda birden çok satır varsa yalnız sonuncusunu kullanır). Tekrar çalıştırmak zararsız.
-- Yeni kurulum sırası: zar-dususu.sql, sonra bu betik.
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\zar-coklu-2026-12-04.sql
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF COL_LENGTH('ZAR_DUSUSU', 'sSira') IS NOT NULL
BEGIN
  PRINT 'ZAR_DUSUSU zaten sSira sutununa sahip; degisiklik yok.';
END
ELSE
BEGIN
  IF OBJECT_ID('ZAR_DUSUSU_COKLU_YEDEK_20261204') IS NULL SELECT * INTO ZAR_DUSUSU_COKLU_YEDEK_20261204 FROM ZAR_DUSUSU;
  DECLARE @pk sysname = (SELECT name FROM sys.key_constraints WHERE parent_object_id = OBJECT_ID('ZAR_DUSUSU') AND type = 'PK');
  IF @pk IS NULL THROW 50000, 'ZAR_DUSUSU birincil anahtari bulunamadi', 1;
  BEGIN TRAN;
  ALTER TABLE ZAR_DUSUSU ADD sSira tinyint NOT NULL CONSTRAINT DF_ZAR_DUSUSU_sira DEFAULT 1 CONSTRAINT CK_ZAR_DUSUSU_sira CHECK (sSira >= 1);
  DECLARE @s nvarchar(300) = N'ALTER TABLE ZAR_DUSUSU DROP CONSTRAINT ' + QUOTENAME(@pk);
  EXEC (@s);
  EXEC (N'ALTER TABLE ZAR_DUSUSU ADD CONSTRAINT PK_ZAR_DUSUSU PRIMARY KEY (sSid, sSira)');
  COMMIT;
  PRINT 'Tamam: sSira eklendi, anahtar (sSid, sSira).';
END
