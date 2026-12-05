-- Mastermind (NPC 29991) gorev baglantisi. KULLANICI KARARI (2026-12-05): seviye 60 ustalik yalniz Mastermind'dan
-- (orijinal esyalar + 200.000.000 Coin); eski ucretsiz yol (usta NPC'lerinin 273 gorevi) kapanir.
-- Degisen: yalniz QUEST_HELPER. (1) 29991'e tiklama satiri eklenir (lua\29991_Mastermind.lua), (2) sEventDataIndex = 273 satirlari silinir.
-- NPC'nin kendisi ve yerlesimi ayri dosyada (K_NPC, K_NPCPOS1098). Uygulama: bu dosya + Lua kopyasi + GameServer yeniden baslatma.
-- Geri almak: DELETE FROM QUEST_HELPER WHERE sNpcId = 29991;
--             INSERT INTO QUEST_HELPER SELECT * FROM QUEST_HELPER_YEDEK_20261205 WHERE sEventDataIndex = 273;  (sonra yeniden baslatma)
IF OBJECT_ID('QUEST_HELPER_YEDEK_20261205') IS NULL SELECT * INTO QUEST_HELPER_YEDEK_20261205 FROM QUEST_HELPER;

DELETE FROM QUEST_HELPER WHERE sNpcId = 29991;
SELECT * INTO #y FROM QUEST_HELPER WHERE nIndex = 253; -- ornek: Kunabarl'in tiklama satiri
UPDATE #y SET nIndex = (SELECT MAX(nIndex) + 1 FROM QUEST_HELPER), sNpcId = 29991, strLuaFilename = '29991_Mastermind.lua';
INSERT INTO QUEST_HELPER SELECT * FROM #y;
DROP TABLE #y;

DELETE FROM QUEST_HELPER WHERE sEventDataIndex = 273;
