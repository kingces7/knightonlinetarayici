-- "Traveller" (31900) modeli (fast, 2026-12-05; kullanici istegi: gezgine benzeyen model): 11510 (pelerinli kadin) -> 31300 (sapkali, cantali yasli gezgin).
-- 31300 baska NPC'lerde de kullanilan hazir bir model (Potion Merchant Clepio vb.). Yedek: K_NPC_TRAVELLER_MODEL_YEDEK_20261205.
-- Geri alma: UPDATE n SET n.sPid = y.sPid FROM K_NPC n JOIN K_NPC_TRAVELLER_MODEL_YEDEK_20261205 y ON y.sSid = n.sSid;
-- Oyuna GameServer yeniden baslatilinca yansir. Calistirma: sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -i traveller-model-2026-12-05.sql  (tekrar calistirilabilir)
SET NOCOUNT ON; SET XACT_ABORT ON;
IF OBJECT_ID('K_NPC_TRAVELLER_MODEL_YEDEK_20261205') IS NULL
  SELECT sSid, sPid INTO K_NPC_TRAVELLER_MODEL_YEDEK_20261205 FROM K_NPC WHERE sSid = 31900;
UPDATE K_NPC SET sPid = 31300 WHERE sSid = 31900;
SELECT sSid, strName, sPid, sSize FROM K_NPC WHERE sSid = 31900;
