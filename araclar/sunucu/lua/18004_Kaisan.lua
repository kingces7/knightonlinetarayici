-- KnightEmpire: [Captain] Kunabarl (eski [Grand Merchant] Kaishan, sid 18004). Kullanici karari (2026-12-04): GOREV VERMEZ.
-- Hizmetleri (orijinal Captain penceresi, UINPCChangeEvent): skill sifirlama, stat sifirlama ve skill actirma (class change / ilk terfi).
-- Sifirlama client menusunden WIZ_CLASS_CHANGE ile yapilir; bu betik yalniz "skill actirma"yi yurutur.
-- Uygulama: bu dosyayi calistir\Quests\ uzerine kopyala (once yedek al), GameServer'i yeniden baslat.
local NPC = 18004;

-- NPC olayi (QUEST_HELPER satiri 253): client "Skill actirmak istiyorum" secince gelir. Seviye 10+ ve henuz terfi etmemis olana terfi onayi.
if (EVENT == 100) then
	if (GetLevel(UID) >= 10 and GetClass(UID) % 100 <= 4) then
		SelectMsg(UID, 2, -1, 4064, NPC, 4062, 404, 4063, -1);
	end
end

if (EVENT == 404) then
	if (GetLevel(UID) >= 10 and GetClass(UID) % 100 <= 4 and GetCoins(UID) >= 3000) then
		PromoteUserNovice(UID);
		GoldLose(UID, 3000);
		SaveEvent(UID, 4063); -- 10. seviye skill gorevi (71) tamamlandi
	end
end
