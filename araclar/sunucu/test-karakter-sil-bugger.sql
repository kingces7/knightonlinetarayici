-- bugger test karakterlerini siler: YALNIZ 'Seyyah%' karakterleri (ptah, nuwa, ogun hesaplarinda). Hesabin ana karakterine (ptah/nuwa/ogun), deposuna ve baska karakterlere DOKUNMAZ; hesap (TB_USER) silinmez.
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;
IF EXISTS (SELECT 1 FROM CURRENTUSER WHERE strAccountID IN ('ptah','nuwa','ogun')) BEGIN THROW 50001, 'ptah/nuwa/ogun cevrimici, islem iptal', 1; END
DECLARE @karakter TABLE (ad varchar(21));
INSERT INTO @karakter SELECT strUserID FROM USERDATA WHERE strUserID LIKE 'Seyyah%' -- yalniz test karakterleri; admin/admin2 karakterlerine ASLA dokunulmaz (mudur kurali)
  AND strUserID NOT IN (SELECT v.c FROM ACCOUNT_CHAR a CROSS APPLY (VALUES (a.strCharID1),(a.strCharID2),(a.strCharID3),(a.strCharID4)) v(c) WHERE a.strAccountID IN ('admin','admin2') AND v.c IS NOT NULL);
-- USERDATA'dan silinmis ama hesap yuvasinda kalmis (hayalet) Seyyah adlari da dahil edilir
INSERT INTO @karakter SELECT DISTINCT v.c FROM ACCOUNT_CHAR a CROSS APPLY (VALUES (a.strCharID1),(a.strCharID2),(a.strCharID3),(a.strCharID4)) v(c) WHERE a.strAccountID IN ('ptah','nuwa','ogun') AND v.c LIKE 'Seyyah%' AND v.c NOT IN (SELECT ad FROM @karakter);
DECLARE @hesap TABLE (ad varchar(21));
INSERT INTO @hesap VALUES ('ptah'), ('nuwa'), ('ogun'); -- yalniz hesabin ACCOUNT_CHAR satiri, icinde Seyyah disi karakter KALMADIYSA silinir

DELETE FROM DAILY_RANK WHERE StrUserID IN (SELECT ad FROM @karakter);
DELETE FROM GAME_MASTER_SETTINGS WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM QUEST_SKILLS_CLOSED_DATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM SEALED_ITEMS WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_ACHIEVE_DATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_DAILY_OP WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_DAILY_QUEST WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM USER_GENIE_DATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_KNIGHTDATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_PERKS WHERE StrUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_QUEST_DATA WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USER_RETURN_DATA WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM USER_SAVED_MAGIC WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM USER_SEAL_EXP WHERE strUserID IN (SELECT ad FROM @karakter);
DELETE FROM USERDATA_SKILLSHORTCUT WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM MAIL_BOX WHERE strRecipientID IN (SELECT ad FROM @karakter);
DELETE FROM USERDATA WHERE strUserID IN (SELECT ad FROM @karakter);
-- hesapta Seyyah disi karakter (ana karakter) kaliyorsa: silinen Seyyah yuvalari bosaltilir (NULL), kalan karakterler one toplanir, bCharNum yeniden hesaplanir (sunucu boyle saklar; aksi hâlde hayalet yuvalar hesabi "dolu" gosterir)
UPDATE a SET a.strCharID1 = k.c1, a.strCharID2 = k.c2, a.strCharID3 = k.c3, a.strCharID4 = k.c4,
  a.bCharNum = (CASE WHEN k.c1 IS NOT NULL THEN 1 ELSE 0 END) + (CASE WHEN k.c2 IS NOT NULL THEN 1 ELSE 0 END) + (CASE WHEN k.c3 IS NOT NULL THEN 1 ELSE 0 END) + (CASE WHEN k.c4 IS NOT NULL THEN 1 ELSE 0 END)
FROM ACCOUNT_CHAR a
CROSS APPLY (SELECT MAX(CASE WHEN t.rn = 1 THEN t.c END) AS c1, MAX(CASE WHEN t.rn = 2 THEN t.c END) AS c2, MAX(CASE WHEN t.rn = 3 THEN t.c END) AS c3, MAX(CASE WHEN t.rn = 4 THEN t.c END) AS c4
             FROM (SELECT v.c, ROW_NUMBER() OVER (ORDER BY v.s) AS rn FROM (VALUES (1, a.strCharID1), (2, a.strCharID2), (3, a.strCharID3), (4, a.strCharID4)) v(s, c)
                   WHERE v.c IS NOT NULL AND v.c <> '' AND v.c NOT IN (SELECT ad FROM @karakter)) t) k
WHERE a.strAccountID IN (SELECT ad FROM @hesap);
-- hesabin satiri yalniz icinde Seyyah disinda karakter KALMADIYSA silinir (baska oturumlarin karakterleri korunur)
DELETE a FROM ACCOUNT_CHAR a WHERE a.strAccountID IN (SELECT ad FROM @hesap) AND NOT EXISTS (SELECT 1 FROM (VALUES (a.strCharID1),(a.strCharID2),(a.strCharID3),(a.strCharID4)) v(c) WHERE v.c IS NOT NULL AND v.c <> '' AND v.c NOT IN (SELECT ad FROM @karakter));
-- Klan uye sayisi gercek uye sayisina esitlenir (otomatik katilim her karakterde +1 ekler)
UPDATE k SET Members = (SELECT COUNT(*) FROM USER_KNIGHTDATA d WHERE d.sClanID = k.IDNum) FROM KNIGHTS k;
COMMIT TRAN;
