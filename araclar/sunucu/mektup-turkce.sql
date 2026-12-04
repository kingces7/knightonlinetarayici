-- Mektup konusu ve metni Türkçe harfleri (ğ ş ı İ Ğ Ş) korusun: sütunlar ve MAIL_BOX_SEND parametreleri nvarchar (Unicode).
-- Neden: veritabanı 1252 (SQL_Latin1_General_CP1), Windows/sunucu 1254; varchar'da ğ→g, ş→s, ı→i oluyordu (2026-12-05 ölçümü).
-- Sunucu değişmez ve yeniden başlatılmaz (metni SQL_C_CHAR ile okur, Windows kod sayfasına çevrilir). Yedek: MAIL_BOX_YEDEK_20261205. Geri: mektup-turkce-geri.sql
IF OBJECT_ID('MAIL_BOX_YEDEK_20261205') IS NULL SELECT * INTO MAIL_BOX_YEDEK_20261205 FROM MAIL_BOX;
GO
ALTER TABLE MAIL_BOX ALTER COLUMN strSubject nvarchar(50) NOT NULL;
ALTER TABLE MAIL_BOX ALTER COLUMN strMessage nvarchar(128) NOT NULL;
GO
ALTER PROCEDURE [dbo].[MAIL_BOX_SEND]
@strSenderID varchar(21),
@strRecipientID varchar(21),
@strSubject nvarchar(31),
@strMessage nvarchar(128),
@bType tinyint,
@nItemID int,
@sCount smallint,
@sDurability smallint,
@nSerialNum bigint,
@nItemExpiration int,
@nCoins int
AS

DECLARE @strRecvAccountID VARCHAR(21)
SET @strRecvAccountID = dbo.GetAccountID(@strRecipientID)
IF (@strRecvAccountID IS NULL) RETURN -1

IF (NOT EXISTS(SELECT strUserID FROM USERDATA WHERE strUserID = @strRecipientID)) RETURN -1

INSERT INTO MAIL_BOX (strSenderID, strRecipientID, strSubject, strMessage, bType, nItemID, nExpireTime, sCount, sDurability, nSerialNum, nCoins) VALUES (@strSenderID, @strRecipientID, @strSubject, @strMessage, @bType, @nItemID,@nItemExpiration, @sCount, @sDurability, @nSerialNum, @nCoins)
RETURN 1
