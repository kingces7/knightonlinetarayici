# Bold bilgi belgesi: depo haritası, üretim zinciri, sağlık kontrolü, hatırlanacaklar

Tarih: 2026-11-30 (Windows yeniden kurulumundan sonra; C: hafızası silindiği için depoya yazıldı). Yazan: bold.
Tarama salt okunurdu. Oyun dosyalarına, veritabanına (yalnız `SELECT`), git'e (commit/ayar) dokunulmadı. Tek yeni dosya: `client/scripts/boldSaglik.mjs` (aşağıda).
Sayılar bu oturumda `du`/`ls`/`wc`/`npm` ile ölçüldü; "doğrulanmadı" yazanlar ölçülmedi. Sıfırdan kurulum (Node, git, SQL, ODBC, hesaplar, servisler) için: [../kurulum.md](../kurulum.md). Üst klasör envanteri: [genel-envanter.md](genel-envanter.md).

## 1. Depo haritası

Kök: `E:\Knight Online Browser Project\knightonlinetarayici` (HEAD `330cd3b`, 272 commit, 1518 izlenen dosya, uzak: `github.com/kingces7/knightonlinetarayici`).

| Klasör | Ne yapar | Ana giriş dosyaları | Komutlar (klasör içinde) | Test |
|---|---|---|---|---|
| `client/` | Tarayıcı oyunu: TypeScript + Vite + Three.js 0.170 | `src/main.ts` (1700 satır, oyun döngüsü ve bağlantı noktası), `src/oyun/` (12: savaş, varlıklar, sunucuDunyasi, veri…), `src/dunya/` (9: arazi, karakter, efekt, su…), `src/arayuz/` (28: HUD, pencereler, giriş/taht), `src/ag/sunucu.ts`; sayfalar `index.html`, `botlar.html` (bot paneli), `taht-test.html` | `npm run dev` (5173), `npm run kontrol` (= `tsc --noEmit`), `npm run build`, `npm run oyuncu-derle` + `npm run oyuncu` (sabit sürüm, 5180) | `npm test` YOK. `scripts/*.mjs`: ~290 Playwright/CDP betiği (ross*, bold*, genel*, *Testi) |
| `kopru/` | WebSocket ↔ TCP köprüsü (8081) + paket protokolü kütüphanesi + servis betikleri | `src/baslat.ts`, `src/kopru.ts`; `protokol/` (opcode, ikili okuma/yazma, `jvSifre`, `lzf`, `crc32`, paket başına bir dosya); `*.ps1` (myko-baslat/durdur, sunucu-yeniden-baslat) | `npm run baslat`, `npm test`, `npm run kontrol`, `npm run botlar*` (aşağıda), `npm run hesap-sayfasi` (8090) | `node --test`: 115 test |
| `botlar/` | 50 "yaşayan bot" (gerçek oyuncu gibi TCP 15001'e bağlanır): yönetmen, durum makinesi, telemetri, yol bulma | `yonetmen.ts`, `durum-makinesi.ts`, `baglanti.ts`, `hesap-uret.ts`, `karakter-olustur.ts`, `gm-hesap-uret.ts`, `harita/yolBul.ts` | Kendi `package.json`'u yalnız `type: module`; komutlar **`kopru/`** içinden: `npm run botlar`, `botlar-durdur`, `botlar-hesap`, `botlar-karakter`, `botlar-test`, `botlar-kontrol` | `npm run botlar-test` (kopru'dan): 26 test |
| `araclar/` | Oyun dosyalarını web biçimine çeviren dönüştürücüler + sunucu SQL/PS betikleri + tarayıcılar | `ortak/yollar.ts` (tek yol ayarı), `ortak/oyunDosyalari.ts` (paket arşivli dosya sistemi), `tbl/`, `paket/`, `harita/` (36), `model/` (12), `oyun/` (30), `arayuz/`, `doku/`, `sunucu/` (63: SQL + ps1), `tarama/` (`npm run tara`), `performans/` | `npm run <ad>` (liste bölüm 2), `npm run kontrol` | `npm test`: 86 test (~131 sn) |
| `docs/` | Belgeler: `KESIF.md`, `ILERLEME.md`, `YAPILACAKLAR.md`, `protokol.md`, `formatlar/`, `ajanlar/` (rol/talimat), `raporlar/` (30 dosya), `bilgi/` (bu klasör), `kurulum.md` | | | |
| `harita/`, `moradon/`, `luferson/` | İnsan okur döküm paketleri (CSV/NOTLAR; 698 izlenen dosya). `moradon/` ve `luferson/` `araclar/oyun/*-paketi.ts` çıktısı (SQL gerekir); `harita/` bölge klasör adları | | | |
| `donusturulmus/` | **Git dışı**, 2,1 GB üretilmiş veri (bölüm 2) | | | |
| `oyun-dosyalari/` | **Git dışı**, 1,7 GB: `kaynak/` (Myko_Source.rar'dan açılmış sunucu kaynağı, 417 MB; `.smd` haritaları `kaynak/LILITH_Game-Server/Depo/Map`), `derleme/` (derlenmiş sunucu kopyası 763 MB + `calistir/` 109 MB, GameServer.exe/LogInServer.exe burada), `sunucu-1298/` (eski resmî sunucu, **kullanılmaz**), `yedek/` (DB `.bak` yedekleri, 361 MB) | | | |
| `.claude/` | Alt ajanlar (`agents/`), yerel ayar, **`worktrees/project-agents-names-2c79e9/`** = deponun tam kopyası (bugün 06:16). Grep/Glob sonuçlarını ikiye katlar; yok sayın. Silmek müdürün kararı | | | |

**Portlar:** 5173 Vite · 8081 köprü (`/giris` → 15100, `/oyun` → 15001) · 15100 LogInServer · 15001 GameServer · 5180 sabit sürüm · 8090 hesap sayfası · 9555/9559 bold CDP (geçici Edge).
**Kod kuralı:** Node `.ts` dosyalarını doğrudan çalıştırır; içe aktarırken `.ts` uzantısını yaz; `enum` ve parametre özelliği kullanma. Oyun klasörü yolu tek yerden: `araclar/ortak/yollar.ts` (`KE_OYUN_DIZINI`, `KE_SUNUCU_HARITA_DIZINI` ortam değişkenleriyle değişir).

## 2. donusturulmus/ ve oyun-dosyalari/: hangi çıktı hangi araçtan

Kaynak oyun dosyaları `E:\Knight Online Browser Project\KnightEmpire\` (6012 dosya, 2,8 GB, salt okunur). Vite `publicDir` = `donusturulmus/web` (`/harita/...`, `/karakter/...` olarak servis edilir).

| Çıktı (donusturulmus/…) | Boyut | Üreten komut (`araclar/` içinde) | Kaynak | SQL? |
|---|---|---|---|---|
| `tablolar/Data`, `Zones` (CSV + `.meta.json`) | 33 MB | `npm run tbl-coz` | `KnightEmpire/Data/*.tbl` (246 tablo) | hayır |
| `tablolar/yerlesim-tum.json`, `bolge-sunucu.json` | 1,1 MB / 66 KB | `harita/yerlesim-disa-aktar.ps1`, `harita/bolge-disa-aktar.ps1` | DB `K_NPCPOS1098`, bölge tabloları | **evet** |
| `tablolar/carpisma-uyum.json`, `genel-tarama.json`, `bolge-donusum-raporu.json` | küçük | `node harita/carpisma-uyum.ts`, `genel-tarama.ts`, `bolge-tara.ts` | web/harita + yerlesim-tum | hayır |
| `web/harita/<ad>/` (43 harita; arazi, karolar, nesneler.glb, carpisma.bin, su, minimap, anim, sunucu.json) | **1,5 GB** (72–88 MB/harita) | `npm run harita -- <ad>` (`--onizleme`, `--sadece-sunucu`, `--nesnesiz`, `--zorla`) | `KnightEmpire/Zones` (.gtd/.tct/.opd), `Object` paketi, sunucu `.smd` | hayır |
| `web/harita/<ad>/gokyuzu.json` | küçük | `npm run gokyuzu` | `KnightEmpire` gökyüzü dosyaları | hayır |
| `web/harita/<ad>/canavar.json`, `npc.json` | küçük | `sunucu/canavar-disa-aktar.ps1 -Harita <ad> -Bolge <no>`, `sunucu/npc-disa-aktar.ps1` (`npc-tum-disa-aktar.ps1`) | DB `K_NPCPOS1098`, `K_MONSTER`, `K_NPC` | **evet** |
| `web/harita/bolgeler.json`, `bolgeler-eksik.json` | küçük | `node harita/bolge-tara.ts` | Zones.csv + bolge-sunucu.json | hayır |
| `web/karakter/` (113 dosya `.glb` + `karakterler.json`) | 178 MB | `npm run karakter -- <no…>`, `npm run irk` | `Chr`/`Object` paketi, `NPC_Looks`, `MON`, `UPC_DefaultLooks.tbl`; `irk` ve `model/giris.ts` yüz/saçı resmî USKO 1298 client'tan alır (`model/yuzSac.ts`) | hayır |
| `web/giyim/`, `web/giris/` (taht salonu irk modelleri), `web/pelerin/`, `web/silah/` | 61 / 19 / 0,4 / 92 MB | `npm run giyim`, `node model/giris.ts`, `npm run pelerin`, `npm run silahlar` | `Item`/`Object` paketi, `Item_Org_us.tbl` | hayır |
| `web/giris/intro/` (giriş sahnesi: ay, baltalı canavar, 2 müzik) | 2,7 MB | `node model/intro.ts`, **ardından** `client/` içinde `npm run doku-sikistir` (giriş + taht salonu dokuları WebP; `web/giris/` altına yazan her üretimden sonra yeniden) | **resmî USKO 1298 client** (`../Knight All in one/Original USKO Client v1298/Client v1298`, başka yerdeyse `KE_USKO_DIZINI`) `Intro/` + `KnightEmpire/Snd` | hayır |
| `web/esya/` (ikonlar, `esyalar.json`, `tum.json`, `ek.json`, `itembox.glb`, `tezgah-*.glb`) | 18 MB | `npm run esyalar`, `tum-esyalar`, `esya-ek`, `itembox`, `tezgah` | `Item_Org_us.tbl`, `Item` paketi dokuları; `tum-esyalar` sunucuya özel eşyaları DB'den alır | `tum-esyalar` **evet** |
| `web/magaza/` | 0,8 MB | `sunucu/magaza-disa-aktar.ps1` → `npm run magaza` | DB `ITEM_SELLTABLE`; fiyat/eşya için `tum-esyalar` çıktısı | **evet** |
| `web/oyun/` (`ganimet*.json`, `diyalog.json`, `iksir.json`, `kamera.json`, `oyuncu.json`) | 2,4 MB | `npm run ganimet` (içinde ps1), `diyalog` (önce `tbl-coz`), `iksirler`, `kamera`, `sunucu/oyuncu-disa-aktar.ps1` | DB `K_MONSTER_ITEM`, `MAKE_ITEM_GROUP*`; `Quest_Helper_us`, `SkillMagicTable_us` | ganimet/oyuncu/iksirler **evet** |
| `web/beceri/`, `web/efekt/`, `web/ses/` | 5,8 / 2,1 / 15 MB | `npm run beceriler`, `efekt`, `efekt-deneme`, `ses` | `SkillMagicTable_us`, `fx.tbl` + `fx` paketi, `sound.tbl` + `Snd` | hayır |
| `web/fonts/mgbasic.woff2`, `web/favicon.ico` | 23 / 4 KB | `npm run yazitipi` (Korece çizimler ve geniş `ı` atılır; eski `mgbasic.ttf` klasörde kaldıysa silinebilir), `simge` | `KnightEmpire/fonts`; USKO 1298 `Launcher.exe` simgesi | hayır |
| `web/arayuz/` (983 dosya) | 79 MB | `npm run arayuz` | `UI` paketi (`.uif`) + `LilithACS/*.lilith` (şifreli) | hayır |
| `web/botlar/durum.json` | 40 KB | **çalışma anında** `botlar/telemetri.ts` yazar | | |
| `botlar/harita-*.json` (27), `botlar/hesaplar.json` | 76 MB (kayıt dahil) | `npm run harita-botlar` / `node botlar/hesap-uret.ts` | web/harita `sunucu.json`+`arazi.json` / rastgele şifre | hesap **evet** |
| `gm-hesaplar.json` | küçük | `node botlar/gm-hesap-uret.ts` | | **evet** |
| `onizleme/` (kuşbakışı PNG) | 33 MB | `npm run harita -- <ad> --onizleme` | | hayır |

**Sıfırdan yeniden üretme sırası** (komut başlıklarından ve bağımlılıklardan çıkarıldı; **uçtan uca koşturulmadı**, 2 GB üretim canlı veriyi bozacağı için denenmedi; süre ölçülmedi):
1. Önkoşullar: `../kurulum.md` (Node, SQL + `LILITH_MYKO`/`LILITH_LOG` + 3 ODBC, sqlcmd, Edge) + `KnightEmpire/` + `Myko_Source.rar`'ın `oyun-dosyalari/kaynak/` altına açılmış hali (`.smd` için) + resmî USKO 1298 client (`KE_USKO_DIZINI`: giriş sahnesi, ırk yüz/saçı, `arayuz`). `client`, `kopru`, `araclar` içinde `npm install`.
2. `npm run tbl-coz` (CSV tablolar; diyalog, harita-klasoru, bolge-tara, eslesme-tara bunları okur).
3. SQL dışa aktarımlar: `yerlesim-disa-aktar.ps1`, `bolge-disa-aktar.ps1` → `node harita/bolge-tara.ts`.
4. Her harita için `npm run harita -- <ad>` (ad listesi: `donusturulmus/web/harita/` klasörleri ya da `Zones.csv`); sonra `npm run gokyuzu`; sonra her harita için `canavar-disa-aktar.ps1` + `npc-disa-aktar.ps1`.
5. Modeller: `karakter -- <no…>` (ör. `11610 100 200 300 500 700 800`), `irk`, `giyim`, `node model/giris.ts`, `node model/intro.ts` (`irk`, `giris.ts`, `intro.ts` için USKO 1298 client gerekir), `pelerin`, `silahlar`.
6. Veri: `esyalar`, `tum-esyalar` (**magaza'dan önce**), `esya-ek`, `itembox`, `magaza-disa-aktar.ps1` → `magaza`, `ganimet`, `beceriler`, `efekt`, `iksirler`, `kamera`, `oyuncu-disa-aktar.ps1`, `diyalog`, `ses`, `yazitipi`, `simge`.
7. `arayuz`. (`giris-orijinal*.ts` çalıştırılmaz: yalnız oyundan kaldırılan sabit giriş arka planlarını üretir; 2026-12-05.)
8. `harita-botlar`; botlar için `node botlar/hesap-uret.ts` (+ `karakter-olustur.ts`, sunucu açıkken).
Not: README'deki `npm run web-hazirla` ESKİ ve eksik (yalnız 1 harita, 7 model, eşya, font); tam liste yukarıdadır.

## 3. Yeni Windows'ta sağlık kontrolü (2026-11-30 ~07:35)

| Kontrol | Sonuç |
|---|---|
| Node / npm | v26.13.1 / 11.20.0 (gereken ≥ 23.6) ✅ |
| `node_modules` | `client`, `kopru`, `araclar` kurulu ✅. `botlar/` kendi paketsiz; `kopru` içindeki `ws`'yi kullanır, ayrı `npm install` gerekmez ✅ |
| `tsc --noEmit`: client (`npm run kontrol`) / kopru / araclar / botlar (`tsc -p ../botlar/tsconfig.json`) | dördü de **hatasız** ✅ |
| Testler | kopru `npm test` **115/115** (3 sn) · `botlar-test` **26/26** (0,2 sn) · araclar `npm test` **86/86** (131 sn; 23 Kasım raporunda 77'ydi) ✅ |
| Servisler (bu oturum başlarken) | 5173 Vite, 8081 köprü, 15100 LogIn, 15001 GameServer dinliyor ✅ (13001 login↔oyun iç bağlantısı LISTEN olarak görünmedi; oyun çalışıyor, doğrulanmadı) |
| SQL Server | 2022 Express 16.0.1000.6 çalışıyor; `LILITH_MYKO` 282 tablo (`ITEM` 103.821, `K_MONSTER` 2.167, `K_NPC` 1.856, `K_NPCPOS1098` 7.332, `TB_USER` 60 = `CHECK_ACCOUNT` 60), `LILITH_LOG` 26 tablo ✅; ODBC `KO_MAIN/KO_GAME/KO_LOG` kayıtlı ✅ |
| Tarayıcı yolu | Edge `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` + Playwright `connectOverCDP` çalışıyor. `node scripts/boldSaglik.mjs` (yeni; hesapsız, çevrimdışı): `14th_oldmoradon` yükleme 2,3 sn, 238 FPS (headless tavanı), 223 çizim çağrısı, 100.803 üçgen, 221 doku, sayfa hatası 0 ✅. `chromium.launch` bu makinede eskiden çöküyordu; yeniden denenmedi (betikler hep `connectOverCDP` kullanır) |
| git | `git status` bu oturumda "dubious ownership" verdi (yeni kullanıcı SID'i). Ayara dokunmadım, `git -c safe.directory=*` kullandım; kalıcı çözüm `../kurulum.md` §2 (karar müdür/kullanıcı) |
| Çalışma ağacı | `M .vscode/settings.json` (3 satır, kullanıcının yazı tipi ayarı: commit'e bilinçli girmeli); izlenmeyen: `botlar/gm-hesap-uret.ts`, `docs/kurulum.md`, `docs/bilgi/`, `client/bold-savas.png`, `client/bold-son.png` (eski ölçüm artığı, commit'e girmemeli), `docs/raporlar/ross-test-turu/*.png`, `client/scripts/boldSaglik.mjs` |
| Yok / eksik | **VS Build Tools yüklü değil** → sunucu kaynağı bu makinede derlenemez (hazır `GameServer.exe` çalışıyor; derleme `docs/sunucu-derleme.md`). `sqlcmd` makine PATH'inde var; kurulumdan önce açılan oturumların PATH'i eski (bu oturumda `sqlcmd` bulunamadı, tam yoluyla çalışıyor) |
| Çalıştırılmadı | `npm run build` (Vite `publicDir` = 2 GB `donusturulmus/web`; `dist/`'e kopyalama riski, kod okumasından, doğrulanmadı), uçtan uca yeniden üretim, oyun içi tur (kullanıcı kararı: oyun içi testleri kullanıcı yapar) |

Kırılan bir şey yok. Düzeltme gerektiren tek kalem sahibine: git güvenli klasör ayarı (müdür/kullanıcı).

## 4. Hatırlanması gerekenler

### 4.1 Kurallar (bold talimatından)
- Commit/push **yok** (müdür karar verir); geri alma komutları (`git checkout/stash/reset/restore`) yasak; oyun dosyalarına dokunma; veritabanında yalnız `SELECT` (veri değişikliği = SQL taslağı müdüre).
- Test hesapları yalnız `varuna` (ana) ve `tangaroa`; gerçek hesaplar (`admin`, `kingces`) asla. Şifre dosyaya/rapora yazılmaz: `KO_HESAP`/`KO_SIFRE` (`KO_HESAP2`/`KO_SIFRE2`) ortam değişkeni; şifreler `donusturulmus/gm-hesaplar.json` ve `botlar/hesaplar.json`'da (git dışı) durur, müdürden istenir.
- **Oyun içi kabul testi yok** (kullanıcı kararı 2026-11-28): GM hesabıyla oyun içi tur atma; tsc + birim testi + gerektiğinde kısa headless kontrol.
- Sunucuyu yeniden başlatmak/derlemek müdürün işi; çevrimiçi oyuncu varken yük testi yok. Görsel kaliteyi düşüren çözüm (doku/gölge/görüş mesafesi/piksel oranı) **kullanıcı onayı** ister.
- Testler sessiz: headless Edge `--mute-audio`, görünür pencerede `?sessiz`; bitince Edge süreçlerini kapat; kullanıcının ekranını rahatsız etme.
- Raporlar `docs/raporlar/<tarih>-bold-<konu>.md`, görseller `docs/raporlar/bold/`; her görev sonunda `docs/ajanlar/RAPOR-SABLONU.md` biçimi.

### 4.2 Ölçüm ortamı
- Edge: `msedge.exe --headless=new --remote-debugging-port=0 --use-angle=d3d11 --mute-audio` (her açılışta boş port; süreç nasıl biterse Edge kapanır, zorla öldürme hariç), **GPU açık** (`--disable-gpu` WebGL'i ~10 FPS yapar). Ortak yardımcı `client/scripts/_bold.mjs` (`edgeAc`, `haritaAc`, `sunucuyaBaglan`, `tahttaSec`); Vite HMR'yi kapatır.
- Headless ekran tavanı ~240 FPS: mutlak FPS "tavana yakın" okunur; **önce/sonra oranı** ve "kare başı CPU ms" (CDP `TaskDuration`) raporla. Yeni Edge'in ilk sekmesi bazen arka planda kısılır (1 FPS'lik tek tur): `--tekrar 3`, anormal turu at.
- Sık araçlar: `boldFps.mjs <yerel|sunucu> <harita> [--ab] [--profil] [--tekrar 3]`, `boldSizinti.mjs 240` (GPU sızıntı; net artış ~0 olmalı), `boldGorunurlukTesti.mjs`, `boldYukleme.mjs`, `boldKabul*.mjs` (22 kabul betiği), `araclar/performans/{kopru-gecikme,paket-kapsami,botlar-perf,botlar-telemetri}.ts`.
- Adres bayrakları: `?giris=0` (giriş ekranı yok, `ke.sunucuyaBaglan(hesap, şifre)`), `?giris=1` (sunucu listesi: `[data-sunucu]` çift tık ya da tık + Enter), `?harita=<ad>`, `?sessiz`. `window.ke` = sahne, kamera, `cizici` (`info`: çizim/üçgen/doku), oyuncu, canavarlar, npcler…

### 4.3 Tuzaklar
- **Yeni hesap:** `TB_USER` yetmez, `CHECK_ACCOUNT` satırı da gerekir ("Account not found"); bkz. `araclar/performans/hesap-check-account-ekle.sql`.
- **`araclar/sunucu/test-karakter-sil-genel.sql`** `kotest*` hesaplarının TÜM karakterlerini siler (başkalarınınkiler dahil). Bold kendi dar SQL'ini kullanır (`test-karakter-sil-bold.sql`, yalnız `KoBold%`).
- **`girisAcik` işareti:** `girisEkrani.ts` `ac()/kapat()` içinde `document.body.dataset.girisAcik` koyar/kaldırır; giriş katmanı açıkken oyun döngüsü çizmez (kasıtlı, 137→239 FPS kazancı). Katman `kapat()` çağrılmadan kaldırılırsa oyun çizimi durur. `?giris=1` testleri giriş bitmeden `ke.oyuncu` ilerlemesi beklememeli.
- **`bellekSalla()` kuralı:** sahneden KALICI kaldırdığın her `Varlik` (canavar, diğer oyuncu) ve `GanimetKutusu` için `sahne.remove(...)` sonrası `bellekSalla()` çağır (aksi halde GPU'da iskelet dokusu birikir: dakikada ~300 doku). GM NPC'leri geri eklendiği için dispose edilmez.
- **`ekranDisiniAyarla`** (`main.ts`) her karede çizimden önce `model.kok.visible`'ı yönetir; başka kod elle değiştirmemeli. Ekran dışı bir varlığa bağlı efekt konumu bayat kalabilir (kuramsal).
- **GM tek vuruş** (`Npc.cpp`): GM karakter her canavarı tek vuruşta öldürür, sürekli saldırı ölçülemez. `?giris=0` yolunda kapı geçişinden sonra sunucu bağlantısı kaybolup yerel moda düşer ("kingces" yerel karakteri); kapı testi `?giris=1` ile.
- Vite HMR kapalı: dosya değişikliği F5 ile yüklenir (açık oyun sayfası kendiliğinden yenilenip taht odasına dönmesin diye).
- `.vscode/settings.json` kullanıcının kişisel editör ayarı; CRLF→LF uyarıları normal (karışık satır sonu, diff gürültülü olabilir).
- `donusturulmus/` git dışı: kaybolursa yukarıdaki zincirle yeniden üretilir (2,1 GB). Çevrimiçi dağıtım için ayrıca taşınmalı.
- Sunucu `game.log` "Lisans Bitti" satırlarıyla dolu (`LicenseSystem`, bitiş 01.06.2025): zararsız günlük kirliliği.
- Eski raporlarda geçen `C:\Users\batuh\...` yolları (ekran görüntüsü klasörleri) artık yok; kullanıcı profili `kingces`.

### 4.4 Performans bulguları (ölçülmüş; ayrıntı `docs/raporlar/2026-11-2*-bold-*.md`)
| Konu | Bulgu / çözüm | Sonuç |
|---|---|---|
| Çift yüzlü saydam malzeme | Her karede `material.version` artıyordu; `forceSinglePass: true` (nesneler/su/efekt/hedef halka) | Moradon +%31 FPS (A/B), p99 19,6→14,3 ms |
| Giriş/taht gizli çizimi | Ekranı kaplayan katman arkasında Moradon boşuna çiziliyordu (~130/sn) | giriş 137→239 FPS, taht 132→240, gizli çizim 0 |
| Ekran dışı canavar/NPC/oyuncu | `frustumCulled=false` yüzünden hepsi çiziliyordu; ekran dışı `kok.visible=false`, animasyon seyreltme, etiket konumu atlanır | Kalabalık (50 bot) 146→201-225 FPS, çizim 544→170, CPU/kare ~14,9→4,4 ms |
| GPU bellek sızıntısı (savaşta) | Kaldırılan varlığın iskelet dokusu/geometrisi dispose edilmiyordu (dakikada ~+300 doku) | `bellekSalla`; 240 sn'de net artış ~0 |
| Efekt geometri sızıntısı | halka/şerit efekt parçaları (500, 2102, 10029) dispose edilmiyordu | düzeltildi, net 0 |
| JS bellek | 12 dk oturum: yığın 48→50 MB, dinleyici/nesne sayısı sabit | JS sızıntısı yok |
| Yükleme (yerel, soğuk) | Moradon 2,8-3,0 sn (250 istek, 73 MB); newfreezone_b 3,9 sn (106 MB; `nesneler.glb` 45 MB tek dosya, gzip yalnız %87) | Gerçek internette 73-108 MB asıl risk (doğrulanmadı) |
| Ağ | Köprü gidiş-dönüş p50 0,065 ms/p99 0,2 ms; sohbet yankısı 13-19 ms; iki oyuncuda ~1,2 paket/sn giden | darboğaz değil |
| Geçişler | Kapı (onay→oyunda hazır) 3,0-3,5 sn; `/swap` aynı bölge 4,3 sn; **farklı bölge 6,9-7,0 sn** (iki sayfa yenilemesi) | öneri: hedef bölge önceden bilinirse ~2,5 sn kazanç (yapılmadı) |
| Pencereler | Envanter ilk açılış ~155 ms soğuk, sonra 1-12 ms; mağaza ilk 28-336 ms; açıkken FPS düşmüyor | sorun yok |

**Açık öneriler (yapılmadı; sahibi):** piksel oranı/MSAA (`antialias:true`, DPR≤2; yüksek DPI'da GPU yükü ~4x) kullanıcı onayı + bugger (`main.ts`); statik harita nesnelerinde `matrixAutoUpdate=false` (~%5-10 CPU; fast/bugger); ekran dışı varlıkta zemin sorgusu atlama (~%1-2); kare başı `Vector2.clone()`; iskelet dokusu `texSubImage2D` atlama; soğuk yükleme için parça parça yükleme/önbellek (fast ile; önce darboğaz ölçülmeli); canavar modellerini harita yüklenirken ön hazırlama (ilk savaş karesi 43 ms).

**Açılış sırası (5 Aralık 2026):** elle girişte oyun dünyası (`basla()`) karakter SEÇİLDİKTEN sonra, karakterin bölgesindeki haritayla kurulur (`main.ts` `dunyayiKur`; giriş ekranında ~7,5 MB, eskiden ~97 MB). Testler (giriş ekranı kapalı) ve kendiliğinden giriş (F5, `/swap`, portal) eski sırayladır. Bu yüzden giriş/seçim ekranının gerek duyduğu veri yalnız `basla()` içinde yüklenemez (`girisEkraniAc` `secimVerisi`'ne eklenir). Test: `client/scripts/boldGirisDunya.mjs`.

### 4.5 Entegrasyon ve bot notları (tarihli; güncel durum doğrulanmadı)
- **Sunucu 127 opcode üretir, client 58'ini bilir** (23 Kasım; `node araclar/performans/paket-kapsami.ts`). Canlıda gelip işlenmeyenler: `WIZ_TERRAIN_EFFECTS` 0x83 (~0,5/sn, en sık), `XSafe` 0xE9 (UIINFO/PUS; oturum kopmuyor), NOTICE 0x2E/0xC4, ZONEABILITY 0x5E, MERCHANT_INOUT 0x69, USER_ACHIEVE 0x99, CAPTCHA 0xC0. Tutarsızlıklar: dost listesi yalnız yerel (`localStorage ke_dostlar`, `WIZ_FRIEND_PROCESS` kullanılmıyor), NP `WIZ_LOYALTY_CHANGE` 0x2A işlenmediği için canlı güncellenmiyor, `WIZ_DEL_CHAR` yok, `WIZ_AUTHORITY_CHANGE` işlenmiyor. Yeni paket eklenince `docs/protokol.md` güncellenmeli.
- **Botlar (28 Kasım denetimi):** harita önbelleği hiç boşaltılmıyor (karus2004 +51 MB, elmo2004 +58 MB; 42 harita ≈ 1 GB üst sınır, harita yüklemesi eşzamanlı olduğundan 50 bot o sürede durur); A* açık küme doğrusal (O(n²), en kötü 12 ms); `tik()` hatası 8 Hz × 50 bot tam yığın izi yazabilir (günlük boğulması); `anlik-*.jsonl` ~35-60 MB/gün büyür (temizleme yok); `botlar-hesap-sil.sql` `ACCOUNT_PREMIUM_DATA` satırlarını silmiyor; `durum.json` atomik yazımı Windows'ta `EPERM/EBUSY` verebilir (canlı gözlemlenmedi). O günkü "git dizininde eski taslak (sabit zayıf şifreli hesap SQL'i) staged" bulgusu için commit öncesi `git status` / `git diff --cached` kontrol edilmeli (bugünkü durum bakılmadı).
- Mağaza ipucu fiyatı ≠ gerçek fiyat (Small Shield: ipucu 415, sunucu 747) ve Flash ipucu açıklaması eksik: bugger/ross listesinde (`docs/YAPILACAKLAR.md`).
- `kopru/sunucu-baslat.ps1` ESKİ 1298 sunucusudur, **kullanılmaz** (Defender "Trojan" uyarısı bu pakettendir); Myko için `kopru/myko-baslat.ps1`.
- Canlı DB `C:\...\MSSQL16.SQLEXPRESS\MSSQL\DATA\` altında; en yeni E: yedeği `oyun-dosyalari/yedek/LILITH_MYKO_mor_beyaz_oncesi_2026-11-19.bak` (19 Kasım). Sonrasındaki değişiklikleri yeniden uygulama sırası `../kurulum.md` §5; otomatik yedek kararı açık (kullanıcı).
