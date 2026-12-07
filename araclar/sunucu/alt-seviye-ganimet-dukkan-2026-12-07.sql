-- UYGULANDI 2026-12-07 20:42 (müdür; sayılar tempdb denemesiyle aynı).
-- Alt seviye kuralı, ganimet + dükkan tarafı (kullanıcı isteği 2026-12-07; fast): low class en az +6, middle en az +3, high en az +1.
-- Önce ke-alt-seviye-2026-12-07.sql (bugger; KE_ALT_SEVIYE eşleme tablosu) çalışmış olmalı. Unique ve takılar tabloda yoktur; karşılığı olmayan (yeni NULL) eşyaya dokunulmaz.
-- Değişen yerler: canavar düşüşleri (K_MONSTER_ITEM, K_NPC_ITEM), eşya grupları (MAKE_ITEM_GROUP, MAKE_ITEM_GROUP_RANDOM), zar ödülleri (ZAR_DUSUSU),
--   değişim/kutu listeleri (ITEM_EXCHANGE girdi ve çıktı, ITEM_EXCHANGE_EXP çıktı), NPC dükkanları (ITEM_SELLTABLE; GM Market dahil).
-- Yalnız eşya numarası değişir; oranlar ve satır/yuva düzeni aynı kalır. Grup içinde aynı +6'nın birkaç kez geçmesi seçilme oranını korur.
-- Ek (kullanıcı kararı 2026-12-07): +6'sı olmayan low silahlar (+4'lü seri, 28 girdi) rastgele grup 8888'den SİLİNİR; başka satır eklenmez.
-- Yeniden çalıştırılabilir (ikinci çalıştırma 0 değişiklik). Yedek: <TABLO>_ALTSEVIYE_YEDEK_20261207. Geçerli olması için GameServer yeniden başlatılır.
SET NOCOUNT ON; SET XACT_ABORT ON;
IF OBJECT_ID('KE_ALT_SEVIYE') IS NULL THROW 50001, 'once ke-alt-seviye-2026-12-07.sql calistirilmali', 1;

DECLARE @hedef TABLE (tablo sysname, desen nvarchar(40));
INSERT INTO @hedef VALUES
 ('K_MONSTER_ITEM', 'iItem[0-9]%'), ('K_NPC_ITEM', 'iItem[0-9]%'), ('MAKE_ITEM_GROUP', 'iItem[_][0-9]%'), ('MAKE_ITEM_GROUP_RANDOM', 'ItemID'),
 ('ZAR_DUSUSU', 'iEsya[0-9]%'), ('ITEM_EXCHANGE', 'nOriginItemNum%'), ('ITEM_EXCHANGE', 'nExchangeItemNum%'), ('ITEM_EXCHANGE_EXP', 'nExchangeItemNum%'),
 ('ITEM_SELLTABLE', 'Item[0-9]%');

DECLARE @t sysname, @c sysname, @q nvarchar(max), @n int;
DECLARE @sonuc TABLE (tablo sysname, degisen int);

BEGIN TRANSACTION;
DECLARE y CURSOR LOCAL FAST_FORWARD FOR SELECT DISTINCT tablo FROM @hedef;
OPEN y; FETCH NEXT FROM y INTO @t;
WHILE @@FETCH_STATUS = 0 BEGIN
  IF OBJECT_ID(@t + '_ALTSEVIYE_YEDEK_20261207') IS NULL BEGIN
    SET @q = N'SELECT * INTO ' + QUOTENAME(@t + '_ALTSEVIYE_YEDEK_20261207') + N' FROM ' + QUOTENAME(@t);
    EXEC sp_executesql @q;
  END
  FETCH NEXT FROM y INTO @t;
END
CLOSE y; DEALLOCATE y;

