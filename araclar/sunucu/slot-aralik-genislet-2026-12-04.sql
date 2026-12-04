-- Kullanıcı isteği (2026-12-04): slot içindeki canavarlar birbirinden 1,3 kat uzak olsun. Onaydan sonra çalıştırılır; sonra GameServer yeniden başlatılmalı.
-- Kapsam: slot içi daraltmanın uyguladığı, hâlâ özgünden küçük olan çok canavarlı gezinen slotlar. iRange (doğma yarıçapı, m) = yuvarla(iRange x 1,3), en az 1.
-- Editörden eklenen/değiştirilen ve özgün (daraltılmamış) slotlara dokunulmaz.
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\slot-aralik-genislet-2026-12-04.sql
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF OBJECT_ID('K_NPCPOS1098_ARALIK_YEDEK_20261204') IS NOT NULL THROW 50000, 'K_NPCPOS1098_ARALIK_YEDEK_20261204 zaten var; durduruldu', 1;
BEGIN TRAN;
SELECT p.ID, p.iRange INTO K_NPCPOS1098_ARALIK_YEDEK_20261204
  FROM K_NPCPOS1098 p JOIN K_NPCPOS1098_YEDEK y ON y.ID = p.ID
 WHERE p.ActType < 100 AND p.NumNPC > 1 AND p.iRange > 0 AND p.iRange < y.iRange;
IF @@ROWCOUNT <> 1154 THROW 50001, 'Slot sayısı beklenenden farklı (1154)', 1;

UPDATE p SET iRange = CASE WHEN ROUND(y.iRange * 1.3, 0) < 1 THEN 1 ELSE CAST(ROUND(y.iRange * 1.3, 0) AS tinyint) END
  FROM K_NPCPOS1098 p JOIN K_NPCPOS1098_ARALIK_YEDEK_20261204 y ON y.ID = p.ID;
IF @@ROWCOUNT <> 1154 THROW 50002, 'Güncellenen slot sayısı beklenenden farklı', 1;

COMMIT;
PRINT 'Tamam: 1154 slotun doğma yarıçapı 1,3 katına çıktı; yedek K_NPCPOS1098_ARALIK_YEDEK_20261204.';

-- GERİ ALMA (elle çalıştır, sonra GameServer yeniden başlat):
-- UPDATE p SET iRange = y.iRange FROM K_NPCPOS1098 p JOIN K_NPCPOS1098_ARALIK_YEDEK_20261204 y ON y.ID = p.ID;
