-- Luferson (bölge 1, 5, 6) yeniden doğma taşı 102: veritabanı noktası haritadaki taş modelinden 8,5 m ötede; sunucu menzili 10 m olduğundan
-- taşın uzak tarafındaki oyuncu kaydedemiyordu. Nokta model konumuna taşınır (ölünce de taşın üstünde doğulur, diğer taşlar gibi).
-- İstemci bu taşta menzili zaten modele göre ölçer (client/src/oyun/dogusTasi.ts).
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\dogus-tasi-102-2026-12-05.sql
-- Sonrasında GameServer yeniden başlatılmalı.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF NOT EXISTS (SELECT 1 FROM K_OBJECTPOS1098 WHERE ZoneID IN (1, 5, 6) AND Type = 0 AND sIndex = 102 AND ABS(PosX - 422.504) < 0.01)
  PRINT 'Tas 102 zaten tasinmis (ya da satir yok); degisiklik yok.';
ELSE
BEGIN
  IF OBJECT_ID('K_OBJECTPOS1098_YEDEK_20261205_TAS102') IS NULL SELECT * INTO K_OBJECTPOS1098_YEDEK_20261205_TAS102 FROM K_OBJECTPOS1098;
  UPDATE K_OBJECTPOS1098 SET PosX = 414.381, PosY = 46.728, PosZ = 686.789 WHERE ZoneID IN (1, 5, 6) AND Type = 0 AND sIndex = 102 AND ABS(PosX - 422.504) < 0.01;
  PRINT CONCAT('Tamam: ', @@ROWCOUNT, ' satir model konumuna tasindi.');
END

-- GERİ ALMA (elle):
-- UPDATE K_OBJECTPOS1098 SET PosX = 422.504, PosY = 46.436, PosZ = 684.237 WHERE ZoneID IN (1, 5, 6) AND Type = 0 AND sIndex = 102;
