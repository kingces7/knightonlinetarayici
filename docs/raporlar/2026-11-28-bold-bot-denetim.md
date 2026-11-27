# Yaşayan botlar — güvenlik/kalite denetimi ve telemetri araçları (bold, 2026-11-28)

Denetim yalnız okumadır; `botlar/` ve `araclar/sunucu/botlar-*.sql` dosyalarına dokunulmadı. Bugger çalışırken dosyalar değişebilir: aşağıdaki bulgular **2026-11-28 ~01:00 (yerel)** görünümüne aittir. Veritabanında yalnız `SELECT` çalıştırıldı (botların kendi satır sayıları; şifre sütunu hiç okunmadı).

## A. Güvenlik/kalite bulguları (önem sırasıyla)

### 1. YÜKSEK — Git dizininde (index) eski taslak dosyalar var: `git commit` bunları depoya sokar
`git status`te `A` (staged) görünen ve çalışma ağacında silinmiş/değiştirilmiş eski taslaklar:
- `araclar/sunucu/botlar-hesaplar.sql` (`AD`: dizinde var, diskte yok): **50 hesabın hepsi için sabit şifre `'pass123'`**, ad kalıbı `Thorin_Bot`, `Shadow_Bot`… (`_Bot` soneki, yani bot olduğu belli), `TB_USER`/`CHECK_ACCOUNT` için yanlış sütun adları (`strUserID`; gerçek sütun `strAccountID`). Bu dosya çalıştırılırsa gerçek hesap tablosuna zayıf şifreli, bot olduğu belli hesaplar yazar; commit'lenirse şifre listesi git geçmişine girer.
- `botlar/durum.ts` (`AD`) ve `botlar/test.ts` (`AD`): eski tasarım (`BotYonetmeni` sınıfı; artık yok).
- `botlar/yonetmen.ts` ve `botlar/durum-makinesi.ts` (`AM`): dizindeki **eski sürüm** staged; yeni sürüm yalnız diskte. Dizindeki `yonetmen.ts` içinde `_Bot`/`pass123` geçişi **50** kez (`git show :botlar/yonetmen.ts | grep -c "_Bot\|pass123"`). Düz `git commit` eski sürümü commit'ler.
- `docs/ajanlar/RAPOR-botlar-asama1.md` (staged) ve `docs/YAPILACAKLAR.md` satır 24: "`<Oyuncu_Adı>_Bot`" adlandırma kuralını ve `Thorin_Bot` testini anlatıyor; mevcut karar (adlarda işaret yok) ile çelişir (belge; şifre içermiyor).

Öneri (müdür/bugger kararı; ben yapmadım, dizin başkalarının): commit'ten önce bu yolları dizinden çıkarın (`git rm --cached <yol>`; dosya diskte kalır) ve `botlar/` yeni sürümlerini `git add` ile yeniden hazırlayın. `git status` temiz olana kadar commit atılmamalı.

