-- bold (TASLAK, mudur onayi gerekir; CALISTIRILMADI): yeni tanri-adli test hesaplari TB_USER'da var ama CHECK_ACCOUNT'ta satiri yok.
-- ACCOUNT_LOGIN yordami (LILITH_MYKO): "IF NOT EXISTS(SELECT * FROM CHECK_ACCOUNT WHERE strAccountID = @strAccountID) RETURN 2" => giriste "Account not found".
-- Eski hesaplar (admin, kotestg2...) bu satira sahip. Sifre TB_USER'da dogru (eslesme SELECT ile dogrulandi); sorun yalniz bu eksik satir.
-- Yedek gerekmez (yalniz ekleme). Geri almak icin: DELETE FROM CHECK_ACCOUNT WHERE strAccountID IN (...) ayni liste.
SET NOCOUNT ON;
INSERT INTO CHECK_ACCOUNT (strAccountID)
SELECT u.strAccountID FROM TB_USER u
WHERE u.strAccountID IN ('odin','ptah','nuwa','ogun','varuna','tangaroa','amaterasu','pachamama')
  AND NOT EXISTS (SELECT 1 FROM CHECK_ACCOUNT c WHERE c.strAccountID = u.strAccountID);
SELECT u.strAccountID, CASE WHEN c.strAccountID IS NULL THEN 'YOK' ELSE 'tamam' END AS check_account
FROM TB_USER u LEFT JOIN CHECK_ACCOUNT c ON c.strAccountID = u.strAccountID
WHERE u.strAccountID IN ('odin','ptah','nuwa','ogun','varuna','tangaroa','amaterasu','pachamama');
