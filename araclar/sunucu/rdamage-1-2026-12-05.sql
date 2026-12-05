-- B4 oto-vuruş (R) hasarı. KULLANICI KARARI (2026-12-05): seviye 30 üstündeki 5 kat düşüş tamamen kalksın (rdamage 0,2 -> 1,0).
-- Değişen: DAMAGE_SETTINGS tablosu (tek satır), YALNIZ rdamage sütunu. Başka sütun, tablo, satır değişmez.
-- Nerede kullanılır: CUser::GetDamage (Unit.cpp), oyuncunun normal vuruşu, seviye > 30 ve rahip değilse.
--   Canavara: R hasarı 5 kat artar.
--   PvP: rdamage hedefe bakmaz; seviye 31+ (rahip dışı) oyuncunun OYUNCUYA R vuruşu da 5 kat artar (zırh ve sınıf çarpanları aynen uygulanır).
--   Değişmeyen: rahipler, seviye 30 ve altı, bütün skill ve büyüler, canavarların vuruşu (CNpc::GetDamage ayrı).
-- Uygulama: bu dosya + GameServer yeniden başlatma + sunucu\oyuncu-disa-aktar.ps1 (client'ın yerel modu aynı değeri okur).
-- Geri almak: UPDATE d SET d.rdamage = y.rdamage FROM DAMAGE_SETTINGS d CROSS JOIN DAMAGE_SETTINGS_YEDEK_20261205 y;  (sonra yine yeniden başlatma)
IF OBJECT_ID('DAMAGE_SETTINGS_YEDEK_20261205') IS NULL SELECT * INTO DAMAGE_SETTINGS_YEDEK_20261205 FROM DAMAGE_SETTINGS;
UPDATE DAMAGE_SETTINGS SET rdamage = 1.0;