### 2. ORTA — Silme SQL'i `ACCOUNT_PREMIUM_DATA` satırlarını bırakıyor
`botlar/baglanti.ts` yorumuna göre LogInServer girişte `ACCOUNT_PREMIUM_DATA` satırı açar. Veritabanında şu an **50 bot hesabı için 50 satır** var (`SELECT COUNT(*)`), `araclar/sunucu/botlar-hesap-sil.sql` bu tabloyu silmiyor → silme sonrası artık satır kalır; aynı adlı hesap sonradan açılırsa eski premium kaydı devreye girer. `botlar/hesap-uret.ts` içindeki `silmeBetigi()` şablonuna `DELETE FROM ACCOUNT_PREMIUM_DATA WHERE strAccountID IN (SELECT ad FROM @hesap);` eklenmeli (bugger'ın dosyası; yeniden üretimde SQL dosyası bu şablonla ezilir, o yüzden önce şablon düzeltilmeli).
Diğer 17 oyuncu-bağlı tabloya (FRIEND_LIST, WAREHOUSE_ITEMLER, USER_KNIGHTS_RANK, TRASH_ITEMLIST, SEALED_ITEMS, USER_RENTAL_ITEM, WEB_ITEMMALL, PPCARD_LIST, MAIL_BOX gönderen/alıcı, BATTLE, KING_BALLOT_BOX, ACHIEVE_MAIN, DRAKI_*) bakıldı: botlar için **0 satır** (şimdilik). Bot ilerledikçe (arkadaş, depo, klan sıralaması) bunlar dolabilir; silme SQL'i Aşama 2'de yeniden gözden geçirilmeli.

### 3. ORTA — `tik()` hatası günlüğü boğabilir
`botlar/durum-makinesi.ts:128`: her tikte (8 Hz × 50 bot = 400/sn) hata yakalanıp **tam yığın izi** `console.error` ile yazılıyor. Kalıcı bir hata (ör. bozuk paket sonrası `undefined`) saniyede 400 yığın izi üretir; konsol/CPU kilitlenir ve asıl neden okunamaz. `botlar/baglanti.ts:38` paket işleme hatalarında da aynı. Öneri: bot başına en çok N hata/dakika, aynı mesajı tekrar yazma, sayacı telemetriye `hata` olayı olarak yaz (şema desteği eklendi, bkz. B).
`botlar/yonetmen.ts:119-120`: `uncaughtException`/`unhandledRejection` yalnız günlüğe yazıp süreci sürdürüyor; 50 bot için makul, ama bozuk durumda sessiz devam eder → sayaçla izlenmeli.

### 4. ORTA — `durum.json` Windows'ta atomik yazım hatası verebilir (doğrulanmadı)
`botlar/ortak.ts:62-67` `dosyaYazAtomik`: geçici dosya + `renameSync`. Windows'ta hedef dosya başka süreç (Vite, tarayıcı) tarafından açıkken `EPERM/EBUSY` olabilir; hata her 2 sn'de günlüğe düşer (`telemetri.ts:53`). Canlı gözlemlenmedi; ilk uzun çalıştırmada günlükte `durum.json yazılamadı` aranmalı.

### 5. DÜŞÜK — Kaynak/bellek riski (ölçümlü)
- **Harita önbelleği hiç boşaltılmıyor** (`botlar/dunya.ts:52`). Ölçüm (yalnız dosya yükleme, canlı değil): Moradon `14th_oldmoradon` 63 ms / +10 MB; 1024 m haritalar 90–170 ms / +9–17 MB; `karus2004` 307 ms / +51 MB; `elmo2004` 653 ms / +58 MB. Yükleme **eşzamanlı**: o sürede 50 botun hepsi durur (8 Hz döngü + paket okuma). Botlar 42 haritaya dağılırsa üst sınır yaklaşık 1 GB (hesap, ölçüm değil). Aşama 3'te harita geçişi açılınca önceden yükleme / en çok N harita önbelleği gerekir.
- **A\* açık küme doğrusal taramayla** (`botlar/harita/yolBul.ts`, fast): her genişletmede açık kümenin tamamı taranıyor (O(n²)). Ölçüm: 3 haritada 25'er uzun (>150 m) rastgele yol, en kötü 12 ms (Moradon), 6-11 ms (büyük haritalar); açık alanda sorun yok. Dar koridor/çıkmaz cepli senaryo **doğrulanmadı**; 50 botun aynı anda canavar peşinde yol yenilemesi (3 m'de bir) yükü canlı ölçülmeli.
- `#ziyaret` (`durum-makinesi.ts:90`) anahtarı harita numarası içermiyor: haritalar arası "gezilmiş" bilgisi karışır (mantık hatası, bellek sınırlı: harita alanı / 32 m²).
- Sınırsız büyüme **bulunmadı**: `canavarlar` (bölge listesiyle temizleniyor), `#torbalar` (45 sn), `#vurulanlar` (200 üstünde budanıyor), `esyalar` (eşya türü sayısı), `Telemetri.#bekleyen` (yazım hatasında 5000 ile sınırlı), bağlantı kuyruğu (2000 ile sınırlı) hep sınırlı.
- Döngü hızı: 8 Hz (125 ms) × 50; 60 FPS döngü yok. Hareket paketi gerçek client gibi 1,5 sn'de bir (`hareket.ts`); saldırı 1,15-1,45 sn. Sunucu paket yükü canlı ölçülmedi (yeni `botlar-perf.ts` ile ölçülecek).
- Disk: `anlik-*.jsonl` 50 satır / 30 sn ≈ 144 000 satır/gün (satır başına yaklaşık 250-400 bayt ≈ 35-60 MB/gün, tahmin); dönüştürme/silme yok. Hafta sonrası temizleme önerilir (okuyucu günlük dosyayı tek tek okur).

