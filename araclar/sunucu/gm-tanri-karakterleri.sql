SET NOCOUNT ON;
-- Kullanici karari (2026-11-23): her ekip uyesinin dunya mitolojisinden bir tanri adiyla bir GM karakteri var; bu karakterleri ekip yonetir.
--   Yetkiler: GM (Authority = 0: online oyuncular vuramaz, butun kapilar/haritalar acik), GAME_MASTER_SETTINGS'in tum yetkileri, sinirsiz para.
--   Adlar (hesap adi = karakter adi, kucuk harf): odin (mudur, Iskandinav), ptah (bugger, Misir), varuna (bold, Hint/Vedik),
--   amaterasu (ross, Japon), pachamama (fast, Inka), nuwa (Cin), ogun (Yoruba), tangaroa (Maori/Polinezya) - son ucu cok oyunculu testler icin.
--   Ayni hesapta tanri adi disinda acilan karakterler normal oyuncudur (normal oyuncu kurallari bunlarla test edilir).
-- Kaldirmak: DROP TRIGGER TR_USERDATA_TANRI_GM; (Authority'yi 1'e cekmek ayrica gerekir.)
IF OBJECT_ID('GM_TANRI_ADLARI') IS NULL
  CREATE TABLE GM_TANRI_ADLARI (strAd varchar(21) NOT NULL PRIMARY KEY, strUye varchar(30) NOT NULL, strKultur varchar(30) NOT NULL);
MERGE GM_TANRI_ADLARI AS h USING (VALUES
  ('odin','mudur','Iskandinav'), ('ptah','bugger','Misir'), ('varuna','bold','Hint (Vedik)'),
  ('amaterasu','ross','Japon'), ('pachamama','fast','Inka'),
  ('nuwa','bugger cok oyunculu','Cin'), ('ogun','bugger cok oyunculu','Yoruba'), ('tangaroa','bold cok oyunculu','Maori/Polinezya')
) AS k(strAd, strUye, strKultur) ON h.strAd = k.strAd
WHEN NOT MATCHED THEN INSERT (strAd, strUye, strKultur) VALUES (k.strAd, k.strUye, k.strKultur);
GO
IF OBJECT_ID('TR_USERDATA_TANRI_GM', 'TR') IS NOT NULL DROP TRIGGER TR_USERDATA_TANRI_GM;
GO
CREATE TRIGGER TR_USERDATA_TANRI_GM ON USERDATA AFTER INSERT, UPDATE AS
BEGIN
  SET NOCOUNT ON;
  IF NOT EXISTS (SELECT 1 FROM inserted i JOIN GM_TANRI_ADLARI g ON g.strAd = LOWER(RTRIM(i.strUserID))) RETURN;
  -- GM yetkisi ve sinirsiz para (bir milyarin altina dusunce 2,1 milyara tamamlanir)
  UPDATE u SET Authority = 0, Gold = CASE WHEN u.Gold < 1000000000 THEN 2100000000 ELSE u.Gold END
  FROM USERDATA u JOIN inserted i ON i.strUserID = u.strUserID JOIN GM_TANRI_ADLARI g ON g.strAd = LOWER(RTRIM(u.strUserID))
  WHERE u.Authority <> 0 OR u.Gold < 1000000000;
  INSERT INTO GAME_MASTER_SETTINGS (strCharID, sMute, sUnMute, sUnBan, sBanPermit, sBanUnder, sBanDays, sBanCheating, sBanScamming, sAllowAttack, sDisabledAttack, sNpAdd, sExpAdd, sMoneyAdd, sDropAdd, sLoyaltyChange, sExpChange, sMoneyChange, sGiveItem, sGiveItemSelf, sSummonUser, sTpOnUser, sZoneChange, sLocationChange, sMonsterSummon, sNpcSummon, sMonKilled, sTeleportAllUser, sClanSummon, sResetPlayerRanking, sChangeEventRoom, sWarOpen, sWarClose, sCaptainElection, sSendPrsion, sKcChange, reloadtables, sDropTest)
  SELECT i.strUserID, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1
  FROM inserted i JOIN GM_TANRI_ADLARI g ON g.strAd = LOWER(RTRIM(i.strUserID))
  WHERE NOT EXISTS (SELECT 1 FROM GAME_MASTER_SETTINGS s WHERE s.strCharID = i.strUserID);
END
GO
