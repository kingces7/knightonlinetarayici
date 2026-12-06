-- Desperation Abyss (bölge 32) canavarlarından +6 takı (kullanıcı kararı 2026-12-06): her kesimde %2 olasılıkla (≈50 kesimde 1) gruptan rastgele TEK takı.
-- Yalnız +6; 8 takı adı x STR/HP/DEX/INT/MP = 40 numara (MAKE_ITEM_GROUP 20001, "abyss +6 taki"); her ad+stat bir kez.
-- İkiz seriler 310430, 320330, 330430, 340330 bilerek yok (birleştirme 3 AYNI takı ister; tarifler ors-taki-2026-12-06.sql'deki bu 8 seride). 10 canavarın K_MONSTER_ITEM listesinde İLK BOŞ yuvaya
-- grup numarası + 200 (%2) yazılır; dolu yuvalara dokunulmaz (betik bunu kendisi de denetler). Normal drop'tur, zar değildir.
-- Premium / drop olayı / DC Flash bu oranı da büyütür (diğer drop'lar gibi).
-- Not: Gloom Hound (3571) Hell Abyss'te (bölge 33, kapısı yok) de doğar; listesi ortak olduğu için orada da düşer.
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\abyss-taki-dususu-2026-12-06.sql
-- Sonrasında GM oyunda sohbete +reloaddrops yazar (grup ve canavar listeleri yeniden yüklenir; restart gerekmez).
SET NOCOUNT ON;
SET XACT_ABORT ON;
DECLARE @grup int = 20001, @oran smallint = 200;
IF EXISTS (SELECT 1 FROM MAKE_ITEM_GROUP WHERE iItemGroupNum = @grup AND [Desc] = 'abyss +6 taki')
BEGIN
  PRINT 'Grup 20001 (abyss +6 taki) zaten var; degisiklik yok.';
  RETURN;
END
IF EXISTS (SELECT 1 FROM MAKE_ITEM_GROUP WHERE iItemGroupNum = @grup) OR EXISTS (SELECT 1 FROM MAKE_ITEM_GROUP_RANDOM WHERE GroupNo = @grup)
  THROW 50001, '20001 numarasi baska bir grupta kullaniliyor', 1;

DECLARE @esya TABLE (no int PRIMARY KEY);
INSERT @esya VALUES (310110006), (310110016), (310110026), (310110036), (310110076),
    (310150006), (310150016), (310150026), (310150036), (310150076),
    (320110006), (320110016), (320110026), (320110036), (320110076),
    (320150006), (320150016), (320150026), (320150036), (320150076),
    (330110006), (330110016), (330110026), (330110036), (330110076),
    (330150006), (330150016), (330150026), (330150036), (330150076),
    (340110006), (340110016), (340110026), (340110036), (340110076),
    (340150006), (340150016), (340150026), (340150036), (340150076);
IF (SELECT COUNT(*) FROM @esya e JOIN ITEM i ON i.Num = e.no AND i.strName LIKE '%(+6)') <> 40 THROW 50002, '40 adet +6 esya yok', 1;

IF EXISTS (SELECT NpcID FROM K_NPCPOS1098 WHERE ZoneID = 32 AND ActType < 100 EXCEPT SELECT sSid FROM K_MONSTER WHERE sSid IN (3371, 871, 3471, 1171, 3571, 3671, 1271, 1696, 3771, 2353))
  OR (SELECT COUNT(DISTINCT NpcID) FROM K_NPCPOS1098 WHERE ZoneID = 32 AND ActType < 100 AND NpcID IN (3371, 871, 3471, 1171, 3571, 3671, 1271, 1696, 3771, 2353)) <> 10
  THROW 50003, 'bolge 32 canavarlari beklenen 10 tur degil', 1;
DECLARE @liste TABLE (sIndex int PRIMARY KEY);
INSERT @liste SELECT DISTINCT sItem FROM K_MONSTER WHERE sSid IN (3371, 871, 3471, 1171, 3571, 3671, 1271, 1696, 3771, 2353);
IF (SELECT COUNT(*) FROM @liste l JOIN K_MONSTER_ITEM i ON i.sIndex = l.sIndex) <> 10 THROW 50004, '10 ayri drop listesi yok', 1;
IF EXISTS (SELECT 1 FROM K_MONSTER WHERE sItem IN (SELECT sIndex FROM @liste) AND sSid NOT IN (3371, 871, 3471, 1171, 3571, 3671, 1271, 1696, 3771, 2353)) THROW 50005, 'drop listesi baska canavarla ortak', 1;

BEGIN TRAN;
IF OBJECT_ID('K_MONSTER_ITEM_YEDEK_ABYSSTAKI_20261206') IS NOT NULL THROW 50006, 'yedek tablosu zaten var: once onu inceleyin', 1;
SELECT i.* INTO K_MONSTER_ITEM_YEDEK_ABYSSTAKI_20261206 FROM K_MONSTER_ITEM i JOIN @liste l ON l.sIndex = i.sIndex;

INSERT INTO MAKE_ITEM_GROUP ([Desc], iItemGroupNum,
    iItem_1, iItem_2, iItem_3, iItem_4, iItem_5, iItem_6, iItem_7, iItem_8, iItem_9, iItem_10,
    iItem_11, iItem_12, iItem_13, iItem_14, iItem_15, iItem_16, iItem_17, iItem_18, iItem_19, iItem_20,
    iItem_21, iItem_22, iItem_23, iItem_24, iItem_25, iItem_26, iItem_27, iItem_28, iItem_29, iItem_30,
    iItem_31, iItem_32, iItem_33, iItem_34, iItem_35, iItem_36, iItem_37, iItem_38, iItem_39, iItem_40,
    iItem_41, iItem_42, iItem_43, iItem_44, iItem_45, iItem_46, iItem_47, iItem_48, iItem_49, iItem_50,
    iItem_51, iItem_52, iItem_53, iItem_54, iItem_55, iItem_56, iItem_57, iItem_58, iItem_59, iItem_60,
    iItem_61, iItem_62, iItem_63, iItem_64, iItem_65, iItem_66, iItem_67, iItem_68, iItem_69, iItem_70,
    iItem_71, iItem_72, iItem_73, iItem_74, iItem_75, iItem_76, iItem_77, iItem_78, iItem_79, iItem_80,
    iItem_81, iItem_82, iItem_83, iItem_84, iItem_85, iItem_86, iItem_87, iItem_88, iItem_89, iItem_90,
    iItem_91, iItem_92, iItem_93, iItem_94, iItem_95, iItem_96, iItem_97, iItem_98, iItem_99, iItem_100,
    iItem_101, iItem_102, iItem_103, iItem_104, iItem_105, iItem_106, iItem_107, iItem_108, iItem_109, iItem_110,
    iItem_111, iItem_112, iItem_113, iItem_114, iItem_115, iItem_116, iItem_117, iItem_118, iItem_119, iItem_120,
    iItem_121, iItem_122, iItem_123, iItem_124, iItem_125, iItem_126, iItem_127, iItem_128, iItem_129, iItem_130,
    iItem_131, iItem_132, iItem_133, iItem_134, iItem_135, iItem_136, iItem_137, iItem_138, iItem_139, iItem_140,
    iItem_141, iItem_142, iItem_143, iItem_144, iItem_145, iItem_146, iItem_147, iItem_148, iItem_149, iItem_150,
    iItem_151, iItem_152, iItem_153, iItem_154, iItem_155, iItem_156, iItem_157, iItem_158, iItem_159, iItem_160,
    iItem_161, iItem_162, iItem_163, iItem_164, iItem_165, iItem_166, iItem_167, iItem_168, iItem_169, iItem_170,
    iItem_171, iItem_172, iItem_173, iItem_174, iItem_175, iItem_176, iItem_177, iItem_178, iItem_179, iItem_180,
    iItem_181, iItem_182, iItem_183, iItem_184, iItem_185, iItem_186, iItem_187, iItem_188, iItem_189, iItem_190,
    iItem_191, iItem_192, iItem_193, iItem_194, iItem_195, iItem_196, iItem_197, iItem_198, iItem_199, iItem_200)
VALUES ('abyss +6 taki', @grup,
    310110006, 310110016, 310110026, 310110036, 310110076, 310150006, 310150016, 310150026, 310150036, 310150076,
    320110006, 320110016, 320110026, 320110036, 320110076, 320150006, 320150016, 320150026, 320150036, 320150076,
    330110006, 330110016, 330110026, 330110036, 330110076, 330150006, 330150016, 330150026, 330150036, 330150076,
    340110006, 340110016, 340110026, 340110036, 340110076, 340150006, 340150016, 340150026, 340150036, 340150076,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0);

;WITH ilk AS (
  SELECT i.sIndex, MIN(v.k) AS k FROM K_MONSTER_ITEM i JOIN @liste l ON l.sIndex = i.sIndex
  CROSS APPLY (VALUES (1, i.iItem01), (2, i.iItem02), (3, i.iItem03), (4, i.iItem04), (5, i.iItem05), (6, i.iItem06), (7, i.iItem07), (8, i.iItem08), (9, i.iItem09), (10, i.iItem10), (11, i.iItem11), (12, i.iItem12)) v(k, no)
  WHERE ISNULL(v.no, 0) = 0 GROUP BY i.sIndex
)
UPDATE i SET
  iItem01 = CASE WHEN f.k = 1 THEN @grup ELSE i.iItem01 END, sPersent01 = CASE WHEN f.k = 1 THEN @oran ELSE i.sPersent01 END,
  iItem02 = CASE WHEN f.k = 2 THEN @grup ELSE i.iItem02 END, sPersent02 = CASE WHEN f.k = 2 THEN @oran ELSE i.sPersent02 END,
  iItem03 = CASE WHEN f.k = 3 THEN @grup ELSE i.iItem03 END, sPersent03 = CASE WHEN f.k = 3 THEN @oran ELSE i.sPersent03 END,
  iItem04 = CASE WHEN f.k = 4 THEN @grup ELSE i.iItem04 END, sPersent04 = CASE WHEN f.k = 4 THEN @oran ELSE i.sPersent04 END,
  iItem05 = CASE WHEN f.k = 5 THEN @grup ELSE i.iItem05 END, sPersent05 = CASE WHEN f.k = 5 THEN @oran ELSE i.sPersent05 END,
  iItem06 = CASE WHEN f.k = 6 THEN @grup ELSE i.iItem06 END, sPersent06 = CASE WHEN f.k = 6 THEN @oran ELSE i.sPersent06 END,
  iItem07 = CASE WHEN f.k = 7 THEN @grup ELSE i.iItem07 END, sPersent07 = CASE WHEN f.k = 7 THEN @oran ELSE i.sPersent07 END,
  iItem08 = CASE WHEN f.k = 8 THEN @grup ELSE i.iItem08 END, sPersent08 = CASE WHEN f.k = 8 THEN @oran ELSE i.sPersent08 END,
  iItem09 = CASE WHEN f.k = 9 THEN @grup ELSE i.iItem09 END, sPersent09 = CASE WHEN f.k = 9 THEN @oran ELSE i.sPersent09 END,
  iItem10 = CASE WHEN f.k = 10 THEN @grup ELSE i.iItem10 END, sPersent10 = CASE WHEN f.k = 10 THEN @oran ELSE i.sPersent10 END,
  iItem11 = CASE WHEN f.k = 11 THEN @grup ELSE i.iItem11 END, sPersent11 = CASE WHEN f.k = 11 THEN @oran ELSE i.sPersent11 END,
  iItem12 = CASE WHEN f.k = 12 THEN @grup ELSE i.iItem12 END, sPersent12 = CASE WHEN f.k = 12 THEN @oran ELSE i.sPersent12 END
FROM K_MONSTER_ITEM i JOIN ilk f ON f.sIndex = i.sIndex;
IF @@ROWCOUNT <> 10 THROW 50007, 'bos yuvasi olmayan liste var', 1;

-- Denetim: her listede TAM bir yuva değişti ve o yuva (grup, %2).
IF (SELECT COUNT(*) FROM (
      SELECT i.sIndex FROM K_MONSTER_ITEM i JOIN K_MONSTER_ITEM_YEDEK_ABYSSTAKI_20261206 y ON y.sIndex = i.sIndex
      CROSS APPLY (VALUES (i.iItem01, y.iItem01, i.sPersent01, y.sPersent01),
        (i.iItem02, y.iItem02, i.sPersent02, y.sPersent02),
        (i.iItem03, y.iItem03, i.sPersent03, y.sPersent03),
        (i.iItem04, y.iItem04, i.sPersent04, y.sPersent04),
        (i.iItem05, y.iItem05, i.sPersent05, y.sPersent05),
        (i.iItem06, y.iItem06, i.sPersent06, y.sPersent06),
        (i.iItem07, y.iItem07, i.sPersent07, y.sPersent07),
        (i.iItem08, y.iItem08, i.sPersent08, y.sPersent08),
        (i.iItem09, y.iItem09, i.sPersent09, y.sPersent09),
        (i.iItem10, y.iItem10, i.sPersent10, y.sPersent10),
        (i.iItem11, y.iItem11, i.sPersent11, y.sPersent11),
        (i.iItem12, y.iItem12, i.sPersent12, y.sPersent12)) v(yeni, eski, yeniOran, eskiOran)
      WHERE ISNULL(v.yeni, 0) <> ISNULL(v.eski, 0) OR ISNULL(v.yeniOran, 0) <> ISNULL(v.eskiOran, 0)
      GROUP BY i.sIndex HAVING COUNT(*) = 1 AND MIN(v.yeni) = @grup AND MIN(v.yeniOran) = @oran) d) <> 10
  THROW 50008, 'beklenmeyen yuva degisikligi', 1;
COMMIT;
PRINT 'Tamam: grup 20001 (40 taki) ve 10 canavar listesine %2 yuva eklendi.';

SELECT m.sSid, RTRIM(m.strName) AS ad, v.k AS yuva, v.no AS grup, v.oran
FROM K_MONSTER m JOIN K_MONSTER_ITEM i ON i.sIndex = m.sItem
CROSS APPLY (VALUES (1, i.iItem01, i.sPersent01), (2, i.iItem02, i.sPersent02), (3, i.iItem03, i.sPersent03), (4, i.iItem04, i.sPersent04), (5, i.iItem05, i.sPersent05), (6, i.iItem06, i.sPersent06), (7, i.iItem07, i.sPersent07), (8, i.iItem08, i.sPersent08), (9, i.iItem09, i.sPersent09), (10, i.iItem10, i.sPersent10), (11, i.iItem11, i.sPersent11), (12, i.iItem12, i.sPersent12)) v(k, no, oran)
WHERE m.sSid IN (3371, 871, 3471, 1171, 3571, 3671, 1271, 1696, 3771, 2353) AND v.no = @grup ORDER BY m.sSid;

-- GERİ ALMA (elle; yalnız grup yuvalarını boşaltır, sonradan yapılan öteki drop değişiklikleri korunur):
-- UPDATE K_MONSTER_ITEM SET iItem01 = 0, sPersent01 = 0 WHERE iItem01 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem02 = 0, sPersent02 = 0 WHERE iItem02 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem03 = 0, sPersent03 = 0 WHERE iItem03 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem04 = 0, sPersent04 = 0 WHERE iItem04 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem05 = 0, sPersent05 = 0 WHERE iItem05 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem06 = 0, sPersent06 = 0 WHERE iItem06 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem07 = 0, sPersent07 = 0 WHERE iItem07 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem08 = 0, sPersent08 = 0 WHERE iItem08 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem09 = 0, sPersent09 = 0 WHERE iItem09 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem10 = 0, sPersent10 = 0 WHERE iItem10 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem11 = 0, sPersent11 = 0 WHERE iItem11 = 20001;
-- UPDATE K_MONSTER_ITEM SET iItem12 = 0, sPersent12 = 0 WHERE iItem12 = 20001;
-- DELETE FROM MAKE_ITEM_GROUP WHERE iItemGroupNum = 20001 AND [Desc] = 'abyss +6 taki';
