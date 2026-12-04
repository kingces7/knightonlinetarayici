-- mektup-turkce.sql'i geri alır (varchar'a dönülür; ğ ş ı İ yeniden g s i I olur, mektuplar silinmez).
ALTER TABLE MAIL_BOX ALTER COLUMN strSubject varchar(50) NOT NULL;
ALTER TABLE MAIL_BOX ALTER COLUMN strMessage varchar(128) NOT NULL;
GO
ALTER PROCEDURE [dbo].[MAIL_BOX_SEND]
@strSenderID varchar(21),
@strRecipientID varchar(21),
@strSubject varchar(31),
@strMessage varchar(128),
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
