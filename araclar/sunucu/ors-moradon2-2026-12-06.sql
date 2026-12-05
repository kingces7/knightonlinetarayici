-- Moradon II-V (bölge 22-25) sunucuda 1098moradon_0826.smd'yi (yeni Moradon) kullanır, ama örs satırı eski Moradon noktasında (338; 389) kalmış.
-- Satır, haritada görünen örsün yerine (816; 607; o .smd ve .opd'deki nokta) taşınır. Bölge 21'e dokunulmaz.
-- ÖNCE bold'un yükseltme güvenlik yaması sunucuya kurulmalı (müdür kararı 2026-12-06); ors-baskent-2026-12-06.sql ile birlikte uygulanır.
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\ors-moradon2-2026-12-06.sql
-- Sonrasında GameServer yeniden başlatılmalı.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF NOT EXISTS (SELECT 1 FROM K_OBJECTPOS1098 WHERE ZoneID BETWEEN 22 AND 25 AND Type = 8 AND sIndex = 5001 AND ABS(PosX - 338) < 0.5)
  PRINT 'Moradon II-V orsu zaten tasinmis (ya da satir yok); degisiklik yok.';
ELSE
BEGIN
  BEGIN TRAN;
  IF OBJECT_ID('K_OBJECTPOS1098_YEDEK_ORS22_20261206') IS NULL SELECT * INTO K_OBJECTPOS1098_YEDEK_ORS22_20261206 FROM K_OBJECTPOS1098;
  UPDATE K_OBJECTPOS1098 SET PosX = 816.14, PosY = 13.648, PosZ = 607.17 WHERE ZoneID BETWEEN 22 AND 25 AND Type = 8 AND sIndex = 5001 AND ABS(PosX - 338) < 0.5;
  IF @@ROWCOUNT <> 4 THROW 50001, 'tasinacak ors satiri tam 4 degil', 1;
  COMMIT;
  PRINT 'Tamam: 4 ors satiri tasindi (bolge 22-25).';
END
SELECT ZoneID, sIndex, PosX, PosY, PosZ FROM K_OBJECTPOS1098 WHERE Type = 8 AND ZoneID BETWEEN 21 AND 25 ORDER BY ZoneID;

-- GERİ ALMA (elle):
-- UPDATE K_OBJECTPOS1098 SET PosX = 338, PosY = 13.648, PosZ = 389 WHERE ZoneID BETWEEN 22 AND 25 AND Type = 8 AND sIndex = 5001;
