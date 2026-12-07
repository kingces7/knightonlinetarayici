-- Zar mekaniği kapatıldı (kullanıcı kararı, 2026-12-08). ZAR_DUSUSU yedeklenip boşaltılır; sunucu boş tabloyla çalışır (zar kutusu hiç düşmez).
-- Satırlar silinir, oran 0 yapılmaz: oran 0 olsaydı kutu yine "zar kutusu" sayılırdı (otomatik toplama almaz).
-- Oyuna yansıması: GM "+reloaddrops" ya da sunucuyu yeniden başlatma. Tekrar çalıştırmak zararsız.
-- GERİ ALMA:  INSERT INTO ZAR_DUSUSU SELECT * FROM ZAR_DUSUSU_KAPAT_YEDEK_20261208;   sonra +reloaddrops
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\zar-kapat-2026-12-08.sql
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF NOT EXISTS (SELECT 1 FROM ZAR_DUSUSU)
BEGIN
  PRINT 'ZAR_DUSUSU zaten bos; degisiklik yok.';
  RETURN;
END
IF OBJECT_ID('ZAR_DUSUSU_KAPAT_YEDEK_20261208') IS NOT NULL
  THROW 50000, 'Yedek tablo zaten var ama ZAR_DUSUSU bos degil: elle bakin', 1;
BEGIN TRAN;
SELECT * INTO ZAR_DUSUSU_KAPAT_YEDEK_20261208 FROM ZAR_DUSUSU;
DELETE FROM ZAR_DUSUSU;
COMMIT;
SELECT COUNT(*) AS yedeklenen FROM ZAR_DUSUSU_KAPAT_YEDEK_20261208;
