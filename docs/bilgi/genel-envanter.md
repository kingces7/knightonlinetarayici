# Genel envanter: proje klasörü (müdür, 2026-11-30)

`E:\Knight Online Browser Project\` altındaki her şeyin ne olduğu, projede kullanılıp kullanılmadığı ve kimin ilgilendiği.
Alanlara göre ayrıntılı belgeler: [fast.md](fast.md) (harita/canavar/NPC/görev/drop), [bugger.md](bugger.md) (tablolar, sunucu kaynağı, OpenKO), [ross.md](ross.md) (arayüz), [bold.md](bold.md) (depo kodu, üretim hattı). Sıfırdan kurulum: [../kurulum.md](../kurulum.md).

Kural: bu klasörlerin hepsi **yalnız okunur**; depoya girmez (CLAUDE.md, kesin kurallar 1–3).

## Üst klasörler

| Klasör / dosya | Ne | Boyut | Projede | İlgilenen |
|---|---|---|---|---|
| `KnightEmpire\` | Myko client'ı (DiabloKO'dan yeniden adlandırıldı). Tüm grafik/ses/tablo kaynağı | 6.012 dosya, 2,8 GB | **Ana kaynak** | aşağıdaki tablo |
| `Myko Database\` | `LILITH_MYKO.bak` (168 MB), `LILITH_LOG.bak` (14 MB): SQL Server yedeği, **özgün** hal | 2 dosya, 182 MB | Evet: kurulumda. Güncel hal için `oyun-dosyalari\yedek\` | müdür |
| `Source Files\` | `Myko_Source.rar` (1,7 GB, sunucu+anticheat+launcher kaynağı), `libcurl.rar` | 2 dosya, 1,7 GB | Evet: çıkarılmış hali `oyun-dosyalari\kaynak\` | bugger |
| `Knight All in one\` | Resmî USKO 1298 paketi: `Original USKO Client v1298` (15.457 dosya, 705 MB; Myko'da olmayan intro/kamera/UI/tablolar), `Untouched Server Files v1298` (116 dosya; **Defender Trojan uyarısı**, kullanılmaz), `Knight Online Gerekli Db\JPKO_0.1a.bak` (1298 sunucu DB'si), `Auto Odbc\` (2 `.reg`, `KN_online` ODBC kaydı) | 15.576 dosya, 786 MB | Client kısmı evet (ross/bugger); sunucu kısmı **hayır** | ross, bugger |
| `Knight-Online-Project-master\` | GPLv3 açık kaynak 1299 sunucu projesi (Türk topluluk paylaşımı): `Source` (GameServer/AIServer/LogIn), `Server-Files`, `Database`, `Patch`, `Power-Up-Store`, Lua görevleri | 1.421 dosya, 131 MB | Okuyup öğrenme kaynağı (Aşama 4–5) | bugger |
| `OPENKO SRC - V1299\` | **OpenKO: hem CLIENT hem sunucu C++ kaynağı** (sızmış resmî kaynaktan türetilmiş, DirectX 9 + SDL2). `Client\WarFare` (89 .cpp, ör. `UICharacterCreate.cpp`, `UICmd.cpp`…), `Client\N3Base` (83 .cpp: N3 motoru), `Server\` (GameServer 41 .cpp, AIServer, LogInServer, EvtConverter), `ItemEditor`, `MapEditor`, `UIE`, `Web`. Ko-Yardim forumundan | 2.902 dosya, 286 MB | **Yeni (henüz kullanılmadı).** "Client kaynağı yok" varsayımını değiştirir: formatlar ve client davranışı (UI, hareket, efekt) koddan öğrenilebilir | bugger (derin inceleme), ross, fast |
| `openko-v1299-masaustu\` | Yukarıdakinin **kopyası** (`OPENKO SRC - V1299 - Ko-Yardim\OPENKO SRC - V1299 - Ko-Yardim\`). Fark yalnız `Web\OpenKO_WEB\packages` altında 6 fazla NuGet dosyası + `Lütfen Okuyun.txt` | 2.909 dosya, 286 MB | Gereksiz kopya: silinebilir (kullanıcı kararı) | — |
| `Masaustu DB incele\` | `coz.cjs`, `coz2.cjs`: SQL Server 2000 yedeğini (MTF) doğrudan okuyan çözücü betikler (`myko2019.bak` için; o .bak burada yok); çıktılar `cozulen.json` (20 MB), `cozulen2018.json` (14 MB), `nesne.json` | 5 dosya, 34 MB | Eski keşif çıktısı; artık SQL Server kullanılıyor | müdür |
| `Noah-System\` | Topluluk araçları: `UIE` (UI düzenleyici), `StudPE` (PE inceleme) | 28 dosya, 6 MB | Başvuru için | ross |
| `Yardımcı Kaynak 2\Myko Patch\` | `1300.zip` … `1308.zip` yama arşivleri | 9 dosya, 136 MB | İncelendi: yeni efekt yok | ross, bugger |
| `font\` | **Monaspace** (GitHub'ın kod yazı tipi ailesi): `monaspace-main.zip` (1,3 GB) + açılmışı. Oyunla ilgisi yok; VS Code yazı tipi (`.vscode/settings.json` → "Monaspace Neon") | 1.534 dosya, 3,4 GB | **Oyun için değil** (editör) | ross (1 satır doğrulama) |
| `lot-map-main\` (+ `lot-map-main.zip`) | **Claude Code eklentisi** ("lot-map": sohbet yanında çalışma haritası paneli). Adındaki "map" oyun haritası değil | 54 dosya, 8 MB | Oyun için değil (geliştirme aracı) | — |
| `claude plugins\` | `ponytail-main` (+ zip): Claude Code/ajan eklentisi ("Ponytail") | 220 dosya, 22 MB | Oyun için değil (geliştirme aracı) | — |
| `devnotes.md`, `devnotes.txt` | **Kullanıcının düzeltme listesi** ("master'a verilecek düzeltmeler"). `.txt` (20 Kasım) eski sürüm, `.md` (28 Kasım) güncel. Özet aşağıda | 8 KB + 5 KB | Evet: iş listesi kaynağı | müdür |
| `KnightOnlineGenie-master.zip` | 475 bayt: yarım inmiş arşiv (yalnız README girdisi) | — | Kullanılamaz | — |
| `servermykosonpanel.rar` | Myko web paneli (PHP: `_application\login.php`, `register.php`, `usercp.php`, `top.php`…, AppServ) | 20 MB | Kullanılmıyor (ileride hesap/web sitesi için başvuru) | müdür |
| `knight online ham proje.rar` | Ham proje yedeği (10.986 girdi, 7,9 GB): Homeko DB ve kaynağı, `SpecialKO` client, eski `Myko Database`, `Noah-System` tam hali (Nero, Pentagram TBL editor, allversionUIF.rar), `DXSDK-summ2004.rar`, DiabloKO XenForo forumu | 7,9 GB | Yalnız yedek; açılmaz | — |

## KnightEmpire alt klasörleri → sorumlu

| Alt klasör | İçerik (baskın türler) | Boyut | Sorumlu |
|---|---|---|---|
| `Zones` | harita: `.gtd/.tct/.tlt/.gev/.gmd/.opdsub` (59'ar) | 824 dosya, 680 MB | fast |
| `Misc` | gökyüzü `.n3sky`, `.dxt`, `.brd`, küçük modeller | 465, 15 MB | fast |
| `DTex` | arazi dokuları `.gtt` (1.096) | 1.102, 183 MB | fast |
| `Object` | nesne paketi `.hdr/.src` | 2, 294 MB | fast |
| `Scene` | `.n3scene/.n3scenex` | 33 | fast |
| `Data` | tablolar `.tbl` (245), `.n3camera` (22) | 268, 27 MB | bugger |
| `Item` | eşya modelleri paketi `.hdr/.src` | 2, 538 MB | bugger |
| `Chr` | karakter/NPC: `.n3chr/.n3joint/.n3anim/.n3fxplug` | 1.822, 121 MB | bugger |
| `ChrSelect` | karakter seçim sahnesi | 300, 11 MB | bugger |
| `fx` | efekt paketi `.hdr/.src` | 2, 148 MB | bugger |
| `Snd` | sesler `.ogg` (506) | 506, 46 MB | bugger |
| `UI` | arayüz paketi `.hdr/.src` | 2, 725 MB | ross |
| `LilithACS` | şifreli UIF `.lilith` (187) | 187, 2 MB | ross |
| `FD` | `.swf` (12) | 12 | ross |
| `fonts` | `.ttf` (1) | 5 MB | ross |
| `npcimg` | NPC portreleri `.dxt` (290) | 290, 30 MB | ross |
| `symbol`, `symbol_us` | simgeler `.dxt` | 172 | ross |
| `SHC` | `.fx` gölgelendiriciler + `.DXT` | 11 | ross |
| `info` | boş | 0 | — |

## Depo içi `oyun-dosyalari\` (git'e girmez)

| Klasör | İçerik | Boyut |
|---|---|---|
| `kaynak\` | `Myko_Source.rar`'dan çıkarılan **özgün** kaynak (dokunulmaz): `LILITH_Game-Server`, `LILITH_Anticheat`, `Launcher-Source`, `xCODE`, `KnightOnline.rar`, `mykopanel.rar` | 2.626 dosya, 408 MB |
| `derleme\` | Sunucunun **derleme kopyası** (`LILITH_Game-Server`, yamalar burada) + `calistir\` (çalışan `GameServer.exe`, `LogInServer.exe`, ini, `Map\`, `Quests\`, `login.log`, `game.log`) + `derleme1-5.log` | 2.612 dosya, 866 MB |
| `sunucu-1298\` | Eski resmî 1298 sunucusunun kopyası. **Kullanılmaz** (Defender Trojan uyarısı; `Ebenezer.exe` karantinada) | 137 dosya, 58 MB |
| `yedek\` | Veritabanı yedekleri: `LILITH_MYKO_kingces_oncesi_20261117_203101.bak`, `LILITH_MYKO_mor_beyaz_oncesi_2026-11-19.bak` (**en yeni**), `K_NPCPOS1098_canavar_slotlari_oncesi.csv`, `kapi-hedef-yama\` | 16 dosya, 360 MB |

## devnotes özeti (kullanıcı notları, 2026-11-28 sürümü)

"Master'a verilecek düzeltmeler" listesi: 30 madde + "Command sekmesi" (H) güncellemesi. `✅` işaretliler: 1–14, 17–20, 22 (eşya +N statları, N/F/P kısayolları, slot yakınlığı, stack adı, M haritası, HP mavisi, mage stat rengi, 500 NP, Moradon köprü/görünmez duvar/merdivenler, town kaçış sınırı, sarı/mavi eşya, Hera takıları, ganimet süresi).
İşaretsiz kalanlar (açık olabilir; durumları `docs/YAPILACAKLAR.md` ile karşılaştırılmalı):
- 15 portala tıklayınca yeşil daire · 16 "I want to repair" → envanter + çekiç imleci ile tamir · 21 Amon [Scrolls] flash açıklamalarında yazı rengi hatası
- Command (H) penceresi: Tab ile üst/alt sekme geçişi + ok tuşları, sarı seçim çerçevesi; Trade (Trade/Block/Allow/Merchant), Party (Party/Quit/Seeking/Block/Allow), Clan (Join/Quit/Ban; yalnız başkan/asistan atar) alt menüleri
- 23 yama notları (N) Türkçe · 24 canavarlar daha canlı (bekleme 0?) · 25 sınıfa uymayan eşyayı takmaya çalışınca eldeki eşya düşüyor → yalnız bilgi yazısı çıkmalı · 26 kalkanla saldırı animasyon hatası · 27 R ile temel saldırı başlatınca vuruş animasyonu kesilsin (kombo) · 28 Ardream yok (veritabanında kapatıldı, `ardream-kaldir.sql`) · 29 Priest baskın statları HP + INT · 30 skill çubuğu bekleme rengi göz yormayan pastel kırmızı

## CLAUDE.md "Klasör yapısı" için önerilen ekler (müdür onayıyla eklenecek)

```
├── OPENKO SRC - V1299\     # OpenKO: client (WarFare, N3Base) + sunucu C++ kaynağı — client davranışını koddan öğrenme kaynağı
├── openko-v1299-masaustu\  # yukarıdakinin kopyası (gereksiz)
├── font\                   # Monaspace kod yazı tipi (editör için; oyunla ilgisiz)
├── lot-map-main\, claude plugins\  # Claude Code eklentileri (oyunla ilgisiz)
├── devnotes.md             # kullanıcının düzeltme listesi (devnotes.txt eski sürüm)
```
Ayrıca depo ağacına `oyun-dosyalari\` alt klasörleri (`kaynak`, `derleme\calistir`, `yedek`, `sunucu-1298` — kullanılmaz) ve `docs\bilgi\` eklenebilir.
