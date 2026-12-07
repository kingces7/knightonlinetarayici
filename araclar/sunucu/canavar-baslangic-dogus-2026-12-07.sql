-- UYGULANDI 2026-12-07 18:55 (fast önerisi, müdür onayı; GameServer 18:57'de yeniden başladı).
-- Moradon başlangıç canavarları (seviye 1-4: Worm 750, Earth Worm 751, Blood worm 752, Bandicoot 850; 7 kayıt, 35 canavar)
-- 20-30 sn yerine 15 sn'de doğsun: 50 bot ile yeni oyuncular aynı anda başlayınca tükenmesin. Sayı ve yer değişmez.
-- Geçerli olması için GameServer yeniden başlatılır (önce botlar durdurulur).
SET NOCOUNT ON; SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID('K_NPCPOS1098_DOGUS_YEDEK_20261207') IS NULL
    SELECT ID, RegTime INTO K_NPCPOS1098_DOGUS_YEDEK_20261207 FROM K_NPCPOS1098 WHERE ZoneID = 21 AND NpcID IN (750, 751, 752, 850) AND ActType < 100;
UPDATE K_NPCPOS1098 SET RegTime = 15 WHERE ZoneID = 21 AND NpcID IN (750, 751, 752, 850) AND ActType < 100;
SELECT @@ROWCOUNT AS degisen_kayit; -- beklenen: 7
COMMIT;
-- Geri alma:
-- UPDATE p SET p.RegTime = y.RegTime FROM K_NPCPOS1098 p JOIN K_NPCPOS1098_DOGUS_YEDEK_20261207 y ON y.ID = p.ID;
