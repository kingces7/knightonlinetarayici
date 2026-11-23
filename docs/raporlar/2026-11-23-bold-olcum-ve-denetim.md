## Görev: Performans ölçüm turu (sessiz pencere) + ilk denetim (bold, 2026-11-23)

Ortam: Edge `--headless=new --use-angle=d3d11 --mute-audio`, GPU açık, 1600x900, port 9555/9556; diğer oturumlar kapalıydı (sessiz pencere). Headless ekran yenileme tavanı ~240 FPS olduğu için mutlak FPS "tavana yakın" okunmalı; önce/sonra karşılaştırmaları aynı sayfada dönüşümlü (A/B) yapıldı. Gerçek kullanıcı ekran kartı ve görünür pencere FPS'i ölçülmedi.

### 1. Değiştirilen dosyalar
- `client/src/dunya/nesneler.ts`, `su.ts`, `efekt.ts`, `client/src/main.ts` (hedef halka) — çift yüzlü saydam malzemelere `forceSinglePass: true` (müdür onayladı).
- `client/src/dunya/karakter.ts`, `client/src/main.ts` — ekran dışı canavar/NPC animasyon seyreltmesi (`ekranDisi`, `yakala()`, `ekranDisiniAyarla`) (müdür onayladı).
- `client/src/main.ts` — (yeni) giriş/taht katmanı açıkken oyun döngüsü erken döner (`document.body.dataset.girisAcik`); `izdusum` her çağrıda `clone()`/`new Vector3` üretmiyor (ortak vektörler).
- `client/src/arayuz/girisEkrani.ts` — (yeni) `ac()` içinde `girisAcik` işareti konur, `kapat()` içinde kaldırılır (ross'un dosyası, 3 satır).
- `client/src/oyun/veri.ts` — `esyaAdiIngilizce`: `Hazir Paket` regex'indeki bozuk `\b` (geri tuşu karakteri) düzeltildi; `GÜNLÜK` deseni `G.NL.K` yapıldı (hem bozuk hem düzgün karakteri yakalar).
- `client/src/oyun/sunucuDunyasi.ts` — bilinmeyen paket günlüğü `window.__op` 500 kayıtla sınırlandı (sınırsız büyüyordu).
- `client/scripts/senkronOlcum.mjs` — düz yazılı test hesabı şifresi kaldırıldı, `KO_HESAP`/`KO_SIFRE` ortam değişkeni kullanıyor.
- (yeni) `client/scripts/_bold.mjs`, `boldOlcum.mjs`, `boldAB.mjs`, `boldProfil.mjs`, `boldMalzeme.mjs`, `boldTuzak.mjs`, `boldSahne.mjs`, `boldGoruntu.mjs`, `boldEkranDisiTesti.mjs`, `boldKesif.mjs`, `boldSunucu.mjs`, `boldGiris.mjs`, `boldGirisGoruntu.mjs`, `boldKapi.mjs`, `boldUzun.mjs`, `boldAg.mjs`, `boldDomSizinti.mjs`, `boldDokuOn.mjs`, `boldYukleme.mjs`.
- `client/src/oyun/varliklar.ts` — (yeni, 2. tur) `Varlik.bellekSalla()` ve `GanimetKutusu.bellekSalla()`: sahneden kalkan varlığın kendi iskelet dokusu (bone texture), seçim kutusu geometrisi ve kutu malzeme kopyaları dispose edilir (ortak önbellek geometri/malzeme/dokusuna dokunulmaz).
- `client/src/oyun/sunucuDunyasi.ts` (`kaldir`, `oyuncuKaldir`), `client/src/main.ts` (ganimet kutusu ömrü bitince, yerel canavarlar sunucu moduna geçerken) — `bellekSalla()` çağrıları (4 satır).
- (yeni) `araclar/performans/kopru-gecikme.ts`, `test-karakter-sil-bold.sql` (yalnız `KoBold%` karakterleri; kotestg2 + ödünç kotest3; hesabın satırı yalnız içinde başka karakter kalmadıysa silinir; depo yalnız kotestg2), `test-karakter-gold-bold.sql` (KoBold% → Gold 100000), `test-karakter-seviye-bold.sql` (KoBold% → Level 20); ikisi de müdür onayıyla, çevrimdışı karakterde, yalnız KoBold%.
- (yeni, 2. tur) `client/scripts/boldSizinti.mjs`, `boldHazirla.mjs`, `boldGecis.mjs`, `boldKapiTara.mjs`, `boldIki.mjs`.
- (3. tur) `client/src/dunya/efekt.ts` — parça süresi dolunca (satır ~133) ve grup temizliğinde (satır ~99) halka/şerit efektlerinin geometrisi dispose edilir; `client/src/oyun/varliklar.ts` `Oyuncu.modelDegistir` — eski modelin iskeleti dispose edilir. (yeni) `client/scripts/boldEfektSizinti.mjs`, `boldEfektTek.mjs`, `boldEfektGoruntu.mjs`.
- (yeni) `docs/raporlar/2026-11-23-bold-olcum-ve-denetim.md` (bu dosya). `docs/raporlar/2026-11-23-bold-taban-olcum.md` ilk tur (gürültülü) ölçümdür; sayıları bu rapor geçersiz kılar.
- Veritabanı: yalnız test karakteri `KoBoldA` silindi (`test-karakter-sil-bold.sql`). Başka veri değişmedi.

### 2. Yapılan işlemler
**Sessiz pencerede mutlak sayılar** (aynı betik, yeni kod):

| Senaryo | FPS (boşta / koşu) | p99 kare | en uzun kare | 33 ms üstü kare |
|---|---|---|---|---|
| Moradon, çevrimdışı (3 tekrar) | 143-159 / 143-197 | 8-11 ms | ≤16 ms | 0 |
| karus2004 (Luferson haritası) | 211-233 / 197-220 | 6-8 ms | ≤14 ms | 0 |
| elmo2004 (El Morad) | 184-202 / 147-168 | 6-9 ms | ≤14 ms | 0 |
| newfreezone_b (327 bin üçgen) | 226-231 / 217-229 | 6 ms | ≤11 ms | 0 |
| Moradon, sunucu modu, şehir koşusu 60 sn | 145 / 219 | 7,5-9 ms | 17 ms | 0 |
| Moradon, canavar kesme (basit / skill, 30 sn) | 150 / 161 | 9,6 / 8,2 ms | 42,9 (1 kare) / 14 ms | 1 / 0 |

**Pencere açılışları (sunucu modu):** envanter ilk açılış ~155 ms (soğuk), sonra 1-12 ms; mağaza (silahçı) ilk 28-82 ms, sonra 1-10 ms; GM Market penceresi (2958 simge, doğrudan açılarak) 2-14 ms; harita (minimap) ilk 75 ms, sonra ~0 ms. Açıkken FPS düşmüyor (>230). Bugger'ın "mağaza simgeleri ~4 sn" bulgusu simge ÖN YÜKLEMESİ için; pencere açılışı artık gecikmiyor.

**Giriş ekranı ve taht salonu:** kanvaslar ekranı tamamen örttüğü hâlde arkadaki Moradon sahnesi (388 çağrı, 146 bin üçgen) saniyede ~130 kez boşuna çiziliyordu. Düzeltme sonrası: giriş ekranı 137 → 239 FPS, taht salonu 132 → 240 FPS, gizli çizim 1061-1096 → 0 (8 sn'de). Taht salonunda tahtlar arası geçişte de 127 → 240 FPS. Giriş formu açılışı 3,1-3,5 sn, taht salonu açılışı ~2 sn, oyuna giriş ~4,6 sn. Oyuna girince çizim normal geri geliyor (8 sn'de 1780 çizim; ekran görüntüsü doğru).

**Yükleme (soğuk önbellek, her ölçüm yeni tarayıcı profili):** Moradon 2,8-3,0 sn (son kaynak 1,9 sn'de biter: ~2 sn ağ, ~1 sn çözümleme/kurulum; 250 istek, 73 MB, glb 43 MB). newfreezone_b 3,9 sn (240 istek, 106 MB; nesneler.glb 45 MB tek dosya). Önceki "22-24 sn" soğuk yükleme bu pencerede çıkmadı: o ölçümler Vite'in ilk dönüşümü ve eşzamanlı oturumların yüküyle birlikteydi. Yerel makinede ağ ~0 olduğu için GERÇEK internet üzerinde indirilecek 73-108 MB asıl risk. Sıkıştırma tahmini (gzip): `karolar.bin` %24, karakter .glb %22, `nesneler.glb` yalnız %87 (içinde PNG var). Yani sunucu tarafı sıkıştırma karakter+karo verisinde işe yarar, nesneler.glb'de yaramaz.

**Ağ gecikmesi:** köprünün kendi gidiş-dönüşü p50 0,065 ms, p99 0,2 ms (yerel TCP yankı sunucusuyla, 3000 mesaj; `araclar/performans/kopru-gecikme.ts`). Giriş fazı istek→cevap 7-26 ms (26 ms = veritabanlı giriş). Oyun fazı sohbet yankısı (tarayıcı → köprü → GameServer → geri) 13-19 ms (n=25). Ağ darboğaz değil.

**Uzun oturum (12 dk, sunucu modu, her dakika çöp toplama sonrası ölçüm):** JS yığını 48,2 → 50,2 MB (düz), olay dinleyicisi 1377 (sabit), sahne nesne sayısı 1257 (sabit), FPS dakikadan dakikaya sabit (koşu 202-236, p99 6-7 ms). Geometri 314 → 332 ve doku 422 → 458: yavaş büyüme, ilk görülen modellerin önbelleğe girmesi. DOM düğümü +364: sohbet/bilgi günlükleri; ikisi de sınırlı (60 satır / `EN_COK_MESAJ`), yani sızıntı değil. JS tarafında sızıntı yok. UYARI: bu ilk testte karakter şehir merkezinde başladığı için canavar yoktu (döngü koşu + pencere + minimap); savaşlı tur ayrıca yapıldı ve GPU sızıntısını ortaya çıkardı (aşağıdaki "GPU bellek sızıntısı").

**GPU bellek sızıntısı (savaşta; 2. tur bulgusu, DÜZELTİLDİ):** savaşlı 12 dk testte JS yığını düzdü (55-57 MB) ama `renderer.info.memory` sürekli büyüyordu: geometri 356 → 1331, doku 588 → 3915 (dakikada ~+300 doku, ~+90 geometri). Neden: sahneden kalkan canavar/oyuncu/ganimet kutusu için hiçbir şey dispose edilmiyordu; her klonun kendi iskelet dokusu (SkeletonUtils klonu → bone texture) ve seçim kutusu geometrisi GPU'da kalıyordu. WebGL sayacıyla kanıt (90 sn savaş): 344 doku oluşturuldu, 0 silindi. Düzeltme (`bellekSalla`) sonrası: 317 oluşturuldu / 253 silindi, 240 sn'de ardışık 80'er sn dilimlerde net artış geometri +2/+2/−2, doku −4/−5/−14 (yani ~0, sızıntı yok). Çizim aynı (ekran görüntüsü: canavarlar, halka, etiketler doğru), savaş FPS'i aynı (140-152). Gerçek bir uzun oyunda (saatler) bu sızıntı GPU belleğini doldurup takılma/çökme yapardı; en önemli bulgu budur. Not: düzeltmeden sonra 12 dk'lık savaşlı testi baştan çalıştırmadım; 240 sn'lik sabit durum dilimleri ve 4 dk'lık savaş turu yeterli kanıt sayıldı.

**GPU denetimi, 3. tur (Npc, efektler, ganimet kutusu, harita değişimi):**
- **Efektler (`dunya/efekt.ts`) — sızıntı bulundu, DÜZELTİLDİ:** 21 efektin hepsi 3 tur oynatıldı (`boldEfektSizinti.mjs`). Doku önbelleği sağlam (2.-3. turda net doku ~0). Ama 3 efekt (500, 2102, 10029; halka/şerit "tür 3" parçaları) her oynatımda yeni `BufferGeometry` üretip hiç dispose etmiyordu (tur başına +5/6 geometri, +15-18 tampon). Kök neden: parça süresi dolunca `s.mesh?.removeFromParent()` ile gruptan ÖNCE çıkıyor, grup temizliği geometriye ulaşmıyordu. Düzeltme: parçanın kendi çıkışında (satır ~133) geometri dispose edilir. Sonra: net geometri 0, tampon oluşan/silinen 15/15. Ekran görüntüsünde şerit/parıltı efektleri doğru çiziliyor. Bu sızıntı küçük (birkaç geometri/cast) ama sınırsızdı: uzun savaşta skill spam'i ile birikirdi.
- **Model değişimi (`Oyuncu.modelDegistir`):** girişte bir kez; eski modelin iskeleti dispose edilmiyordu, eklendi (1 satır).
- **Npc:** haritada bir kez oluşturulur, hiçbir yerde kaldırılmaz (yalnız GM NPC'leri sahneden çıkıp tekrar girer, bilerek dispose edilmedi); sunucudaki dost NPC'lerin modeli yok. Kodla incelendi, sızıntı yolu yok.
- **Uçan efekt nesneleri (`ucanEfektler`):** yalnız boş `Object3D`; GPU kaynağı yok. Efektin kendisi yukarıdaki düzeltmeyle temiz.
- **Ganimet kutusu:** kaldırma yolu `bellekSalla` (2. tur) ile temiz; savaşta kutular oluşup süresi dolarken net artış ~0.
- **Harita değişimi:** `haritayaGec` sayfayı tamamen yeniler (`location.search`), sahne yerinde değiştirilmez: tarayıcı her şeyi serbest bırakır, sahne düzeyinde sızıntı olamaz.
- **Savaş turu (240 sn, 3 dilim) bütün düzeltmelerle:** net geometri/doku 17/17, 12/4, 3/4 (azalıyor; kalan, ilk kez görülen canavar türlerinin önbelleğe girmesi: ağda yeni `karakter/*.glb` istekleri görülüyor); oluşan/silinen doku 401/384, 504/500, 360/356.

**Harita geçişi ve /swap, kısaltılmış bekleme sonrası (4. tur; uçtan uca, gerçek giriş ekranıyla `giris=1`, otomatik giriş; `boldGecis2.mjs`; tetik = "Confirm" tıklaması ya da `/swap` Enter; bitiş = yeni sayfada oyuncu hazır):**

| Geçiş | Tetikten sayfa yenilemeye | Tetikten oyunda hazır | Not |
|---|---|---|---|
| Kapı Moradon → Luferson (3 tekrar: KoBoldA/C/D) | 0,65-0,68 sn | **3,0 / 3,4 / 3,5 sn** | 1 yenileme |
| `/swap` aynı bölge (D Luferson → A Luferson) | 1,46 sn | **4,3 sn** | 1 yenileme |
| `/swap` farklı bölge (Luferson → Moradon karakteri; 2 tekrar) | 1,41-1,44 sn | **6,9 / 7,0 sn** | 2 yenileme (aşağıya bak) |

Önceki durum (müdür değişikliğinden önce): onaydan sayfa yenilemeye 4,19 sn (ölçüldü; ~3,9 sn'si sabit bekleme), toplam 10-13 sn TAHMİN (yenileme sonrası harita yükleme + giriş ayrı ölçülüp toplandı). Şimdi aynı kapı geçişi onaydan oyunda hazıra 3,0-3,5 sn (ölçüldü): yaklaşık 3,5 sn kazanç yenileme aşamasında, toplamda ~7-9 sn. Kontroller: "Waiting for the previous session to close…" bekleme ekranı hiçbir geçişte görülmedi (yeniden deneme gerekmedi), sunucuda 1 çevrimiçi satır (çifte giriş yok), geçişlerde takılma yok, sayfa hatası yok (yalnız bir "404" konsol satırı; URL yakalanamadı, `response` olaylarında 400+ yok: büyük olasılıkla tarayıcının `favicon.ico` isteği). Yeniden deneme yolu (600 ms × 50) bu koşullarda hiç çalışmadığı için zorlanmadı; eski oturum sunucuda geç kapanırsa nasıl davrandığı doğrulanmadı.
- **Bulgu (öneri, yapılmadı):** `/swap` ile başka BÖLGEDEKİ karaktere geçmek iki sayfa yenilemesi yapıyor: önce mevcut haritada yenileniyor, giriş sonrası karakterin bölgesi farklıysa `haritayaGec` bir kez daha yönlendiriyor (6,9 sn, aynı bölgeye geçişin 4,3 sn'sine karşı). Hedef karakterin bölgesi yenilemeden önce biliniyorsa (karakter listesinde varsa) ilk yenileme doğrudan doğru haritaya yapılıp ~2,5 sn kazanılır; karakter listesi `ad/seviye/sinif` taşıyor, bölge yok.
- **Karakter yüzünden bulgu:** Luferson'dan Moradon'a dönen kapı yok (fast listesine yazıldı), bu yüzden ölçüm her tekrar için ayrı karakter kullandı.

**Harita geçişi (Moradon → Luferson Castle, gerçek kapı; ilk ölçüm, kısaltmadan ÖNCE; KoBoldA seviye 20, 100.000 Gold):** onay tıklamasından sayfa yenilemeye 4,2 sn (sunucu gidiş-dönüşü + `haritayaGec` içindeki sabit 400 ms + 3500 ms bekleme, `main.ts` `bolgeDegisimi`); yenilemeden sonra yeni harita karus2004 yüklenir (aynı haritanın yükleme ölçümü: 2,6 sn sıcak, 5,3 sn soğuk) ve sunucuya yeniden girilir (~3,4 sn). Tahmini toplam 10-13 sn; yalnız ilk aşama (4,2 sn) tek tek ölçüldü, ikincisi test modunda (`?giris=0`) otomatik giriş olmadığı için haritanın ayrı yükleme + giriş ölçümlerinden toplandı (doğrulanmadı: gerçek `?giris=1` akışında uçtan uca tek ölçüm). 4,2 sn'nin ~3,9 sn'si koda gömülü sabit bekleme: eski oturumun sunucuda kapanmasını beklemek için olduğu varsayılıyor; kısaltmak mümkün ama "already in the game" riski var (önerilir, yapılmadı). Luferson'dan Moradon'a dönen kapı bulunmadı (karus2004'te 7 kapı tarandı: hepsi Luferson içi/Linart/Bellua/Kalluga). Karakter bu yüzden Luferson'da kalır.

**İki hesaplı ağ trafiği (KoBoldA + KoBoldB/kotest3, Moradon şehir merkezi):** iki oyuncu birbirini görüyor. Duran: 0,3 paket/sn gelen, ~0 KB/sn. Koşan: ~1,1-1,4 paket/sn giden (0,03 KB/sn), ~3,7-4,2 paket/sn gelen (0,1 KB/sn). Ağ yükü ihmal edilebilir. B oyuncusunun kare süresi 177 FPS, p99 9,5 ms; A sayfasının 46,6 FPS/1003 ms karesi güvenilmez (aynı pencerede ikinci sekme açıkken arka plan sekmesi kısılıyor). B→A sohbet: 6-8 ms (n=5; diğerleri arka plan sekmesinde 500 ms içinde yakalanamadı).

**Kök nedenler (kanıtlı):** (a) iki geçişli çizimde `material.version` her karede artıyordu (kare başına ~1380 artış; profilde `getParameters` %7,5, `setProgram` %35): `forceSinglePass` ile 0'a indi, Moradon +%31 FPS (A/B, 3+3 tekrar). (b) 2479 kemik/258 iskeletli mesh: ekran dışı seyreltme +%11 FPS. (c) giriş/taht gizli çizimi (yukarıda). (d) `texSubImage2D` bulgusu KAPANDI: three.js ilk doku yüklemesini de bu çağrıyla yapıyor; önyükleme A/B'sinde (3 tekrar) fark yok (en uzun kare 16,6 → 15,7 ms, 33 ms üstü kare 0), kalıcı sorun değil; ilk raporda "her karede" demiştim, yanlıştı.

**Denetim (6153d50 sonrası çalışma ağacı: 36 değişen, ~77 yeni dosya):** client, kopru, araclar farkları okundu. Bulgular bölüm 5'te.

### 3. Bağımlı olduğu sistemler
- `girisAcik` işareti: `girisEkrani.ts` (ross) koyar/kaldırır, `main.ts` döngüsü okur. Giriş katmanı başka bir yoldan kaldırılırsa (kapat() çağrılmadan) oyun çizimi durur.
- Ekran dışı seyreltme: `Canavar`/`Npc` modelinin `ekranDisi` alanı ve `grup.matrixWorldAutoUpdate`; çizimden hemen önce `main.ts` ayarlar.
- Ölçüm betikleri: Vite (5173), köprü (8081), GameServer/LogInServer; `KO_HESAP=kotestg2`, `KO_SIFRE` (hafızadaki test hesabı notu).
- Harita çıktıları (fast): `araclar/harita` değişiklikleri (asılı su ayıklama, `EK_NESNELER`, `CARPISMA_OPD`) `donusturulmus/web/harita/*` yeniden üretilmeden etkisizdir; `donusturulmus/` git'e girmediği için başka makinede yeniden üretim gerekir.

### 4. Test sonuçları
- `npx tsc --noEmit`: client, kopru, araclar temiz (çalışma ağacı + bu turdaki düzeltmeler sonrası yine client temiz).
- `kopru` `npm test`: 113/113 (iki kez). `araclar` `npm test`: 77/77.
- Eşya adı regex'leri: `donusturulmus/web/esya/tum.json` içindeki tüm adlara karşı denendi; çevrilmeyen `Hazir`/`Adet`/`GÜNLÜK` kalmadı ("VIP Ready Pack", "[3 DAYS]", "(5 pcs)").
- Oyun turu (kotestg2 / KoBoldA): giriş ekranı → taht salonu (karakter görünür, ◀▶ geçiş akıcı) → oyuna giriş → Moradon yürüme → canavar kesme + skill (seviye 1 → 6) → envanter/mağaza/minimap → kapı listesi ("Zone List": Luferson Castle, Luna Valley Entrance, Delos, Ronark Land; ücret 5.000 coin). Ekran görüntüleri tarandı: görsel bozulma yok.
- 2. tur: Gold + seviye 20 SQL'leriyle (müdür onayı, yalnız KoBold%) gerçek harita geçişi ölçüldü (Moradon → Luferson), iki hesaplı trafik ölçüldü, savaşlı 12 dk bellek koşusu yapıldı ve GPU sızıntısı bulundu/düzeltildi. Düzeltme sonrası tam tur (şehir 60 sn, savaş 30+30 sn, envanter/mağaza/harita pencereleri): hata yok, savaş 140-152 FPS, pencereler 1-336 ms (ilk soğuk mağaza açılışı bu turda 336 ms, öncekinde 28-82 ms: değişken).
- Kodlar: `npx tsc --noEmit` client ve araclar temiz, `kopru` `npm test` 113/113 (düzeltme sonrası yeniden).
- Doğrulanmadı: harita geçişinde `?giris=1` ile uçtan uca tek ölçüm (aşamalar ayrı ölçüldü), düzeltme sonrası baştan 12 dk savaşlı koşu (240 sn'lik sabit durum + 4 dk'lık tur yapıldı), gerçek ekran kartı FPS'i, GM Market'in sunucu üzerinden (GM hesabıyla) açılışı (müdür: atla), düzeltmenin saatler süren oyundaki toplam etkisi.
- Test karakterleri `KoBoldA`/`KoBoldB` silindi (kotestg2 ve ödünç kotest3 hesaplarında başka karakter/depo verisine dokunulmadı; kotest3 hesabı bugger'a geri bırakıldı); bold Edge süreci kalmadı.

**Test hesabı geçişi (4. tur):** bold hesapları varuna (ana) ve tangaroa (ikinci). Bütün `bold*.mjs`/`_bold.mjs` yalnız bu iki hesabı kabul eder, şifre yalnız `KO_HESAP`/`KO_SIFRE` (`KO_HESAP2`/`KO_SIFRE2`) ortam değişkeninden gelir. Yeni hesaplar giriş yapamıyordu: `ACCOUNT_LOGIN` yordamı `CHECK_ACCOUNT` satırı ister (müdür taslağımla ekledi, giriş doğrulandı). Hesabın kalıcı ana karakteri `varuna` (Karus savaşçı, seviye 1) oluşturuldu; müdürün tetikleyicisi onu GM yaptı (Authority 0, 2,1 milyar coin). Ana karaktere hiç oyun oynatılmadı, silinmedi. Ölçüm/test için ayrı `KoBold*` karakterleri açılıp silindi.
- **Silme SQL'i hatası (bulundu, düzeltildi):** ana karakter hesapta kalınca `ACCOUNT_CHAR` satırı silinmiyordu ama silinen KoBold yuvaları (`strCharID2..4`) ve `bCharNum` olduğu gibi kalıyordu: hesap "4/4 dolu" görünüp yeni karakter açılamıyor, seçim "Character selection failed (code 0)" veriyordu. `test-karakter-sil-bold.sql` artık hayalet KoBold yuvalarını da bulur, boşaltır (NULL), kalan karakterleri öne toplar ve `bCharNum`'u yeniden hesaplar; yalnız KoBold dışı karakter kalmayan satır silinir. Doğrulandı: sonuç `varuna | bCharNum 1 | varuna, NULL, NULL, NULL`.
- **`boldGiris.mjs`:** hesapta ana karakter varken KoBold karakterini ◀ yönünde bulamıyordu (oyuna girişi sessizce atlıyordu); ortak `tahttaSec` yardımcısı iki yönde arar. Taht ölçümleri aynı (240 FPS, gizli çizim 0).

### 5. Bilinen hatalar
Commit öncesi engel / karar bekleyen:
1. **Test hesabı şifresi depoda (karar gerekli):** `client/scripts/senkronOlcum.mjs` içinde `kotest` hesabının şifresi düz yazılıydı; commit `39431ef` (18 Kasım) içinde ve bu commit `origin/main`'de (GitHub'da). Çalışma ağacındaki dosya düzeltildi, ama geçmişte kalır (şifreyi bu rapora YAZMADIM; `git show 39431ef:client/scripts/senkronOlcum.mjs` ile görülür). Seçenekler: (i) olduğu gibi bırak, hesabın şifresini değiştir (yerel test hesabı, düşük risk); (ii) geçmişi yeniden yaz (force-push gerekir, kullanıcı onayı şart). Aynı şifre başka yerde kullanılıyorsa değiştirilmeli. Tarama sonucu başka dosyada düz şifre yok. GÜNCEL (müdür): eski `kotest` şifresi 2026-11-23'te değiştirildi, yeni test hesapları farklı şifreli; geçmişteki satır artık geçersiz bir şifre taşıyor (geçmişi yeniden yazmak gerekmez, kullanıcı karar verecek). Son tarama (izlenen + izlenmeyen dosyalar): hiçbirinde eski ya da yeni şifre yok.
2. **`araclar/sunucu/test-karakter-sil-genel.sql` tehlikeli:** kotestg1, kotestg2, kotestg3 hesaplarının TÜM karakter/depo kayıtlarını siler (başka oturumların karakterleri dahil). Bold kendi dar SQL'ini kullanıyor; müdür başkalarına bildirmeli.
3. Çalışma ağacı tek parça hâlinde commit'e hazır görünüyor: tip denetimi ve testler temiz, derleme engeli yok.

Engel olmayan:
4. `.vscode/settings.json` kullanıcının kişisel editör ayarı (yazı tipi/boyut); commit'e katılacaksa bilinçli olmalı.
5. Git `core.autocrlf=true` uyarıları (çok sayıda dosyada CRLF→LF): satır sonları karışık, commit diff'i gürültülü olabilir.
6. `oyunArayuzu.ts` başında `import`'lar arasına `const IRK_ADLARI` girmiş (stil; ross).
6b. **Kalan olası sızıntılar (denetlenmedi):** `bellekSalla` yalnız canavar, diğer oyuncu ve ganimet kutusu için eklendi. NPC (`Npc`), uçan efekt nesneleri ve harita değişiminde yerel canavarlar da benzer kaynak taşıyabilir; haritalar arası geçişte sayfa yenilendiği için sorun olmaz, ama GM NPC'leri (`gmNpcler`, sahneden çıkıp tekrar girer) bilerek dispose edilmedi. `Efekt` sınıfı kendi tanecik malzemelerini dispose ediyor (kodda görüldü), ölçülmedi.
7. Savaşın ilk görüldüğü karede tek 43 ms'lik kare (yeni canavar modeli/dokusu ilk kez yükleniyor, 528 → 660 doku). Kalıcı değil; istenirse canavar modelleri harita yüklenirken önceden hazırlanabilir (görsel etkisi yok, yükleme süresini artırır).
8. Ekran dışı seyreltme: ekran dışındaki bir canavara skill efekti bağlanırsa efekt eski konumda başlayabilir (kuramsal; test edilmedi).
9. Sunucu `game.log` baştan sona "Lisans Bitti" satırlarıyla doluyor (`GameServerDlg.cpp` `LicenseSystem`, bitiş 01.06.2025). Dönüş değeri kullanılmıyor, sunucu çalışıyor; yalnız günlük kirliliği.

### 6. Diğer ajanların dikkat etmesi gereken noktalar
- **ross:** `girisEkrani.ts` `ac()`/`kapat()` içindeki `girisAcik` satırlarını silme/taşıma; giriş katmanını `kapat()` çağırmadan kaldırma. `izdusum` artık ortak vektör kullanıyor: döndürdüğü nesne yeni ama içindeki hesap ortak vektörde, dışarıda saklama yok.
- **bugger (önemli):** sahneden KALICI olarak kaldırdığın her `Varlik` (canavar, diğer oyuncu) ve `GanimetKutusu` için `sahne.remove(...)` ardından `bellekSalla()` çağır (`sunucuDunyasi.ts` `kaldir`/`oyuncuKaldir` ve `main.ts`'e eklendi). Yeni bir varlık türü ya da yeni kaldırma yolu eklenirse aynısı gerekir; unutulursa GPU'da iskelet dokusu/geometri birikir (dakikada ~300 doku). Geri eklenecek nesneler (GM NPC'leri) için çağırma. Ölçüm: `node scripts/boldSizinti.mjs 240` (net artış ~0 olmalı).
- **bugger:** `?giris=1` ile açılan testlerde giriş katmanı açıkken oyun sahnesi çizilmez/güncellenmez (oyuna girince başlar). Testler giriş bitmeden `ke.oyuncu` konumunun ilerlemesini beklememeli. `window.__op` artık en çok 500 kayıt tutar. Test karakteri girişte son kayıtlı konumda başlar (savaş testi için karakteri canavar bölgesine ışınlayın).
- **fast:** harita çıktıları yeniden üretilmeden bilgisayarda değişiklik görünmez; çevrimiçi dağıtım için `donusturulmus/` ayrıca taşınmalı. newfreezone_b `nesneler.glb` tek dosya 45 MB (parça parça yükleme düşünülebilir, gerçek ağda).
- **müdür:** madde 1 (şifre) ve madde 2 (genel silme SQL'i) için karar/duyuru; harita geçişi testi için test karakterine coin verilmesi onayı; GM Market sunucu testi GM hesabı gerektirir.
- Test hesabı/karakteri: bold = `kotestg2` / `KoBoldA` (silindi). Şifre rapora/dosyaya yazılmadı.
