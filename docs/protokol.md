# Ağ protokolü (Aşama 4) — Myko sunucu kaynağından çıkarıldı

Kaynak: `LILITH_Game-Server` (Myko_Source.rar; `shared/`, `LogInServer/`, `GameServer/`). Karşılaştırma için GPLv3 açık kaynak 1299 sunucusuna da bakıldı
(`Knight-Online-Project-master`, yalnızca "okuyup öğrenme" amacıyla; koddan kopyalama yok).
**Client (KnightOnline.exe) kaynağı yok**: aşağıdakiler *sunucunun* kodudur. Client'ın gerçekte ne gönderdiği henüz bir bağlantı yakalamasıyla doğrulanmadı (bkz. "Doğrulanacaklar").

## 1. Genel yapı
Oyun **iki ayrı sunucuya** bağlanır; ikisi de TCP üzerinde aynı çerçeve biçimini kullanır:

| Sunucu | Port | Görevi |
|---|---|---|
| Login server | **15100** | sürüm sorma, giriş (hesap/şifre), sunucu listesi, haber |
| Oyun sunucusu (Ebenezer) | **15001** (`GameServer.ini` `PORT`) | karakter seçimi ve oyunun kendisi |

(AI sunucusu ve Aujard sadece sunucular arası konuşur; client'ın işi değil.) Tarayıcı TCP açamaz; `kopru/` WebSocket ↔ TCP köprüsü her iki porta da bağlanacak.

## 2. Çerçeve (her iki sunucuda aynı)
```
AA 55 | uzunluk (uint16) | veri (uzunluk bayt) | 55 AA
```
- Sayılar **little-endian**. `veri` = 1 bayt **opcode** + gövde. Uzunluk opcode'u da sayar.
- Üst sınırlar (alma tamponu): login server **256 bayt**, oyun sunucusu **64 KB**. Daha büyük paket gelirse ya da bir paket 4'ten fazla TCP parçasına bölünürse sunucu bağlantıyı keser; bu yüzden köprü her paketi **tek parça** göndermeli.
- Opcode 1 bayttır; tanımlar `shared/packets.h` (`WIZ_*`, oyun sunucusu) ve `LoginSession.h` (`LS_*`, login server).

## 3. Veri tipleri (`ByteBuffer`)
`uint8/16/32/64`, `int8/16/32/64`, `float` (4 bayt) düz little-endian. **Yazı**: önce uzunluk, sonra baytlar (sonlandırıcı yok):
**2 bayt uzunluk (varsayılan, "DByte")**; bazı paketlerde kaynak açıkça `SByte()` çağırır ve uzunluk 1 bayt olur (ör. `WIZ_GAMESTART` isteği, `WIZ_MYINFO` içindeki ad). Bir paketin hangisini kullandığı kaynaktaki `SByte()`/`DByte()` çağrılarından anlaşılır; yanlış seçilirse sunucu bağlantıyı keser. Kodlama ANSI (Windows-1252). `bool` = 1 bayt.

## 4. Şifreleme (`JvCryption`) — yalnızca login server'da
- Sabit "özel anahtar": Myko kaynağında ve açık kaynak sunucuda `0x1207500120128966`; **resmî 1298 sunucu `.exe`'sinde klasik `0x1234567890123456`** (gerçek sunucuyla doğrulandı, bkz. §11). Sunucu rastgele 64 bit **açık anahtar** üretir; `tkey = açık ^ özel`. Kütüphanede `JvSifre(açık, özel)` ve `PaketKanali.sifrelemeyiAc(açık, özel)` ikinci parametre alır.
- Şifre akışı (her iki yönde aynı işlem): `rkey=2157; lkey=(len*157)&0xFF; her i için: çıkış[i] = ((giriş[i] ^ ((rkey>>8)&0xFF)) ^ tkey_bayt[i%8]) ^ lkey; rkey *= 2171` (`rkey` int, taşma serbest).
- Şifreli paketin içi: `[sıra no uint32][opcode][gövde][CRC32 uint32]`; CRC32 başlangıç değeri `-1`, sıra no her paketle +1 (ilk beklenen 1). Sunucu→client yönünde ilk 5 bayt sabit başlık (`FC 1E`, sıra, 0).
- Etkinleşme: login server'a client `LS_CRYPTION (0xF2)` gönderir → sunucu 8 bayt açık anahtarı düz metin olarak yollar ve **bundan sonra** şifreli konuşur.
- **Oyun sunucusu (Myko) hiç şifrelemiyor**: `EnableCrypto()` oyun sunucusunda hiç çağrılmıyor; `WIZ_VERSION_CHECK` cevabındaki iki `uint64` sıfır. Açık kaynak sunucu ise
  sürüm cevabında anahtar verip şifrelemeyi açıyor. Yani **oyun sunucusu paketleri Myko'da düz metin**; client'ımız anahtar `0` ise şifrelemeden, değilse şifreli konuşacak şekilde yazılmalı.
- Büyük paketler (≥500 bayt) isteğe bağlı sıkıştırılır: `WIZ_COMPRESS_PACKET (0x42)` gövdesi = `sıkıştırılmış uzunluk (u32), açık uzunluk (u32), CRC32 (u32), LZF verisi`; içi `[opcode][gövde]`.

## 5. Login server akışı (port 15100)
1. `LS_VERSION_REQ (0x01)` → cevap: `int16 en son sürüm` (DB `VERSION` tablosu; bizde 1299).
2. `LS_DOWNLOADINFO_REQ (0x02)` (`uint16 istemci sürümü`) → cevap: `ftp adresi, ftp yolu (yazı), uint16 indirilecek yama sayısı, yama adları…`. Tarayıcı client'ında yama yok → sayı 0 gelmeli (ya da hiç sorulmaz).
3. `LS_CRYPTION (0xF2)` → cevap: `uint64 açık anahtar` (düz metin), sonrası şifreli.
4. `LS_LOGIN_REQ (0xF3)`: gönderilen `hesap (yazı), şifre (yazı)` → cevap: `uint16 0, uint8 sonuç[, int16 premium (saat; -1 yok), hesap adı (yazı)]` (başarılıysa köşeli kısım gelir).
   Sonuç kodları: 1 başarılı, 2 hesap yok, 3 şifre yanlış, 4 yasaklı, 5 oyunda (cevap ek olarak IP, `uint16 15001`, hesap adı), 6 hata, 0x0F sözleşme, 0x10 OTP, 0xFF başarısız.
5. `LS_SERVERLIST (0xF5)` (`uint16 yankı`) → cevap: `yankı, uint8 sunucu sayısı`, her sunucu için: `lan ip, sunucu ip, sunucu adı (yazılar), int16 oyuncu sayısı (üst sınırı aşarsa -1), int16 sunucu no, int16 grup no, int16 oyuncu üst sınırı, int16 ücretsiz üst sınır, uint8 0, uint8 ekran tipi, Karus kral adı, Karus duyurusu, El Morad kral adı, El Morad duyurusu` (son dört yazı).
6. `LS_NEWS (0xF6)` → cevap: `"Login Notice", uint16 boyut, içerik` ya da `"Login Notice", "<empty>"`.
7. Diğerleri: `LS_KOREAKOLAUNCHER_PING (0x03)` (boş cevap), `LS_OTP (0xFA)`, `LS_OTP_SYNC (0xFD)`, `0xF7` (cevap `uint16 0`) — tek oyunculu/küçük sürümde gerekmeyebilir.

## 6. Oyun sunucusu akışı (port 15001)
Hesap giriş yapmadan yalnızca şunlar kabul edilir (aksi hâlde bağlantı kesilir): `WIZ_VERSION_CHECK`, `WIZ_LOGIN`, `WIZ_KICKOUT`, `XSafe (0xE9)`.
1. **`WIZ_VERSION_CHECK (0x2B)`** → cevap: `uint8 0, uint16 sürüm, uint8 0, uint64 0, uint64 0, uint8 0`.
2. **`WIZ_LOGIN (0x01)`**: `hesap (yazı), şifre (yazı)` → cevap: `int8 ulus[, uint32 0]` — **0 = ulus seçilmemiş, 1 = Karus, 2 = El Morad; −1 başarısız** (Myko'da gerçek çalıştırmada doğrulandı: hesap ulusu 2 → cevap `02 00 00 00 00`).
3. **`WIZ_SEL_NATION (0x05)`** (yeni hesap, ulus seç): `uint8 ulus` (1 = Karus, 2 = El Morad) → cevap `uint8 ulus` (0 = geçersiz).
4. **`WIZ_ALLCHAR_INFO_REQ (0x0C)`**: `uint8 1` → cevap: `uint8 1, uint8 1`, ardından 4 karakter yuvasının her biri için:
   `ad (yazı), uint8 ırk, uint16 sınıf, uint8 seviye, uint8 yüz, uint32 saç, uint8 bölge`, ardından 8 slot için `uint32 eşya no, uint16 dayanıklılık`
   (sıra: baş, göğüs, omuz, bacak, eldiven, ayak, sağ el, sol el). Boş yuva: ad boş, hepsi 0.
5. **`WIZ_NEW_CHAR (0x02)`**: `uint8 yuva(0–3), ad, uint8 ırk, uint16 sınıf, uint8 yüz, uint32 saç, uint8 STR, STA, DEX, INT, CHA` (toplam tam 300, her biri ≥ 50)
   → cevap `uint8 kod` (0 başarılı; diğer kodlar `NEWCHAR_*`).
6. **`WIZ_DEL_CHAR (0x03)`**: `uint8 yuva, ad, kimlik no (yazı)` → cevap `int8 sonuç, uint8 yuva`. *(Myko'da bu paket yoruma alınmış; çalışmıyor.)*
7. **`WIZ_SEL_CHAR (0x04)`**: `hesap (yazı), karakter adı (yazı), uint8 bInit (ilk girişte 1)` → cevap (başarılı):
   `uint8 1, uint8 bInit, uint8 bölge no, uint16 x, uint16 z, uint16 y, uint8 ulus`. Hata kodları: 2 hesap engelli, 3 ad çakışması, 5 bakım, 0 seçilemedi.
8. **`WIZ_GAMESTART (0x0D)`** iki aşamalı; istek gövdesi `uint8 aşama (1 ya da 2), karakter adı (yazı, tek bayt uzunluk)`. `1` gönderilince sunucu sırayla `WIZ_MYINFO (0x0E)` (karakterin tüm verisi), çevredeki oyuncular/NPC'ler
   (`WIZ_USER_INOUT 0x07`, `WIZ_NPC_INOUT 0x0A`), saat (`WIZ_TIME 0x13`), hava (`WIZ_WEATHER 0x14`), görev verisi, duyurular ve en sonda `WIZ_GAMESTART` yollar;
   client haritayı yükleyip `uint8 2` gönderince oyuncu dünyaya girer (`WIZ_USER_INOUT` ile belirir).
9. **`WIZ_MYINFO (0x0E)`** gövdesi (sırayla): `uint16 soket no, ad (yazı, tek bayt uzunluk), uint16 x, uint16 z, uint16 y (×10 ölçekli konum), uint8 ulus, uint8 ırk, uint16 sınıf, uint8 yüz, uint32 saç, uint8 rütbe, uint8 unvan, 0, 0, uint8 seviye, uint16 boş puan, uint64 azami deneyim, uint64 deneyim, uint32 NP, uint32 aylık NP, uint16 klan no, uint8 fame`,
   klan bloğu (klan yoksa `uint64 0, uint16 -1, uint32 0`), `4 bayt (2,3,4,5)`, `HP/azami HP, MP/azami MP, taşıma/azami, STR/STA/DEX/INT/CHA (her biri: değer + eşya bonusu), toplam vuruş, AC, 6 direnç, uint32 altın, uint8 yetki, 2 sıra bayt, 9 bayt skill puanları`,
   sonra tüm envanter yuvaları (`uint32 eşya no, uint16 dayanıklılık, uint16 adet, uint8 bayrak, uint16 kiralık süre`) ve devamı (kaynakta `UserInfoSystem.cpp` `SendMyInfo`). *(Envanter sonrası kuyruk henüz okunmadı.)*

## 7. Oyun içi paketler (Aşama 5'te çıkarılacak)
Tam opcode listesi: `shared/packets.h` (0x01–0x84, `WIZ_MOVE 0x06`, `WIZ_CHAT 0x10`, `WIZ_ATTACK 0x08`, `WIZ_MAGIC_PROCESS 0x31`, `WIZ_ITEM_MOVE 0x1F`, `WIZ_NPC_EVENT 0x20`, `WIZ_MERCHANT 0x68`, …).
Her biri için işleyici `GameServer/*Handler.cpp` içinde; ihtiyaç oldukça çıkarılıp bu belgeye eklenecek.

## 8. Myko'ya özgü: `XSafe` (0xE9) ve ACS
Myko'nun oyun sunucusu, kendi client'ındaki hile koruma bileşeniyle (`lilith.acs`, `LilithACS`) konuşan ek bir paket ailesi taşır (`XSafe`, alt opcode `0xA2…`; kalp atışı `0xA6`, bilgi `0xA3`, tablo özeti `22`…). Önemli bulgular:
- **Client bu paketleri göndermezse atılmayız**: kalp atışı zaman aşımı kodu yoruma alınmış (`User.cpp`: "XSafe_LASTCHECK alive timeout" kapalı; `XSafe_Main` boş).
- Sunucu giriş sonrası bazı **bilgi paketlerini kendiliğinden** `XSafe` olarak yollar (üst-sol bağlantılar, anti-AFK listesi, etkinlik listesi, hesap kaydı vb.); tarayıcı client'ı bunları yok sayabilir.
- Gönderilirse **kontrol edilir**: kalp atışında `md5("1X5" + "10001" + saat + bayrak + HESAPADI)` tutmazsa; `XSafe_General (22)`'de tablo özetleri ya da sabit sürüm yazısı tutmazsa **bağlantı kesilir**. Tarayıcı client'ı bunları hiç göndermeyerek sorundan kaçınır.
- Sonuç: tarayıcı client'ı `XSafe`'i uygulamak zorunda değil; yalnızca gelen `0xE9` paketlerini atlamalı.

## 9. Doğrulanacaklar (client kaynağı olmadığı için)
1. Client'ın login server'a **gerçekte hangi sırayla** ne gönderdiği (özellikle `LS_CRYPTION` kullanılıyor mu, `LS_VERSION_REQ` ilk paket mi). Yöntem: orijinal sunucu `.exe`'leri (`Knight All in one\Untouched Server Files v1298`) + veritabanı yedeği ile yerel bir sunucu kurup bir köprü üzerinden trafik kaydı almak.
2. Oyun sunucusunda anahtar `0` iken client'ın şifreleme açıp açmadığı (kaynaktaki "0 = şifresiz" notu bunu destekliyor ama doğrulanmadı).
3. `LS_SERVERLIST` alanlarının tam tipleri ve `WIZ_MYINFO` envanter sonrası kuyruğu (kaynaktan tam okunup test edilecek).
4. Hangi sunucuyu kullanacağız: Myko sunucu kaynağı (derlemek gerekir, Visual Studio yok) mı, yoksa elimizdeki çalışır `.exe`'ler mi (kaynak yok, ama hazır)? Protokol ikisinde de büyük ölçüde aynı; fark: oyun sunucusu sürüm cevabında anahtar verip vermemesi.

## 10. Uygulama durumu (`kopru/`)
- ✅ `kopru/protokol/` (tarayıcıda ve Node'da çalışır, Node'a özgü şey kullanmaz): `crc32.ts`, `jvSifre.ts` (elle hesaplanmış vektörlerle test edildi), `ikili.ts` (okuyucu/yazıcı), `kanal.ts` (çerçeve + şifreli/düz kanal), `opcode.ts`.
- ✅ `kopru/src/kopru.ts`: WebSocket ↔ TCP köprüsü; baytları anlamadan taşır. Güvenlik: hedefler yalnızca ayardaki yollara (`/giris` → 15100, `/oyun` → 15001) bağlı; yalnızca `127.0.0.1`'de dinler; `Origin` yalnızca yerel adreslerden kabul. Çalıştırma: `cd kopru && npm run baslat`.
- ✅ **IP başına oyun oturumu sınırı** (`kopru/src/ipSiniri.ts`): aynı IP'den aynı anda en çok **2** `/oyun` bağlantısı (karakter seçim ekranı da sayılır). Sınır köprüdedir, çünkü GameServer herkesi `127.0.0.1` görür. 3. bağlantı oyun sunucusuna hiç ulaşmadan WebSocket kapanış kodu **4001** (neden = sınır sayısı) ile kapatılır; client "Giriş Reddedildi" kutusu gösterir. Ayarlar (ortam değişkeni): `KOPRU_IP_SINIRI` (2; 0 = kapalı), `KOPRU_IP_SINIRI_YEREL=1` (sınır `127.x`/`::1` için de uygulanır; **varsayılan: bu bilgisayar muaf**, test için açılır), `KOPRU_VEKIL_GUVEN=1` (yalnız ters vekil arkasında: IP, `X-Forwarded-For`'un son girdisinden). **Dikkat:** köprü bir ters vekilin arkasına konur da `KOPRU_VEKIL_GUVEN=1` verilmezse herkes `127.0.0.1` görünür ve sınır işlemez. Yarım kalan oturum sınırda yer tutmasın diye `/oyun` bağlantısına 30 sn'de bir ping atılır, cevapsızsa kapatılır.
- ✅ Testler (`npm test`, 16 adet): protokol birimleri + köprü + köprü üzerinden sahte login server ile uçtan uca. Sahte sunucu C++ koduna göre ayrıca yazıldı (kanal.ts'i kullanmıyor).
- ✅ Gerçek (resmî 1298) sunucularla deneme yapıldı: giriş, sunucu listesi, haber, oyun sunucusu sürüm/şifreleme/giriş çalıştı (§11). ⚠ Defender Ebenezer.exe'yi Trojan olarak işaretledi; o programlar artık çalıştırılmıyor.
- ⬜ Sonra: oyun sunucusu akışı (sürüm → giriş → karakter listesi → karakter seç → `GAMESTART`), `WIZ_MYINFO` ayrıştırıcı, mevcut tek oyunculu oyuna bağlama.

## 11. Gerçek sunucu doğrulaması (resmî 1298 `.exe` sunucuları, 2026-11-16)
Sunucular `Knight All in one\Untouched Server Files v1298` içindeki programlardır (kopyası `oyun-dosyalari\sunucu-1298`, SQL Express'te `KN_online` + kullanıcıya özel ODBC kaydı ile).
Köprü üzerinden **kendi protokol kütüphanemizle** (`kopru/src/deneme-giris.ts`) denendi. **Bu sunucu Myko'dan farklıdır; bulgular aşağıda, Myko için §5–6 geçerlidir.**

**Login server (15100) — bu sürümde:**
- **Şifreleme yok**: `0xF2` (`LS_CRYPTION`) ve `0x03` tanınmaz, sunucu bağlantıyı kapatır. Bütün paketler düz gider.
- **Yazılar 2 baytlık uzunlukla** (`05 00 "admin"`). 1 baytlık uzunlukla gönderilen giriş paketi bağlantıyı kapattırır.
- `0x01` sürüm → `i16 1299`. `0x02` indirme bilgisi (`u16 sürüm`) → `yazı ftp adresi, yazı yol, u16 yama sayısı`.
- `0xF3` giriş (`yazı hesap, yazı şifre`) → yalnızca **`u8 sonuç`**: 1 başarılı, 2 hesap yok, 3 şifre yanlış (Myko'daki gibi baştaki `u16 0` ve hesap adı yok).
- `0xF5` sunucu listesi (`u16 yankı`) → `u8 sayı`, her sunucu için `yazı ip, yazı ad, i16 oyuncu` (Myko'nunki çok daha uzun, §5).
- `0xF6` haber → `yazı başlık, yazı metin`.

**Oyun sunucusu (15001):**
- `0x2B` sürüm kontrol (boş gövde) → cevap **LZF ile sıkıştırılmış `0x42` paketi** içinde gelir: `u16 sıkıştırılmış uzunluk, u16 açık uzunluk, u32 CRC (0), LZF verisi`; açılınca `[0x2B] u16 sürüm (1298), u64 açık anahtar, u8 sayaç`. Gerçek yakalama `protokol.test.ts` içinde test verisi olarak duruyor.
- Şifreleme: yukarıdaki açık anahtar + **klasik özel anahtar `0x1234567890123456`** ile açılır; client→sunucu biçimi `[sıra u32][opcode][gövde][CRC32]` (sıra no 0 ya da 1 kabul edildi), aynen §4. Yanlış anahtar/biçimde sunucu **sessiz kalır**.
- Yazılar burada da **2 baytlık uzunluk**: `0x01` giriş (`yazı hesap, yazı şifre`) → `i8 sonuç` (0 başarılı; 1 baytlık uzunlukla gönderilince `0xFF` = başarısız). Aujard kaydında `ACCOUNT_LOGIN('admin','admin')` göründü, yani istek veritabanına kadar ulaştı.
- `0x0C` tüm karakter bilgisi → hep **172 bayt**: `01` + 171 sıfır (istek gövdesi ne olursa olsun; hesapta `Can_SnoxD` karakteri olmasına rağmen). **Çözülmedi** — Aujard'ın `LOAD_CHAR_INFO` çağrısı bu veritabanında (parametre `@nRet`) farklı olabilir ya da 1298 liste biçimi ayrı. Sonraki adım.
- `0x05` ulus seç (`u8 1`) → `u8 0`.

**Güvenlik notu:** Çalıştırma sırasında Windows Defender `Ebenezer.exe` kopyasını **Trojan:Win32/Bitrep.B** (itibar tabanlı tespit, ciddiyet yüksek) olarak işaretledi; ilk çalıştırmalarda (yaklaşık 10 dakika) engellemedi, sonradan engelledi. Doğrulayamadığımız için bu programlar bir daha çalıştırılmayacak (`kopru/sunucu-baslat.ps1` varsayılan olarak reddeder). Protokol bulgularının geri kalanı için Myko sunucu **kaynağı** derlenip kullanılmalı.
**Sunucuyu başlatma sırası** (bilgi olarak): billing → AI → **Ebenezer** → Aujard → login. Aujard, Ebenezer'den önce açılırsa "Main Shared Memory Initialize Fail" verip kapanır.

## 12. Myko sunucusuyla gerçek doğrulama (kaynaktan DERLENEN sunucu, 2026-11-16)
Myko sunucusu (`LILITH_Game-Server`) Visual Studio 2022 Build Tools ile **kaynaktan derlendi ve yerelde çalıştırıldı**; köprü üzerinden `kopru/src/deneme-myko.ts` ile denendi. Derleme/çalıştırma adımları: `docs/sunucu-derleme.md`. Defender derlenen dosyalarda bir şey bulmadı.

**Login server (15100, Myko):** `0x01` → `i16 1098`; `0xF2` → `u64 açık anahtar` (sonrası şifreli, **Myko özel anahtarı `0x1207500120128966`**, bizim `JvSifre` varsayılanı); `0xF3` (`yazı hesap, yazı şifre`, DByte) → `u16 0, u8 1, i16 premium(-1), yazı hesap`;
`0xF5` (`u16 yankı`) → `u16 yankı, u8 sayı`, sunucu: `yazı lanIp, yazı ip, yazı ad, i16 oyuncu, i16 no, i16 grup, i16 üst sınır, i16 ücretsiz sınır, u8 0, u8 ekran, yazı Karus kral, Karus duyuru, El Morad kral, El Morad duyuru` (§5 ile birebir). `0xF6` haber: `yazı başlık, u16 boyut, içerik…`.

**Oyun sunucusu (15001, Myko) — tam akış çalıştı, şifreleme YOK (anahtarlar 0):**
1. `0x2B` (boş) → `u8 0, u16 2369 (oyun sürümü), u8 0, u64 0, u64 0, u8 0`.
2. `0x01` giriş (`yazı hesap, yazı şifre`) → `i8 ulus, u32 0`; ardından sunucu kendiliğinden `0xC0 (01 02 01)` yollar.
3. `0x0C` (`u8 1`) → `u8 1, u8 1`, her yuva: `yazı ad (**u16 uzunluklu**), u8 ırk, u16 sınıf, u8 seviye, u8 yüz, u32 saç, u8 bölge`, 8 × `u32 eşya no, u16 dayanıklılık`, … (boş yuva: ad uzunluğu 0 ve sıfırlar). Gerçek: `Lilith`, ırk 13, sınıf 206, seviye 65, yüz 6, bölge 21 — veritabanıyla birebir.
4. `0x04` karakter seç (`yazı hesap, yazı karakter, u8 bInit=1`, **DByte**) → önce `0x54 (4 bayt)`, sonra `0x04`: `u8 1 (başarılı), u8 bölge 21, u16 x, u16 z, u16 y (konum/10), u8 ulus`; ardından `0x6A`.
5. `0x0D` aşama 1 (`u8 1, yazı karakter` **SByte**) → sunucu sırayla: `0x0E` (`WIZ_MYINFO`, 1596 bayt), `0x5E`, çeşitli `0xE9` (XSafe, **yok sayılmalı**), `0x16`, `0x69`, `0x1D` (NPC/oyuncu bölge listeleri), `0x81`, `0x2E` (duyurular), `0x13` (saat: `u16 yıl, ay, gün, saat, dk…`), `0x14` (hava), `0x64`, `0x2E` (GM listesi), `0x0D` (boş — "oyun başladı"), `0xC4` (karşılama mesajı).
6. `0x0D` aşama 2 (`u8 2, yazı karakter`) → `0x1F`, `0xE9`'lar, `0x5F`… ; oyuncu dünyaya girer.
`WIZ_MYINFO` gövdesinin başı gerçek veriyle doğrulandı: `u8 1, u8 0, yazı ad (SByte: 06 "Lilith"), u16 x, z, y, u8 ulus (2), u8 ırk (13), u16 sınıf (206), u8 yüz, u32 saç, …` (alan alan çözümü sonraki iş).

**Düzeltme (önceki sürümlerdeki hata):** yazıların varsayılan uzunluğu 2 bayttır (§3). Kütüphane varsayılanı buna göre düzeltildi.

## 13. Tarayıcı client'ına bağlanma (2026-11-16)
- `client/src/ag/sunucu.ts`: köprü üzerinden tam akış (giriş sunucusu → oyun sunucusu → karakter → oyuna giriş), `kopru/protokol/` kütüphanesini doğrudan kullanır (Vite `fs.allow`, `allowImportingTsExtensions`).
- `client/src/oyun/sunucuVerisi.ts`: `WIZ_MYINFO` verisini `Oyuncu` nesnesine uygular (seviye, deneyim, statlar, can/mana, altın, giyili/çanta eşyaları, ad, Moradon'da konum).
- Kullanım: köprü (`kopru: npm run baslat`) + Myko sunucusu (`kopru/myko-baslat.ps1`) + `client: npm run dev` çalışırken oyun sayfasında konsoldan `await ke.sunucuyaBaglan('<hesap>', '<şifre>')`. Otomatik deneme: `client/scripts/sunucuTesti.mjs`.
- Gerçek tarayıcıda doğrulandı: sunucudaki `Lilith` (seviye 65, 2.087.207 altın, 5 giyili parça) oyuncuya yansıdı, ekranda ad/seviye/can/mana/deneyim doğru.
- Henüz yok: giriş/karakter seçim ekranı, canlı bağlantı (çevre oyuncuları/NPC, hareket, sohbet), tüm eşyaların listesi.

## 14. Canlı dünya (Aşama 5, 2026-11-16) — gerçek Myko sunucusuyla doğrulandı
Kaynak: `GameServer/CharacterMovementHandler.cpp`, `Npc.cpp`, `UserInfoSystem.cpp`, `RegionHandler.cpp`, `FundamentalMethods.cpp`. Kütüphane: `kopru/protokol/paketler.ts`, `hareket.ts`; testler gerçek yakalamalarla (`ornekler/myko-oyun-ici.json`, `myko-iki-oyuncu.json`).
- **Kalp atışı gerekmez:** oyunda hiçbir şey göndermeden 20+ sn bağlı kalındı; sunucu atmadı.
- **Bölgeler:** harita 48 m'lik bölgelere ayrılır; oyuncu kendi bölgesi + çevresindeki 8 bölgeyi (3×3) görür. Bölge değişince sunucu yeni listeleri yollar.
- **Canavar/NPC (sunucu → client):** `0x1D` liste (`u16 adet`, her biri `u16 id` + kayıt), `0x0A` giriş/çıkış (`u8 tür: 1 giriş, 2 çıkış, 3 yeniden doğuş; u16 id; kayıt`), `0x0B` hareket (`u8 1, u16 id, x/z/y ×10, u16 hız ×10`; konum = **varılacak yer**, istemci o hızla yürür). Kayıt: `u16 protoNo (K_NPC sSid), u8 tür (1 canavar, 2 NPC), u16 resimNo (model), u32 satışGrubu, u8 tip, u32 0, u16 boyut, u32 silah1, u32 silah2, u8 ulus, u8 seviye, x/z/y ×10 (u16), u32 kapıAçık, u8 nesneTürü, u16, u16, i16 yön (derece)`. Tip 15 (kışla/kale) farklıdır, desteklenmiyor.
- **Başka oyuncular (sunucu → client):** `0x16` liste (`u16 adet`, her biri `u8 0, u16 id` + kayıt), `0x07` giriş/çıkış (`u16 tür, u16 id`, çıkış değilse kayıt), `0x06` hareket (`u16 id, x/z/y ×10, i16 hız ×10, u8 yankı`). Oyuncu kaydı (yazılar 1 baytlık uzunluk): `ad, u8 ulus, 0, 0, u16 klanNo, u8 fame`, klan bloğu (klansız 14 bayt sıfır/−1; klanlı: `u16 ittifak, ad, u8 derece, u8 sıra, u16 işaret sürümü, u16 pelerin, 3 bayt renk, 0, u8 bayrak`), `u8 seviye, u8 ırk, u16 sınıf, x/z/y, u8 yüz, u32 saç, u8 canDurumu, u32 anormalDurum, … u8 yetki …, i16 yön, … 15 görünür eşya (u32 no, u16 dayanıklılık, u8 bayrak: gövde, bacak, kask, eldiven, ayak, omuz, sağ el, sol el, kanat, kostüm×4, peri, dövme), u8 bölge, …`. 201 baytlık gerçek kayıt tam çözüldü.
- **Kendi hareketimiz (client → sunucu, `0x06`):** `u16 varış x,z,y ×10, i16 hız ×10, u8 yankı (1 başladı, 3 sürüyor, 0 durdu), u16 şimdiki x,z,y ×10`. Kurallar (aksi hâlde bağlantı kesilir/şehre gönderilir): yankı yalnızca 0/1/3; yankı≠0 iken hız 0 olamaz; art arda iki "durdu" yasak; hız sınırı 45 (savaşçı/büyücü/rahip 67, haydut 90). Sunucu **konumu istemciden alır** (varışa taşır); sunucu hareketi bölgedekilere, **kendimize de**, yayınlar (kendi kimliğimizi yok sayarız). `HareketGonderici` bu kurallara göre yazıldı ve gerçek sunucuda doğrulandı: başla (1) → saniyede bir sürüyor (3) → dur (0), atılmadık; izleyen oyuncu aynı diziyi 4,5 m/sn hızla aldı.
- **Görünüm değişimi (`0x2D`, sunucu → client):** bölgedeki oyuncu giyince/çıkarınca/silahsızlaştırılınca `u16 soket no, u8 yuva (1 kask, 4 gövde, 5 omuz, 6 sağ el, 8 sol el, 10 bacak, 12 eldiven, 13 ayak), u32 eşya no (0 = boş), u16 dayanıklılık` (değiştirene gitmez; kaynak `User.cpp UserLookChange`, gerçek yakalamayla doğrulanmadı).
- **Dönüş (`0x09`, iki yönde):** istek `i16 θ×100` (θ radyan, yön = (sin θ, cos θ)), bölgeye yayın `u16 soket no, i16 θ×100` (gönderene gitmez). Client dururken yön değiştiyse en çok 4 sn'de bir yollar (`hareket.ts`: `donusIstegi` / `donusPaketi`).
- **GM'ler görünmez:** yetki 0 olan karakter (Lilith) başkalarına yayınlanmaz (kendi hareketi ve girişi bölgedekilere gitmez; o başkalarını görür). İki oyunculu testte bu yüzden yürüyen taraf normal oyuncu (`KoTest`), izleyen Lilith'tir.
- **Yeni karakter** otomatik "Human" klanına (15001) katılır; karakter oluşturma: `0x02` (`u8 yuva, ad, u8 ırk, u16 sınıf, u8 yüz, u32 saç, u8×5 stat (toplam 300, her biri ≥ 50)`) → `u8 kod` (0 başarılı). Geçerli çiftler: ırk 12/13 + sınıf 201–204 (El Morad), ırk 11 + 201, vb. (`NewCharValid`).
- **Test hesabı (yalnızca yerel veritabanı):** giriş için `TB_USER` + `CHECK_ACCOUNT` + `ACCOUNT_PREMIUM_DATA` satırları gerekir (`LoadPremiumServiceUser` yoksa karakter seçimi sessizce başarısız olur). `kotest1` hesabı bu şekilde eklendi; betikler `kopru/src/iki-oyuncu-testi.ts`, `yuruyen-oyuncu.ts`.
- **Sunucu kaydındaki "Lisans Bitti":** Myko kaynağı tarih kilidi (01.06.2025) yazdırır ama sonucu kullanılmaz; yalnızca gürültü.

## 15. Savaş (Aşama 5, 2026-11-17) — gerçek Myko sunucusuyla doğrulandı
Kaynak: `GameServer/AttackHandler.cpp` (`CUser::Attack`, `Regene`), `User.cpp` (`SendTargetHP`), `UserLevelExperienceSystem.cpp`. Kütüphane: `kopru/protokol/savas.ts`; testler gerçek yakalamalarla (`ornekler/myko-savas.json` — Lilith tek vuruşta öldürür; `myko-savas-kotest.json` — seviye 1 KoTest karşılıklı savaşır, seviye atlar).
**İlke: isabeti, hasarı, ölümü ve ödülü SUNUCU belirler.** İstemci yalnızca saldırı ister ve sonuçları gösterir.
- **Saldırı isteği (client → sunucu, `0x08`):** `u8 tür (1), u8 sonuç (0), i16 hedef kimliği, i16 gecikme, i16 mesafe, u8 0`. Sunucu şunlara bakar ve uymazsa **sessizce yok sayar**: gecikme ≥ silahın `Delay`'i (eşya tablosu; kılıç 114; elde silah yoksa ≥ 100), mesafe ≤ silahın `Range`'i (kılıç 10, Raptor 20, **hançer 5**, bazı asalar 8), iki saldırı arası ≥ 0,9 sn, gerçek uzaklık menzilde. İstemci `silah.gecikme + 10` ve `min(10, silah Range)` yollar (2026-12-05'e kadar hep 10 yollanıyordu: hançerle R saldırısı hiç işlemiyordu).
- **Hedef bilgisi:** istek `0x22` (`u16 id, u8 yankı=1`); cevap `0x22`: `u16 id, u8 yankı, i32 azami can, i32 can, i16 hasar (EKSİ işaretli: −7 = 7 hasar), u16 vuran kimliği, u8 tür (1 canavar, 2 NPC, 3 bot, 4 oyuncu)`. Her vuruştan sonra sunucu bunu bize yollar (hasar ≠ 0).
- **Saldırı sonucu (sunucu → bölge, `0x08`):** `u8 tür, u8 sonuç (0 ıska, 1 isabet, 2 hedef öldü), u16 saldıran, u16 hedef` (oyuncu saldırısında sonda ek `u8`). Canavar bize saldırınca `saldıran` = canavar kimliği, `hedef` = bizim soket numaramız.
- **Kendi canımız (`0x17`):** `i16 azami, i16 can, u16 vuran (0xFFFF = kimse)`; hasar = önceki − yeni.
- **Ölüm (`0x11`):** `u16 id` (canavar ya da oyuncu). **Deneyim (`0x1A`):** `u8 1, u64 yeni toplam`. **Seviye (`0x1B`, bölgeye):** `u16 id, u8 seviye, i16 boş puan, u8 boş skill puanı, u64 azami deneyim, u64 deneyim, i16 azami/can, i16 azami/mana, u32 azami/ağırlık`. **Ağırlık (`0x54`):** `u32`. **Silah/zırh dayanıklılığı (`0x38`):** `u8 yuva, u16 değer`.
- **Ganimet:** ölünce `0x23` (`u16 canavar, u32 torba no, u8 12`) gelir; torba `0x24` ile açılır, `0x26` ile alınır (sonraki adım).
- **Yeniden doğma:** istek `0x12` (`u8 1`); sunucu canı doldurur (`0x17`) ve `0x12` ile yeni konumu yollar (`u16 x, z, y ×10`; Moradon başlangıç ≈ 265, 304).
- **Canavar sunucuda yeniden doğunca** aynı kimlikle `0x0A` (giriş) yollanır; istemci ölü canavarı canlandırır.
- **İstemci (`client/src/oyun/sunucuDunyasi.ts`, `main.ts`):** sunucu canavarına vuruşta yerel hasar hesaplanmaz, `0x08` yollanır; sonuçlar sunucudan gelir. Tarayıcıda doğrulandı: vuruş, ıska, canavarın karşı vuruşu, canavarın ölümü, seviye atlama (2→3), oyuncunun ölümü ve sunucudan yeniden doğma. Skill'ler ve ganimet toplama henüz bağlı değil.

## Skill (WIZ_MAGIC_PROCESS, 0x31) ve MP (WIZ_MSP_CHANGE, 0x18)

İstek ve yanıt aynı yapıdadır: `u8 komut, u32 skillNo, u16 kullanan, u16 hedef, 7 × i16 veri`.
Komutlar: 1 hazırlama, 2 uçuş, 3 etki (client'ın gönderdiği ve başarıda sunucunun yaydığı), 4 başarısız, 5 buff türü, 6 iptal.
- Canavara skill (Type 1): `komut=3, kullanan=kendi soket no, hedef=canavar no`. Sunucu MP'yi düşer (0x18), hasarı 0x22 ile bildirir, çevreye 0x31 komut 3 yayar.
- Buff (Type 4, Sprint/Defense): `hedef=kendimiz`. Kabulde 0x18 ile MP düşer, 0x31 komut 3 gelir; client buff'ı o zaman başlatır.
- Hata: komut 4, `veri[3]` = −100…−104 (bkz. `BECERI_HATALARI` in `kopru/protokol/beceri.ts`).
- **Etki kalktı (2 bayt):** `u8 5, u8 buff türü` (MAGIC_TYPE4.BuffType; 100 sürekli iyileştirme, 200 sürekli hasar bitti). Süre dolunca ve Cure / bless of God ile temizlenince gelir; client o türden buff simgesini ve etkisini kaldırır (`bitenBuffTuru`).
- 0x18: `i16 enCokMana, i16 mana`.
Canlı test (kotest): Stroke (201001) MP 19→17, 10 hasar; Sprint (201002) MP 24→19, buff aktif. Test betiği: `client/scripts/beceriSunucuTesti.mjs`.

## National Point değişimi (0x2A)

- Sunucu → client: `u8 alt, …`; alt `1` = National Point: `u32 puan, u32 aylık puan, u32, u32` (alt `2` = Manner, işlenmiyor). Kaynak: `UserLoyaltySystem.cpp` `SendLoyaltyChange`. GM `+np <ad> <miktar>` ile denenir.

## Ganimet (0x23 düşme, 0x24 kutu açma, 0x26 alma)

- Canavar ölünce sunucu `0x23` yollar: `u16 canavar kimliği, u32 torba no, u8 12`. Client kutuyu canavarın yerine koyar ve hemen `0x24` ile içeriği ister. Son bayt `13` = **zarlı kutu** (sunucu yamaları `werewolf-zar.patch` + `zar-genel.patch`): client içeriği İSTEMEZ, ancak oyuncu kutuyu açınca ister (zar o anda atılır). Son baytı başka kullanan yer yok; parti üyeleri aynı paketi alır.
- **Zar düşüşü** (kullanıcı kararı, 2026-12-04): sonuç client'a gönderilmez ve hiçbir yerde gösterilmez. Canavarın normal ganimeti varsa kutu zarlı düşer (`13`), zar kutuyu ilk açan oyuncunun `0x24`'ünde atılır, kazanılırsa eşya kutuya eklenir. Normal ganimeti yoksa zar ölüm anında atılır: kaybederse kutu çıkmaz, kazanırsa normal kutu (`12`) düşer. Bir canavarda birden çok zar olabilir (`zar-coklu.patch`): her biri kendi eşiği ve oranıyla bağımsız atılır, tutan her biri kutuda ayrı yer alır (kutu toplam 8 yer; normal ganimet 8 yeri de doldurmuşsa bekleyen zar atılamaz).
- Ayar tablosu **`ZAR_DUSUSU`** (LILITH_MYKO; kurulum `araclar/sunucu/zar-dususu.sql`), anahtar (`sSid`, `sSira`), canavar türü başına en çok 8 satır (`zar-coklu-2026-12-04.sql`): `sSid` (K_MONSTER numarası), `sSira` (canavar içindeki sıra, 1–255; sayacın anahtarı, satır silinse de değişmez), `sEsik` (kaçıncı kesimde bir zar, ≥ 1), `sOran` (1–10000 zarda kazanan üst sınır; 2500 = %25, 50 = %0,5), `iEsya1`…`iEsya8` (ödül eşyaları, 0 = boş; kazanınca biri rastgele; ITEM'de olmayan atlanır). Değişince GM `/reloaddrops`. Sayaç satır başına bellekte: yeniden başlatınca sıfırlanır. Yeni ödül eşyasının client'ta adı/modeli için `npm run tum-esyalar` + `npm run silahlar` (eşya `tum.json`'a girmeli).
- `0x24` (client→sunucu): `u32 torba`. Cevap: `u32 torba, u8 dolu, 8 × (u32 eşya no, u16 adet)`. Noah, eşya numarası `900000000` olarak gelir (adet = miktar).
- `0x26` (client→sunucu): `u32 torba, u32 eşya no, u16 kutudaki yuva`. Cevap (kod 1): `u8 kod, u32 torba, i8 çanta yuvası (Noah'ta −1), u32 eşya, u16 adet, u32 toplam Noah, u16 kutu yuvası`; ardından `0x54` ağırlık. Kod 0 hata, 6 ağırlık yok, 2 parti Noah (adet yok), 3 = partide biri eşya aldı (bütün üyelere: `u32 torba, u32 eşya, u16 uzunluk + alan adı, u16 kutu yuvası`), 4 = alan kişiye "eşya başkasına gitti" (gövde yok). Sunucu "kutu kalktı" paketi yollamaz: client kutuyu bu cevaplardan boşaltıp içi bitince hemen sahneden kaldırır (partide gerçek sunucuda doğrulandı, 2026-12-04).
- Çanta yuvası 0–27 = envanter dizisi (14. yuvadan sonrası; sunucudaki `bDstPos − 14`). Yığınlı eşyada (ok, iksir) gelen adet toplam adettir.
- Eşya tablosu: sunucu her eşyayı düşürebildiği için `npm run tum-esyalar` tüm Item_Org_us.tbl'yi (5.332 eşya, 1.943 simge) `esya/tum.json` yapar; tabloda olmayan numara "Item <no>" yer tutucusuyla çantada yuva tutar.
Canlı test (kotest): Noah, "Low Quality Gem" ve "Arrow x20" alındı; envanter ve Noah sunucuyla uyumlu. Betik: `client/scripts/ganimetSunucuTesti.mjs`.

## Eşya taşıma (0x1F)

- İstek: `u8 1, u8 yön, u32 eşya (yuvadaki eşyanın TAM numarası), u8 kaynak yuva, u8 hedef yuva`. Yön: 1 çanta→giyili, 2 giyili→çanta, 3 çanta→çanta, 4 giyili→giyili. Çanta yuvası 0–27, giyili yuva 0–13.
- Cevap: başarısız `01 00`; başarılı `01 01` + karakter özeti (hasar, savunma, azami ağırlık/can/mana, stat ekleri (int16), 6 direnç…); ardından `0x54` ağırlık.
- `01 02` + aynı özet: taşıma cevabı DEĞİL, değer yenilemesi (buff, seviye vb.). Client bekleyen taşımayı onaylamaz, yalnız değerleri günceller.
- Client iyimser davranır: hamleyi hemen uygular, `01 00` gelirse önceki hale döner (ör. Warrior'a uymayan eşya giyilemez). Sıralama (type 2) isteği çantayı yeniden dizdiği için kullanılmaz.
- Eşya numarasının son 3 hanesi yükseltme koduyla gelir; istekte yuvadaki tam numara (`sunucuNo`) gönderilmelidir.

## Sohbet (0x10) ve özel alıcı (0x35)

- İstek: `u8 tür, u16+mesaj` (tür: 1 genel, 3 parti, 5 bağırma, 6 klan; en çok 128 karakter). Genel sohbet yalnız yakındaki oyunculara gider; gönderen de kendi mesajını geri alır.
- Gelen: `u8 tür, u8 ulus, i16 gönderen, u8+ad, u16+mesaj, i8 rütbe, u8 sistem`.
- Özel mesaj: önce `0x35: u8 1, u16+ad` (cevap `u8 1, i16 sonuç`; 0 = çevrimdışı), sonra tür 2 ile `0x10`. Sunucu yalnız alıcıya yollar, gönderen yankı almaz (client "[To ad]" satırını kendisi yazar).
Canlı test: tarayıcı (kotest) ↔ ikinci oyuncu (kotest1) genel ve özel mesaj. Betik: `client/scripts/sohbetSunucuTesti.mjs`.

## NPC mağazası (0x21)

- Satın alma: `u8 1, i32 satış grubu, u16 NPC kimliği, u8 adet, her eşya: i32 eşya, u8 çanta yuvası, u16 adet, u8 sayfa, u8 sayfadaki sıra (0–23)`. Satış: `u8 2, i32 grup, u16 NPC, u8 adet, her eşya: i32 eşya, u8 çanta yuvası, u16 adet` (yığının tamamı; fiyat = alış fiyatı / 6, satış yüzdeli premiumda / 4; 0 olabilir).
- **Bölge vergisi** (yalnız Noah ile **alışta**; satışta ve National Point dükkânında yok): `0x5E` alt 1'deki tarife `t` (10 vergisiz, `t ≤ 20`) → istek satırı başına `tutar ± tutar × |t − 10| / 100` (tamsayı bölme). Moradon/Arena ve Delos tarifesi kuşatma tablosundan (tablo boş → 10), ulus bölgelerinde `10 + KING_SYSTEM.byTerritoryTariff` (şu an 0). Beş eşya vergisiz. Sunucu her istekte ayrıca vergisiz fiyatı karşılayan Noah ister (indirimde de). Client: `vergiliTutar` (kopru/protokol/magaza.ts). Sunucu tutarsızlığı: bölge 18, 28, 29'da ulus vergisi alınır ama `0x5E` hep 10 bildirir (vergi 0 iken fark yok). Canlı doğrulandı (Moradon, tarife 10: ekranda 25.200 = alınan 25.200).
- Cevap: başarıda `u8 1, u32 toplam Noah, u32 işlem tutarı, u8 grup`; hatada `u8 0, u8 kod` (1 genel, 2 geçersiz, 3 Noah yetmiyor, 4 ağırlık). Ardından `0x54` ağırlık.
- Sunucu NPC'nin tipini, satış grubunu ve ≤ 11 m menzili doğrular; NPC kimliği sunucunun NPC listesinden (0x1D, tür ≠ 1) gelir. Client yerel NPC'yi sunucudakiyle K_NPC numarası + en yakın konum (≤ 5 m) ile eşler.
Canlı test (kotest): Arrow alım/satım, Noah ve envanter sunucuyla uyumlu. Betik: `client/scripts/magazaSunucuTesti.mjs`.

## Stat puanı (0x28) ve otur/kalk (0x29)

- Stat harca: `u8 stat (1 STR, 2 STA, 3 DEX, 4 INT, 5 CHA)`. Cevap: `u8 stat, u16 yeni değer, u16 azami can, u16 azami mana, u16 vuruş, u32 azami ağırlık, u16 can, u16 mana`. Puan yoksa/stat azamideyse sunucu cevap vermez.
- Otur/kalk: `u8 1, u32 durum` (1 ayakta, 2 oturuyor); bölgeye `u16 oyuncu, u8 tür, u32 durum` olarak yayılır. Sunucu oturma sırasında yenilenmeyi hızlandırır.
Betik: `client/scripts/statSunucuTesti.mjs`.

## Banka / depo (0x45)

- Sunucu, bankayı hedeflenen (0x22 ile seçilen) banka NPC'sine göre açar; NPC ≤ 11 m olmalı. Client önce `0x22` (NPC kimliği), sonra `0x45: u8 1` yollar.
- Açılış cevabı: `u8 1, u8 1, u32 bankadaki Noah` + 192 yuva (8 sayfa × 24) × 17 bayt (`u32 eşya, u16 dayanıklılık, u16 adet, u8 bayrak, u32 benzersiz no, u32 bitiş`).
- Yatır (2) / çek (3): `u8 işlem, u16 NPC, u32 eşya (Noah = 900000000), u8 sayfa, u8 kaynak yuva, u8 hedef yuva, u32 adet`. Cevap `u8 işlem, u8 sonuç` (1 başarılı). Client değişikliği ancak onaydan sonra uygular.
Canlı test (kotest): Noah ve eşya yatır/çek. Betik: `client/scripts/bankaSunucuTesti.mjs`.

## Karakter oluşturma (0x02) ve ulus seçimi (0x05)

- İstek: `u8 yuva (0–3), u16+ad, u8 ırk, u16 sınıf, u8 yüz, u32 saç, 5 × u8 (STR STA DEX INT CHA)`. Cevap: tek bayt (0 başarılı; 1 yer yok, 2 geçersiz, 3 ad alınmış, 4 DB hatası, 5/6 ad yasak, 7–9 ırk/sınıf, 10 puan kalmış, 11 stat < 50).
- Kurallar (sunucu doğrular): stat toplamı tam 300 ve her stat ≥ 50; ırk 1 → yalnız Warrior; 2 → Rogue/Priest; 3 → Mage; 4 → Mage/Priest; 11 → Warrior; 12 ve 13 → dört sınıf. Sınıf kodu = ulus × 100 + meslek (1 Warrior, 2 Rogue, 3 Mage, 4 Priest). Karus ırkları 1–4, El Morad 11–13.
- Başlangıç statları sınıfa göre sabit (Warrior 65/65/60/50/50, Rogue 60/60/70/50/50, Mage 50/50/70/70/50, Priest 50/60/60/70/50) ve 10 bonus puan dağıtılır.
- Yeni hesapta (ulus 0) ilk karakterden önce `0x05: u8 ulus` yollanır; ulus bir daha değişmez, hesap yalnız o ulusun ırklarını açabilir.
Client: `client/src/arayuz/karakterOlustur.ts` (oyunun `re_ka_charactercreate` / `re_el_charactercreate` pencereleri). Test: `client/scripts/olusturTesti.mjs`.

## Süreli büyüler (0x31): hazırlama → uçuş → etki

CastTime > 0 olan skill'lerde (Mage Flash/Shiver/Flame…, Priest Tiny healing…) client sırayla yollar: `komut 1` (hazırlama, sunucu hemen yankılar), CastTime × 100 ms sonra `komut 2` (uçuş), ardından `komut 3`: uçan efekti olmayan büyüde HEMEN (orijinal `SuccessCast`; ölçüm: hazırlık animasyonu biter → hasar cevabı 2–9 ms), uçan efektlide mermi hedefe varınca (0,25–0,7 sn), hazırlıklı yakın dövüş skill'inde (tip 1) 0,35 sn sonra. `komut 3` (etki: MP düşer 0x18, hasar/iyileştirme/ölüm paketleri gelir). Doğrudan `komut 3` yollanırsa cevap gelmez. Hazırlıklı skill ve okçuluk başlarken karakter DURUR (orijinal `CommandMove(MD_STOP)`, bütün sınıflar): tıklayarak/E/fareyle yürüme biter ve "durdu" hareket paketi `komut 1`'den ÖNCE gider; basılı tutulan W/S hazırlık boyunca yok sayılır, büyü bitince yürüme sürer (kullanıcı kararı; orijinalde basılı W büyüyü bozar). Anlık skill'ler (Sprint, vuruşlar) ve menzil dışı hedef yürümeyi kesmez. Hazırlık (cast/ok germe) W/S'ye YENİ basınca (ya da fareyle yürüyünce) veya R basınca bozulur: client orijinaldeki gibi `komut 4` (başarısız; hedef kendi, `veri[3] = -100`) yollar, sunucu aynısını bölgeye yansıtır ("Casting failed."), etki gitmez. A/D ile dönmek bozmaz. `komut 6` iptal DEĞİLDİR: o skill'in aktif buff'ını kaldırır (client eskiden yanlışlıkla bunu yolluyordu; 2026-12-04'te düzeltildi, gerçek sunucuda doğrulandı). Hedef türü (MORAL): 1 kendi, 2 dost (kendin dahil), 7 düşman.
Canlı test (kotest2): Mage Flash seviye-1 solucanı öldürdü (EXP, ganimet, seviye atladı); Priest Tiny healing kendine yollandı (MP düştü). Betik: `client/scripts/buyuTesti.mjs`.

**Ret kodları** (`komut 4`, `veri[3]`): -100 hazırlık bozuldu, -101 uçan efekti söndür, -102 kombo bitti, -103 "failed", -104 "Missed". Orijinal client hiçbirinde skill bekleme sayacını sıfırlamaz. Anlık skill'de bekleme dolmadan ikinci kullanım -103 döndürür (ölçüm 2026-12-05, Slash); client anlık skill'de -100 dışındaki retlerde, her skill'de -104'te beklemeyi korur.

## Okçuluk (Archery, skill 202003 / tip 2)
- Gerekenler: elde yay (sol ya da sağ el, tür 70/71), çantada ok (391010000), seviye ≥ 3. Menzil yayın menzili.
- Akış: `0x31` komut 1 (hazırlama) → 312–1250 ms içinde komut 2 (uçuş; veri `[x, 0, z, sıra]`) → komut 3 (etki). Ok uçuş anında harcanır.
- Ok adedi değişimi `0x3D` ile gelir (`esyaAdediDegisti`: yuva, eşya, yeni adet).
- Client: ~1050 ms'de uçuş, ok efekti hedefe varınca etki gönderilir. Test: `client/scripts/buyuTesti.mjs <klasör> 0 202003 dusman` (kotest2/RogTest1).
- **R (temel saldırı) yaylıyken** (2026-12-05): sunucu yayla `WIZ_ATTACK`'ı sessizce reddeder (`AttackHandler.cpp`). Orijinal gibi (`PlayerMySelf::Tick`) sınıfın "Archery" skill'i (sınıf × 1000 + 3: 102003, 107003, 108003, 202003, 207003, 208003) CastTime × 100 + 150 ms (1,45 sn) arayla atılır; hedefe yürünmez, menzil/ok/seviye iletisi her denemede yazılır, ikinci R kapatır. Yürürken atılmaz, durunca sürer (orijinalde basılı yürüme tuşu hazırlığı bozar).

## Başkasını iyileştirme (Priest, tip 3 / moral 2)
- Seçili oyuncunun soket no'su `hedef` olarak gider; akış kendi büyülerimizle aynı (1 → 2 → 3). Hedef oyuncu da aynı `0x31` komut 1/2/3 paketlerini ve `0x17` (can değişimi: en çok, şimdiki) alır.
- Test: `client/scripts/iyilestirTesti.mjs <skill> <png öneki>` (PriTest1 + robot KoTest). Sonuç: hedef 1-2-3'ü aldı, sunucu reddetmedi. Hedefteki iyileşme efekti (heal_cast.fxb) çözülemediği için görünmüyor.

## Mage büyüleri (203xxx)
- Sunucu veritabanında yalnız şunlar tanımlı: Stroke 203001, Flash 203002 (lv1), Shiver 203003 (lv3), Flame 203005 (lv5), Cold wave 203007 (lv7), Spark 203009 (lv9), Whipping 203011 (buff). `Magic blade` (203010) tabloda var ama sunucuda yok.
- Hepsi süreli büyü: hazırlama (1) → CastTime×100 ms → uçuş (2) → etki (3); hedefteki efektler (101 ateş/şimşek patlaması, 201 buz bulutu, 301 şimşek) etki anında oynar. Test: `client/scripts/seriBuyu.mjs <klasör> 1 <skill> dusman` (hedef çevresinde kare montajı üretir).

## Bölge listeleri (0x1C NPC, 0x15 oyuncu) — canavarların görünmemesinin nedeni
- Oyuncu yeni bir bölgeye girince sunucu yalnızca **kimlik listesi** yollar: `0x1C` (`u16 adet`, `u16 id`ler) NPC/canavar, `0x15` alt komut 1 (`u8 1, u16 adet, u16 id`ler) oyuncu. Ayrıntı client'tan istenir: `0x1D` / `0x16` (`u16 adet`, `u16 id`ler; en çok 1000). Yanıt aynı opcode'la kayıtlarla gelir.
- Client bunu yapmadığı için yalnızca oyuna girilen yerin canavarları görünüyordu (başka slotlarda 0-2 canavar). Düzeltme: `sunucuDunyasi.ts npcBolgesi/oyuncuBolgesi`; listede olmayan (ölü olmayan) canavar/oyuncular kaldırılır.
- Doğrulama: `kopru/src/slot-tarayici.ts` (robot oyuncu slotları gezip sayar). Düzeltmeden önce 29 slot eksik, sonra 0.

## Dayanıklılık ve tamir
- `0x38` (sunucu→client): `u8 yuva` (0–13 giyili, 14+ çanta), `u16 dayanıklılık`. Envanter listesindeki her eşya da dayanıklılık taşır.
- Tamir (`0x3B`): client→sunucu `u8 yer (1 giyili, 2 çanta), u8 yuva, u16 NPC kimliği, u32 eşya no`; cevap `u8 sonuç, u32 kalan Noah`. Ücret = ((fiyat−10)/10000 + fiyat^0,75) × eksik/azami; `fiyat` ve azami o eşya numarasının (+N dahil) sunucudaki BuyPrice/Duration'ı (client: `ek.json` `deger`/`tamir`), ara değerler 32 bit float (`tamirUcreti` aynısını yapar). Premium tamir indirimi client'ta bilinmez. Yalnız tamirci NPC (tür 22: Armor/Weapon/Sundries) tamir eder.
- Client: tamirci mağazasında `Repair` düğmesi tamir modunu açar; eşyaya gelince "Repair Cost", tıklayınca tamir. Mağaza ve envanter sağ kenarda üst üste tek pencere gibi açılır.

## NPC diyalogu ve görevler (WIZ_NPC_EVENT 0x20, WIZ_SELECT_MSG 0x55, WIZ_QUEST 0x64)
Gerçek Myko sunucusuyla doğrulandı (Grand Merchant Kaishan, sid 18004). Kod: `kopru/protokol/diyalog.ts`, `gorev.ts`, `sinif.ts`; client: `client/src/arayuz/diyalogPenceresi.ts` (orijinal `re_Quest_Npc_Menu` penceresi), `client/src/oyun/diyalogVeri.ts`.
- **Akış:** NPC'ye sağ tık → client `0x20` (`u8 1, u16 NPC kimliği, i32 -1`) → sunucu Lua betiği (`Quests/<sid>_*.lua`, olay 100) çalışır.
- Myko betikleri çoğunlukla `NpcMsg(UID, metinNo, NPC)` çağırır → sunucu `0x64` alt 7 (`u32 metin no, u16 NPC sid`) yollar. Client konuşmayı gösterir ve düğme olarak NPC'nin **uygun görev satırlarını** listeler (sunucu `QuestV2SearchEligibleQuest` kuralları: seviye, ulus, sınıf, görev durumu = satır durumu, tamamlanmamış). Satır `Quest_Helper_us`'tan (`araclar/oyun/diyalog.ts`), görev durumları `0x64` alt 1 (liste: `u16 adet, adet × (u16 görev, u8 durum)`) ve alt 2 (`u16 görev, u8 durum`) ile gelir.
- Düğmeye basınca client `0x64` alt 3 (`u8 3, u32 satır no`) yollar; sunucu satırın tetik olayını Lua'da çalıştırır.
- Lua `SelectMsg(...)` → `0x55`: `i16 NPC sid, u8 bayrak, i32 görev, i32 konuşma no, 12 × i32 düğme metin no, string(1 bayt uzunluk) lua dosyası`. Seçim: client `0x55` ile `u8 düğme sırası, string(1 bayt) lua dosyası, i8 ödül (-1)` yollar.
- Metinler: konuşma `Quest_Talk_us`, düğme `Quest_Menu_us` (`npm run diyalog` → `donusturulmus/web/oyun/diyalog.json`). `|` satır sonu, `<selfname>` oyuncu adı, `^` kaldırılır.
- **Terfi (ilk meslek değişimi, seviye ≥ 10, 3000 Noah):** Kaishan → `PromoteUserNovice` → `0x34` alt 6 (`u16 yeni sınıf, u16 kimlik`; ör. 205 = El Morad novice savaşçı) + `0x4A` Noah değişimi (`u8 tür, u32 değişim, u32 yeni toplam`).
- **Skill sıfırlama cevabı:** `0x34` alt 4 → `u8 sonuç` (1 başarılı, 2 sıfırlanacak puan yok, 0 olmadı), başarıda `u32 Coin, u8 boş skill puanı` (ağaçlar sıfır). NPC (`ResetSkillPoints`, [Peddler] Hemes "Redistribution Item" 700001000 ister) ve `/skillsıfırla` aynı cevabı yollar; client puanları günceller ve ayakta Superior healing parlaması (efekt 603, terfide de) oynatır.
- **Stat sıfırlama cevabı:** `0x34` alt 3 → `u8 sonuç` (1 başarılı, 2 zaten sıfır, 4 üzerinde eşya var, 0 olmadı), başarıda `u32 Coin, 5×u16 stat (str sta dex int cha), u16 azami can, u16 azami mana, u16 vuruş, u32 azami ağırlık, u16 boş puan`.
- **Sıfırlama penceresi:** sunucu `0x34` alt 1 yollar (Kaishan Lua `SendStatSkillDistribute`, ya da NPC tipi 35 — veritabanında yok) → client `co_change_us` açar. Seçince `u8 5, u8 tür (1 stat, 2 skill)` → `u8 5, u32 fiyat` (premium 12 ya da iade jetonu varsa fiyat yerine doğrudan sıfırlar) → `co_change_bill_us`; onay `u8 3` / `u8 4`. **Ücret tek ayardan:** `SERVER_SETTINGS.FreeSkillandStat` (şu an 1 = ücretsiz; kullanıcı kararı). Yama `sifirlama-fiyat.patch`: sorgu fiyatı gerçekte alınan `getskillpointreqmoney()` değeridir (ücretsizken 0 → client "Ücretsiz"); 0 yapılırsa seviye ücreti (seviye×2)^3,4 (30 altı ×0,4, 60+ ×1,5) hem gösterilir hem alınır (yeniden başlatma gerekir). **Başarısız cevap** (alt 3/4): `u8 sonuç`, ardından `u32 ücret`; sonuç 0 ve ücret > 0 = Coin yetmedi (client orijinal "You need N Coins"). Skill penceresindeki **Reset Skill** düğmesi (yalnız terfili sınıf) ve stat penceresindeki **Reset Stat** düğmesi (üzerinde eşya yokken; sunucu da denetler) aynı akışı NPC olmadan başlatır; premium 12 / iade jetonu (810512000) varken sunucu fiyat sorusunda hemen sıfırladığından onayı client sorar. Myko client düğmesinin kendi XSafe RESET yolu kullanılmaz.
- **[Captain] Kunabarl (sid 18004, eski Kaishan; kullanıcı kararı):** görev vermez. Client kendi menüsünü gösterir (skill sıfırla / skill açtır / stat sıfırla / vazgeç); sıfırlamalar yukarıdaki `0x34` akışı, "skill açtır" NPC olayı → `araclar/sunucu/lua/18004_Kaisan.lua` (ilk terfi, 3.000 Coin).

## Command (H) penceresi paketleri (2026-12-04, gerçek Myko sunucusuyla doğrulandı)
- **Selam / kışkırtma** (`0x29`): `u8 4, u32 değer` (1-3 selam, 11-13 kışkırtma). Sunucu `u16 oyuncu, u8 4, u32 değer` olarak gönderene de yayar. Animasyon numarası: 104-106 / 107-109. Kod: `kopru/protokol/komut.ts`.
- **Şehre dön** (`0x48`, gövdesiz): sunucu kuralı sağlanırsa (ölü değil, can ≥ yarı, 1,2 sn) `0x1E` ışınlama yollar; sağlanmazsa cevap yok.
- **Kaydet** (`0x37`, gövdesiz): cevap yok; client en çok 5 dakikada bir yollar.
- **Çıkış:** ayrı paket yok; bağlantı kapanınca sunucu karakteri kaydedip çıkarır.

## Oyuncular arası takas (WIZ_EXCHANGE 0x30)
Kaynak: `GameServer/TradeHandler.cpp`; kod `kopru/protokol/takas.ts`, `takasDurumu.ts`, client `main.ts` + `arayuz/takasPenceresi.ts`. İki oyunculu gerçek sunucu testiyle doğrulandı (tamamlama, ret, iptal, uzaklaşma, bağlantı kopması).

| Alt | Client → sunucu | Sunucu → client |
|---|---|---|
| 1 istek | `u16 hedef` | hedefe: `u16 isteyen` |
| 2 cevap | `u8 kabul` | isteyene: `u16 kabul` (kabul eden bir şey almaz) |
| 3 ekle | `u8 çanta yuvası (0-27; coin 255), u32 eşya (coin 900000000), u32 adet` | `u8 başarılı` |
| 4 karşı ekledi | — | `u32 eşya, u32 adet, u16 dayanıklılık, u32 0` (evcil hayvan / Cypher Ring'de ek bilgi) |
| 5 onay | — | karşıya 6 (gövdesiz) |
| 7 bitti | — | `u8 başarılı`; başarılıysa `u32 yeni coin, u16 n, n × (u8 yuva, u32 eşya, u16 adet, u16 dayanıklılık, u8 0, u32 0)` (alınanlar; verilenleri client kendi eklemelerinden düşer) |
| 8 iptal | gövdesiz | gövdesiz (sunucu eklenenleri geri verir) |

- Sunucu eklenen eşyayı/coini **hemen** düşer, iptalde ve çıkışta geri verir. Konan geri alınamaz. GM'ye istek reddedilir; iki taraf aynı bölgede ve (harita izin vermiyorsa) aynı ulusta olmalı.
- **Sunucunun denetlemediği, client'ın kapattığı noktalar:** (1) satır sınırı aşılınca eşya düşülüp listeye konmuyor (kaybolur) → en çok 9 satır; (2) aynı yığılabilir eşya iki yuvadan eklenince ilk yuvada birleşiyor → ikinci yuvadan eklenmez; (3) mesafe takası bitirmiyor → uzaklaşınca client iptal yollar (ölüm, ışınlanma, harita değişimi ve çıkışta sunucu kendisi iptal eder: `ResetWindows`); (4) ağırlık denetimi satır başına tek birim sayıyor (sınır aşılabilir; client düzeltmiyor).

## Duyurular, bölge kuralları, etkinlik (0x2E, 0xC4, 0x5E, 0x5F) ve yutulan paketler
Kaynak: `GameServer/User.cpp` (SendNotice, TopSendNotice, SendUserStatusUpdate), `EventMainSystem.cpp`; kod `kopru/protokol/duyuru.ts`, client `oyun/sunucuDunyasi.ts` + `main.ts`. Hepsi sunucu → client. Orijinal davranış: elimizdeki OpenKO 1299 client'ıdır; Myko client kaynağı yok.

| Paket | Gövde | Orijinal (OpenKO 1299) | Tarayıcı client |
|---|---|---|---|
| `0x2E` tür 1 (giriş duyurusu) | `u8 1, u8 sayı, sayı × yazı(u8 uzunluk)` | sağ üstte duyuru panosu (tür baytsız eski biçim) | Recent Notices sekmesi |
| `0x2E` tür 2 | `u8 2, u8 sayı, sayı × (başlık, metin)`; `\|` satır ayracı | — | Recent Notices sekmesi |
| `0x2E` tür 4 (başlıklı: klan duyurusu, süreli etkinlik, GM List) | `u8 4, u8 alt (1 ekle, 2 kaldır), başlık, [metin]` | — | Recent Notices + sohbet; aynı metin yinelenirse yazılmaz |
| `0x2E` tür 5 (GM adları) | `u8 5, u8 sayı, sayı × ad` | — | gösterilmez |
| `0xC4` karşılama | `yazı` | işlenmez | girişte bir kez Information sekmesine |
| `0x5E` alt 1 (bölgeye girince) | `u8 diğer ulusla ticaret, u8 bölge türü, u8 diğer ulusla konuşma, u16 vergi` | yalnız kendi özel alt 3'ünü işler | tür 1 (PvP) ve 3–5 (kuşatma) için uyarı; vergi (tarife) NPC mağazasında alış fiyatına uygulanır; ticaret/konuşma kullanılmaz |
| `0x5E` alt 2 (durum) | `u8 durum (1 sürekli hasar, 2 zehir, 3 hastalık, 4 körlük, 5 gri can), u8 (1 başladı, 0 bitti)` | işlenmez | ileti; zehirde can çubuğu mor (`progress_HP_drop`), hastalıkta yeşil (`progress_HP_slow`). Başlamamış durumun "bitti"si yutulur |
| `0x5F` alt 7 (zamanlı etkinlik) | `u8 7, i16 etkinlik (-1 yok; 4 BDW, 14 Monster Stone, 24 Chaos, 100 Juraid, 104 Knight Royale), u16 kayıt süresi (sn)` | işlenmez | açık etkinlik varsa ileti (katılma henüz yok) |
| `0x83` arazi efektleri, `0xE9` XSafe | — | işlenmez | sessizce yutulur |

- Tür 1'de sunucu ek etkinlik satırlarını (Exp/Noah Event) sayıya eksik katar; okuyucu sayıya bakmaz, paket sonuna kadar okur.
- Kullanılmayanlar: körlüğün ekran etkisi (yapılmayacak, kullanıcı kararı), `0x5F`'in diğer alt türleri.

## Dost listesi (`WIZ_FRIEND_PROCESS` 0x49)
Kaynak: `GameServer/FriendHandler.cpp`, `DatabaseThread.cpp`, `DBAgent.cpp`; kod `kopru/protokol/dost.ts`, client `oyunArayuzu.ts` (Friends sekmesi). Liste **karakter başına** sunucuda (`FRIEND_LIST`, en çok 24). Gerçek sunucuda doğrulandı (2026-12-04).

| Alt | Client → sunucu | Sunucu → client |
|---|---|---|
| 1 liste | — | alt 2 biçiminde cevap |
| 2 durum | `u16 n, n × ad` (client kullanmıyor: alt 1 yeterli) | `u16 n, n × (ad, i16 soket, u8 durum)`; durum 0 yok, 1 oyunda, 3 partide |
| 3 ekle | `ad` | `u8 sonuç (0 oldu, 1 olmadı, 2 dolu), ad, i16 soket, u8 durum`; **ad oyunda değilse hiç cevap yok** |
| 4 sil | `ad` | `u8 sonuç (0 oldu, 1 olmadı, 2 listede yok), ad, i16, u8` |

- Sunucu yinelemeyi ve kendini eklemeyi denetlemez; client engeller. Cevapsız eklemede client 3 sn sonra "oyunda değil" yazar.
- Orijinal (OpenKO 1299): listeyi yerel metin dosyasında tutar, yalnız durum sorar; Register seçili oyuncuyu ekler. Myko sunucusu listeyi kendisi tuttuğu için alt komutlar farklıdır; Register davranışı aynen (seçili yoksa ad sorulur).
- Eski yerel liste (`localStorage` `ke_dostlar`) artık okunmuyor (silinmiyor).

## Aynı skill'i yeniden atma (sunucu kuralı ve client beklemesi, 2026-12-04)
Kaynak: `GameServer/MagicInstance.cpp`; kod `kopru/protokol/beceri.ts` `yenidenAtisAraligi`, client `main.ts` (`beklemeKur`). Gerçek sunucuda büyücü, savaşçı, hırsız ve rahiple ölçüldü: ret yok, bekleme bitince 0–23 ms'de ikinci atış (bir kez 81 ms).

- Skill beklemesi: önceki **ETKİ**'den itibaren `ReCastTime × 90 ms`. **Savaşçı ve rahibin** anlık düşman yakın dövüşünde ayrıca `× 102 ms` istenir; erken gelen istek reddedilir ve süre o andan yeniden başlar.
- Tür beklemesi: anlık yakın dövüş 650 ms, diğer türler 575 ms, asa saldırısı 800 ms (buff ve okta yok).
- Denetim UCUS ve ETKİ paketlerinde yapılır (HAZIRLAMA'da değil): client'ın bekleme çubuğu `ETKİ anı + aralık − hazırlık süresi + 50 ms pay` anında biter.
- Client: bekleme sürerken ya da skill kendisi hazırlanırken basış tepkisizdir (ileti, ses, sıraya alma yok). Vuruş zincirinin ortak kilidi onu koyan skill'i tutmaz, öbür skill'leri tutar.

### Görev öldürme sayacı (`WIZ_QUEST` 0x64 alt 9)
Sunucu → client: avda `u8 9, u8 2, u16 görev, u8 grup (1–4), u16 sayı`; girişte ve görev durumu değişince `u8 9, u8 1, u16 görev, 4 × u16 sayı`. Kod `kopru/protokol/gorev.ts`, client `arayuz.gorevSayaci(görev, sayı, grup)`. Birim testli; gerçek sunucuda denenmedi.

## Parti can bilgisi (`WIZ_PARTY` 0x2F alt 6 ve `WIZ_PARTY_HP` 0xE8)
- `0x2F`: `u8 6, i16 soket, i16 azami can, i16 can, i16 azami mana, i16 mana` — çubuklar.
- `0xE8` (Myko eki, `User.cpp SendPartyHpManager`): `u8 1, yazı ad, i32 azami can, i32 can` — çubuk üstündeki sayı; parti kurulunca/değişince, can değişince ve statlar yenilenince gelir. Üye adla belirtilir. Kod `kopru/protokol/parti.ts partiCanYazisi`; gerçek sunucuda doğrulandı (2026-12-05).
- Sunucu canı yalnız otururken yeniler (ayakta yalnız mana).

## Parti arama panosu (`WIZ_PARTY_BBS` 0x4F)
Kaynak: `GameServer/PartyHandler.cpp` (`PartyBBS`, `SendPartyBBSNeeded`); kod `kopru/protokol/partiPanosu.ts`, client `arayuz/partiPanosu.ts`. Birim testli; gerçek sunucuda doğrulandı (2026-12-04: kaydol, davet, üye ara, süzgeçler, sil).

İstek: `u8 0 (parti arama; 2 = Dungeon Defence), u8 alt`.

| Alt | Client → sunucu | Not |
|---|---|---|
| 1 kaydol | `yazı(1 bayt uzunluk) mesaj` | tek oyuncu; sunucu durum 2 yayar |
| 2 sil | — | sunucu durum 1 yayar |
| 4 üye ara | `u16 sınıf bitleri (1 W, 2 R, 4 M, 8 P), u16 sayfa, yazı mesaj` | yalnız parti lideri; durum 3 |
| 0x0B liste | `u16 sayfa, u8 durum (0/2/3), u8 bölge, u8 seviye aralığı (0–9)` | |

- Cevap (her işlemden sonra): `u8 0, u8 0x0B, u8 1, u16 sayfa, u16 adet, kayıtlar, [dolgu], u16 sayfa, i32 toplam sayfa`. Kayıt: `u8 ulus, u8 0, yazı ad, u16 sınıf, u16 0, u16 seviye, u8 tür (3 lider, 2 tek), yazı(1) mesaj, u8 bölge, u8 üye sayısı`.
- Sunucu kusurları: 22 eşleşmede adet 22 yazılır ama 21 kayıt gider; 22'den az kayıtta toplam sayfa 0; liste iki ulusu da içerir.
- Ad üstü yazı: `WIZ_STATE_CHANGE` tür 2 (1 yok, 2 parti arıyor, 3 üye arıyor) ve kullanıcı kaydındaki aynı bayt. Orijinal gibi yalnız 2'de "Seeking Party : Level a ~ b" (±8; üst sınır 83).

## Klan kurma (`WIZ_KNIGHTS_PROCESS` 0x3C alt 1)
Kaynak: `GameServer/KnightsManager.cpp` CreateKnights, `CREATE_KNIGHTS` yordamı; kod `kopru/protokol/klan.ts`, client `main.ts` (pencere `arayuz.klanAdiSor`). Gerçek sunucuda doğrulandı (2026-12-04): kurma (500.000 Coin düşer), zaten klanda, ad kullanılıyor, dağıtma (alt 5).

- Client → sunucu: `u8 1, ad`. Şart: seviye ≥ 30, 500.000 Coin, klansız, klan işlemine açık bölge.
- Başarı (bölgedeki herkese): `u8 1, u8 1, u16 soket, u16 klan no, ad, u8 derece, u8 sıra, u32 kalan Coin`. Ret: `u8 1, u8 kod` (2 seviye, 3 ad geçersiz/kullanılıyor, 4 Coin, 5 zaten klanda, 6 olmadı, 8 sunucu grubu, 9 bölge). İletiler Texts_us 6500–6529.
- Sunucu ad denetimini klan denetiminden önce yapar.
- Klan penceresi ve üyelik işleri aşağıdaki bölümde.

## Klan üyeliği (`WIZ_KNIGHTS_PROCESS` 0x3C; kurma yukarıda)
Kaynak: `KnightsManager.cpp`, `KnightsDatabaseHandler.cpp`, `Knights.cpp`; kod `kopru/protokol/klan.ts`, client `main.ts` + `arayuz/klanPenceresi.ts`. Gerçek sunucuda iki GM olmayan karakterle doğrulandı (2026-12-05): kurma, liste, davet (ret/kabul), yardımcı atama, devir, atma, ayrılma, dağıtma.

| İş | Client → sunucu | Sunucu → client |
|---|---|---|
| Üye listesi (13) | `u8 13` | `13, u8 sonuç, u16 boy, u16 2, u16 azami, duyuru, u16 n, n × (ad, u8 görev, u8 0, u8 seviye, u16 sınıf, u8 çevrimiçi, not, i32 saat)` |
| Davet (2) | `u8 2, u16 hedef soket` | hedefe `17, 1, u16 davetçi, u16 klan, ad`; ret `2, kod` |
| Davet cevabı (17) | `u8 17, u8 kabul, u16 davetçi, u16 klan` | katılınca bölgeye `2, 1, soket, klan, görev, bayrak, ittifak, 6 bayt pelerin, i16 işaret, ad, derece, sıra` |
| Ayrıl (3) / dağıt | `u8 3` (lider yollarsa dağıtılır) | `3, 1, soket, klan, görev`; lidere `5, 1` |
| At (4), yardımcı (10), devir (63) | `u8 alt, ad` | başarıda doğrudan cevap yok (client listeyi yeniden ister); ret `alt, kod` |
| Görev değişimi | — | `16, 1, soket, klan (0 = çıkarıldı), görev`; devirde `WIZ_AUTHORITY_CHANGE 0x58: 1, soket, görev`, klana `79, eski, yeni` |
| Pelerin al/boya | `WIZ_CAPE 0x70: u8 0, i16 pelerin (−1: yalnız boya), R, G, B` (client'ta penceresi yok) | lidere `0x70: u16 1, u16 ittifak, u16 klan, u16 pelerin, R, G, B, 0` (ret: i16 hata < 0); klan üyelerine `0x3C: 36, u16 klan, u8 tür, u16 pelerin, R, G, B, 0` |

Görevler: 1 lider, 2 yardımcı, 3 üye, 4 subay, 5 çırak. GM karakterler başkalarına görünmez: davet testi GM olmayanlarla yapılır.

## Mektup (`WIZ_SHOPPING_MALL` 0x6A, alt 6 `STORE_LETTER`)

Kaynak: `GameServer/LetterHandler.cpp`, `DBAgent.cpp` (`GetLetterList`), `MAIL_BOX_*` yordamları. Client: `kopru/protokol/mektup.ts`. Gerçek sunucuda doğrulandı (2026-12-05).
Her paket `u8 6, u8 alt` ile başlar. Yazılar 1 bayt uzunluklu.

| alt | İstek | Cevap |
|---|---|---|
| 1 okunmamış sayısı | — | `u8 adet`. Çevrimiçi alıcıya "yeni mektup" bildirimi de aynı paket (`u8 1`) |
| 2 yeni / 3 kayıtlı liste | — | `u8 1, u8 sayı`, her satır: `u32 no, u8 durum, konu, gönderen, u8 tür, [tür 2: u32 eşya, u16 adet, u32 Coin], u32 tarih, u16 gün`; hata `i8 -1`. Satırlar paket sonuna kadar okunur |
| 4 eki al | `u32 no` | `i8`: 1 alındı, -2 çanta dolu, -5 ağırlık, -1 olmadı. Eşya `0x3D` (yeni eşya bayrağı 100), para `0x4A` ile gelir |
| 5 oku | `u32 no` | `u8 1, u32 no, metin` ya da `u8 0` |
| 6 gönder | `alıcı, konu (≤31), u8 1, metin (≤128)` | `i8`: 1 gitti, -1 olmadı (ör. alıcı yok), -3 Coin yetmiyor, -6 kendine. Ücret 1000 Coin |
| 7 sil | `u8 adet (≤5), adet × u32 no` | aynısı geri gelir; 5'ten fazlaysa `i8 -3` |

- Liste "yeni": okunmamış yazılı mektuplar ve eki alınmamış mektuplar (7 gün sayacı). "Kayıtlı": okunanlar / eki alınanlar (gün = okunalı kaç gün).
- Tür 2 (ekli) **gönderme sunucuda kapalı**; ekli mektuplar yalnız sunucunun kendisinden gelir (hediye, ödül).
- Coin üst sınırını (2.100.000.000) aşacak ek alınamaz.
- Sunucu girişte sayıyı kendisi yollamaz: client oyuna girince alt 1 ister.

## Satıcı pazarı (`WIZ_MERCHANT` 0x68, `WIZ_MERCHANT_INOUT` 0x69)

Kaynak: `GameServer/MerchantHandler.cpp`, `XGuard.cpp` (`XSafe_Merchant`). Client: `kopru/protokol/pazar.ts`. Gerçek sunucuda doğrulandı (2026-12-05).
Paket `u8 alt` ile başlar. **Eşya ekleme 0x68 ile değil** (sunucu `HOOKACTIVE`): `0xE9: u8 0xB5, u8 3, u32 eşya, u16 adet, u32 tane fiyatı, u8 çanta, u8 pazar yuvası, u8 0, u8 0`.

| alt | İstek | Cevap |
|---|---|---|
| 1 aç | — | `i16 kod` (1 tamam, 30 seviye, -2 ölü, -3 takasta, -4 zaten pazarda) |
| 2 kapat | — | bölgeye `u16 satıcı` |
| 3 ekle | (0xE9, yukarıda) | `u16 sonuç, u32 eşya, u16 adet, …` |
| 4 çıkar | `u8 pazar yuvası` | `i16 1, u8 yuva` ya da `i16 -2/-3` |
| 7 kur | `yazı (≤40)` | bölgeye `u16 1, yazı, u16 satıcı, u8 premium, 12 × u32 eşya`. Eşyasız yollanırsa oyuncu ATILIR. GM'de pazar bir bota açılır, GM'ye alt 2 gelir |
| 5 mallar | `u16 satıcı` (≤18 m; uzaksa cevap yok) | `i16 1, u16 satıcı, 12 × (u32 eşya, u16 adet, u16 dayanım, u32 fiyat, u32 ek), 12 × u8 KC`; meşgulse `i16 -7, kısa yazı (bakan)` |
| 6 al | `u32 eşya, u16 adet, u8 pazar yuvası, u8 çanta` | `u16 1, u32 eşya, u16 kalan, u8 pazar, u8 çanta` ya da `i16 -18` |
| 8 bıraktım | — | `u16 1`. Yollanmazsa satıcı "meşgul" kalır ve bakanın eşya taşıması reddedilir |
| 9 satıldı | — | satıcıya `u32 eşya, yazı (alıcı)` |
| 0x31 tabela | `u16 satıcı` | `u8 1, u16 satıcı, u8 durum (0 satış, 1 alış), u8 premium, 4 ya da 8 × u32`; `u8 4` yok. Ayrıca 0x32 (fiyatlar; client yok sayar) |

- `0x69`: `1, u16 sayı, sayı × (u16 satıcı, u8 durum, u8 premium)` (bölgeye girişte); `2, u16 satıcı, …` (bir yuva tükendi). Client ikisinde de 0x31 ister.
- Satılan eşyanın satıcıdaki yuvası `0x3D` ile "eşya 0, adet 0" olarak boşaltılır.

## Alıcı pazarı (Buying Merchant, aynı `WIZ_MERCHANT` 0x68)

Kaynak: `MerchantHandler.cpp` (`BuyingMerchant*`). Client: `kopru/protokol/pazar.ts` (`alis*`). Bütün istekler 0x68 ile (eşya listesi XSafe değil).
Aşağıdaki sunucu kuralları `alis-pazari.patch` ile; gerçek sunucuda doğrulandı (2026-12-05, `alis-pazar.mjs`: liste, satış, taşma reddi, uzaklık, seri no). Meşgul tezgâh, ağırlık, süreli ve tür 255 eşya denenmedi.

| alt | İstek | Cevap |
|---|---|---|
| 0x21 aç | — | `i16 kod` (satıcı pazarıyla aynı) |
| 0x22 kur | `u8 n (1–12), n × (u32 eşya, u16 adet, u32 tane fiyatı)` | `u8 1`. Reddedilirse cevap yok. GM'de tezgah bir bota açılır |
| 0x23 liste | `u16 alıcı` (aynı bölge, ≤18 m) | `u8 1, u16 alıcı, 12 × (u32 eşya, u16 adet, u16 dayanım, u32 fiyat)`; meşgulse alt 5 `i16 -7, kısa yazı` |
| 0x24 sat | `u8 çanta, u8 pazar yuvası, u16 adet` | satana 0x25 `u8 1, u8 yuva, u16 istenen kalan, u8 çanta, u16 çantada kalan`, sonra `0x24, u8 1`; alıcıya 0x26 `u8 yuva, u16 0, yazı (satan)`. Reddedilirse cevap yok |
| 0x27 kapat | — | bölgeye `u16 alıcı` (sahibine iki kez gelir); o an bakana ayrıca alt 29 `u16 1` |
| 0x28 | (yalnız sunucudan) | bölgeye `u16 alıcı, 4 × u32 eşya` (tabela; 0x31 de `durum 1` döner) |

- Bakmayı bırakınca satıcı pazarındaki alt 8 yollanır.
- Satış koşulları: dayanıklılık eşyanın tam değerinde; mühürlü, bağlı, kiralık, süreli, kopya eşya olmaz; satan canlı ve takas/tezgah dışında; önce listeyi açmış olmalı; alıcının parası, çanta yeri ve ağırlığı yetmeli.
- Listedeki her şey satılınca tezgah kendiliğinden kapanır.

## Eşya değişimi, "Traveller" (KnightEmpire'ın kendi paketi, 0xF1)

Orijinalde yoktur; sunucu yaması `araclar/sunucu/yamalar/degisim.patch`, tablo `DEGISIM_LISTESI` (`araclar/sunucu/degisim-listesi.sql`, `+reloaddrops` yeniden yükler). Kodlayıcı: `kopru/protokol/degisim.ts`.

| Yön | Gövde |
|---|---|
| İstek: liste | `u8 1` |
| Cevap: liste | `u8 1, u16 n, n × (u32 no, u32 istenen, u16 istenenAdet, u32 verilen, u16 verilenAdet)` |
| İstek: değiştir | `u8 2, u16 npcKimligi, u32 no, u32 istenen, u16 istenenAdet, u32 verilen, u16 verilenAdet` |
| Cevap: sonuç | `u8 2, u8 sonuc, u32 no` |

- `sonuc`: 0 olmaz (NPC uzakta ya da yanlış, ölü, takasta, pazarda, balık/maden), 1 tamam, 2 eşya yetmiyor, 3 çantada yer ya da ağırlık yok, 4 liste değişti (yeniden istenmeli).
- Oyuncunun gördüğü satır da gönderilir; sunucudaki farklıysa değişim yapılmaz. Tek istek = tek değişim.
- NPC: `K_NPC` sSid 31900. Yalnız çantadaki eşya sayılır, takılı olan sayılmaz.

## Örs / eşya yükseltme (`WIZ_ITEM_UPGRADE` 0x5B; `kopru/protokol/yukseltme.ts`)

Dört normal parşömen (379221000, 379205000, 379016000, 379021000), isteğe bağlı Trina ile: 353000000 ↔ 379221000, 352900000 ↔ 379205000, 700002000 "Trina's Piece" ↔ 379021000 (379016000'in Trina'sı yok). Trina hedef eşyayı değiştirmez, yalnız başarı oranını; kendi `ITEM_UPGRADE_SETTINGS` satırı yoksa sonuç 4 ve hiçbir şey tüketilmez. Sunucu: `ItemUpgradeSystem.cpp`; denetim: `docs/raporlar/2026-12-06-bold-ors-denetimi.md`.

- **Açma:** client `WIZ_OBJECT_EVENT` 0x33 → `u16 örs proto no (5001–5005), u16 örs NPC kimliği` (10 m içinde). Sunucu `0x5B`: `u8 1, u16 NPC kimliği`. Uzaktan tıklamaya `0x33`: `u8 8, u8 0`.
- **İstek** (client → sunucu): `u8 2, u8 tür (1 yükselt, 2 önizleme), u16 NPC kimliği, 10 × (i32 eşya no, i8 çanta yuvası 0–27)`. Sıra 0 eşya, 1 parşömen, 2 boş ya da Trina; boş sıra `0, -1`.
- **Element / dispel:** aynı istek, `[eşya, parşömen]` (Trina yok). Element 379020000, 379025000, 379214000, 379229000; dispel 379034000, 379035000, 379138000–141000, 379215000–220000, 379230000–235000. Hepsi %100.
- **Enchant (zırha / kalkana stat):** aynı istek, `[eşya, parşömen]` (Trina yok). Sırayla STR, HP, DEX, INT, MAGIC: düz yüksek 379017000, 379026000–029000 (**%50**, yanmada eşya gider); Blessed yüksek 379022000, 379030000–033000; orta 379206000, 379208000–211000; düşük 379222000–226000 (hepsi %100, ücret 0). Yalnız zırh (`Kind` 210–240) ve kalkan (60), hangisine hangisinin basılacağını `NEW_UPGRADE` tarifi belirler; stat bonusu olan eşyaya (yani ikinci kez) basılmaz. Seviye ve ad değişmez.
- **Reduce (giyme şartını düşürür):** aynı istek, `[eşya, parşömen]` (Trina yok). Düz 379019000, Blessed 379024000, orta 379213000, düşük 379228000: hepsi %100 (kullanıcı kararı 2026-12-06, `ors-reduce-yuzde100-2026-12-06.sql`); ücret 0. Yalnız STR/DEX/INT/CHA şartı düşer; (eşya, parşömen) başına tek tarif, hedef hep numara + 30 (`ors-reduce-2026-12-06.sql` + `ors-reduce-ek-2026-12-06.sql`), ikinci kez basılamaz. Immune kapalı.
- **Takı:** alt kod **3**, `[takı, takı, takı (aynı no, ayrı yuva), parşömen, boş ya da 354000000 "Accessory Trina"]`; yanmada üç takı, parşömen ve ücret gider. Takı (`Kind` 91–94) normal pencerede (alt 2) reddedilir.
  - Unique takı +0 → +1: 379159000, 100.000.000, %70 (Trina ile %100).
  - Stat takısı (`ItemType` 5, tek stat; seriler 310110, 320110, 330110, 340110, 310150, 320150, 330150, 340150) birleştirme, 379159000, Trina yok: +6→+7 %35 5M, +7→+8 %25 15M, +8→+9 %10 45M, +9→+10 %2 135M.
  - 1. bonus (+10 stat takısı): 379160000 STR, 161000 HP, 162000 DEX, 163000 INT, 164000 MP; %5, 10M. Ana stat 12 + bir stat +1: HP takıya STR/DEX/INT/MP, STR/DEX/INT/MP takıya HP; INT takıya INT parşömeni → INT 13 (`…691`). Veri: `ors-taki-2026-12-06.sql`; sunucu: `yamalar/ors-taki.patch`, `ors-taki-sinif.patch`.
  - 2. ve 3. bonus: üç aynı bonuslu takı + **ilk bonusun parşömeni** (ek statınki); her basamak %5, 10M. Ana stat 14 → 16, ek stat +2 → +3; INT+INT: 16 → 19. Compound ile bonuslu takı basılmaz, dördüncü basamak yok. Veri: `ors-taki-bonus2-2026-12-06.sql`; sunucu: `yamalar/ors-taki-bonus2.patch`.
- **Kapalı** (sunucu sonuç 4): Reverse 379256000, alt 7 (rebirth), `ItemType` 11/12 eşyalar.
- **Cevap:** `u8 alt (2 ya da 3), u8 tür, u8 sonuç, [alt 2 ve sonuç 0 ise u8 logos], n × (i32 eşya no, i8 yuva)`. Sonuç: 0 eşya yandı, 1 başarılı (ilk kayıt YENİ numara), 2 meşgul, 3 para yok, 4 uymuyor, 5 kiralık/mühürlü/bağlı.
- Tüketilen parşömen ve yanan eşya için **ayrı paket gelmez**: client çantayı kendisi günceller; yeni eşyanın dayanıklılığı tamdır. Para `WIZ_GOLD_CHANGE` ile gelir.
- İki istek arası en az 2 sn (önizleme de sayılır). Ölü / takasta / pazarda / madendeyken sunucu **cevap vermez**.
- **Bölgeye efekt:** `0x33`: `u8 8, u8 sonuç, u16 NPC kimliği` (örs üstünde fx 10101 başarı, 10100 yanma).
- **Duyuru** (`WIZ_LOGOSSHOUT` 0x7D, herkese): `u8 2, u8 5, u8 sonuç, u8 uzunluk + ad, u32 eşya no, i8 rütbe simgesi`. Yalnız `ITEM.UpgradeNotice` bayraklı eşyada; GM'in yükseltmesi duyurulmaz.
- Kurallar client'ta `donusturulmus/web/oyun/ors.json` ile aynalanır (`oyuncu-disa-aktar.ps1`); `NEW_UPGRADE` ya da `ITEM_UPGRADE_SETTINGS` değişirse yeniden dışa aktarılır.

## Power Up Store (XSafe 0xE9; `kopru/protokol/pus.ts`, `XGuard.cpp XSafe_SendPUS`)
Sunucu oyuna girişte bir kez yollar (yeniden istenemez; `+reloadpus` sonrası yeniden giriş gerekir). XSafe'in geri kalanı (Windows hile koruması) kullanılmaz.
- Ürünler: `u8 0xA8, u32 adet`, her ürün: `u32 kimlik, u32 eşya no, u32 fiyat, u8 kategori, u32 adet, u8 birim` (0 Knight Cash, 1 TL).
- Kategoriler: `u8 0xD6, u32 adet`, her biri: `u32 kimlik, yazı ad, u8 açık`.
- Bakiye: `u8 0xA7` (karakter bilgisi), `0xA9` (satın alma sonrası) ya da `0xB9` (GM / TL çevirme sonrası), ardından `u32 Knight Cash, u32 TL`.
- Satın alma (client → sunucu): `u8 0xA8, u8 1, u32 ürün kimliği, u8 adet` (en çok 28). Cevap: sohbet iletisi + `0xA9`/`0xB9`. Fiyatı 0 olan ürün satılmaz; kategori 6 (Ekipman) 30 günlük verilir (`pus-cash.patch`). Bu paketle satın alma henüz canlı denenmedi.
- Kostüm takma/çıkarma `WIZ_ITEM_MOVE` yön 7 (çanta → kostüm) ve 8 (kostüm → çanta); kostüm yuvası 0–8 (`envanter.ts KOSTUM_DIZINI`).

## Bilerek yok sayılan paketler (`WIZ_STORY` 0x81, `WIZ_USER_ACHIEVE` 0x99, `WIZ_CAPTCHA` 0xC0)

- `0x81`: sunucu yalnız oyuna girişte, sabit `u32 0, u16 0` yollar (`CharacterSelectionHandler.cpp`). İçinde bilgi yok.
- `0x99`: başarım (achievement) sistemi. Kendiliğinden gelen tek paket `u8 1, u16 başarım no` (bir başarım tamamlandı); diğer alt işlemler (özet, ayrıntı, ödül alma, süreli görev, unvan) yalnız client isteyince cevaplanır. Tarayıcıda başarım penceresi olmadığı için yok sayılır. İlerlemeyi sunucu tutar ve `USER_ACHIEVE_DATA`ya kaydeder; alınmamış ödüller kaybolmaz.
- `0xC0`: sunucu hesap girişinden hemen sonra bir kez `u8 1, u8 2, u8 1` yollar (`FerihaQueque.cpp` → `CaptchaProcess`). Cevap beklenmez, hiçbir şey kilitlenmez (doğrulama isteği de her zaman "tamam" döner).

## Metin kodlaması (2026-12-05, ölçüldü)

Paketlerdeki yazılar **Windows-1254** (`kopru/protokol/ikili.ts`): sunucunun çalıştığı Windows kod sayfası. 1252'den yalnız 8 baytta ayrılır (`Ğ İ Ş ğ ı ş`, 0x8E, 0x9E).

- Sohbet ve parti panosu sunucu belleğinden geçer: baytlar **aynen** döner.
- Veritabanı `SQL_Latin1_General_CP1` (1252), sunucu eski "SQL Server" ODBC sürücüsüyle `char` bağlar: veritabanına yazılan yazıda `ğ ş ı İ Ğ Ş` → `g s i I G S` olur (sürücü çevirir; yalnız sütunu `nvarchar` yapmak yetmez).
- Mektup konusu/metni bu yüzden `nvarchar` (`araclar/sunucu/mektup-turkce.sql`) **ve** sunucuda `SQL_WVARCHAR` bağlanır (`yamalar/mektup-turkce.patch`). Veritabanına yazılacak yeni bir serbest metin (ör. klan duyurusu) eklenirse aynı ikisi gerekir.
- Karakter ve klan adları yalnız A-Z a-z 0-9 _ (client ve `ad-kurallari.sql`).
- Tablolardan gelen yazılar (NPC konuşmaları, Texts) paketten geçmez; kodlamaları değişmedi.
