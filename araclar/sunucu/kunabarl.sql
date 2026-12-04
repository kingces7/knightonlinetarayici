-- [Grand Merchant] Kaishan (sid 18004) -> [Captain] Kunabarl (kullanici karari, 2026-12-04).
-- Bu numara araliginda oyunda gorunen ad konum tablosundan (K_NPCPOS1098) gelir; iki tablo da guncellenir.
-- Hizmetleri (skill/stat sifirlama, skill actirma) ve gorevsizligi: araclar/sunucu/lua/18004_Kaisan.lua.
-- Geri alma: UPDATE K_NPC / K_NPCPOS1098 SET strName = '[Grand Merchant] Kaishan' (yedek: *_KUNABARL_YEDEK tablolari).
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;
IF OBJECT_ID('K_NPC_KUNABARL_YEDEK') IS NULL SELECT * INTO K_NPC_KUNABARL_YEDEK FROM K_NPC WHERE sSid = 18004;
IF OBJECT_ID('K_NPCPOS1098_KUNABARL_YEDEK') IS NULL SELECT * INTO K_NPCPOS1098_KUNABARL_YEDEK FROM K_NPCPOS1098 WHERE NpcID = 18004;
UPDATE K_NPC SET strName = '[Captain] Kunabarl' WHERE sSid = 18004;
UPDATE K_NPCPOS1098 SET strName = '[Captain] Kunabarl' WHERE NpcID = 18004;
COMMIT TRAN;
SELECT 'K_NPC' AS tablo, strName FROM K_NPC WHERE sSid = 18004 UNION ALL SELECT 'K_NPCPOS1098', strName FROM K_NPCPOS1098 WHERE NpcID = 18004;
