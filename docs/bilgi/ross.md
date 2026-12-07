# ROSS bilgi belgesi — arayüz (UI) dosyaları

Tarama tarihi: 2026-11-30 (salt okunur; hiçbir oyun dosyası değiştirilmedi). Yazan: ross.
Neden var: Windows yeniden kurulunca `C:` içindeki ajan hafızası silindi; arayüzle ilgili bilinmesi gereken her şey burada durur.
Yollar: `KE\` = `E:\Knight Online Browser Project\KnightEmpire\` (Myko client), `USKO\` = `E:\Knight Online Browser Project\Knight All in one\Original USKO Client v1298\Client v1298\` (resmî 1298 client).

## 1. Özet

| Konu | Durum |
|---|---|
| Myko client arayüzü iki yerde durur: **`UI/ui.hdr+src` paketi** (885 düz `.uif`, 5.489 `.dxt`) ve **`LilithACS/`** (187 şifreli `.lilith`) | ikisi de okunuyor |
| Bütün pencereler JSON'a çevrildi (`donusturulmus/web/arayuz/`: 982 JSON, 507 doku PNG) | bitti |
| Client'ın gerçekten kullandığı pencere | ~40 (aşağıda §4) |
| Resmî USKO 1298 `UI_US/*.uif` (174 dosya) | hepsi okunuyor (2026-12-04, ek = 1 biçimi). `npm run arayuz -- usko_<ad>` orijinal pencereyi dokusuyla dışa aktarır; ölüm kutusu `usko_el_messagebox_us` (yalnız "O K", yazı sola-üste yaslı; Myko'nun düğme resminde "Confirm" gömülü olduğu için) |
| `FD/*.swf` (12 Flash sayfası) | çözülmedi, client'a bağlı değil; Flash ölü, HTML ile yeniden yazılmalı |
| `E:\...\font\` (3,4 GB) | **oyunla ilgisiz**: GitHub'ın Monaspace kod yazı tipi (VS Code editörü için) |

## 2. KnightEmpire\ klasörleri

| Yer | Ne | Sayı / boyut | Format ve araç | Nerede kullanılıyor |
|---|---|---|---|---|
| `UI/ui.hdr` + `ui.src` | Arayüz paketi (sıkıştırmasız, şifresiz) | 6.376 girdi, 725 MB. `.dxt` 5.489, `.uif` 885, `.ini` 1, `.jpg` 1 | [model.md](../formatlar/model.md) (paket), `araclar/paket/paket.ts`; `npm run paket-coz -- UI` | Pencere dokuları, simgeler, `.uif` düzenleri |
| `LilithACS/*.lilith` | Şifreli `.uif` (RC4) | 187 dosya, 2,4 MB (+ `desktop.ini`) | [uif.md](../formatlar/uif.md); `araclar/arayuz/lilith.ts` + `uif.ts`; hepsi çözülüyor, 185/187 dosya sonuna tam oturuyor | Oyun `lilith.acs` modülü yükler; client `orijinal.ts` ile HTML'e çevirir |
| `FD/*.swf` | Flash 9 (sıkıştırılmış `CWS`) cash-shop sayfaları | 12 dosya, 2,2 MB | Okuyucu **yok** (§5) | Client'ta kullanılmıyor |
| `fonts/mg basic.ttf` | Oyunun yazı tipi "MG Basic" | 1 dosya, 5,1 MB, 17.261 glif (Hangul içerir) | düz TTF; `npm run yazitipi` → `donusturulmus/web/fonts/mgbasic.woff2` (23 KB; Korece ve geniş `ı` atıldı) | Canavar/NPC adı etiketleri (`.etiket`, `stil.css:52`) |
| `npcimg/*.dxt` | NPC/bölge tanıtım resimleri | 290 dosya, 30 MB; çoğu 128×128 ve 256×256 (A4R4G4B4/A8R8G8B8) | `dxtOku` (hatasız) | Client kullanmıyor. Exe yalnız `npcimg\npc_base.dxt` yolunu içeriyor |
| `symbol_us/*.dxt` | Klan/millet sembolleri | 168 `.dxt` + 1 `.tga` + 1 `.bmp`; adlar `s_*` (90), `simple_*` (47), `ani_*` (30, kare kare animasyon), `symbol_*`, `SymbolMark` | `dxtOku` (hatasız); 64×64 / 32×32 / 16×16 | Exe `symbol_us\s_%d_%d_%d.dxt` kalıbını kullanıyor; client'ta yok (klan sembolü gösterilmiyor) |
| `symbol/*.dxt` | Eski sembol | 2 dosya (16×16 DXT1) | `dxtOku` | Exe `symbol\s_0_5_%d.dxt` ve `SymbolMark.dxt` arıyor |
| `SHC/` | Shader (`.fx`, DirectX efekt kodu) ve su dokuları | 6 `.fx` + 5 `.dxt`; `wave0/1.dxt` 512×512 | `.fx` düz metin; doku `dxtOku` | Yalnız Windows DirectX client'ı (su, gölge, post-process). Web için Three.js shader'ı yeniden yazılır (bugger/harita işi), UI değil |
| `ChrSelect/`, `Scene/`, `Misc/`, `Data/` | Karakter seçme 3B sahnesi, sahneler, çeşitli modeller, tablolar | — | Benim alanım değil (bugger/fast) | — |

### Paket içindeki `.dxt` grupları (`UI/ui`)
| Önek | Adet | Boyut / biçim | Ne |
|---|---|---|---|
| `itemicon_*` | 2.579 | 64×64 | Eşya simgeleri. **4 dosya okunamıyor** (`itemicon_3_2041_01_1/_2/_3.dxt`, `itemicon_3_3031_01_4.dxt`: "NTF imzası yok", bozuk ya da başka biçim) |
| `skillicon_*` | 2.008 | 32×32 | Skill simgeleri |
| `co_*` | 55 | çoğu 512×512; 1 adet 2048×2048 | Pencere atlasları (co = ortak) |
| `ui_*` | 157 | 512×512 ağırlıklı | Pencere atlasları (ui_el_*, ui_ka_* ulusa göre) |
| `re_*` | 164 | 512×512, 1024×1024, 64×64 | Myko'nun `re_*` pencerelerinin atlasları |
| `fx_*` | 30 | 32×32 | Küçük efekt simgeleri |
| diğer | 496 | karışık | `by_*` (Myko'ya özel: `by_myko*`, `by_lottery`, `by_genie_*`), `achieve_icon_*`, `1098*` (event/minimap/powerupstore), `acs_lilith.dxt` (Lilith logosu) vb. |

### `.uif` pencereleri
| Yer | Sayı | Okunan | Notlar |
|---|---|---|---|
| `LilithACS/` | 187 | 187 çözülüyor | 52 `re_el_*` (El Morad), 51 `re_ka_*` (Karus), 75 diğer `re_*`, 5 `co_*`, 6 mesaj kutusu |
| Paket `ui\*.uif` | 885 (düz klasör) | 883 okunuyor, **2 okunamıyor** | Okunamayanlar: `re_auction_register`, `re_powerup_store`. `co_login` ve `ka_*` (orijinal USKO biçimi, ek = 1) 2026-12-04'te açıldı; USKO `UI_US` dosyaları da okunuyor |
| İkisinde de aynı ad | 68 | — | `cli.ts` önce `LilithACS/<ad>.lilith`, yoksa paketteki `<ad>.uif` okur |
| Paketteki ad biçimleri | — | — | `co_*_us` / `ka_*_us` / `el_*_us` (eski resmî biçim, 1298 adları), `re_*` (Myko'nun yeni pencereleri), `re_ka_*`/`re_el_*` yalnız `LilithACS`'te |

Paket `.uif` başlık baytları (4–8): `xx00 0200` / `0300 0200` / `0200 0300` gibi değişir (sürüm 1264+ "ek" alanı 2 ya da 3); resmî USKO'da hepsi `xx00 0100` (ek = 1).

## 3. Resmî USKO 1298 client (`USKO\`)

| Klasör | Dosya | Ne / durum |
|---|---|---|
| `UI_US/` | 174 `.uif` + 135 `.DXT` (59 MB) | **Düz** (şifresiz) `.uif`, ama okuyucu **hepsinde hata veriyor** ("geçersiz metin uzunluğu"): başlıktaki "ek" alanı 1 (Myko'da 2–3) ve düğüm düzeni farklı. **174 adın 174'ü Myko paketinde de var** (yalnız 11'i bayt bayt aynı; 163'ü farklı sürüm). Yani Myko'da olmayan UI **adı** yok; farklı olan **içerik/düzen**. |
| `UI_US/*.DXT` | 135 | **100 dokunun Myko paketinde karşılığı yok** (resmî giriş görselleri `ka_login01..03_img_us`, `el_login01..03_img_us`, `item_loadbar/failbar0000..0009_us`, `ui_challenge_*`, `ui_*_charcreate*`, `ui_el_*`/`ui_ka_*` atlasları, `king_explain_*`, `rental system_*`, `Service_Logos_us`, `ui_handphone_us`, `Ui_EndMessage_us`, `ui_curtail_us`…) |
| `UI/` | 2.213 `.dxt` (51 MB) | Hepsi Myko paketinde de var (eksik yok) |
| `symbol_us/` | 22 dosya | Hepsi Myko `symbol_us`'ta da var |
| `Intro/`, `ChrSelect/`, `Data/`, `Item/`, `Object/` … | — | Benim alanım değil (intro 3B sahnesi bugger'da) |

USKO'dan kullanılanlar: giriş çubuğu `co_login_us`'un resmi (`ui_login_us.dxt`; Myko paketinde yok, `araclar/arayuz/cli.ts` USKO `UI_US`'tan alır). Giriş ekranının arkasında yalnız 3B canavar sahnesi vardır; sabit arka plan resmi kaldırıldı (kullanıcı isteği 2026-12-05). Yükleme ekranı klasik 1098 penceresi `co_loading_us` (tek resim, 1024×768'e göre ortada). Giriş ekranı düzeni artık `co_login_us` (altta yatay çubuk; sunucu listesi sol üstte; liste açılınca seçim yok, tık = yeşil, Connect/Enter/çift tık girer).

**Henüz kullanılmayan önemli USKO dokuları:** `item_loadbar*/failbar*` (eşya yükseltme ilerleme animasyonu, 10'ar kare), `ui_challenge_*` (challenge listesi), `king_explain_*` (kral seçimi açıklaması), `rental system_*`, `Service_Logos_us` / `ui_curtail_us` / `Ui_EndMessage_us` (çıkış/perde).

## 4. Client'ta kullanılan pencereler (`client/src` içinde adı geçenler)

| Alan | Pencere adları |
|---|---|
| Giriş / seçim | `co_login_us`, `re_login_intro`, `re_characterselect`, `re_el_characterselect`, `re_ka_characterselect`, `re_el_charactercreate`, `re_ka_charactercreate`, `re_nation_select` |
| HUD / görev çubuğu | `re_el_hpbar`, `re_el_taskbar_main`, `re_target_framebar`, `re_minimap`, `re_minimenu`, `re_el_hotkey`, `re_el_information_box` |
| Ana pencereler | `re_el_page_state` (U), `re_el_skill` (K), `re_el_inventory` (I), `re_el_page_quest`, `re_el_page_friend`, `re_el_clan_window`, `re_el_party`, `re_el_cmdlist` |
| Alışveriş / ticaret | `re_el_transaction`, `re_el_warehouse`, `re_el_personaltrade`, `re_tradeinventory`, `re_powerupstore`, `re_droppeditem` (ganimet) |
| Diğer | `re_el_warp` / `re_ka_warp` (ışınlanma), `re_exitmenu`, `re_title_window`, `re_seed_helper`, `re_new_looting_option`, `re_el_dailyoverallrank`, `re_el_various_frame`, `MessageBox`, `co_show_icon` |
| Proje yapımı (orijinali yok) | `re_sohbet`, `re_bilgi`, `re_select` (sohbet/bilgi çerçevesi ve seçim; `oyunArayuzu.ts`) |

Not: kodda Karus (`re_ka_*`) varyantı yalnız seçim/oluşturma/ışınlanma için geçiyor; diğer pencereler `re_el_*` adıyla yükleniyor (ulusa göre seçim yapılıp yapılmadığı doğrulanmadı).

## 5. Flash sayfaları (`FD/`)

| Dosya | Sahne boyu | Boyut |
|---|---|---|
| `mainPage`, `commonStore`, `couponPage`, `eventShopPage`, `myBasketPage`, `myStorePage`, `packagePage`, `recomShopPage`, `searchPage`, `todayItemPage` | 730×588 | 100–171 KB (açıldığında 0,4–0,6 MB) |
| `loadArea`, `loadArea_` | 980×700 | ~500 KB |

- Hepsi Flash 9, zlib sıkıştırmalı (`CWS`). İçlerinde `mall.knightonlineworld.com/knight/xml/mall_main*.mgame` (cash mağazası XML'leri) ve `mainPage.swf`, `commonStore.swf`… sayfa adları var → **resmî Knight Online cash-shop ("Power-Up Store"/Item Mall) web sayfaları**; sunucusu özel (gerçek mağaza sunucusu bu projede yok).
- `KnightOnline.exe` ve `lilith.acs` içinde `.swf`/`FD\` yolu **bulunamadı** (düz ya da UTF-16 arama). Oyunun bunları nasıl çağırdığı bilinmiyor (kod gizli/paketli olabilir).
- Tarayıcılar Flash'ı artık desteklemiyor. Gerekirse `re_powerupstore` (bu projede çalışan Myko pencere) kullanılır, Flash sayfalar HTML'e elle yeniden yazılır.

## 6. `E:\Knight Online Browser Project\font\`

| | |
|---|---|
| İçerik | `monaspace-main/` (GitHub Next'in **Monaspace** kod yazı tipi; 5 aile: Argon, Krypton, Neon, Radon, Xenon) + `monaspace-main.zip` (1,3 GB) |
| Boyut | 1.534 dosya, 3,4 GB (`.otf` 420, `.woff` 425, `.woff2` 425, `.ttf` 215, `.glyphs` 20, `.png` 10, `.gif` 7, 1 zip) |
| Oluşturulma | 2026-11-19 |
| Oyun için gerekli mi | **Hayır.** `.vscode/settings.json` içinde `"editor.fontFamily": "Monaspace Neon"` ile **kod editörü** için indirilmiş. Oyun yazı tipi `KE\fonts\mg basic.ttf` |
| Depoya girer mi | Hayır (depo dışında). Silinebilir ya da `D:` gibi başka yere taşınabilir; ihtiyaç yalnız Monaspace Neon'un kurulu olması |

## 7. Açık sorular

- Resmî 1298 pencereleri artık okunuyor; Myko'nunkilerle karşılaştırılıp farklı olanlar (ör. gömülü yazılı düğme resimleri) listelenebilir.
- Okunamayan 3 paket `.uif` (`re_auction_register`, `re_powerup_store`, `chrselect\char_select`): okuyucuya yeni alan/tür eklenmeli.
- `FD/*.swf` oyunda nasıl çağrılıyor? Exe'de iz yok.
- `symbol_us` klan sembolleri ve `ani_*` animasyonları client'ta henüz gösterilmiyor (klan penceresi tamamlanınca bağlanır).
- Kısayol tuşları (U, K, I…): `KnightOnline.exe` içinde saklı, dosyalarda yok; şu an kullanıcı isteğiyle sabit (`uif.md`).
- UI atlaslarında **çizili** Korece yazı olup olmadığına piksel piksel bakılmadı.
- `Mmj.ttf` exe'de geçiyor ama klasörde yok (muhtemelen kullanılmayan Japonca yazı tipi).
- Karus (`re_ka_*`) pencereleri oyun içinde ulusa göre seçiliyor mu, yoksa her yerde El Morad düzeni mi kullanılıyor? Kodda doğrulanmadı.

## 8. Hatırlanması gerekenler

**Kullanıcı kararları**
- **Korece/bozuk yazı oyunda görünmez** (karar: ces). Pencere şablonlarındaki CP949 kalıntıları `orijinal.ts` ile atlanır; kapı adları `kapiAdlari.ts` ile İngilizce.
- **Oyun içi yazılar İngilizce**, kullanıcıyla konuşma Türkçe. Eşya/harita/NPC adları çevrilmez.
- **Para birimi "Coin"** (hiçbir yerde "Noah"); `paraBirimi.ts` güvenlik ağıdır.
- **Yazı tipleri orijinalle aynı** (2026-12-05, `KnightOnline.exe` incelemesi): kafa üstü oyuncu/canavar/NPC/klan adları **MG Basic**, kalın değil (`Option.ini [FontState] State=1`; 0 olsaydı Verdana); diğer **her yazı Verdana** (exe `CDFont`, "MG Basic" dışındaki her adı Verdana yapar; `.uif` içindeki Gulim/Arial adları yok sayılır). Yeni yazıda `Segoe UI`/`Arial` kullanma.
- **Yazı boyu** (2026-12-06): pencere yazısı orijinal `b × 4/3` px (`stil.css --yazi-olcek`); kutusuna sığmayan etiket kendiliğinden küçülür (`orijinal.ts sigdir`, taban 0,6). Pencere koduna elle `fontSize` yazma; genişlik/dolgu değiştirirsen sonra `p.yaziYenile()` çağır. Denetim: `client/scripts/rossYaziSigdirTesti.mjs`.
- **Örs/yüzük Yes/No kutusu orijinal boyutta** (2026-12-06, `onayKutusu(..., 1)`); takas/parti davet kutuları 1,3 kat kalır.
- Orijinal oyuna sadık kal: yeri, boyutu, dokusu orijinal pencerenin JSON'undaki gibi; orijinalde olmayan öğede mevcut görsel dili kullan (koyu kahve zemin, altın çerçeve `#8f6128`, açık sarı yazı `#ffe9a8`).
- Kullanıcı "client" der ("istemci" demez). Kullanıcı kod yazmaz; "tam yetki": işi kendin yap.
- Oyun içi kabul testini **kullanıcı** yapar; ajan yalnız tsc + kısa headless kontrol yapar.
- Commit/push yalnız müdürün kararıyla; geri alma komutları (`checkout/stash/reset/restore`) yasak.

**Teknik tuzaklar**
- `.lilith` parolası `xCODE/uif.ini` içinde; **belgeye/koda yazılmaz**.
- Node 26: `.ts` dosyalarını doğrudan çalıştırır; içe aktarırken `.ts` yaz, `enum`/parametre özelliği kullanma. Depo dışındaki betikten içe aktarırken tam yol yerine `file:///E:/...%20...` URL'si gerekir (`E:` şeması hata verir).
- Bash heredoc ve `node -e` içinde **ters bölü (`\`) kaybolur**; yol/regex içeren dosyaları Write/Edit ile yaz (paket yolunu ayırmak için `String.fromCharCode(92)` kullan).
- Paket yolları `\` ile yazılır, arama büyük/küçük harf duyarsızdır (`OyunDosyalari`).
- `git` bu depoda `safe.directory` uyarısı verebilir ("dubious ownership"); depo sahibi değişmişse müdüre bildir, kendi başına config değiştirme.
- Pencere dokusu bulunmazsa `cli.ts` "doku … bulunamadı" uyarır; resmî giriş görselleri yalnız USKO client'ta var (`UI_US`, Myko paketinde yok).
- `ka_*` ve `el_*` pencere düzenleri farklıdır; ulusa özel adlar `re_el_*` / `re_ka_*`.
- `oyun-dosyalari/`, `donusturulmus/`, `build/` git'e girmez; üretilen web dosyaları `npm run arayuz -- hepsi` ile yeniden üretilir (`araclar/` içinde).

**Test ve çalıştırma**
- Dev: `client/` içinde `npm run dev` (5173); `?giris=0` giriş ekranını atlar, `?giris=1` açar; `window.ke.*` hata ayıklama kolları.
- Edge testi: Playwright `launch` Edge'i çökertiyor; `msedge --headless=new --remote-debugging-port=9333 --user-data-dir=<geçici>` + `chromium.connectOverCDP('http://127.0.0.1:9333')`; bitince Edge'i kapat. Örnekler `client/scripts/` (`girisEkraniTesti.mjs`, `arayuzKontrol.mjs`, `arayuzGoruntu.mjs`).
- Görsel işte `npx tsc --noEmit` yetmez; 1280×720 ve 1920×1080'de ekran görüntüsüne bak.
- ross test hesabı: `amaterasu` (Japon); şifresi müdürden istenir, hiçbir dosyaya yazılmaz. Gerçek `admin` ve `admin2` hesaplarına ve bütün karakterlerine (`kingces` dahil) dokunma: testte kullanılmaz, temizlik betiğiyle silinmez, oyundalarsa takas/parti isteği gönderilmez (müdür kuralı; tek kaynak EKIP.md).

**Alan sınırları** — ross yalnız arayüz: `client/src/arayuz/` (`girisSahnesi.ts` hariç), `stil.css`, `araclar/arayuz/`, botlar paneli `client/botlar.html`. Tooltip kuralları müdürün: +N eşya adı mor, unique sarı, class renk vermez (yalnız yeşil "Item Grade" satırı). `main.ts`, `oyunArayuzu.ts`, `esyaBilgisi.ts`, `magazaPenceresi.ts`, `veri.ts` ortak dosyalardır: küçük, cerrahi düzenle, önce yeniden oku.