### 6. DÜŞÜK — "Ayırt edilemez" hedefi için gözlenebilir izler
Adlarda yasak parça yok (aşağıda doğrulandı). Yine de bir GM'in görebileceği örüntüler: 5'er 5'er (4 sn arayla) giriş ve hepsinin aynı anda çevrimiçi olması (sunucu yeniden başlayınca 50'si birlikte), hepsi `127.0.0.1` IP'si, hepsi Moradon'da seviye 1'den başlama, hepsi otomatik klan (Karus/Human) üyeliği, saldırı aralığının düzgün dağılımı. Kullanıcı kararı gerektirebilecek bir şey değil; bilgi olarak.
Hesap şifreleri `TB_USER.strPasswd`'de düz metin (oyunun kendi tasarımı; yerel makine).

### 7. DÜŞÜK — Dağınık dosya
`client/bold-savas.png`, `client/bold-son.png` (izlenmeyen ekran görüntüleri; eski bold ölçümlerinden kalma, bot verisi içermiyor). Silinmedi; commit'e girmemeli (`git status` `??`).

## B. Doğrulanan iyi noktalar
- **Şifreler:** `donusturulmus/botlar/hesaplar.json` yalnız orada. 50 şifre (16 karakter, 50/50 benzersiz) dizinden/çalışma ağacından/HEAD'den **aranıp bulunmadı** (`git grep -F -f`, `git grep --cached`, `grep -r` — izlenmeyen dosyalar dahil, `node_modules`/`donusturulmus`/`oyun-dosyalari` hariç; arama listesi hemen silindi). `.gitignore:7: donusturulmus/` hesaplar.json, `kayit/*.jsonl`, `web/botlar/durum.json`, `yonetmen.pid` dosyalarını kapsıyor (`git check-ignore -v` ile doğrulandı). Geçici şifreli SQL yalnız `%TEMP%`'te ve `finally` ile siliniyor; `%TEMP%\ke-bot-*.sql` artığı yok. Hiçbir betik şifreyi günlüğe yazmıyor (`grep sifre|console` boş).
- **Adlar:** 50 karakter adı ve 50 hesap adı `YASAK` listesiyle (`bot, gm, admin, test, npc, odin, ptah, nuwa, ogun, varuna, tangaroa, amaterasu, pachamama, kingces, kotest`) elle de tarandı: **eşleşme yok**; hesap = karakter adı değil (0 eşleşme). `adlar.ts` ayrıca kendi içinde `adUygunMu`/`hesapUygunMu` ile eler. Örnek adlar: SessizEgemen, IceFire, Tayfun2000, xKaanx…
- **Gerçek/GM hesaplara dokunma:** `botlar/*.ts` ve `botlar-hesap-sil.sql` içinde `admin/kingces/odin/ptah/nuwa/ogun/varuna/tangaroa/amaterasu/pachamama` yalnız yasak liste ve yorumda geçiyor; hiçbir `INSERT/UPDATE/DELETE` bu adları hedeflemiyor. Silme SQL'indeki 50 karakter ve 50 hesap adı `hesaplar.json` ile **birebir aynı** (betikle karşılaştırıldı), 21 `DELETE`nin hepsi `WHERE … IN (SELECT ad FROM @karakter|@hesap)` koşullu, koşulsuz silme yok, `CURRENTUSER` koruması var. Veritabanında bot adlarıyla gerçek/GM hesabı çakışması: 0.
- **Silme SQL'indeki tek geniş satır:** `UPDATE KNIGHTS SET Members = (SELECT COUNT(*) FROM USER_KNIGHTDATA …)` **bütün klanları** günceller (yalnız bot klanı değil). Şu an iki klan (Karus 33, Human 27 üye) ve sayaçlar zaten tutarlı (uyumsuz klan: 0), yani bugün zararsız; gelecekte elle düzenlenmiş klan sayıları varsa ezilir.
- **`--sifirla`** (`karakter-olustur.ts`) yalnız bot karakter adlarında `Gold/strItem/strSerial` sıfırlıyor, önce `USERDATA_YEDEK_20261127` yedeği alıyor.
- **SQL enjeksiyonu:** `sqlMetin` yalnız `[A-Za-z0-9_]` kabul ediyor, aksi halde hata.
- **Testler:** `kopru`: `npx tsc --noEmit` temiz; `botlar`: `tsc -p ../botlar/tsconfig.json` temiz (düzeltme sonrası); `node --test ../botlar/*.test.ts ../botlar/harita/*.test.ts` 21/21; yalnız harita testleri 11/11.

