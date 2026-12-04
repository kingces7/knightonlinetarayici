# Sıfırdan kurulum: Windows yeniden kurulursa (müdür, 2026-11-30)

Bu rehber, 30 Kasım 2026'da Windows yeniden kurulduktan sonra projeyi yeniden ayağa kaldırırken yaşananlardan yazıldı.
E: diski (oyun dosyaları, depo, `oyun-dosyalari\`, `donusturulmus\`) korunur. **C: üzerindekiler kaybolur:** SQL Server ve canlı veritabanı, ODBC kayıtları, Node.js.
Bu yüzden kalıcı bilgi `docs/` altında tutulur (bkz. [bilgi/genel-envanter.md](bilgi/genel-envanter.md)).

Sıra: 0 Claude verisi → 1 Node → 2 git → 3 SQL Server → 4 sqlcmd → 5 veritabanı → 6 ODBC → 7 hesaplar → 8 servisler.

## 0. Claude verisi (ilk iş)
Claude'un bütün verisi (ayarlar, oturum kayıtları, giriş bilgisi) C:'de değil, `E:\Knight Online Browser Project\claude-veri` içinde durur. Hafıza depodaki `hafiza/` klasöründedir (GitHub'da da var). Windows yeniden kurulunca yalnız ortam değişkeni kaybolur:
`[Environment]::SetEnvironmentVariable('CLAUDE_CONFIG_DIR', 'E:\Knight Online Browser Project\claude-veri', 'User')`, sonra VS Code ve Claude Desktop'ı tamamen kapatıp aç. Ayrıntı: [../hafiza/BENI-OKU.md](../hafiza/BENI-OKU.md).

## 1. Node.js
- `winget install OpenJS.NodeJS.LTS` ya da nodejs.org. `kopru/` `.ts` dosyalarını doğrudan çalıştırdığı için **Node ≥ 23.6** gerekir (`kopru/package.json` engines). 2026-11-30 kurulumu: Node 26.13.1, npm 11.20.
- Kurulumdan sonra **açık terminaller PATH'i görmez**: terminali (gerekirse VS Code'u) kapatıp aç.
- PowerShell `npm.ps1 cannot be loaded because running scripts is disabled` hatası: `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser` (yönetici gerekmez) ya da CMD kullan.
- Paketler: `client\`, `kopru\` (ve gerekiyorsa `botlar\`) klasörlerinde `npm install`.

## 2. git
- Yeni Windows'ta kullanıcının güvenlik kimliği (SID) değişir; git "detected dubious ownership" der.
  Kalıcı çözüm: `git config --global --add safe.directory "E:/Knight Online Browser Project/knightonlinetarayici"`. Tek komutluk çözüm: `git -c safe.directory=* <komut>`.

## 3. SQL Server 2022 Express (örnek adı `SQLEXPRESS`)
- `winget install Microsoft.SQLServer.2022.Express` → `msstore` kaynağında sertifika hatası (0x8a15005e) verirse `--source winget` ekle.
- winget ile sessiz kurulum, yönetici izni penceresini açamadığı için **çıkış kodu 1009** ile durdu. Çalışan yol:
  1. `SQL2022-SSEI-Expr.exe /ACTION=Download /MEDIAPATH=<klasör> /MEDIATYPE=Core /QUIET` (izin gerekmez, ~266 MB `SQLEXPR_x64_ENU.exe` iner)
  2. `SQLEXPR_x64_ENU.exe /q /x:<açılacak klasör>`
  3. Yönetici izniyle (`Start-Process ... -Verb RunAs`, ekranda "Evet"): `setup.exe /Q /ACTION=Install /FEATURES=SQLEngine /INSTANCENAME=SQLEXPRESS /SQLSYSADMINACCOUNTS="<BİLGİSAYAR>\<kullanıcı>" /IACCEPTSQLSERVERLICENSETERMS /UPDATEENABLED=0 /TCPENABLED=0 /SQLSVCSTARTUPTYPE=Automatic`
- Sonuç: servis `MSSQL$SQLEXPRESS` (otomatik), sürüm 16.0.1000.6, veri klasörü `C:\Program Files\Microsoft SQL Server\MSSQL16.SQLEXPRESS\MSSQL\DATA\`. Yalnız Windows kimlik doğrulaması.

## 4. sqlcmd (klasik)
- SQL kurulumu klasik sqlcmd'yi getirir: `C:\Program Files\Microsoft SQL Server\Client SDK\ODBC\170\Tools\Binn\SQLCMD.EXE` (makine PATH'inde).
- **`winget install Microsoft.Sqlcmd` KURMA.** Bu yeni go-sqlcmd'dir; PATH'te önce gelir ve projedeki araçların kullandığı `-f 65001` seçeneğini tanımaz (`araclar/tarama/sql.ts`, `bozuk-metin-temizle.ts`, `botlar/`).
- Kurulumdan önce açılmış oturumlar yeni PATH'i görmez: `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`.
- PowerShell betikleri (`araclar/sunucu/sql-calistir.ps1`) sqlcmd istemez; .NET SqlClient kullanır.

## 5. Veritabanı geri yükleme
- SQL servis hesabı E:'deki dosyayı okuyamayabilir: yedeği önce `C:\Users\Public\ke-yedek\` içine kopyala, `RESTORE FILELISTONLY` ile mantıksal adları al, `RESTORE DATABASE ... WITH REPLACE, MOVE ...` ile veri klasörüne geri yükle, kopyayı sil.
- **`LILITH_MYKO`**: en yeni yedek `oyun-dosyalari\yedek\LILITH_MYKO_mor_beyaz_oncesi_2026-11-19.bak` (19 Kasım 22:05). Özgün hali `Myko Database\LILITH_MYKO.bak`.
- **`LILITH_LOG`**: `Myko Database\LILITH_LOG.bak`. **Gerekli**: GameServer açılışta `KO_LOG`'a bağlanamazsa açılmaz.
- 19 Kasım yedeğinden sonra uygulanan değişiklikler (sırayla; `powershell -ExecutionPolicy Bypass -File araclar\sunucu\sql-calistir.ps1 -Dosya araclar\sunucu\<ad>.sql`):
  1. `beyaz-esya-kaldir` 2. `ganimet-arti6-ve-beyaz-yollar`
  3. GM Market adı: `UPDATE K_NPC SET strName='[Item Master] GM Market' WHERE sSid=29990` (yedekte "[Item Master] Aurora")
  4. `node araclar/sunucu/bozuk-metin-temizle.ts` (klasik sqlcmd ister; 246 satır düzeltti)
  5. `silah-sinifi` 6. `baslangic-np-500` 7. `canavar-bekleme` → `canavar-bekleme-24` → `canavar-bekleme-dogal` (üçü sırayla; son durum geçerli)
  8. `ozel-droplar-20261120` 9. `slot-orijinal` → `slot-ici-daralt` → `moradon-slot-duzenleme`
  10. `denge-levelup-51-80`, `denge-aykiri-canavar` 11. `gm-tanri-karakterleri` 12. `ardream-kaldir`
  - Atlananlar: `slot-yakinlastir` (sonrakiler siler), `coin-kulce-tam-fiyat` (yalnız SELECT), `botlar-hesap-sil` (geri alma), `botlar-5-sifirla-*`, `test-karakter-sil*`, `araclar/performans/test-*`, `ptah-iksir-test`.
  - Bundan sonra yeni bir yedek alındıysa onu kullan ve yalnız ondan sonraki betikleri uygula.

## 6. ODBC kayıtları (Myko sunucusu için)
Kullanıcıya özel (`HKCU:\Software\ODBC\ODBC.INI`, yönetici gerekmez). Üç kayıt: `KO_MAIN` ve `KO_GAME` → `LILITH_MYKO`, `KO_LOG` → `LILITH_LOG`. Her birinde `Driver=C:\Windows\system32\SQLSRV32.dll`, `Server=.\SQLEXPRESS`, `Database=<ad>`, `Trusted_Connection=Yes`. Ayrıca `ODBC.INI\ODBC Data Sources` altına `<ad> = SQL Server`. Denetim: `New-Object System.Data.Odbc.OdbcConnection "DSN=KO_MAIN"` ile `Open()`.
(`KN_online` kaydı eski 1298 sunucusu içindir; gerekmez.)

## 7. Hesaplar
- `admin` / `admin` (kullanıcının hesabı, karakterleri `admin` ve `kingces`) yedekte var.
- 50 bot: `node botlar/hesap-uret.ts` (var olan `donusturulmus/botlar/hesaplar.json` şifrelerini korur; `TB_USER` + `CHECK_ACCOUNT`), ardından sunucu açıkken `node botlar/karakter-olustur.ts`.
- 8 tanrı GM hesabı (odin, ptah, varuna, amaterasu, pachamama, nuwa, ogun, tangaroa): `node botlar/gm-hesap-uret.ts`. Şifreler **yalnız** `donusturulmus/gm-hesaplar.json` dosyasında (git dışı). GM yetkisini `TR_USERDATA_TANRI_GM` tetikleyicisi verir. 2026-11-30'da yeni şifrelerle yeniden açıldı; ırk/sınıf yeniden seçildi.
- Yeni hesapta `TB_USER` yetmez, `CHECK_ACCOUNT` satırı da gerekir (yoksa "Account not found").

## 8. Servisleri başlatma
1. Myko sunucusu: `powershell -ExecutionPolicy Bypass -File kopru\myko-baslat.ps1` (LogInServer → GameServer; ~25 sn; portlar 15100, 15001). Günlükler: `oyun-dosyalari\derleme\calistir\login.log`, `game.log`. Durdurma: `kopru\myko-durdur.ps1`.
2. Köprü: `cd kopru && npm run baslat` (ws://127.0.0.1:8081, `/giris` → 15100, `/oyun` → 15001). IP başına en çok 2 oyun oturumu (bu bilgisayar muaf; ayarlar `docs/protokol.md`).
3. Client: `cd client && npm run dev` → **http://localhost:5173/**
4. Uçtan uca deneme: `cd kopru && node src/deneme-myko.ts <hesap> <şifre>` (giriş + sunucu listesi + karakter listesi).

## ⚠ Uyarılar
- **`kopru\sunucu-baslat.ps1` eski resmî 1298 sunucusudur: KULLANILMAZ.** Protokolü Myko'dan farklıdır. Defender'ın "Trojan" uyarısı veren `Ebenezer.exe` de bu pakettendir. 30 Kasım'da yanlışlıkla bu yol denendi; saatler kaybettirdi.
- Myko sunucusu bizim kaynaktan derlediğimiz programdır (`oyun-dosyalari\derleme\calistir\`); Defender bir şey bulmadı. **Defender'ı kapatmak ya da istisna eklemek gerekmez.**
- Giriş ekranında "server listesi geliyor ama Connect'ten sonra geri dönüyor" belirtisi = oyun/giriş sunucusu kapalı ya da veritabanına bağlanamıyor. Önce portlara (15100, 15001) ve `game.log`'a bak; client kodunu değiştirme.

## Dersler ve açık kararlar
- **Canlı veritabanı C:'de durur.** Windows yeniden kurulunca son yedekten sonraki her şey gider. 30 Kasım'da `kingces` karakterinin 19 Kasım sonrası ilerlemesi kayboldu. Kullanıcı kararı: "böyle kalabilir" (2026-11-30).
- **Öneri (kullanıcı kararı bekliyor):** `LILITH_MYKO`'yu her gün E:'ye (`oyun-dosyalari\yedek\`) otomatik yedekleyen zamanlanmış görev. Henüz kurulmadı.
- Ajan hafızası da C:'de; kalıcı olması gereken bilgi `docs/` altına yazılır.
