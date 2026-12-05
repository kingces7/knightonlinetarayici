-- Prison (bolge 92) icerigi kaldirilir (fast, 2026-12-05; kullanici karari). GameServer restart aninda uygulanir.
-- 13 dogus satiri: 12 canavar (9312-9323, her biri 5) + 1 NPC ([Warden]Kabal 18010). ZONE_INFO1098 / START_POSITION1098 silinmez.
-- DIKKAT: Prison'dan tek cikis Warden gorevidir (18010_Caval.lua). Oyuncuyu bolge 92'ye gonderen yollar (GM +hapis,
--   sheriff oylamasi) sunucu yamasi yamalar/prison-kaldir.patch ile kapatilir; yama olmadan uygulanmaz. Hapiste karakter varsa (USERDATA.Zone = 92) betik durur: o karakter cikamaz,
--   hesabin oteki karakterleri de secilemez (SELECT_CHARACTER 4 doner).
-- Yedek: K_NPCPOS1098_PRISON_YEDEK_20261205. Geri alma:
--   SET IDENTITY_INSERT K_NPCPOS1098 ON; INSERT INTO K_NPCPOS1098 (ID,ZoneID,NpcID,strName,mon_summon,mon_savepos,ActType,RegenType,DungeonFamily,SpecialType,TrapNumber,LeftX,TopZ,NumNPC,iRange,RegTime,byDirection,DotCnt,path,Room)
--   SELECT ID,ZoneID,NpcID,strName,mon_summon,mon_savepos,ActType,RegenType,DungeonFamily,SpecialType,TrapNumber,LeftX,TopZ,NumNPC,iRange,RegTime,byDirection,DotCnt,path,Room FROM K_NPCPOS1098_PRISON_YEDEK_20261205 y WHERE NOT EXISTS (SELECT 1 FROM K_NPCPOS1098 p WHERE p.ID = y.ID); SET IDENTITY_INSERT K_NPCPOS1098 OFF;
-- GameServer yeniden baslatilmali. Calistirma: sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -i prison-kaldir-2026-12-05.sql  (tekrar calistirilabilir)
SET NOCOUNT ON; SET XACT_ABORT ON;
IF EXISTS (SELECT 1 FROM USERDATA WHERE Zone = 92) BEGIN RAISERROR('Bolge 92 de karakter var; once cikarin.', 16, 1); RETURN; END
IF OBJECT_ID('K_NPCPOS1098_PRISON_YEDEK_20261205') IS NULL SELECT * INTO K_NPCPOS1098_PRISON_YEDEK_20261205 FROM K_NPCPOS1098 WHERE ZoneID = 92;
DELETE FROM K_NPCPOS1098 WHERE ZoneID = 92;
SELECT (SELECT COUNT(*) FROM K_NPCPOS1098 WHERE ZoneID = 92) AS kalan, (SELECT COUNT(*) FROM K_NPCPOS1098_PRISON_YEDEK_20261205) AS yedek;