## C. Telemetri biçimi: eski `BotOlayı` (botlar/durum.ts, dizindeki taslak) ve `Olay` farkları
Bugger'ın güncel kodu (`botlar/telemetri.ts`) zaten `Olay`/`OlayBot` kullanıyor; farklar yalnız eski taslak için ve **dizindeki `durum.ts`/`test.ts` silinmeli** (bulgu 1):

| Konu | Eski `BotOlayı` | Ortak `Olay` (uyulacak) |
|---|---|---|
| Kimlik | yok (olay botun içinde) | `botId` (b01..b50) ve `ad` (karakter adı) her olayda |
| Zaman | `zaman` (Date.now) | aynı (`zaman`, ms epoch) |
| Tür adları | `login, spawn, levelup, monsterkill, olum, reborn, loot, hareket_basladi, hareket_bitti, saldiri, hasar_aldi, hata` | `login, seviye, oldur, oldu, coin, esya, harita, oturum-basladi, oturum-bitti, hata` (`hata` yeni eklendi) |
| `bilgi` | zorunlu `Record` | isteğe bağlı; anahtarlar sözleşmeli: `seviye{seviye,onceki}`, `oldur{canavar,seviye,toplam}`, `oldu{saldiran,x,z,toplam}`, `coin{miktar,toplam}`, `esya{no,adet}`, `harita{bolge,harita}`, `oturum-basladi{bolge,x,z,seviye,coin}`, `oturum-bitti{neden,seviye,oldurme,olum,coin}` |
| Kişilik ölçeği | 0–100 tamsayı | 0–1 ondalık (`Kisilik`, panel 0,3/0,7 eşikleri) |
| Hareket/saldırı olayı | her adım/saldırı olay | **yazılmaz** (hacim): yalnız anlamlı olaylar; hareket `anlik` kaydında |
| Anlık durum | `BotDurum` (bigint deneyim: `JSON.stringify` çöker) | `OlayBot` (bigint yok), 30 sn'de bir `anlik-<gün>.jsonl` |

