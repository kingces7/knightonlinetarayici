-- Delos zindanlarındaki (bölge 32, 33, 93) yeniden doğma taşları kimseye açık değildi: veride Belong = 3,
-- sunucu ise yalnız Belong = 0 ya da oyuncunun ulusunu (1/2) kabul ediyor (UserObjectSystem.cpp, BindObjectEvent).
-- Kullanıcı kararı: bütün haritalardaki taşlar etkin (2026-12-05). Belong 3 -> 0 (iki ulus da kaydedebilir).
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\dogus-tasi-zindan-2026-12-05.sql
-- Sonrasında GameServer yeniden başlatılmalı.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF NOT EXISTS (SELECT 1 FROM K_OBJECTPOS1098 WHERE ZoneID IN (32, 33, 93) AND Type = 0 AND Belong = 3)
  PRINT 'Duzeltilecek tas yok; degisiklik yok.';
ELSE
BEGIN
  IF OBJECT_ID('K_OBJECTPOS1098_YEDEK_20261205') IS NULL SELECT * INTO K_OBJECTPOS1098_YEDEK_20261205 FROM K_OBJECTPOS1098;
  UPDATE K_OBJECTPOS1098 SET Belong = 0 WHERE ZoneID IN (32, 33, 93) AND Type = 0 AND Belong = 3;
  PRINT CONCAT('Tamam: ', @@ROWCOUNT, ' zindan tasi iki ulusa acildi.');
END

-- GERİ ALMA (elle):
-- UPDATE K_OBJECTPOS1098 SET Belong = 3 WHERE ZoneID IN (32, 33, 93) AND Type = 0 AND sIndex IN (301, 302);
