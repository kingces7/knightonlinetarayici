-- Kullanıcı kararı (2026-12-04): Werewolf 550'nin %10 "Wood Staff(+6)" (rare) düşüşü kaldırılsın; diğer düşüşler (grup 9101 %5, 389016000 %35) aynen kalsın.
-- Yalnız K_MONSTER_ITEM sIndex 550 satırının 1. yuvası boşaltılır (sunucu boş yuvayı atlar, Npc.cpp GiveNpcHaveItem). Grup 4848'in kendisine dokunulmaz (Lycan, Dire wolf, Dark eyes de kullanıyor).
-- Çalıştırma (depo kökünden):  sqlcmd -S .\SQLEXPRESS -E -C -b -d LILITH_MYKO -f 65001 -i araclar\sunucu\werewolf-grup4848-kaldir-2026-12-04.sql
-- Sonrasında GameServer yeniden başlatılmalı.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF OBJECT_ID('K_MONSTER_ITEM_WEREWOLF_YEDEK_20261204') IS NOT NULL THROW 50000, 'K_MONSTER_ITEM_WEREWOLF_YEDEK_20261204 zaten var; durduruldu', 1;
BEGIN TRAN;
SELECT * INTO K_MONSTER_ITEM_WEREWOLF_YEDEK_20261204 FROM K_MONSTER_ITEM WHERE sIndex = 550;

UPDATE K_MONSTER_ITEM SET iItem01 = 0, sPersent01 = 0 WHERE sIndex = 550 AND iItem01 = 4848 AND sPersent01 = 1000;
IF @@ROWCOUNT <> 1 THROW 50001, 'sIndex 550 satırı beklenen halde değil (iItem01 = 4848, %10)', 1;

COMMIT;
PRINT 'Tamam: Werewolf 550 artık grup 4848''den düşürmüyor; yedek K_MONSTER_ITEM_WEREWOLF_YEDEK_20261204.';

-- GERİ ALMA (elle çalıştır, sonra GameServer yeniden başlat):
-- UPDATE K_MONSTER_ITEM SET iItem01 = 4848, sPersent01 = 1000 WHERE sIndex = 550;