Bugger'ın uyması/dikkat etmesi gerekenler (güncel kodda kalanlar):
1. **Tür kümesi dışına çıkma:** yeni olay (alış/satış/parti/sohbet/ölüm nedeni) gerekirse `Olay['tur']` birliğine **bold'a haber vererek** ekle; okuyucu bilinmeyen türleri sayar ama eğriye katmaz.
2. **`coin` olayı** `bilgi.miktar` (kazanılan, pozitif) taşır; Aşama 2'de **harcama/satış** için ayrı tür (`coin-harca`) ya da `miktar` negatif değil ayrı alan kullan: `OlayBot.coin` şu an "kazanılan toplam", **bakiye değil**; bakiye için `OlayBot`a `bakiye` alanı önerilir.
3. **`OlayBot.esya[].ad`** şu an `String(no)`: eşya adı eşleme tablosu bağlanana kadar yalnız `id` güvenilir.
4. **Gün adı UTC:** `telemetri.ts` `gun()` `toISOString().slice(0,10)` kullanıyor (UTC); yerel saat 00:00-03:00 arası olaylar önceki günün dosyasına yazılır (müdürün "yerel tarih" notu bununla çelişir; okuyucu dosya adından bağımsız hepsini birleştirir, `--gun` yalnız dosya adına bakar). İstenirse tek yerde yerel güne çevrilebilir (bugger).
5. **`durum.json`:** `clientFps` hep `null` (yazan botlar, ölçen bold); bold'un FPS aracı ayrı dosya yazar, panelde göstermek için ya `Telemetri.durumYaz` bold'un `kayit/perf-son` dosyasını okur ya da alan boş bırakılır (karar ross/bugger).
6. **Tek yazar kuralı:** `durum.json`'u yalnız `botlar/telemetri.ts` yazar. Bold'un eski `durumJsonOlustur/durumJsonYaz` işlevleri (başka biçim yazıyordu) **kaldırıldı**.
7. `olaylar-*.jsonl` içinde bozuk satır olursa okuyucu atlar ve sayar; yine de yarım yazılmış son satırı önlemek için `telemetriKaydet`'in tek `appendFileSync` çağrısı korunmalı.

## D. Bold araçlarında yapılan düzeltmeler
- `client/scripts/boldBotAstama1.mjs`: baştan yazıldı. `+user_bots` ve tarayıcı tamamen kaldırıldı; yalnız `olaylar-*.jsonl`, `anlik-*.jsonl`, `durum.json` okur; veri yoksa rapor üretmez. Eskiden sabit/simüle sayılar (`15.5, 58, 320, 185`, "Cesur Bot Seviye 15…") yazıyordu: **kaldırıldı**.
- `araclar/performans/botlar-telemetri.ts`: `case 'koptu'` tip hatası (botlar tsc'yi kıran, müdürün bildirdiği) giderildi; öğrenme eğrisi hesabı `(zaman − başlangıç) % aralık === 0` süzgeci yüzünden hemen hemen hiçbir olayı saymıyordu (hep 0 çıkardı) ve "en hızlı/yavaş bot" sabit `Bot1`/`BotN`'di → yeniden yazıldı (bot başına 1/6/24 saat sonraki durum, gözlem dolmadıysa boş; tahmin yok). `telemetriKaydet` artık boş listede dosyaya satır başı yazmıyor. 5 birim testi (`botlar-telemetri.test.ts`).
- `araclar/performans/botlar-perf.ts`: `PerformansRaporu.fpsDusierlerArlk` yazım hatası, `window.__deltaMs` (client'ta yok; FPS hep 60 çıkardı) ve `Get-Process` her örnekte 2 sn uyutmak kaldırıldı; tek PowerShell çağrısıyla GameServer + yönetmen süreci + 15001 bağlantı sayısı. 4 birim testi (`botlar-perf.test.ts`).
- `client/scripts/boldBotFps.mjs` (yeni): isteğe bağlı tarayıcı FPS ölçümü (varuna ile; yalnız bot ve test hesapları çevrimiçiyse çalışır). Canlı çalıştırılmadı.
- `client/scripts/boldBot.mjs`: eski CBot gözlem aracı; başına "yaşayan botlar için kullanılmaz" notu.
- `docs/raporlar/2026-11-27-bold-bot-telemetri.md`: "geçersiz" notu eklendi (araçlar gerçek veriyle hiç çalıştırılmamıştı).

## E. Doğrulanmadı
Canlı 50 bot altında: GameServer CPU/bellek, yönetmen CPU/bellek eğimi, tarayıcı FPS, `durum.json` yazım hataları, log boğulması. Taban (0 bot, 21 sn, yalnız ölçüm aracının denemesi): GameServer CPU ort. 5,7 % (tek çekirdek ölçeği; 0,6-8,4 arası dalgalı), 131,8 MB, 114 iş parçacığı, 325 tutamaç, oyun portunda 0 bağlantı; bu çok kısa bir örnek, taban olarak kullanılmamalı (en az 5 dk: `node araclar/performans/botlar-perf.ts --sure 300 --etiket 0bot`).
