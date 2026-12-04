-- Desperation Abyss (bölge 32) çıkış kapısı nesnesi (kullanıcı kararı, 2026-12-04). Eşi: node araclar/harita/abyss-cikis-kapisi.ts --uygula (.smd'deki ışınlanma kaydı).
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\abyss-cikis-kapisi-2026-12-04.sql
-- Sonrasında GameServer yeniden başlatılmalı.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF EXISTS (SELECT 1 FROM K_OBJECTPOS1098 WHERE ZoneID = 32 AND sIndex = 4321)
  PRINT 'Kapi nesnesi zaten var; degisiklik yok.';
ELSE
BEGIN
  IF OBJECT_ID('K_OBJECTPOS1098_YEDEK_20261204') IS NULL SELECT * INTO K_OBJECTPOS1098_YEDEK_20261204 FROM K_OBJECTPOS1098;
  INSERT INTO K_OBJECTPOS1098 (ZoneID, Belong, sIndex, Type, ControlNpcID, Status, PosX, PosY, PosZ, byLife)
  VALUES (32, 0, 4321, 5, 321, 1, 49.5, 11.1, 50, 1);
  PRINT 'Tamam: bolge 32 kapi nesnesi 4321 (kapi grubu 321) eklendi.';
END

-- GERİ ALMA (elle; .smd için oyun-dosyalari/yedek/harita altındaki yedekler):
-- DELETE FROM K_OBJECTPOS1098 WHERE ZoneID = 32 AND sIndex = 4321;
