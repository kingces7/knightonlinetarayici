-- ARTIK GEÇERSİZ, ÇALIŞTIRMAYIN: kullanıcı isteğiyle geri alındı (ors-charon-yalniz-moradon-2026-12-06.sql).
-- Magic Anvil (yükseltme örsü) iki başkente eklenir: Luferson (bölge 1; eş bölgeler 5, 6) ve El Morad (bölge 2; eş bölgeler 7, 8).
-- ÖNCE bold'un yükseltme güvenlik yaması sunucuya kurulmalı (müdür kararı 2026-12-06).
-- Örs bir NPC doğuşu değil harita nesnesidir (tür 8): sunucu sIndex numaralı K_NPC'yi (tür 24) kendisi doğurur.
-- sIndex 5005 = tarafsız örs (byGroup 0). 5001 Karus'a yazılı olduğundan El Morad oyuncuları ona saldırabilirdi.
-- 1098 Moradon'da (bölge 21) örs zaten var (5001, 338 / 389); bu betik ona dokunmaz.
-- Konum silahçının yanı; aynı x, z istemcide görünen örs için araclar/harita/nesneler.ts EK_NESNELER içinde de yazılı.
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\ors-baskent-2026-12-06.sql
-- Sonrasında GameServer yeniden başlatılmalı. Dışa aktarım (npc.json / oyuncu.json) GEREKMEZ.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF EXISTS (SELECT 1 FROM K_OBJECTPOS1098 WHERE ZoneID IN (1, 2, 5, 6, 7, 8) AND Type = 8)
  PRINT 'Baskentlerde ors satiri zaten var; degisiklik yok.';
ELSE
BEGIN
  BEGIN TRAN;
  IF OBJECT_ID('K_OBJECTPOS1098_YEDEK_ORS_20261206') IS NULL SELECT * INTO K_OBJECTPOS1098_YEDEK_ORS_20261206 FROM K_OBJECTPOS1098;
  INSERT INTO K_OBJECTPOS1098 (ZoneID, Belong, sIndex, Type, ControlNpcID, Status, PosX, PosY, PosZ, byLife)
  SELECT z, millet, 5005, 8, 0, 1, x, y, p, 1
  FROM (VALUES (1, 1, 421.0, 14.44, 1629.0), (5, 1, 421.0, 14.44, 1629.0), (6, 1, 421.0, 14.44, 1629.0),
               (2, 2, 1646.0, 15.76, 401.0), (7, 2, 1646.0, 15.76, 401.0), (8, 2, 1646.0, 15.76, 401.0)) v(z, millet, x, y, p);
  IF (SELECT COUNT(*) FROM K_OBJECTPOS1098 WHERE ZoneID IN (1, 2, 5, 6, 7, 8) AND Type = 8) <> 6 THROW 50001, 'ors satiri sayisi 6 degil', 1;
  IF (SELECT COUNT(*) FROM K_NPC WHERE sSid = 5005 AND byType = 24 AND byGroup = 0) <> 1 THROW 50002, 'K_NPC 5005 tarafsiz ors degil', 1;
  COMMIT;
  PRINT 'Tamam: 6 ors satiri eklendi (bolge 1, 2, 5, 6, 7, 8).';
END
SELECT ZoneID, sIndex, Type, PosX, PosY, PosZ FROM K_OBJECTPOS1098 WHERE Type = 8 ORDER BY ZoneID;

-- GERİ ALMA (elle):
-- DELETE FROM K_OBJECTPOS1098 WHERE ZoneID IN (1, 2, 5, 6, 7, 8) AND Type = 8 AND sIndex = 5005;
