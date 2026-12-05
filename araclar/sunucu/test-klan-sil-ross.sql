-- ross: klan etiketi testi yarıda kalırsa test klanını siler. YALNIZ adı 'RossKaKlan', lideri 'RossKaTest' ve üyesi olmayan klan.
-- Sunucunun klan dağıtırken çağırdığı KNIGHTS_DESTROY kullanılır. Sunucu belleğindeki kayıt bir sonraki yeniden başlatmada düşer.
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @no smallint = (SELECT IDNum FROM KNIGHTS k WHERE k.IDName = 'RossKaKlan' AND k.Chief = 'RossKaTest'
  AND NOT EXISTS (SELECT 1 FROM USERDATA u WHERE u.Knights = k.IDNum)
  AND NOT EXISTS (SELECT 1 FROM USER_KNIGHTDATA d WHERE d.sClanID = k.IDNum));
IF @no IS NULL SELECT 'silinecek test klani yok';
ELSE
BEGIN
  DECLARE @sonuc int;
  EXEC @sonuc = KNIGHTS_DESTROY @no;
  SELECT 'silinen klan', @no, 'sonuc', @sonuc;
END
