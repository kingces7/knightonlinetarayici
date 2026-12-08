SET NOCOUNT ON;
SET XACT_ABORT ON;
-- Yasayan botlar Asama 1: 80 bot hesabini ve karakterini siler (botlar/hesap-uret.ts uretti, 2026-11-27).
-- SIFRE YOK. Calistirmadan once yonetmeni durdurun (node botlar/durdur.ts). Gercek hesaplar (admin, kingces) ve tanri adli GM hesaplari bu listede YOK.
-- Calistirma (PowerShell): sqlcmd -S ".\SQLEXPRESS" -d LILITH_MYKO -E -b -i araclar\sunucu\botlar-hesap-sil.sql
BEGIN TRAN;
DECLARE @karakter TABLE (ad varchar(21));
INSERT INTO @karakter VALUES ('SessizEgemen'), ('Ithrizul'), ('IceFire'), ('Tayfun2000'), ('RageErdem'), ('xKaanx'), ('MysticMert'), ('Selimm'), ('UluBozkurt'), ('Belrivok'), ('xFirtinax'), ('Egemen27'), ('VenomSky'), ('Thalorgorn'), ('Eldiwyn'), ('SkyVenom'), ('Belorwyn'), ('Anil06'), ('Ulena'), ('xEmrex'), ('Draoriel'), ('BulutKng'), ('SonToprak'), ('XDenizX'), ('Ebruu'), ('Furkan'), ('xSimsekx'), ('Serorwyn'), ('Kororak'), ('xKayax'), ('xGecex'), ('Sahin1'), ('Cem06'), ('Ceren21'), ('SkyAlper'), ('Laraa'), ('Jorivok'), ('IronMoon'), ('xBulutx'), ('AtmacaKng'), ('WolfEmre'), ('SkyQueen'), ('DemirDoga'), ('Irem'), ('Mirac2004'), ('RuzgarTR'), ('BozkurtTR'), ('Ulraith'), ('Cagann'), ('xBerenx'), ('Luimus'), ('KaraSimsek'), ('RageStorm'), ('Volkan41'), ('DemirKasirga'), ('DemirKerem'), ('HardRage'), ('FireStorm'), ('Kaan16'), ('Ayaz1'), ('Burak'), ('Asena1999'), ('xEymenx'), ('NightAngel'), ('AkYildiz'), ('DeliToprak'), ('Emre'), ('Duru63'), ('xSelimx'), ('Derya63'), ('SilentKerem'), ('Elif01'), ('Ithzul'), ('DogaTR'), ('Cemm'), ('GecePars'), ('GokMert'), ('AsilEsra'), ('Taner35'), ('Zeynep1993');
DECLARE @hesap TABLE (ad varchar(21));
INSERT INTO @hesap VALUES ('sessizegemen98'), ('ithrizul2004'), ('icefire2004'), ('tayfun1991'), ('rageerdem1991'), ('xkaanx1997'), ('mrmysticmert2003'), ('selimm1988'), ('ulubozkurt51'), ('belrivok1985'), ('xfirtinax13'), ('theegemen96'), ('venomsky97'), ('thalorgorn1980'), ('mreldiwyn1992'), ('skyvenom1993'), ('belorwyn1991'), ('anil32'), ('ulena2004'), ('xemrex1986'), ('draoriel1989'), ('bulutkng14'), ('sontoprak69'), ('xdenizx37'), ('ebruu71'), ('furkan1991'), ('xsimsekx83'), ('serorwyn18'), ('kororak1988'), ('xkayax2004'), ('xgecex1991'), ('sahin76'), ('cem33'), ('ceren43'), ('myskyalper2000'), ('laraa1989'), ('jorivok1981'), ('ironmoon16'), ('xbulutx68'), ('theatmacakng20'), ('wolfemre75'), ('skyqueen99'), ('demirdoga1998'), ('irem1987'), ('mirac48'), ('ruzgartr1999'), ('bozkurttr2001'), ('ulraith45'), ('cagann31'), ('iamxberenx52'), ('luimus1982'), ('karasimsek1996'), ('ragestorm22'), ('volkan48'), ('thedemirkasirga1982'), ('demirkerem27'), ('hardrage93'), ('thefirestorm1983'), ('kaan1995'), ('ayaz1992'), ('burak26'), ('asena1983'), ('xeymenx2006'), ('nightangel2001'), ('akyildiz42'), ('delitoprak92'), ('emre36'), ('myduru12'), ('xselimx2000'), ('derya85'), ('silentkerem1982'), ('elif87'), ('theithzul81'), ('dogatr93'), ('cemm1992'), ('gecepars1980'), ('gokmert73'), ('asilesra1998'), ('thetaner1996'), ('zeynep50');
IF EXISTS (SELECT 1 FROM CURRENTUSER WHERE strAccountID IN (SELECT ad FROM @hesap)) BEGIN THROW 50001, 'Bot hesaplarindan biri cevrimici: once yonetmeni durdurun', 1; END

-- Otomatik klan uyeligi (CREATE_NEW_CHAR, KNIGHTS_AUTO) sayaci asagida duzeltilir
DELETE FROM DAILY_RANK WHERE StrUserID IN (SELECT ad FROM @karakter);
DELETE FROM GAME_MASTER_SETTINGS WHERE strCharID IN (SELECT ad FROM @karakter);
DELETE FROM QUEST_SKILLS_CLOSED_DATA WHERE strUserID IN (SELECT ad FROM @karakter);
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
DELETE FROM ACCOUNT_CHAR WHERE strAccountID IN (SELECT ad FROM @hesap);
DELETE FROM WAREHOUSE WHERE strAccountID IN (SELECT ad FROM @hesap);
DELETE FROM VIP_WAREHOUSE WHERE strAccountID IN (SELECT ad FROM @hesap);
DELETE FROM ACCOUNT_PREMIUM_DATA WHERE strAccountID IN (SELECT ad FROM @hesap); -- LogInServer girişte ACCOUNT_PREMIUM_V2 ile açar
DELETE FROM CHECK_ACCOUNT WHERE strAccountID IN (SELECT ad FROM @hesap);
DELETE FROM TB_USER WHERE strAccountID IN (SELECT ad FROM @hesap);
UPDATE k SET Members = (SELECT COUNT(*) FROM USER_KNIGHTDATA d WHERE d.sClanID = k.IDNum) FROM KNIGHTS k;
COMMIT TRAN;
SELECT (SELECT COUNT(*) FROM TB_USER WHERE strAccountID IN (SELECT ad FROM @hesap)) AS kalanHesap, (SELECT COUNT(*) FROM USERDATA WHERE strUserID IN (SELECT ad FROM @karakter)) AS kalanKarakter,
       (SELECT COUNT(*) FROM ACCOUNT_PREMIUM_DATA WHERE strAccountID IN (SELECT ad FROM @hesap)) AS kalanPremium;
