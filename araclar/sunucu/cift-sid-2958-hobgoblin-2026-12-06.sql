-- KULLANICI KARARI (2026-12-06): "oyunun bizim versiyonumuzda haritalarda succubus yok. bu canavari kaldirabiliriz." -> SUCCUBUS satiri silinir, HOBGOBLIN kalir (hasar 781). GameServer yeniden baslatilmali.
-- ÖNERİ (henüz uygulanmadı; kullanıcı/müdür kararı): K_MONSTER'da sSid 2958 iki satır (SUCCUBUS ve HOBGOBLIN).
-- Sunucu ilk okuduğunu yükler (şu an SUCCUBUS); web client oyuncu.json'da HOBGOBLIN'i buluyor. Bu betik sunucunun KULLANDIĞI satırı (SUCCUBUS) bırakır:
-- oynanış değişmez, yalnız görünen model/ad sunucuyla aynı olur. SUCCUBUS satırı 2959'un birebir kopyasıdır.
-- Sonra: araclar klasöründe  powershell -File sunucu\oyuncu-disa-aktar.ps1  ve  npm run duzenleyici-verisi ; oyun sayfası yenilenir (F5).
-- Diğer seçenek (HOBGOBLIN kalsın): DELETE koşulunu strName='SUCCUBUS' AND sDamage=507 yapın; o durumda vuruş hasarı 507'den 781'e çıkar ve GameServer yeniden başlatılmalıdır.
-- Geri alma: INSERT INTO K_MONSTER SELECT * FROM K_MONSTER_YEDEK_CIFT_20261206 WHERE sSid = 2958 AND strName = 'SUCCUBUS';
SET NOCOUNT ON;
SET XACT_ABORT ON;
BEGIN TRAN;
IF (SELECT COUNT(*) FROM K_MONSTER WHERE sSid = 2958) <> 2 THROW 50001, 'sSid 2958 iki satir degil; veri degismis', 1;
SELECT * INTO K_MONSTER_YEDEK_CIFT_20261206 FROM K_MONSTER;
DELETE FROM K_MONSTER WHERE sSid = 2958 AND strName = 'SUCCUBUS' AND sDamage = 507;
IF @@ROWCOUNT <> 1 THROW 50002, 'silinecek satir tam 1 degil', 1;
SELECT sSid, strName, sPid, sDamage, sItem FROM K_MONSTER WHERE sSid = 2958;
COMMIT;