DECLARE s CURSOR LOCAL FAST_FORWARD FOR SELECT h.tablo, c.name FROM @hedef h JOIN sys.columns c ON c.object_id = OBJECT_ID(h.tablo) AND c.name LIKE h.desen;
OPEN s; FETCH NEXT FROM s INTO @t, @c;
WHILE @@FETCH_STATUS = 0 BEGIN
  SET @q = N'UPDATE x SET x.' + QUOTENAME(@c) + N' = a.yeni FROM ' + QUOTENAME(@t) + N' x JOIN KE_ALT_SEVIYE a ON a.eski = x.' + QUOTENAME(@c) + N' WHERE a.yeni IS NOT NULL; SET @n = @@ROWCOUNT';
  EXEC sp_executesql @q, N'@n int OUTPUT', @n OUTPUT;
  INSERT INTO @sonuc VALUES (@t, @n);
  FETCH NEXT FROM s INTO @t, @c;
END
CLOSE s; DEALLOCATE s;
DELETE r FROM MAKE_ITEM_GROUP_RANDOM r JOIN KE_ALT_SEVIYE a ON a.eski = r.ItemID WHERE r.GroupNo = 8888 AND a.yeni IS NULL AND a.sinif = 1;
SELECT @@ROWCOUNT AS grup8888_silinen; -- ilk calistirmada beklenen: 28
COMMIT;

SELECT tablo, SUM(degisen) AS degisen_yuva, COUNT(*) AS taranan_sutun FROM @sonuc GROUP BY tablo ORDER BY tablo;

-- Geri alma (bütün tabloyu yedekteki hâline döndürür; yedekten sonra editörle yapılan değişiklikler de geri döner):
-- BEGIN TRAN;
-- DELETE K_MONSTER_ITEM;    INSERT K_MONSTER_ITEM    SELECT * FROM K_MONSTER_ITEM_ALTSEVIYE_YEDEK_20261207;
-- DELETE K_NPC_ITEM;        INSERT K_NPC_ITEM        SELECT * FROM K_NPC_ITEM_ALTSEVIYE_YEDEK_20261207;
-- DELETE MAKE_ITEM_GROUP;   INSERT MAKE_ITEM_GROUP   SELECT * FROM MAKE_ITEM_GROUP_ALTSEVIYE_YEDEK_20261207;
-- DELETE ZAR_DUSUSU;        INSERT ZAR_DUSUSU        SELECT * FROM ZAR_DUSUSU_ALTSEVIYE_YEDEK_20261207;
-- DELETE ITEM_EXCHANGE;     INSERT ITEM_EXCHANGE     SELECT * FROM ITEM_EXCHANGE_ALTSEVIYE_YEDEK_20261207;
-- DELETE ITEM_EXCHANGE_EXP; INSERT ITEM_EXCHANGE_EXP SELECT * FROM ITEM_EXCHANGE_EXP_ALTSEVIYE_YEDEK_20261207;
-- DELETE ITEM_SELLTABLE;    INSERT ITEM_SELLTABLE    SELECT * FROM ITEM_SELLTABLE_ALTSEVIYE_YEDEK_20261207;
-- UPDATE x SET x.ItemID = y.ItemID FROM MAKE_ITEM_GROUP_RANDOM x JOIN MAKE_ITEM_GROUP_RANDOM_ALTSEVIYE_YEDEK_20261207 y ON y.nIndex = x.nIndex;
-- SET IDENTITY_INSERT MAKE_ITEM_GROUP_RANDOM ON;
-- INSERT MAKE_ITEM_GROUP_RANDOM (nIndex, GroupNo, ItemID) SELECT nIndex, GroupNo, ItemID FROM MAKE_ITEM_GROUP_RANDOM_ALTSEVIYE_YEDEK_20261207 y WHERE NOT EXISTS (SELECT 1 FROM MAKE_ITEM_GROUP_RANDOM x WHERE x.nIndex = y.nIndex);
-- SET IDENTITY_INSERT MAKE_ITEM_GROUP_RANDOM OFF;
-- COMMIT;
