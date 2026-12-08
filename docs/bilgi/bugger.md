# Bugger bilgi belgesi: oyun dosyaları, sunucu, veritabanı, OPENKO

Tarih: 2026-11-30 (Windows yeniden kurulumundan sonra, C: hafızası silindiği için depoya yazıldı). Yazan: bugger. Tarama salt okunurdu; hiçbir oyun dosyası veya veritabanı değiştirilmedi.
Sayılar bu taramada PowerShell/`wc`/SQL ile ölçüldü. "Doğrulanmadı" yazanlar tahmindir.

## 0. En önemli bulgu (özet)

| Bulgu | Anlamı |
|---|---|
| **İstemci kaynak kodu VAR**: `E:\Knight Online Browser Project\OPENKO SRC - V1299\Client\` (C++, DirectX 9 + SDL 2, MIT lisanslı, istemci sürümü 1298) | "İstemci kaynağı yok" varsayımı (`docs/istemci-kodu.md`, `docs/KESIF.md`) artık geçerli değil. Çözülmemiş formatlar ve paket yorumları için tahmin yerine koda bakılır. Bölüm 4 |
| `openko-v1299-masaustu\` = aynı kaynağın birebir kopyası (2902 dosya MD5 aynı, +6 NuGet dosyası) | Ayrı bilgi taşımıyor |
| Myko sunucusu = tek `GameServer.exe` (AIServer/DBAgent ayrı değil), `__VERSION 2369` | Bölüm 2 |
| Veritabanı bu bilgisayarda yeniden kuruldu (19 Kasım yedeği + `araclar/sunucu/*.sql`); `kotest*` ve 27 Kasım yedeği yok | Bölüm 3 |

Dayanak belgeler: `docs/formatlar/README.md`, `docs/KESIF.md`, `docs/protokol.md`, `docs/sunucu-derleme.md`, `docs/istemci-kodu.md`, `docs/ajanlar/EKIP.md`.

## 1. İstemci oyun dosyaları (KnightEmpire)

Yol: `E:\Knight Online Browser Project\KnightEmpire\` (Myko client'ı, yalnız okunur). Sayılar bu taramada PowerShell ile ölçüldü (toplam ≈ 2,9 GB, 5.600+ gevşek dosya + 4 paket arşivi). Yol ayarı: `araclar/ortak/yollar.ts` (`KE_OYUN_DIZINI` ya da depo üstündeki `KnightEmpire`). Format durumu kaynağı: `docs/formatlar/README.md`, `model.md`, `tbl.md`, `uif.md`, `fxb.md`, `smd.md`, `docs/KESIF.md`, `docs/istemci-kodu.md`.
Durum işaretleri: ✅ çözüldü + okuyucu var, 🟡 kısmen, ⬜ başlanmadı, ➖ açık format.

### 1.1 Klasör özeti

| Klasör | Dosya / boyut | Ne olduğu | Durum |
|---|---|---|---|
| `Data/` | 268 / 27 MB | 245 `.tbl` tablo + 22 `.n3camera` + 1 `.n3light` | tbl ✅, kamera/ışık ⬜ |
| `Item/` | 2 / 538 MB | `item.hdr` + `item.src` paket arşivi (11.847 iç dosya) | ✅ |
| `Object/` | 2 / 294 MB | `object.hdr` + `object.src` (11.419 iç dosya) | ✅ |
| `fx/` | 2 / 148 MB | `fx.hdr` + `fx.src` (8.948 iç dosya) | ✅ |
| `UI/` | 2 / 725 MB | `ui.hdr` + `ui.src` (6.376 iç dosya) | ✅ |
| `Chr/` | 1.822 / 121 MB | Oyuncu/NPC/canavar karakter dosyaları | ✅ (çoğu) |
| `ChrSelect/` | 300 / 10,6 MB | Karakter seçim ekranı sahnesi (taht odası) | ✅ kullanılıyor |
| `Zones/` | 825 / 680 MB | Harita (zone) verisi: arazi, nesne, renk, olay | 🟡 |
| `DTex/` | 1.102 / 183 MB | 1.096 `.gtt` arazi karo dokusu + 6 küçük | ✅ |
| `Misc/` | 465 / 15 MB | Gökyüzü, nehir, çim, bayrak, mancınık, çeşitli dokular | 🟡 |
| `Snd/` | 506 / 46,5 MB | `.ogg` müzik/ses | ➖ |
| `npcimg/` | 290 / 30 MB | NPC portre dokuları (`.dxt`) | ✅ doku, kullanım yok |
| `symbol_us/`, `symbol/` | 170 / 1,5 MB; 2 | Klan/sembol ikonları `.dxt` | ✅ |
| `Scene/` | 33 / <1 MB | `.n3scene` / `.n3scenex` ara sahne (cutscene) | ⬜ |
| `SHC/` | 11 / 2,3 MB | Shader (`.fx`) ve su/gölge dokuları | ⬜ |
| `FD/` | 12 / 2,2 MB | Flash `.swf` (premium mağaza sayfaları) | ➖ |
| `LilithACS/` | 188 / 2,4 MB | 187 şifreli `.lilith` arayüz (UIF) + 1 `.ini` | ✅ 185/187 |
| `fonts/` | 1 / 5,1 MB | `mg basic.ttf` | ➖ |
| `info/` | 0 | Boş klasör | – |
| Kök | 11 dosya | exe, dll, ini, `lilith.acs` | bkz. 1.9 |

### 1.2 `Data/` — tablolar ve kamera

| Tür | Adet / boyut | Format | Aracımız | Kullanım | Açık |
|---|---|---|---|---|---|
| `.tbl` | 245 / 26,9 MB (+ `Zones/Zones.tbl` = 246) | Şifreli tablo: `usko-cift` 235 (DES-IP/FP'siz + XOR 0x0418), `xor-eski` 3, `xor-0418` 6 → `tbl.md` ✅ | `araclar/tbl/` (`cli.ts`, `tablo.ts`, `sifreleme.ts`, `des.ts`, `csv.ts`; `npm run tbl-coz / tbl-yaz / tbl-dogrula`) | CSV/JSON → `donusturulmus/tablolar/` (493 dosya); client: `client/src/oyun/veri.ts`, `sunucuVerisi.ts` | 244/246 bayt bayt gidiş-dönüş; **kalan 2 tablonun adı belgede yok (doğrulanmadı)**. `_tk`/`_tr` tabloları kullanılmaz (karar), `_us` kullanılır |
| `.n3camera` | 22 / <0,1 MB | Kamera yolu (cutscene) | `araclar/oyun/kamera.ts` + `kamera.test.ts` (varlığı doğrulandı; kapsam doğrulanmadı) | `defaultcamera.n3camera` takip kamerası | Format belgesi yok (`formatlar/` altında satır yok) |
| `.n3light` | 1 | `defaultlight.n3light` | ⬜ | – | Okunmadı |

Tablo aileleri (ad desenine göre): `Item_Org_us` + `Item_Ext_0..44_us` (eşya), `Skill_Magic_1..9/Main_us`, `NPC_us`/`K_NPC_US`/`NPC_Looks`/`MOB*`/`MON`, `UPC_DefaultLooks`/`ChrTypePartItem` (oyuncu görünümü), `Quest_*`, `ACHIEVE_*`, `Zones`, `WarpInfo`, `fx`/`sound`/`Move_Sound`, `Player_experience`/`NewChrValue`, `Set_item*`, `mixtable_us`, `item_op`, `itemsell_table`, `Cloak*`, `Wing`, `*_msgout_us` (iletiler).

### 1.3 Paket arşivleri (`.hdr` + `.src`)

Düzen: `.hdr` = `uint32 adet; adet × {metin ad, uint32 ofset, uint32 uzunluk}`; `.src` düz art arda (sıkıştırma/şifre yok) → `model.md`. Araç: `araclar/paket/` (`paket.ts`, `cli.ts`); gevşek klasör/arşiv ayrımını `araclar/ortak/oyunDosyalari.ts` yapar. İç içerik (bu taramada `.hdr` okunarak sayıldı):

| Arşiv | İç dosya | Dağılım (adet / MB) | Projede kullanımı |
|---|---|---|---|
| `UI/ui` | 6.376 / 725 MB | `.dxt` 5.489 / 716; `.uif` 885 / 8,1; `.ini` 1; `.jpg` 1 | Arayüz dokuları + pencere tanımları → `donusturulmus/web/arayuz` (1.489 dosya), `araclar/arayuz/` |
| `Item/item` | 11.847 / 538 MB | `.n3cpart` 4.158; `.dxt` 3.351 / 393; `.n3cskins` 3.089 / 140; `.n3cplug` 401; `.n3pmesh` 358; `.n3cskin` 238; `.n3shape` 166; `.n3chrplug` 46; `.n3mesh` 30; `.n3cplug_cloak` 3; `.n3chr` 2; `.n3joint` 2; diğer 3 | Eşya/zırh/silah modelleri → `web/giyim`, `web/silah`, `web/pelerin`, `web/esya` (simgeler) |
| `Object/object` | 11.419 / 294 MB | `.n3pmesh` 7.586 / 66; `.dxt` 2.249 / 226; `.n3shape` 882; `.n3vmesh` 699; diğer 3 | Harita nesneleri (bina, ağaç) → `web/harita` (3.304 dosya) |
| `fx/fx` | 8.948 / 146 MB | `.dxt` 4.887; `.n3pmesh` 1.566; `.fxb` 1.219; `.n3shape` 1.040; `.n3vmesh` 128; `.tga` 71; `.png` 24; `.n3fxpart` 6; diğer 7 | Büyü/efekt → `web/efekt` (358 dosya), `client/src/dunya/efekt.ts` |

Açık: `.n3cskin` (tekil, 238), `.n3chrplug` (46), `.n3mesh` (30), `.n3vmesh` (827 toplam) için belge yok (doğrulanmadı: okuyan kod var mı). `UI/ui`'daki 885 `.uif` düz (şifresiz) UIF; client resmî USKO `giris_orijinal` düzenini kullanıyor.
`Path.Ini` arşiv listesini verir: `object, item, fx, ui` (4 arşiv).

### 1.4 `Chr/`, `ChrSelect/`

| Tür | Adet / MB | Format | Aracımız | Not |
|---|---|---|---|---|
| `.n3chr` | 646 | Karakter montaj dosyası ✅ | `araclar/model/karakter.ts` (`chrOku`), `chr.test.ts` | Parça + iskelet + animasyon adı |
| `.n3joint` | 460 / 119 | İskelet (kemik ağacı) ✅ | `araclar/model/n3.ts`, `karakterGlb.ts` | Bind pozu = anahtar 0. kare (tuzak, `model.md`) |
| `.n3anim` | 428 | Animasyon tablosu (kayıtlar DES-IP/FP'siz şifreli) ✅ | `araclar/model/`, `animAdi.test.ts` | Sıra: bekleme, yürüme, koşma, saldırı… |
| `.n3fxplug` | 248 | Efekt tak-çıkar ⬜ | – | Belgede satır var, okuyucu yok |
| `.n3cpart` / `.n3cskins` / `.n3cskin` / `.n3cplug` | 9 / 6 / 1 / 1 | Parça, deri ✅; `.n3cplug` eşya modeli ✅ (`araclar/oyun/silahlar.ts`) | – | |
| `.n3scene` | 18 | Sahne ⬜ | – | |
| `.dxt` / `.tga` | 4 / 1 | Doku | `araclar/doku/dxt.ts` | |

Çıktı: `donusturulmus/web/karakter` (113 dosya, 178 MB; `irk<no>.glb`, NPC modelleri), `web/giyim` (767). Oyuncu ırkları: `npm run irk` (`UPC_DefaultLooks.tbl`).
`ChrSelect/` (300 dosya): `.n3pmesh` 75, `.dxt` 45, `.n3joint` 33, `.n3cplug` 35, `.n3anim` 30, `.n3shape` 15, `.n3light` 16, `.n3camera` 13, `.uif` 1 (`char_select.uif`) → `araclar/model/giris.ts` → `donusturulmus/web/giris` (37 dosya, 19 MB); client `client/src/arayuz/girisSahnesi.ts` (taht salonu 3B sahnesi; sahibi bugger).
Giriş ekranı sahnesi (ay + baltalı canavar): resmî USKO `Intro/` (Myko'da yok; `KE_USKO_DIZINI`) → `node model/intro.ts` → `donusturulmus/web/giris/intro` (9 MB: `canavar.glb`, `balta.glb`, `ay.png`, `sahne.json`, `bgm_login.ogg`, `bgm_el_battle.ogg`); client `client/src/arayuz/girisCanavari.ts`. `intro.n3anim` ŞİFRESİZ (21,67 sn tek döngü = `bgm_login` süresi), 3. ışık dosyada kapalı, kamera ve ay yerleşimi `GameProcLogIn.cpp`'de sabit. Dönüştürülmemişse eski sabit giriş görseli + `Intro_Sound` kalır.

### 1.5 `Zones/` (825 dosya, 680 MB) — harita

58 harita ailesi (ör. `moradon`, `karus2004`, `elmo2004`, `freezone_*`, `battlezone*`, `dungeon_*`, `In_dungeon01..06`, `war_a`, `clanfight*`, `new_runawar`, `bossmode`, sayı adlı küçükler: `21.mob`, `201.mob`…). Çıktı: `donusturulmus/web/harita` (3.304 dosya, 1,5 GB).

| Uzantı | Adet / MB | Ne | Durum | Aracımız |
|---|---|---|---|---|
| `.gtd` | 58 / 44,6 | Arazi: yükseklik + karo + su kuyruğu | ✅ | `araclar/harita/arazi.ts`, `nehir.ts` (+ testler) |
| `.tct` | 59 / 211,8 | Renk haritası (128×128 A1R5G5B5 parçalar; 22'si sürüm 7 şifreli) | ✅ | `araclar/doku/dxt.ts` (`tctOku`), `harita/cli.ts` |
| `.opd` | 55 / 107 | Nesne yerleşimi + çarpışma | ✅ (kısmen; nadir bilinmeyen alan atlanır) | `araclar/harita/nesneler.ts`, `carpisma-opd.ts` |
| `.opdext` / `.opdsub` / `.evt` / `.evtsub` | 55 / 59 / 1 / 26 | Nesne/olay eklentileri | ⬜ | – |
| `.tlt` | 59 / 197 | Karo ışık haritası | ⬜ | – |
| `.glo` `.gmd` `.gev` `.gfo` `.ens` `.flag` `.brd` | 57 / 59 / 59 / 33 / 56 / 35 / – | Işık, harita, olay, sis vb. (adlardan tahmin; doğrulanmadı) | ⬜ | – |
| `.mob` | 36 | NPC/canavar numara listesi (konum yok; konum DB `K_NPCPOS1098`) | 🟡 | `araclar/oyun/mob-listesi.ts` |
| `.dxt` | 52 / 22,9 | Mini harita vb. | ✅ | `dxt.ts` |
| `.lilith` | 14 / 21,1 | **Şifreli** harita dosyaları (`*_gtd.lilith`, `*_opd.lilith`, `moradonwar_*`, `freezone_b1_*`, `karus_intro*`, `elmorad_intro*`, `folk_war`, `castlefreezone_b`) | ⬜ okunmuyor | Şifre RC4 UIF ile aynı olabilir (doğrulanmadı) |
| `.navimesh` | 5 / 34,3 | Yol ağı (Recast) | ⬜ | Sunucu `.smd` çarpışması kullanılıyor |
| `.n3me_lightmap` `.sdt` `.tcm` `.trn` `.pvr` `.rvr(2)` `.swal` `.wal` `.wap` `.tld` `.tsd` `.n3m` `.n3pp` | 2–4'er | Çeşitli editör/ek harita dosyaları | ⬜ | – |
| `.n3camera` | 5 | Harita kamerası | ⬜ | – |
| `.tbl` | 1 | `Zones.tbl` (harita tablosu) | ✅ | `araclar/tbl/` |
| `.bak`, `.ini` | 1, 1 | `freezone_b.flag.bak`, `desktop.ini` (önemsiz) | – | |

Sunucu karşılığı `.smd` (kapı, çarpışma, olay) → `smd.md`, `araclar/harita/smd.ts`. Tuzak: `.gtd` ile `.smd` yükseklik ızgarası yalnız Moradon ailesinde x/z yer değiştirmiş (bkz. `smd.md`).

### 1.6 `DTex/`, `Misc/`, `npcimg/`, `symbol*`, `SHC/`

| Klasör | İçerik (adet / MB) | Durum / araç | Not |
|---|---|---|---|
| `DTex/` | `.gtt` 1.096 / 182,8 (8 karo × 128×128 DXT1, 960 karo sürüm 7 şifreli) + `.dxt`/`.dtx`/`.tgx` 2'şer | ✅ `araclar/doku/dxt.ts` | Arazi doku atlası; `.dtx`/`.tgx` belgesiz |
| `Misc/` | `.dxt` 270 / 10,7; `.n3sky` 69; `.brd` 50; `.n3pmesh` 18; `.n3shape` 14; `.tga` 13; `.png` 12; `.lst` 6; `.bmp` 5; `.grs` 3; `.mcn`, `.gea`, `.n3vmesh`, `.flag`, `.ini` 1'er | Gökyüzü ✅ (`araclar/oyun/gokyuzu.ts`, `client/src/dunya/gokyuzu.ts`); nehir `Misc/river/*` ✅ (`nehir.ts`); çim `.grs`/`.gea`, `.mcn` (mancınık), `.brd`, `.lst` ⬜ | Alt klasörler: `Sky`, `river`, `grass`, `bird`, `Flag`, `RecastObject` |
| `npcimg/` | 290 `.dxt` / 30 MB | Format ✅ (dxt); NPC sohbet portresi. Repoda kullanan araç/client yok (grep bulamadı; doğrulanmadı) | Açık: NPC diyalog penceresinde kullanılabilir |
| `symbol_us/`, `symbol/` | 168 `.dxt` + `.bmp` + `.tga`; 2 `.dxt` | ✅ dxt; klan sembolleri | `client/src/main.ts`, `araclar/oyun/itembox.ts` anıyor |
| `SHC/` | 6 `.fx` (HLSL shader: su, gölge, pp) + 5 `.dxt` | ➖ düz metin shader; Three.js'e çevrilmedi | Su: `client/src/dunya/su.ts` kendi çözümü |

### 1.7 `Snd/`, `FD/`, `Scene/`, `fonts/`

| Klasör | İçerik | Durum / araç | Kullanım |
|---|---|---|---|
| `Snd/` | 506 `.ogg` / 46,5 MB: bölge müziği (`21_moradon.ogg`), `Intro_Sound.ogg`, canavar sesleri (`2head_attack.ogg`), efekt sesleri (`*.fxb.ogg`) | ➖ doğrudan çalınır | `araclar/oyun/ses.ts` (`npm run ses`) → `donusturulmus/web/ses` (184 dosya + `ses.json`); client `client/src/oyun/ses.ts`, `girisMuzigi.ts`. 506'dan yalnız 184'ü dışa aktarılıyor; kalanı **doğrulanmadı** (kullanılmıyor mu?) |
| `FD/` | 12 `.swf` (`mainPage`, `myBasketPage`, `eventShopPage`…) | ➖ Flash; tarayıcıda çalışmaz | Kullanılmıyor (premium mağaza arayüzü; Ruffle gibi emülatör gerekir, karar yok) |
| `Scene/` | 19 `.n3scene` + 14 `.n3scenex` (ara sahne, `scene_stage01..04`, `monster_2014*`, `meme_1st_1p_a01`) | ⬜ okuyucu yok | `client/src/dunya/efekt*.ts` ve `girisSahnesi.ts` "Scene" geçer ama bu klasörün dosyalarını okuduğu doğrulanmadı |
| `fonts/` | `mg basic.ttf` 5,1 MB | ➖ | `araclar/oyun/yazitipi.ts` → `donusturulmus/web/fonts` |

### 1.8 `LilithACS/` ve UI

`LilithACS/` = 187 `.lilith` + `uif.ini`; `.lilith` = RC4 şifreli UIF (SHA-1(parolanın ilk 29 karakteri) → 16 bayt; 31/32 baytlık bloklar). Okuyucu: `araclar/arayuz/lilith.ts` + `uif.ts` (`npm run arayuz`, testler `uif.test.ts`); 185/187 çözülür → `donusturulmus/web/arayuz` (`MessageBox.json` vb.). UIF yapısı: `uif.md`. Açık: çözülemeyen 2 dosyanın adı belgede yok (doğrulanmadı); `UI/ui` içindeki 885 şifresiz `.uif` ile `.lilith` farkı (hangisi hangi ekranda kullanılıyor) tam çıkarılmadı.

### 1.9 Kök dosyalar

| Dosya | Boyut | Ne | Not |
|---|---|---|---|
| `KnightOnline.exe` | 15,2 MB | Orijinal client; **koruma yazılımıyla paketli**, kaynak yok (`docs/istemci-kodu.md`) | `araclar/exe/dizeler.ts` 52.153 dize çıkardı (557 sınıf, 45 tablo adı); doku parolası buradan bulundu (parola belgeye yazılmadı) |
| `Launcher.exe` | 5,2 MB | Güncelleyici/başlatıcı | Kaynağı Myko arşivinde (`hdr.cpp` format kaynağıydı) |
| `Option.exe` + `Option.ini` | 0,3 MB + 2,8 KB | Ayar programı; ini'de grafik/efekt/yazı ayarları | Şifre alanı boş (`LoginPW=`); client bunu kullanmaz |
| `lilith.acs` | 10,2 MB | Anti-cheat modülü (**doğrulanmadı**: ad ve `LilithACS/` klasörüne göre tahmin; belgede açıklama yok) | – |
| `libvorbisfile.dll`, `OpenAL32.dll`, `wrap_oal.dll` | 0,3 / 0,1 / 0,4 MB | Ses (Ogg Vorbis + OpenAL) | – |
| `Server.ini` | 85 B | `IP0=lilith-acs.diabloko.com`, `Port=15107`, `Files=1098` | KESIF.md "127.0.0.1" diyor; **şimdiki dosya farklı** (client'ın sürüm sayısı 1098) |
| `Path.Ini` | 68 B | 4 arşiv: `object, item, fx, ui` | Paket sırası |
| `Scheduler.ini` | 0 B | Boş | – |

### 1.10 Açık sorular (özet)

| # | Soru | Önem |
|---|---|---|
| 1 | `Zones/*.lilith` (14 şifreli harita dosyası) şifresi/biçimi; bu haritaların `.gtd`/`.opd` karşılıkları düz dosyada yoksa oyunda eksik harita mı? | Orta |
| 2 | `.navimesh`, `.tlt`, `.glo/.gmd/.gev/.gfo/.ens/.flag/.brd`, `.opdext/.opdsub/.evtsub` okunmadı; client'ta ne işe yaradıkları doğrulanmadı | Düşük–orta |
| 3 | `.tbl` 244/246: iki tablonun adı belgede yok | Düşük |
| 4 | `Snd/` 506 dosyadan 184'ü aktarılıyor; kalan 322 neden aktarılmıyor? | Düşük |
| 5 | `npcimg/` (290) ve `FD/*.swf` (12) kullanılmıyor | Düşük |
| 6 | `lilith.acs` işlevi ve `Server.ini` adresi (KESIF.md ile çelişki) | Düşük |
| 7 | `.n3fxplug` (248), `.n3scene/.n3scenex`, `.n3light`, `.n3camera` biçimleri belgelenmedi; `docs/formatlar/` yalnız `fxb`, `model`, `smd`, `tbl`, `uif` içeriyor | Orta |

## 2. Sunucu kaynağı (LILITH_Game-Server) ve yamalar

Salt okunur tarama (2026-11-30). Sayılar `wc -l` ile alındı; "~" = yuvarlak. Ayrıntılı protokol: `docs/protokol.md`; derleme adımları: `docs/sunucu-derleme.md`.

### 2.1 Klasörler ve ne oldukları

| Klasör | Ne | Durum |
|---|---|---|
| `oyun-dosyalari/kaynak/LILITH_Game-Server/` | **Myko sunucu kaynağı (orijinal, dokunulmaz)** | `Myko_Source.rar`'dan çıkarıldı; `__VERSION 2369` (`shared/version.h`) |
| `oyun-dosyalari/derleme/LILITH_Game-Server/` | Kaynağın **kopyası**; yamalar ve 3 derleme düzeltmesi burada | `x64/Release/GameServer.exe` 2026-11-21 23:57 derlendi |
| `oyun-dosyalari/derleme/calistir/` | Çalıştırma klasörü: 2 `.exe` + `libcurl.dll` + `Depo\*` (ini, `Map\`, `Quests\`) + `*.log` | `GameServer.ini` içinde `LOGIN_IP`/`SERVER_IP_00` = 127.0.0.1 |
| `oyun-dosyalari/derleme/derleme1..5.log` | MSBuild çıktıları | 5 günlük (16 Kas ×3, 19 Kas ×2); 21 Kas yama derlemesinin günlüğü burada yok |
| `oyun-dosyalari/sunucu-1298/` | **Resmî USKO 1298 `.exe` sunucuları** (AIServer, Aujard, Billing server, Ebenezer, Login server): kaynak YOK | Defender `Ebenezer.exe`'yi Trojan işaretledi; **çalıştırılmıyor** (`kopru/sunucu-baslat.ps1 -Eminim` ister). Yalnız protokol doğrulaması için kullanıldı (`docs/protokol.md §11`) |
| `oyun-dosyalari/yedek/` | 2 × LILITH_MYKO `.bak` (17 Kas, 19 Kas; ~177 MB), `K_NPCPOS1098_canavar_slotlari_oncesi.csv`, `account_char_admin226_oncesi.txt`, `kapi-hedef-yama/` | İşlem öncesi yedekler |
| `oyun-dosyalari/kaynak/LILITH_Anticheat/` | Myko hile koruma (ACS / "Pearl Guard") C++ projesi, 238 dosya (`LILITH_ACS.sln`) | Client tarafı `lilith.acs`; **tarayıcı client'ı kullanmaz** (bkz. 2.5) |
| `oyun-dosyalari/kaynak/Launcher-Source/` | Myko **launcher** kaynağı (45 dosya: `Launcher.cpp`, `LauncherEngine.cpp`, `APISocket`, `JvCryption`, `ftpclient`…). **Oyun client'ı DEĞİL** | Yalnız yama indirici/başlatıcı |
| `oyun-dosyalari/kaynak/xCODE/` | Boş (yalnız `desktop.ini`, `uif.ini`) | — |
| `oyun-dosyalari/kaynak/KnightOnline.rar` (6,3 MB) | İçinde tek dosya: `KnightOnline.exe` (hazır ikili, kaynak değil). `tar -tf` ile görüldü | Hangi sürüm olduğu **doğrulanmadı** |
| `oyun-dosyalari/kaynak/mykopanel.rar` (137 MB) | Web paneli paketi (içinde `panel.rar`, `appserv-win32-8.4.0.exe`, `epin oluştur.txt`, "Nero All In One v1.07" eşya simgeleri) | Sunucu yönetim paneli; projede kullanılmıyor |

### 2.2 Çözüm yapısı (`LILITH_Game-Server.sln`, VS2022, araç takımı v143, x64)

| Proje | Klasör | Kaynak dosya | ~Satır | Çıktı |
|---|---|---|---|---|
| **GameServer** | `GameServer/` | 179 (.cpp+.h) | **149.500** (102.200 yalnız .cpp) | `GameServer.exe` — oyun mantığı + **veritabanı katmanı (DBAgent) + NPC/AI** tek exe içinde |
| **LogInServer** | `LogInServer/` | 14 | 1.320 | `LogInServer.exe` |
| **shared** | `shared/` | 209 | 15.500 | ağ, soket, `ByteBuffer`, `JvCryption`, LZF, CRC32, ODBC (`database/Odbc*`), `packets.h` (opcode listesi) |
| **shared/database** | `shared/database/` | 136 `.h` + `GameServer/` alt klasörü | ~7.300 (Odbc*) + tablo sınıfları | Her SQL tablosu için bir `*Set.h` (ör. `ItemTableSet.h`, `MagicTableSet.h`, `NpcPosSet.h`) |
| **Lua** | `scripting/Lua/` | 63 | 20.900 | Lua çalışma kütüphanesi (`Lua.lib`) |
| N3BASE | `N3BASE/` | 4 | 600 | Ortak başlıklar (çözümde proje değil) |
| `Depo/` | 105 MB | — | — | Çalışma verisi şablonu: `GameServer.ini`, `LogInServer.ini`, `Map/` (77 dosya: 61 `.smd`, 14 `.aievt`, 1 `.evt`, `WarpGateEditor.exe`), `Quests/` (**501 `.lua`**), `notice*.txt`, `EventSettings.ini`, `EventAwards.ini`, `CapeBonus.txt` |

**Ayrı AIServer / DBAgent (Aujard) YOK.** Resmî 1298'deki Ebenezer + AIServer + Aujard üçlüsü Myko'da tek `GameServer.exe`'ye katılmış: canavar yapay zekâsı `Npc.cpp`/`NpcThread.cpp`/`PathFind.cpp`, veritabanı `DBAgent.cpp`/`DatabaseThread.cpp`. Bağlantı: ODBC DSN `KO_MAIN`, `KO_GAME` → `LILITH_MYKO`; `KO_LOG` → `LILITH_LOG` (`GameServer.ini [ODBC]`; kimlik bilgileri bu belgeye yazılmadı).

### 2.3 Modül haritası (GameServer; satırlar `.cpp`)

| Sistem | Dosyalar | ~Satır |
|---|---|---|
| **Giriş / karakter** | `LoginHandler.cpp` 101, `CharacterSelectionHandler.cpp` 1.278 (liste/oluştur/seç/oyun başlat), `UserInfoSystem.cpp` 518 (`SendMyInfo` = WIZ_MYINFO), `NameChangeHandler`, `TagChange`, `GenderJobChangeHandler` 699, `NationTransferHandler` 701 | ~3.500 |
| **Oyuncu çekirdeği** | `User.cpp` 5.042 (hasar/exp/ölüm/parti exp dağıtımı), `Unit.cpp` 2.266 (saldırı/hedef kuralları), `UserLevelExperienceSystem` 608, `UserHealtMagicSpSystem` 1.015 (HP/MP), `UserSkillStatPointSystem` 1.262 (stat/skill puanı, sıfırlama), `UserAbilityHandler` 353, `UserLoyaltySystem` 404 (NP), `UserGoldSystem` 177, `UserDurationSkillSystem` 247 | ~12.000 |
| **Savaş** | `AttackHandler.cpp` 451, `BattleSystem.cpp` 630, `CharacterMovementHandler.cpp` 201 (hareket paketi), `Region*`/`Map.cpp` (bölge/ışınlanma görüş alanı) | ~1.700 |
| **Skill / büyü** | `MagicInstance.cpp` **6.218** (tip 1–9 skill uygulama), `MagicProcess.cpp` 1.503, `UserDurationSkillSystem`; tablolar `MagicType1..9Set.h` | ~8.000 |
| **Item / envanter** | `ItemHandler.cpp` 2.406 (taşıma, giyme, kullanma), `WareHouse.cpp` 363, `VipWareHouse` 623, `ClanBank` 795, `ItemUpgradeSystem` 1.334, `ItemSmashSystem`, `SealHandler` 820, `CraftingSystem` 308, `BundleSystem` 504 (yerdeki ganimet kutusu), `MiningFishingSystem` 735, `GiveItemExchange`/`GiveItemLuA` 1.129, `ExchangeSystemMain`, `PremiumSystem` 328 | ~10.000 |
| **Takas / pazar / mağaza** | `TradeHandler.cpp` 851, `MerchantHandler.cpp` 1.930 (oyuncu pazarı), `NPCHandler.cpp` 2.176 (NPC mağazası), `ShoppingMallHandler` 130 (PUS), `PusRefund` | ~5.200 |
| **Parti / klan / ittifak** | `PartyHandler.cpp` 1.282, `KnightsManager.cpp` 1.872, `Knights.cpp` 911, `KnightsDatabaseHandler` 964, `KnightsAllianceHandler` 814, `KnightCape` 300, `ClanNtsHandler`, `KnightUserReturnSystem`, `FriendHandler` 134, `ChatRoomHandler` 302 | ~7.500 |
| **Sohbet / GM komutları** | `ChatHandler.cpp` 2.598 (sohbet + `+komut` işleyicisi), `GMCommandsHandler.cpp` **2.864** (GM komut tablosu) | ~5.500 |
| **NPC / canavar yapay zekâsı** | `Npc.cpp` **7.081** (doğma, gezinme, saldırı, ganimet, exp payı), `NpcThread.cpp` 1.177, `PathFind.cpp` 340, `NpcTable`, `NpcEventSystem`, `UserObjectSystem` 452 (kapı/nesne olayı), `TowerTransformationProcess` | ~9.500 |
| **Quest / Lua** | `QuestHandler.cpp` 780, `QuestDatabase` 138, `DailyQuest` 188, `LuaEngine.cpp` 540, `lua_bindings.cpp` 483; **501 `.lua`** `Depo/Quests/` (ör. `01_main.lua`, `10305_Move.lua`) | ~2.100 + Lua |
| **Bot (yapay oyuncu)** | `BotHandler.cpp` 2.327 (CBot: Moradon 264,302'de doğar, yürür, canavar keser, pazar botu; GM komutları `+user_bots`, `bot_login`, `botfarmer`, `sbot`), `BotHandler.h`, `shared/database/BotSaveData.h`, `BotMerchantData.h` | 2.300 |
| **Harita / bölge / ışınlanma** | `Map.cpp` 282, `Region*`, `ZoneChangeWarpHandler.cpp` 833, `LoadServerData.cpp` 958 (tüm tabloları belleğe yükler), `shared/SMDFile.cpp` (.smd okuyucu) | ~2.200 |
| **Savaş etkinlikleri / kale** | `CastleSiegeWar` 281 (+`Timer`), `thyke_csw` 404, `KingSystem` 1.694 (kral seçimi), `EventMainSystem` 2.062 + `EventMainTimer` 962 (etkinlik zamanlayıcı), `CindirellaWar` 921, `DungeonDefenceSystem` 1.022, `DrakiTowerSystem` 636, `JuraidBdwFragSystem` 631, `MonsterStoneSystem` 410, `ChaosStone` 341, `UnderTheCastleSystem` 352, `TournamentSystem` 581, `ArenaHandler` 372, `SoccerSystem` 370, `BifrostPieceSmashSystem`, `WandetEvent`, `BeefEventNew`, `EventTrapSystem`, `EventSigningSystem`, `LotterySystem`, `WheelOfFun` | ~15.000 |
| **Sıralama / başarım / diğer** | `NewRankingSystem` 1.202, `dailyrank` 320, `AchieveHandler` 1.181, `PetMainHandler` 683, `GenieHandler` 311, `PerksHandler`, `LetterHandler` 487 (posta), `SheriffHandler`, `CollectionRaceHandler` 660, `UserDailyOpSystem` | ~6.000 |
| **Veritabanı** | `DBAgent.cpp` **5.460**, `DatabaseThread.cpp` 1.787, `KnightsDatabaseHandler`, `shared/database/Odbc*`, `*Set.h` (136) | ~7.300 + Set'ler |
| **Sunucu çekirdeği** | `GameServerDlg.cpp` 2.613 (ana nesne, `g_pMain`), `GameSocket.cpp`, `ServerStartStopHandler` 429, `ConsoleInputThread`, `FundamentalMethods` 1.048, `main.cpp` 86 | ~4.300 |
| **Güvenlik / hile** | `XGuard.cpp` 2.032 (`XSafe` 0xE9 işleyicisi), `BanSystem`, `FerihaLogHandler`, `FerihaQueque`, `md5.cpp`, `Explosion` (BugTrap — derleme kopyasında devre dışı) | ~2.700 |
| **LogInServer** | `LoginSession.cpp` 416 (paketler: sürüm, `LS_CRYPTION`, giriş, sunucu listesi, haber), `DBProcess` 263 (`ACCOUNT_LOGIN` yordamı), `LoginServer` 253 | 1.320 |

Opcode listesi: `shared/packets.h` (`WIZ_*`, 0x01–0x84+, `LS_*` `LoginSession.h`); client tarafı karşılığı `kopru/protokol/opcode.ts`.

### 2.4 Yamalar: `araclar/sunucu/yamalar/*.patch` 

Hepsi **derleme kopyasına** (`oyun-dosyalari/derleme/LILITH_Game-Server/GameServer`) uygulanır; orijinal kaynak değişmez. "Uygulandı" = kopyadaki dosyada yamanın eklediği kod görüldü; çalışan exe 21 Kas 23:57'de derlendi, yani bu tarihe kadar yapılan yamalar exe'dedir.

| Yama (tarih) | Dosyalar | Ne yapıyor | Durum |
|---|---|---|---|
| `provoke-gm` (17 Kas) | MagicInstance.cpp | Provoke skill'inde GM tek vuruş kapalı: `g_bGmTekVurusKapali` bayrağı | Uygulandı |
| `ganimet-en-cok-exp-ve-gm` (17 Kas) | Npc.cpp | Ganimet hakkı **en çok exp toplayana** (parti = toplam exp); GM tek vuruşu bayrakla kapatılabilir | Uygulandı |
| `moradon-pvp` (17 Kas) | Unit.cpp | Moradon'da (bölge 21) **karşıt ulus oyuncular birbirine saldırabilir** (tarayıcıda tek harita) | Uygulandı |
| `gm-isinlanma-kapilari` (18 Kas) | UserObjectSystem.cpp | GM, ulus kısıtlı kapı/ışınlanmayı geçer (`!isGM()` koşulları) | Uygulandı |
| `gm-giriste-rakip-bolge` (18 Kas) | CharacterSelectionHandler.cpp | GM, kapalı rakip ulus bölgesinde girişte Moradon'a atılmaz | Uygulandı |
| `gm-esya-dukkani` (18 Kas) | NPCHandler.cpp | Satış grubu **999000** = GM eşya dükkânı: GM için ücretsiz, ağırlık/para sınırı yok, 255 satır | Uygulandı |
| `gm-stat-skill-sifirla` (18 Kas) | ChatHandler.cpp, User.h, UserSkillStatPointSystem.cpp | `+statsifirla`, `+skillsifirla` GM komutları; GM'de giyili eşya sartı yok | Uygulandı |
| `gm-admin-serbest-ekipman-ve-pelerin` (19 Kas) | ItemHandler.cpp, UserInfoSystem.cpp, User.h | GM: sınıf/seviye/stat kısıtsız giyim, iki el slotuna her el eşyası; beyaz kral pelerini (`hasWhiteKingCape`, `KingCapeId`) | Uygulandı |
| `gm-dukkani-tum-esya` (19 Kas) | NPCHandler.cpp | 999000 dükkânında GM, tabloda olmayan +N/unique çeşitleri de alabilir | Uygulandı |
| `herkes-stat-skill-sifirla` (19 Kas) | ChatHandler.cpp, UserSkillStatPointSystem.cpp | `/statsifirla`, `/skillsifirla` (client) **her oyuncu** için ücretsiz | Uygulandı |
| `gm-dokunulmaz` (20 Kas) | Unit.cpp | GM karakteri hedef alınamaz (oyuncu/canavar); yalnız GM, GM'yi hedefler | Uygulandı |
| `gm-canavar-gezinme` (20 Kas) | Npc.cpp, Npc.h | Canavar gezinmesi: rastgele başlangıç/bekleme, 1–4 adım zincir, gezinme yarıçapı (`isInWanderRange`, `m_fWanderDir`); "ışınlanıp fırlama" hatası düzeltildi | Uygulandı |
| `orijinal-exp-kurallari` (21 Kas) | Npc.cpp, User.cpp | Seviye farkı exp çarpanı geri açıldı (`return 1.0f` kalktı); orijinal parti exp paylaşımı: toplam × (1 + 0,3 × (üye−1)), seviye oranıyla | Uygulandı |
| `moradon-fiyat-vergisiz` (28 Kas) | GameDefine.h | `sMoradonTariff`/`sDellosTariff` 0 → **10** (10 = vergisiz; 0 = Moradon fiyatları %10 ucuz) | Uygulandı (4 Ara, müdür derledi ve yeniden başlattı) |
| `takas-aciklari` (4 Ara) | TradeHandler.cpp, CharacterMovementHandler.cpp, User.h | Takas: satır sınırı denetimi düşmeden önce; aynı yığın ikinci yuvadan reddedilir; 13 m mesafe (istek + takas sırasında, hareket dahil); ağırlık adetle çarpılır; takas paketleri tek kilitle sırayla (kilit yalnız paket girişlerinde, `ExchangeCancel` içinde alınmaz: kilitlenme riski) | Uygulandı; gerçek sunucuda doğrulandı (4 Ara) |
| `werewolf-zar` (4 Ara) | GameDefine.h, Npc.cpp, BundleSystem.cpp | Her 50. Werewolf (K_MONSTER 550) kutusu zarlı: ilk açan 1-100 atar, ≤25 ise dört +8 silahtan biri eklenir (`WZAR_*` sabitleri); sayaç yeniden başlatmada sıfırlanır; açılmayan zarlı kutu süresi dolunca hak yanar; autoloot zarlı kutuyu almaz | Uygulandı; gerçek sunucuda doğrulandı (4 Ara) |
| `zar-genel` (4 Ara) | GameDefine.h, GameServerDlg.h/.cpp, LoadServerData.cpp, ChatHandler.cpp, Npc.cpp, BundleSystem.cpp | `werewolf-zar` üstüne: sabitler yerine `ZAR_DUSUSU` tablosu (tür başına eşik/oran/ödül, `/reloaddrops`), zar 1–10000, normal ganimet yoksa ölüm anında; zar baytları client'a gönderilmez (sütunlar: `docs/protokol.md`) | Uygulandı; gerçek sunucuda doğrulandı (4 Ara) |
| `dc-flash` (4 Ara) | Npc.cpp, UserLevelExperienceSystem.cpp | DC Flash düşme bonusu duyurudaki gibi (+%10/kullanım çarpan, en çok %100; eskiden en çok %5); Flash türü değişince kullanım sayacı sıfırlanır. Zar düşüşünü etkilemez. GM `DropTesterHaveItem` eskisi gibi | Uygulandı; gerçek sunucuda doğrulandı (4 Ara) |
| `premium-tamir` (4 Ara) | NPCHandler.cpp | Premium/klan premium tamir yüzdesi indirim sayılır: ücret × (100 − yüzde) / 100 (etkisi Bronze ve Silver; %50 türlerde sonuç aynı); client `premiumTamirUcreti` aynı | Uygulandı; gerçek sunucuda doğrulandı (4 Ara) |
| `sifirlama-fiyat` (4 Ara) | NPCHandler.cpp | Sıfırlama fiyat sorgusu = alınan ücret (`getskillpointreqmoney`; `FreeSkillandStat` = 1 iken 0) | Uygulandı; gerçek sunucuda doğrulandı (4 Ara: stat ve skill sorgusu 0) |
| `herkes-sprint` (4 Ara) | MagicInstance.cpp | Warrior Sprint'i (101002/201002) bütün sınıflar kullanabilir (yalnız iki sınıf denetimi atlanır; veritabanı değişmez) | Uygulandı; gerçek sunucuda büyücü ve rahiple doğrulandı (4 Ara) |
| `zar-coklu` (4 Ara) | GameDefine.h, GameServerDlg.h, LoadServerData.cpp, Npc.cpp, BundleSystem.cpp | Canavar başına en çok 8 zar (`ZAR_DUSUSU` anahtarı `sSid, sSira`); sayaç satır başına; tutan her zar kutuda ayrı yer. ÖNCE `zar-coklu-2026-12-04.sql` | Uygulandı; gerçek sunucuda doğrulandı (4 Ara). **Zar 8 Ara'da kapatıldı** (kullanıcı kararı): `zar-kapat-2026-12-08.sql` tabloyu yedekleyip boşalttı, sunucu kodu duruyor; geri alma betiğin başında |
| `mektup-turkce` (5 Ara) | DBAgent.cpp, shared/database/OdbcParameter.cpp | Mektup konusu/metni `SQL_WVARCHAR` bağlanır: Türkçe harfler veritabanında korunur. ÖNCE `mektup-turkce.sql` (uygulandı; yedek `MAIL_BOX_YEDEK_20261205`) | Uygulandı (5 Ara, müdür); mektupta Türkçe harf canlıda doğrulandı |
| `degisim` (5 Ara) | shared/packets.h, GameDefine.h, GameServerDlg.h/.cpp, ChatHandler.cpp, LoadServerData.cpp, User.h/.cpp, ItemHandler.cpp | "Traveller" eşya değişimi (0xF1): `DEGISIM_LISTESI` yüklenir (`+reloaddrops`), tek istek tek değişim, silmeden önce her şey denetlenir | Uygulandı (5 Ara); `+reloaddrops` listeyi canlı yüklüyor, değişim işlemi `degisim-uctan-uca.mjs` ile doğrulandı |
| `pazar` (5 Ara) | MerchantHandler.cpp | Satıcı pazarı: çantanın ikinci yarısındaki eşya geri çıkarılabilir; fiyat × adet taşması reddedilir (4,5 milyarlık alım 205 milyona geçiyordu); alıcıya çanta bildirimi eşya yazıldıktan sonra (dayanıklılık 0 görünüyordu); GM bot pazarında fazladan "ret" yok | Uygulandı (5 Ara) ve `donusturulmus/test-bugger/pazar-paket.mjs` ile doğrulandı |
| `iksir-ayri` (5 Ara) | User.h, User.cpp, MagicInstance.cpp | Can ve mana iksirinin 2,4 sn beklemesi ayrı (kullanıcı kararı); damgalar artık sıfırlanıyor | Uygulandı (5 Ara) ve `donusturulmus/test-bugger/iksir-sunucu.mjs` ile doğrulandı |
| `klan-atma` (5 Ara) | KnightsManager.cpp | Klandan atma: yardımcı lider de atabilir (lideri ve yardımcıları atamaz); hedef atan klanın üyesi olmalı (`KNIGHTS_MEMBER_REMOVE` yordamı üyeliğe bakmıyor: başkan çevrimdışı başka klan üyesini de atabiliyordu) | Uygulandı (5 Ara, müdür); gerçek sunucuda `donusturulmus/test-bugger/klan-komut.mjs` ve `klan-yardimci.mjs` ile doğrulandı |
| `alis-pazari` (5 Ara) | MerchantHandler.cpp | Alıcı pazarı (Buying Merchant): fiyat × adet taşması (4 coine 10 eşya) ve satıcı para sınırı; satıcı durum denetimi; uzaktan/başka bölgeden ve bakılmayan tezgaha satış yok; meşgul tezgaha ikinci bakan reddedilir; alıcı ağırlık sınırı; seri numarası taşınır; süreli eşya satılamaz; tür 255 eşya satıcıda kalmaz; liste toplamı taşması ve yarım denemeden kalan kayıtlar; hatalı açılış satıcı tezgahını silmez | Uygulandı (5 Ara, müdür); gerçek sunucuda `donusturulmus/test-bugger/alis-pazar.mjs` ile doğrulandı (meşgul tezgâh, ağırlık, süreli ve tür 255 eşya denenmedi) |
| `iksir-ortak` (5 Ara) | User.h, User.cpp, MagicInstance.cpp | `iksir-ayri` geri alındı (kullanıcı kararı: orijinal gibi can ve mana iksiri tek 2,4 sn bekleme); damga ilkleme kaldı | Yama hazır (kuru deneme ve derleme denetimi temiz); müdür derleyecek |
| `parti-isinlanma-konum` (5 Ara) | MagicInstance.cpp | Üyeye ışınlanma (Descent, Type8 WarpType 25 ve 27) üyenin sunucudaki geçerli konumunu kullanır (`curX1`/`m_oldwill*` yalnız yürüyünce yazılıyordu); `patch -p0 --binary` | Uygulandı (06:07 exe) ve canlı denendi (WarpType 25) |
| `parti-yalniz-ceza` (5 Ara) | User.cpp | Partide canavarın 50 m içinde başka üye yoksa exp/NP tek başına kuralıyla (`GetRewardModifier`; parti çarpanı ve bonusu uygulanmaz). Kullanıcı kararı; `patch -p0 --binary` | Uygulandı (06:29 exe) ve canlı denendi |
| `reloaddrops-duyuru` (7 Ara) | ChatHandler.cpp, GMCommandsHandler.cpp | `+reloaddrops` sonucu bütün oyunculara duyuru (`SendNotice`); GM sohbet sel korumasına (300 ms) takılmaz; `patch -p0 --binary` | Kuruldu (7 Ara); canlı doğrulandı |
| `yukseltme-ucret` (7 Ara) | ItemUpgradeSystem.cpp | Yükseltme ücreti aile sınıfı + kaynak seviyeye göre (`KeUcret`; istemci: `kopru/protokol/yukseltme.ts` `KE_UCRET`), SQL gerekmez; `patch -p0 --binary` | Kuruldu (7 Ara); canlı doğrulandı |
| `takas-acik` (7 Ara) | GameServerDlg.h/.cpp, LoadServerData.cpp, ChatHandler.cpp, TradeHandler.cpp, MerchantHandler.cpp, XGuard.cpp (istemcimizin pazarı), NPCHandler.cpp, WareHouse.cpp, VipWareHouse.cpp, ClanBank.cpp | Eskiden takas dışı (900M+ numara ya da ırk 20) eşyalardan `KE_TAKAS_ACIK`taki (oyunda elde edilebilen) olanlar takas, pazar, banka, NPC satışına açık; eskiden serbest olanlar değişmez. Liste: `node araclar/oyun/takas-listesi.ts` (Item Editor'ün elde tanımı; `myko-baslat.ps1` ve Drop/Exchange editörü çalıştırır), `+reloaddrops` okur; `patch -p0 --binary` | Kuruldu (7 Ara); takasta canlı doğrulandı (pazar, banka, NPC satışı denenmedi). Rapor: `docs/raporlar/2026-12-07-bugger-takas-risk.md` |
| `reload-hepsi` (7 Ara) | GameServerDlg.h, LoadServerData.cpp, ChatHandler.cpp, GMCommandsHandler.cpp | `takas-acik` üstüne: `+reloaddrops` skill (`MAGIC*`, tip 7 dahil) ve `ITEM` tablolarını da yükler; `patch -p0 --binary` | Kuruldu (7 Ara); 50 bot bağlıyken canlı doğrulandı (yeni eşya, skill mana bedeli, takas listesi). Rapor: `docs/raporlar/2026-12-07-bugger-reload.md` |
| `res-komutu` (8 Ara) | ChatHandler.cpp | GM komutu `+reloaddrops` adı `+res` oldu (iki komut tablosu; işlev aynı). `+reloaddrops2` aynen. İstemcide `/swap admin` yerine `/swapadmin`. |
| `pus-magaza` (7 Ara) | GameServerDlg.h, LoadServerData.cpp, TradeHandler.cpp, MerchantHandler.cpp, XGuard.cpp | Power Up Store satın alma kapalı (`pus-cash` açar); mağaza ekipmanı (`KE_TAKAS_SURELI`, `takas-listesi.ts` yazar) 30 günlük hâliyle takas ve satış pazarına açık, süresi yeni sahibe taşınır (alış pazarı, NPC, klan bankası, mektup kapalı). `araclar/sunucu/pus-ekipman-2026-12-07.sql` YALNIZ bu exe ile birlikte (eski sunucu 0 fiyatlıyı bedava satar) | Kuruldu (7 Ara); süreli ekipman takas ve satış pazarında süresiyle geçti (kapalı olması gereken yollar denenmedi) |
| `pus-cash` (7 Ara) | XGuard.cpp, PusRefund.cpp | `pus-magaza` üstüne: Power Up Store Knight Cash ile satar (kullanıcı kararı; Manner Point ayrı NPC mağazasına); fiyatı 0 olan satılmaz, kategori 6 ekipman 30 günlük, yetersiz bakiye/yer iletisi, takas/pazarda iade kapalı, iki kez işlenen istek düzeltildi. "Specials" (kategori 3) ve "TL To Knight Cash" (5) TL bakiyesiyle alınır; TL'yi yalnız GM verir (`+tl`). Fiyat girilince `+reloadpus` + yeniden giriş | Kuruldu (7 Ara); canlı doğrulandı (`+kc`, 0 fiyat reddi, alım ve bakiye düşümü, 30 günlük ekipman; TL ile alım denenmedi) |
| `pus-iade-kapali` (7 Ara) | PusRefund.cpp | `pus-cash` üstüne: Power Up Store iadesi tamamen kapalı (kullanıcı kararı); "Specials (TL ONLY)" olduğu gibi kalır | Kuruldu (7 Ara); canlı doğrulandı (iade isteği hiçbir şey yapmıyor) |
| `kutu-omru` (7 Ara) | Map.h, Map.cpp, BundleSystem.cpp | Ganimet kutusu boş ya da dolu 8 sn sonra yok (kullanıcı kararı; istemci/bot `KUTU_OMRU_SN`): süresi dolan açılamaz/alınamaz, 60 sn'den eskiler yeni kutu düşerken bellekten silinir (eskiden alınmayan kutu hiç silinmiyordu). Zarlı kutu 8 sn içinde açılmazsa ödülü de gider; `patch -p0 --binary` | Kuruldu (7 Ara 23:41); süreler `kutu-uzama` ile değişti |
| `kutu-uzama` (7 Ara) | GameDefine.h, Map.cpp, BundleSystem.cpp | `kutu-omru` üstüne (kullanıcı kararı): 10 sn; biri tıklayıp açarsa toplam 15 sn. Tıklama = açma isteğinin sonundaki `u8 1` (istemcinin ön içerik isteğinde yok); cevapta içerikten sonra `u8 açıldı`, ilk tıklamada partiye de gider; `patch -p0 --binary` | Kuruldu (7 Ara 23:41); canlı doğrulandı (tek oyuncu: 9. sn alınır, 12,5. sn yok; açılan 13,5. sn alınır, 17,5. sn yok). Partide uzama ve tarayıcı görünümü denenmedi |

Sprint (8 Ara, canlı ölçüm): sunucu etkin bir buff'ın aynı türü yeniden atılınca reddeder (`-103`, mana gitmez; açık kaynak 1299 sunucusu da böyle) ve süreyi tam saniyeyle saydığı için 10 sn'lik etki 9–10,2 sn sürer. İstemci kendine hız skill'ini etki bitene kadar beklemede tutar (`beklemeSonu`, `kopru/protokol/beceri.ts`).

Alt seviye çevirme (7 Ara, kullanıcı kararı: low en az +6, middle +3, high +1): `araclar/sunucu/ke-alt-seviye-2026-12-07.sql` eşleme tablosu `KE_ALT_SEVIYE` (veritabanında kuruldu; fast da bunu kullanır), `araclar/sunucu/alt-seviye-ceviri-2026-12-07.sql` eldeki eşyaları çevirir (GameServer ve LogInServer kapalıyken; kendisi yedek alır).

Not: `docs/` içinde "yamalar derlendi" yazısı (`sunucu-guncelle.ps1` başlığı) bu son yama için doğru olmayabilir. Yedek yama alanı: `oyun-dosyalari/yedek/kapi-hedef-yama/` (içeriği ayrıca bakılmadı).

### 2.5 Derleme, başlatma, portlar, sürümler

| Konu | Bilgi |
|---|---|
| **Derleme** (PowerShell) | `MSBuild.exe LILITH_Game-Server.sln /p:Configuration=Release /p:Platform=x64 /m /v:minimal` (VS2022 Build Tools, Win11 SDK 22621). Çıktı `x64/Release/GameServer.exe`, `LogInServer.exe`, `libcurl.dll` |
| Derleme kopyasındaki 3 sapma | BugTrap kaldırıldı (`Explosion.cpp`, `shared.vcxproj`); `libcurl-x64.lib` `dumpbin`+`lib /def` ile üretildi; `zlib-x64.lib` bağlantıdan çıkarıldı |
| **Başlatma** | `kopru/myko-baslat.ps1` (önce LogInServer, 4 sn sonra GameServer; ~22 sn NPC yükleme; log `login.log`/`game.log`; ODBC `KO_MAIN/KO_GAME/KO_LOG` kayıtlı olmalı, yoksa hata verir) · `kopru/myko-durdur.ps1` · `kopru/sunucu-yeniden-baslat.ps1 [-Zorla]` (`CURRENTUSER` boş değilse durur; derleme klasöründe daha yeni exe varsa kopyalar) · `araclar/sunucu/sunucu-guncelle.ps1` (boss SQL'leri + `skill-tanit.ts` + yeniden başlatma) |
| **Portlar** | Login **15100** (+15101–15109 açık); oyun **15001**; login↔oyun iç bağlantı **13001**. Köprü (WebSocket) **8081**: `/giris` → 15100, `/oyun` → 15001 |
| SQL Server | `.\SQLEXPRESS`, Windows kimlik doğrulaması; veritabanları `LILITH_MYKO` (+ `LILITH_LOG`); `sqlcmd` PATH'te (Git Bash'ten bağlanamaz, PowerShell kullan) |
| **Sürümler** | `__VERSION 2369` (oyun sunucusu `WIZ_VERSION_CHECK` cevabı); login `VERSION` tablosundan `1098`; client tabloları ve harita adları 1098 ailesi (`1098freezone_a.smd`, `K_NPCPOS1098`) |
| Myko ↔ resmî 1298 farkı | 1298 exe sunucularında: login şifreleme **yok**, `0xF3` cevabı yalnız `u8`; oyun sunucusu **şifreli** (klasik anahtar `0x1234567890123456`, sürüm cevabı LZF'li). Myko: login **şifreli** (anahtar `0x1207500120128966`), oyun sunucusu **düz metin** (anahtarlar 0); `XSafe` (0xE9) ve ACS yalnız Myko'da. İkisinde de yazılar 2 baytlık uzunluk (DByte) |
| Açık kaynak karşılaştırma | `Knight-Online-Project-master` (GPLv3, 1299; GameServer/AIServer/LogIn, Lua görevleri): **yalnız okuyup öğrenme**, koddan kopyalama yok. `docs/protokol.md` başlığı bunu belirtir |

### 2.6 Açık sorular / uyarılar

| Soru | Not |
|---|---|
| `KnightOnline.rar` içindeki `KnightOnline.exe` hangi sürüm? | Tek dosya; `KnightEmpire\KnightOnline.exe` ile aynı mı karşılaştırılmadı |
| `mykopanel.rar` içeriği | Yalnız ilk 8 giriş görüldü; web paneli + eşya simgeleri. Panel sunucuyu yönetiyorsa hangi tablolara yazdığı incelenmedi |
| `Depo/Map/WarpGateEditor.exe` (Eylül 2023) | İkili; ne yaptığı/güvenliği doğrulanmadı, çalıştırılmadı |
| Anticheat (`Pearl Guard`) | Sunucu tarafı `XGuard.cpp` bunu kontrol eder; tarayıcı client'ı göndermeyince kopmuyor (kalp atışı kontrolü yoruma alınmış). Pearl Guard'ın client bileşenlerinin tarayıcıda gerekli olup olmadığı: **hayır görünüyor**, canlı doğrulandı (`docs/protokol.md §8`) |
| Launcher kaynağı | Client değil; ama `JvCryption.cpp`, `APISocket.cpp` ve `Packet.h` içerir → login paketi biçimi için ikinci kaynak olabilir. İncelenmedi |
| Sunucu 1298 `Ebenezer.exe` Trojan uyarısı | Doğrulanamadı; çalıştırma yasak, Defender'a istisna eklenmez |
| Ayrı AIServer yok | Canavar AI'sı GameServer içinde; `NpcThread.cpp` çalışma zamanında hangi iş parçacığı sıklığıyla koşuyor (performans) belgelenmedi |

## 3. Veritabanı (LILITH_MYKO)

Tarama: 2026-11-30, yalnız `SELECT`/`sys.*` (hiçbir şey değiştirilmedi; parola sütunlarına dokunulmadı). SQL Server Express `.\SQLEXPRESS`, Windows kimlik doğrulaması (`sqlcmd -E`). Veritabanları: **LILITH_MYKO** (oyun), **LILITH_LOG** (günlük); sunucu ODBC adları KO_MAIN/KO_GAME/KO_LOG bunlara bağlıdır (Müdür, Windows yeniden kurulumundan sonra yeniden oluşturdu).

### 3.1 Genel sayılar

| Nesne | LILITH_MYKO | LILITH_LOG |
|---|---|---|
| Tablo | **282** (52'si `*_YEDEK*`) | 26 |
| Saklı yordam | **196** (7'si `sp_*diagram*`) | — |
| Tetikleyici | **2** (ikisi de `USERDATA` üzerinde) | — |
| Görünüm | 0 | — |
| Skaler fonksiyon | 5: `GetAccountID`, `HashPasswordString`, `isBannedCheck`, `isInOnline`, `IsValidCharacters` | — |
| Uyumluluk düzeyi | **100** (SQL 2008) → `STRING_AGG` yok (`FOR XML PATH` kullan); `sqlcmd` ile `-W` ve `-y` birlikte kullanılamaz | |

Bu bilgisayardaki güncel durum (yeniden kurulum sonrası): 60 hesap/karakter = 50 bot + 8 tanrı GM + 2 gerçek hesap; Karus 30 / El Morad 30. `CURRENTUSER` boş. `MAIL_BOX` boş. `KNIGHTS` 2 satır (otomatik klanlar "Karus" ve "Human", 30'ar üye). LILITH_LOG: `LOGIN`/`LOGOUT` 61'er satır, diğerleri ~0.

### 3.2 En büyük tablolar (satır sayısı)

| Tablo | Satır | Rol |
|---|---|---|
| NEW_UPGRADE (+ `_ARTI6_YEDEK`) | 220.545 | Eşya yükseltme (upgrade) sonuç/olasılık tablosu |
| ITEM | 103.821 | Eşya tanımı (76 sütun); satır = eşya numarası + `Extension` (yükseltme düzeyi); GM Market bunu kullanır |
| ITEM_SINIF_YEDEK_20261120 | 50.852 | Silah sınıf kısıtı öncesi yedek |
| QUEST_TALK_US | 12.060 | Görev konuşma metinleri (İngilizce) |
| MAKE_ITEM_GROUP_RANDOM | 10.468 | Ganimet rastgele grupları (`_ARTI6_YEDEK` 11.969) |
| MAKE_ITEM | 10.000 | Ganimet grupları |
| K_NPCPOS1098 | 7.332 | Canavar/NPC yerleşim slotları |
| ITEM_EXCHANGE | 4.394 | Takas/dönüşüm tarifleri |
| TEXT_PACKETS | 3.496 | Sunucu metin paketleri |
| QUEST_MENU_US | 3.006 | Görev menüleri |
| MAGIC | 2.837 | Skill ana tablosu |
| ITEM_OP | 2.723 | Eşya tetik efekti (`bTriggerType`, `nSkillID`, `bTriggerRate`) |
| K_MONSTER / K_NPC | 2.167 / 1.856 | Canavar ve NPC tanımları (45 sütun) |
| K_MONSTER_ITEM / K_NPC_ITEM | 2.063 / 1.843 | Canavar/NPC ganimet bağlantısı |
| MAGIC_TYPE1..9 | 414 / 97 / 1.016 / 1.307 / 53 / 255 / 18 / 111 / 71 | Skill türüne göre ayrıntı (1 yakın dövüş, 2 ok, 3 hasar/iyileştirme, 4 buff/debuff, 5 iyileşme, 6 dönüşüm, 7 hedef, 8 ışınlama, 9 görünmezlik/gizlilik vb.) |
| QUEST_HELPER / QUEST_MONSTER | 1.291 / 606 | Görev tanımı ve hedef canavar |
| SET_ITEM | 1.269 | Set eşya bonusları (25 sütun) |
| USER_BOTS_1LV / USER_BOTS | 1.099 / 340 | Sunucunun kendi bot şablonları (tam ekipmanlı, 340 = lv 1-60) |
| K_OBJECTPOS1098 | 1.093 | Harita nesneleri (kapı, tabela, kale kapısı) |
| MERCHANT_BOT_INFO / BOT_MERCHANT_DATA | 900 / 199 | Pazar botları |
| ITEM_SELLTABLE | 581 | Mağaza satış grupları (`SellingGroup`) |
| ZONE_INFO1098 | 77 | Bölge ayarları (34 sütun) |
| LEVEL_UP | 83 | Seviye başına gereken exp (kullanılan kayıtlar; 51-80 `denge-levelup-51-80.sql` ile düzenlendi) |
| CREATE_NEW_CHAR_SET / _VALUE | 300 / 20 | Yeni karakter başlangıç eşyası ve değerleri (başlangıç eşyası kasıtlı boşaltıldı) |

### 3.3 Sistem tabloları: sütun özeti ve rolü

(Parola/şifre sütunları yalnız adıyla anılır, içeriklerine bakılmadı.)

| Tablo | Satır | Önemli sütunlar | Rol |
|---|---|---|---|
| **TB_USER** | 60 | `strAccountID`, `strPasswd`*, `strSealPasswd`*, `OTPPassword`*, `bPremiumType`, `dtPremiumTime`, `CashPoint`, `strAuthority`, `AccountCheck`, `strGenieTime`, `koweb_*` (web sitesi alanları) | Hesap. Giriş bunu okur (`ACCOUNT_LOGIN`). 31 sütun |
| **CHECK_ACCOUNT** | 60 | `strAccountID`, `gm`, `logintimestatus`, `reason`, `bancount`, `opencount` | Hesap giriş durumu/yasak. **Yoksa giriş "Account not found"** (TB_USER yetmez) |
| **ACCOUNT_CHAR** | 59 | `strAccountID`, `bNation`, `bCharNum`, `strCharID1..4` | Hesap → 4 karakter yuvası + hesabın ulusu |
| **ACCOUNT_PREMIUM_DATA** | 60 | `strAccountID`, `strPremium`, `sPremiumCount`, `sPremiumInUse`, `sPremiumTime` | Premium. `LOAD_PREMIUM_SERVICE_USER` bunu okur; satır yoksa karakter seçiminde "Cannot Select Character" kod 0. Giriş sunucusu (`ACCOUNT_PREMIUM_V2`) açar |
| **CURRENTUSER** | 0 | `strAccountID`, `strCharID`, `nServerNo`, `strServerIP`, `strClientIP` | Çevrimiçi kayıt ("already in the game" buradan) |
| **USERDATA** | 60 | 60 sütun: `strUserID`, `Nation`, `Race`, `Class`, `Level`, `Exp`, `Loyalty` (National Point), `Gold`, `Zone`, `PX/PZ/PY` (×10 konum), `Authority` (**0 = GM**, 1 = oyuncu), `Strong/Sta/Dex/Intel/Cha`, `Points`, `strSkill`, `strItem` (binary 600 = 75 yuva × 8), `strSerial`, `strItemTime`, `Knights`, `Fame`, `dtCreateTime`, `nLastLogin`, `mutestatus`, `attackstatus` | Karakter ana kaydı |
| **GAME_MASTER_SETTINGS** | 9 | `strCharID` + 37 tinyint yetki (`sMute`, `sGiveItem`, `sSummonUser`, `sZoneChange`, `sMonsterSummon`, `reloadtables`, `sDropTest` …) | GM komut yetkisi; karakter başına 1 satır |
| **GM_TANRI_ADLARI** | 8 | `strAd`, `strUye`, `strKultur` | Tanrı GM adları (odin, ptah, varuna, amaterasu, pachamama, nuwa, ogun, tangaroa); tetikleyici bunu okur |
| **ITEM** | 103.821 | `Num`, `Extension`, `strName`, `Kind`, `Slot`, `Race`, `Class`, `Damage`, `Ac`, `Delay`, `BuyPrice`, `SellPrice`, `ReqLevel`, `ReqStr..Cha`, `SellingGroup`, `ItemType`, direnç/hasar/bonus sütunları, `ItemClass`, `byGrade`, `DropNotice` | Eşya tanımı |
| **MAGIC** | 2.837 | `MagicNum`, `EnName`, `Type1`, `Type2`, `Msp`, `HP`, `UseItem`, `CastTime`, `ReCastTime`, `SuccessRate`, `Range`, `Moral`, `SkillLevel`, `Skill`, `UseStanding` | Skill ana kaydı; `Type1/Type2` → MAGIC_TYPE1..9 |
| **KNIGHTS** | 2 | `IDNum`, `IDName`, `Nation`, `Members`, `Chief`, `ViceChief_1..3`, `Gold`, `Points`, `Mark`, `sCape`, `strClanNotice`, `WarehouseData` | Klan |
| **USER_KNIGHTDATA** | 60 | klan üyeliği (10 sütun) | Klan üye listesi |
| **MAIL_BOX** | 0 | `strSenderID`, `strRecipientID`, `strSubject`, `nItemID`, `nCoins`, `bDeleted` | Posta (yeni karakter başlangıç mektubu bırakmamalı) |
| **WAREHOUSE** / VIP_WAREHOUSE | 59 | `strAccountID`, `nMoney`, `WarehouseData`, `strSerial` | Depo (hesap başına) |
| **SET_ITEM** | 1.269 | `SetIndex`, `SetName`, `ACBonus`, `HPBonus`, `XPBonusPercent`, `NPBonus` … | Set eşya bonusu |
| **K_MONSTER / K_NPC** | 2.167 / 1.856 | `sSid`, `strName`, `sPid` (model), `sLevel`, `iHpPoint`, `sAtk`, `sAc`, `iExp`, `iLoyalty`, `sSpeed`, `byAttackRange`, `sItem` (ganimet), `iSellingGroup` | Canavar/NPC tanımı |
| **K_NPCPOS1098** | 7.332 | `ZoneID`, `NpcID`, `LeftX`, `TopZ`, `NumNPC`, `iRange`, `RegTime`, `ActType`, `path` | Yerleşim slotu (fast'in) |
| **ZONE_INFO1098** | 77 | `ZoneNo`, `strZoneSmdName`, `Status`, `ZoneType`, `MinLevel/MaxLevel`, `AttackOtherNation`, `TradeOtherNation`, `WarZone`, `ExpLost`, `InitX/Z/Y` | Bölge kuralları. **Status=1 olan 77'nin hepsi** (Moradon 21-25, Luferson 1/5/6, El Morad 2/7/8, Eslant 11-16, Delos 30, Bifrost 31, Ronark Land 113 vb.) |
| **USER_BOTS / _1LV** | 340 / 1.099 | `strUserID`, `Nation`, `Race`, `Class`, `Level`, `strItem`, `Zone`, `PX/PZ/PY` | Sunucunun kendi bot şablonları (`BotHandler.cpp`), bizim 50 yaşayan botumuzla **karıştırılmaz** |
| **GAME_OPTIONS** | 1 | `MaintenanceMode`, `CharacterSelectLogin`, `OpenOTP`, **`AutoRegister`**, `FreeLimit`, `TotalUserLimit`, `ServerIPAddress` | Sunucu seçenekleri; `AutoRegister=1` ise bilinmeyen hesap girişte kendiliğinden açılır |
| LEVEL_UP | 83 | `level`, `Exp`, `RebithLevel` | Seviye exp eğrisi |

### 3.4 Saklı yordamlar (196) — gruplar

| Grup | Örnekler | Not |
|---|---|---|
| Hesap/giriş | `ACCOUNT_LOGIN`, `ACCOUNT_LOGIN_OTP`, `ACCOUNT_LOGOUT`, `ACCOUNT_PREMIUM(_V2)`, `ACCOUNT_NATION_TRANSFER`, `SET_LOGIN_INFO`, `LOAD_TBUSER`, `GAME_LOGIN(_V2)`, `CHECK_BANNED_ACCOUNTS` | `ACCOUNT_LOGIN` dönüş kodları: 1 başarılı, 2 hesap yok, 3 şifre yanlış, 4 yasaklı, 5 zaten oyunda (…16/17 OTP, 18 ICS). Hesap yoksa `GAME_OPTIONS.AutoRegister=1` ise açar |
| Karakter | `CREATE_NEW_CHAR`, `LOAD_CHAR_INFO`, `SELECT_CHARACTER`, `LOAD_USER_DATA`, `UPDATE_USER_DATA`, `NATION_SELECT`, `CHANGE_HAIR`, `CHANGE_NEW_ID`, `UPDATE_ALL_CHAR_ID` | `CREATE_NEW_CHAR` dönüşü: 0 başarılı, 1 yuva dolu, 2 ulus/ırk uyumsuz, 3 ad kullanımda, 4 oluşturulamadı (sınıf 113/213 reddedilir), 5 yasak ad (`IsValidCharacters`), 10 stat artığı. `LOAD_USER_DATA` girişte bölgeleri normalleştirir (22-25→21, 5/6→1, 7/8→2, 13/14→11, 15/16→12, 18→21) |
| Yeni karakter | `LOAD_NEW_CHAR_SET`, `LOAD_NEW_CHAR_VALUE`, `CREATE_NEW_DRAKI_DATA`, `CREATE_NEW_PET` | Başlangıç eşyası `CREATE_NEW_CHAR_SET` tablosundan |
| Premium/ilerleme | `LOAD_PREMIUM_SERVICE_USER` (yalnız `ACCOUNT_PREMIUM_DATA`'dan `sPremiumInUse, sPremiumCount, strPremium` okur), `SAVE_PREMIUM_SERVICE_*`, `LOAD_PERKS_DATA`, `UPDATE_USER_PERKS`, `LOAD_GENIE_DATA`, `LOAD_PROMOTION_SYSTEM` | |
| Klan (35) | `KNIGHTS_*` (`KNIGHTS_LOAD`, `KNIGHTS_MEMBER_JOIN/LEAVE/…`, `KNIGHTS_ALLIANCE_*`, `KNIGHTS_UPDATE_*`), `CREATE_KNIGHTS`, `LOAD_KNIGHTS_MEMBERS` | |
| Kral/seçim | `KING_*` (10) | Kral seçimi, vergi, ödül etkinliği |
| Posta | `MAIL_BOX_SEND/READ/GET_ITEM/REQUEST_LIST/CHECK_COUNT/SET_ITEM` | |
| Eşya/depo | `FetchUserItems`, `UPGRADE`, `UPGRADE_RATE`, `RENTAL_ITEM_*`, `CHARACTER_SEAL_*`, `PUSREFUND_ITEM_*`, `VIP_STORAGE_*`, `LOAD_TRASH_ITEMLIST`, `DELETE_TRASH_ITEM` | |
| Sıralama/savaş | `UPDATE_RANKS`, `UPDATE_USER_PERSONAL_RANK`, `UPDATE_USER_KNIGHTS_RANK`, `UPDATE_BATTLE_RESULT`, `LOAD_DAILY_RANK`, `UPDATE_SIEGE`, `LOAD_SIEGE_RANK`, `LOAD_DRAKI_*` (Draki Tower) | |
| Görev/skill | `LOAD_USER_QUEST_DATA`, `UPDATE_USER_QUEST_DATA`, `EDIT_QUEST`, `LOAD_QUEST_OPEN_SKILL`, `EditSkillPoints`, `ViewSkillPoints`, `UPDATE_SAVED_MAGIC`, `SKILLSHORTCUT_SAVE` | |
| GM | `ADD_GM`, `DELETE_GM`, `AUTHORITY_CHANGE`, `LOAD_GAMEMASTER_SETTINGS`, `KRAL_EKLE`, `KRAL_SIL` | |
| Bot | `LOAD_USER_BOTS`, `INSERT_BOT_MERCHANT_DATA`, `UPDATE_BOT_KNIGHTS_RANK`, `UPDATE_BOT_PERSONAL_RANK` | Sunucunun `BotHandler.cpp` botları |
| Bakım | `SERVER_BACKUP`, `SERVER_CLEAR`, `CLEAR_REMAIN_USERS`, `GAME_START_CLEAR_REMAIN_USERS`, `LOAD_SERVER_SETTINGS`, `DELETE_MOB_UNNECESARRY` | |

Tetikleyiciler (ikisi de `USERDATA` AFTER INSERT/UPDATE):

| Ad | Ne yapar | Kaynak SQL |
|---|---|---|
| `TR_USERDATA_YONETICI` | Karakter adı `admin` ise her zaman GM (Authority 0), seviye 80, 255 stat, ileri sınıf (Class +5…+8), `GAME_MASTER_SETTINGS` satırı | `admin-karakter-tetikleyici.sql` |
| `TR_USERDATA_TANRI_GM` | `GM_TANRI_ADLARI`'ndaki 8 adın karakterine Authority 0, Gold 2,1 milyar (1 milyarın altına inerse tamamlanır), tüm GM yetkileri | `gm-tanri-karakterleri.sql` |

### 3.5 Yedek tabloları (`_YEDEK`, 52 adet)

| Grup | Tablolar |
|---|---|
| Özgün (JK = Myko öncesi) | `JK_YEDEK_*` 16 tablo: `MAGIC` (253), `MAGIC_TYPE1/3/4/7/8`, `NEW_UPGRADE` (708), `CREATE_NEW_CHAR_SET/VALUE`, `K_MONSTER`, `K_NPC`, `ITEM_EXCHANGE`, `ITEM_OP`, `COEFFICIENT`, `CHARACTER_VALIDS` |
| Eşya ayıklama (2026-11-19/20) | `ITEM_SILINEN_YEDEK` (1.233 silinen eşya), `ITEM_SINIF_YEDEK_20261120`, `ITEM_KALKAN_YEDEK`, `ITEM_STAT_YEDEK` (152 resmî stat), `ITEM_ADI_YEDEK`, `ITEM_SELLTABLE_BEYAZ_YEDEK`, `ITEM_EXCHANGE_ARTI6_YEDEK` |
| Ganimet | `K_MONSTER_ITEM_YEDEK(_20261119, _OZEL3_YEDEK_20261120, _ARTI6_YEDEK)`, `MAKE_ITEM_GROUP_*_YEDEK`, `MAKE_ITEM_GROUP_RANDOM_ARTI6_YEDEK`, `CINDWAR_ITEMS1_ARTI6_YEDEK`, `NEW_UPGRADE_ARTI6_YEDEK` |
| Canavar/NPC/harita | `K_MONSTER_YEDEK_20261122`, `K_MONSTER_STANDTIME_YEDEK_20261120/_24`, `K_NPCPOS1098_YEDEK/_SLOT_/_SLOT2_YEDEK_20261120/_ARALIK_YEDEK`, `ZONE_INFO1098_YEDEK_20261128`, `ZONE_INFO1098_SMD_YEDEK` |
| Diğer | `CREATE_NEW_CHAR_SET_YEDEK(_20261119)`, `CREATE_NEW_CHAR_VALUE_YEDEK_20261119`, `LEVEL_UP_YEDEK_20261121`, `QUEST_TALK_US_YEDEK_BOZUK`, `TEXT_PACKETS_YEDEK_BOZUK` (kodlama bozulması öncesi), `USERDATA_YEDEK_KINGCES_20261119` |

Not: `USERDATA_YEDEK_20261127` ve `kotest*` hesapları bu kurulumda **yok** (veritabanı 19 Kasım yedeğinden + sonraki `araclar/sunucu/*.sql` betikleriyle geri kuruldu; 27 Kasım yedeği geri gelmedi).

### 3.6 `araclar/sunucu/*.sql` — hangi betik neyi değiştirdi (63 dosya, özet)

| Konu | Betikler |
|---|---|
| Eşya (kullanıcı kararları 19-20 Kasım) | `esya-sil-17/43`, `esya-19-geri-ekle`, `esya-cakisma-duzelt` (12 çakışan `Num`), `esya-adi-kesme-isareti`, `esya-stat-orijinal` (152 satır resmî 1298'e döner), `jamadar-kurian-sil`, `silah-sinifi`, `blessed-ikon`, `beyaz-esya-kaldir`, `coin-kulce-tam-fiyat`, `gm-dukkani` (satış grubu 999000) |
| Eşya (kullanıcı kararı 2026-12-05: **saldırıyı hızlandıran iksir/parşömen oyunda olmayacak**; sunucu büyü verisi düzeltilmez, yeni hız eşyası eklenmez) | `hiz-iksirleri-kaldir-2026-12-05` (389052000, 389096000 GM Market'ten çıkar; yedek `ITEM_SELLTABLE_HIZ_YEDEK_20261205`) |
| Ganimet | `ganimet-arti6-ve-beyaz-yollar` (+7 ve üstü düşmez), `ganimet-eksik-moblar` (19 mob), `boss-droplari`, `dragon-*`, `ozel-droplar-20261120`, `kecoon-boss` |
| Canavar/yerleşim | `canavar-bekleme*` (3), `slot-*` (4), `moradon-slot-duzenleme`, `luferson-canavarlar`, `elmorad-attila`, `moradon-smd`, `ardream-kaldir` |
| Denge | `denge-levelup-51-80`, `denge-aykiri-canavar` |
| Yeni karakter | `yeni-karakter-sifir-baslangic` (0 coin, eşyasız), `baslangic-np-500`, `kayitlari-sil` |
| Tüccar | `elmorad-tuccarlar`, `luferson-tuccarlar` |
| GM/test | `admin-karakter-tetikleyici`, `gm-tanri-karakterleri`, `test-karakter-sil*` (3), `botlar-hesap-sil`, `botlar-5-sifirla-20261128`, `ptah-iksir-test` |

### 3.7 Açık sorular / tuzaklar

| Konu | Durum |
|---|---|
| `Authority` | 0 = GM (online oyuncular vuramaz, tüm kapılar açık), 1 = oyuncu; `TB_USER.strAuthority` ayrı alan |
| Yeni hesap | `TB_USER` **ve** `CHECK_ACCOUNT` (+ giriş sunucusu `ACCOUNT_PREMIUM_V2` ile `ACCOUNT_PREMIUM_DATA`) şart |
| Günlük veritabanı | `LILITH_LOG` ayrı (26 tablo); ODBC KO_LOG buna bağlı |
| `MAGIC_TYPE` anlamları | Tablo numarası = skill türü; sütun anlamları `docs/protokol.md`/sunucu kaynağından doğrulanmadı (yukarıdaki tür özeti tahmin içerir) |
| `ITEM` 103.821 satır | 1 eşya numarasının +0…+10 satırları ayrı (`Extension`); GM Market bunları listeler |

## 4. OPENKO V1299 (istemci kaynağı var mı?)

**Kısa cevap: EVET.** `OPENKO SRC - V1299\Client\` içinde Knight Online **istemcisinin tam C++ kaynağı** var (DirectX 9 + SDL 2'ye taşınmış, ~130 bin satır). "İstemci kaynağı yok" varsayımı (`docs/istemci-kodu.md`, `docs/KESIF.md` §3 satır 70 ve 118) **artık geçerli değil**. `KnightOnline.exe` hâlâ paketli/kaynaksız (o Myko'nun kendi exe'si), ama **motor, paket işleme, dosya yükleyiciler ve UI kodunun orijinali elimizde**. Tarama: 2026-11-30, salt okunur.

### 4.1 Ne var (OPENKO SRC - V1299, 2902 dosya, 285,9 MB)

| Klasör | Dosya / boyut | İçerik |
|---|---|---|
| `Client\WarFare` | 238 dosya (66.223 satır) | Oyun istemcisi: `GameProcMain` (7.760 satır, ana oyun döngüsü + paket işleme), `GameProcedure`, `GameProcLogIn`, `GameProcCharacterSelect/Create`, `GameProcNationSelect`, `PlayerMySelf/Other/NPC/Base`, `MagicSkillMng` (3.074), `PacketDef.h`, `APISocket`, 60+ `UI*` sınıfı (`UIInventory` 2.893, `UISkillTreeDlg` 1.790…) |
| `Client\N3Base` | 179 dosya (50.799 satır) | **Motor ve dosya yükleyicileri**: `N3Chr`, `N3Joint`, `N3AnimControl`, `N3Skin`, `N3PMesh`, `N3Shape(Mgr/Extra)`, `N3Terrain*`, `N3Texture`, `N3Camera`, `N3Light`, `N3Sky(Mng)`, `N3Scene`, `N3FX*`, `N3UI*`, `N3TableBase`, ses (`N3Snd*`) |
| `Client\include`, `lib` | 74 + 7 dosya | SDL2, JPEG başlık/kütüphaneleri (`N3Base.lib` yok: `notes.txt`'te silindiği yazıyor) |
| `Server\` | 533 dosya, 63.614 satır (273 cpp/h) | GameServer, AIServer, LogInServer, shared, EvtConverter, Lua bağlayıcı; **1298 sürümü** (`shared\version.h`: `__VERSION 1298`) |
| `ItemEditor`, `MapEditor`, `UIE` | 480 / 369 / 71 dosya | Eşya editörü (`Item_Org.tbl` dahil), harita editörü (N3ME), arayüz editörü |
| `Web\OpenKO_WEB` | 943 dosya | ASP.NET web sitesi + `OpenKO_WebDB.sql` |

Toplam C++ (cpp/h): Client 449 dosya; WarFare + N3Base ≈ **117 bin satır**, Server ≈ 64 bin satır.

**Doğrudan işimize yarayan sınıflar (docs/istemci-kodu.md'nin "bulamadık" dediği şeyler dahil):** `CN3Chr`, `CN3Joint`, `CN3AnimControl`, `CN3Skin` (eskiden "yok" yazıyordu), `CN3CPlug`/`CN3CPlugBase` (`N3Chr.cpp:436,582` = `.n3cplug` yükleme), `CN3CPlug_Cloak`, `CKnightChrMgr` eşleniği, `CMagicSkillMng`, `CN3FXBundle(Game)`, `CN3SkyMng`, `CN3Terrain*`, `CN3River/Pond`.

### 4.2 İstemcinin paket işleme (hazır "protokol belgesi")

`GameProcMain.cpp` içinde **69 `case WIZ_…` (sayıldı)** işleyicisi var (ATTACK, MOVE, MAGIC_PROCESS, PARTY, EXCHANGE, ITEM_*, KNIGHTS_*, QUEST, WAREHOUSE, WARP_LIST, FRIEND_PROCESS, MERCHANT_INOUT, ZONEABILITY, …). Bunlar bizim `kopru/protokol/` ayrıştırıcılarının **resmî istemci tarafı doğrulaması**; sunucu kaynağıyla birlikte paket başına iki uçtan okunabilir. `docs/YAPILACAKLAR.md` 716-718'deki "işlenmeyen paketler" (0x83, 0x2E/0xC4, 0x5E, 0x5F, 0x69, 0x99) için: 0x2E, 0x5E, 0x5F, 0x69 (MERCHANT_INOUT) istemci işleyicisi kaynakta var; 0x83, 0x99, 0xC0, 0xE9 Myko'ya özgü (OpenKO'da yok).

### 4.3 İki klasör aynı mı? — EVET

| Karşılaştırma | Sonuç |
|---|---|
| `OPENKO SRC - V1299\` | 2902 dosya, 285,9 MB |
| `openko-v1299-masaustu\OPENKO SRC - V1299 - Ko-Yardim\OPENKO SRC - V1299 - Ko-Yardim\` (iç içe aynı adlı 2 klasör) | 2908 dosya, 286,1 MB |
| Ortak yollar | 2902 dosyanın **hepsi** MD5 + boyut olarak birebir aynı (fark 0) |
| Yalnız `-masaustu` tarafında | 6 dosya: `Web\OpenKO_WEB\packages\` altındaki NuGet paketleri (`Microsoft.ApplicationInsights.*.nupkg`, `Microsoft.CodeDom.Providers.DotNetCompilerPlatform.*`) — önemsiz |
| `Lütfen Okuyun.txt` | Her iki yerde var (Ko-Yardim.com forum tanıtımı: "dosyaları başka yerden indiriyorsanız yanlış yerdesiniz"); içerik kaynak kodla ilgisiz. **`-masaustu` klasörü yalnızca Ko-Yardim forumunun yeniden paketlemesi**, ayrı bilgi taşımıyor. Birini silmek güvenli (karar kullanıcıya ait; ben dokunmadım). |

### 4.4 Sürüm ve protokol uyumu

| Konu | OpenKO V1299 | Bizim Myko (LILITH) | Uyum |
|---|---|---|---|
| Sunucu sürümü (`shared\version.h`) | `__VERSION 1298` (başlık 1299) | `__VERSION 2369` (login `1299`) | OpenKO = resmî **1298/9** protokolü; Myko = genişletilmiş 2369 |
| İstemci `CURRENT_VERSION` | 1298 (`Client\WarFare\GameDef.h:22`) | — | `docs/protokol.md` §11'deki resmî 1298 sunucularla aynı sürüm |
| Ortak WIZ_* adları | 148 `WIZ_` tanımı | 171 `WIZ_` tanımı | **134 ortak ad, değerleri %100 aynı (çakışma 0)** |
| Yalnız OpenKO'da | 14: `WIZ_PACKET1…15` (yer tutucu), `WIZ_DEATH_LIST 0x90`, `WIZ_DEBUG_STRING_PACKET 0xFE` | — | Myko yer tutucuları kendi opcode'larıyla doldurmuş |
| Yalnız Myko'da (37) | — | `WIZ_CLAN_PREMIUM 0x5C`, `CLAN_BATTLE 0x63`, `PP_CARD_LOGIN 0x65`, `ITEM_EXPIRATION 0x74`, `NATION_TRANSFER 0x82`, `TERRAIN_EFFECTS 0x83`, `MOVING_TOWER 0x84`, `CAPTURE 0x85`, `KAUL_A/C 0x8A/0x8C`, `VIPWAREHOUSE 0x8B`, `GENDER_CHANGE 0x8D`, `LOYALTY_SHOP 0x90`, `UTC_MOVIE 0x92`, `GENIE 0x97`, `USER_INFORMATIN 0x98`, `USER_ACHIEVE 0x99`, `EXP_SEAL 0x9A`, `KURIAN_SP_CHANGE 0x9B`, `LOADING_LOGIN 0x9F`, `VANGUARD 0xB6`, `PRESET 0xB9`, `CAPTCHA 0xC0`, `DAILYRANK 0xC2`, `NOTICE_SEND 0xC4`, `KILLASSIST 0xC8`, `DB_DAILY_OP 0xD0`, `ADD_MSG 0xDB`, `PARTY_HP 0xE8`, `PASSWORD_LOGIN 0xEA`, `KNIGHT_ROYALE 0xEF`… | Bunlar tam olarak `docs/YAPILACAKLAR.md` 718'de "belgelenmemiş 50 opcode"un çoğu; **OpenKO'da karşılığı yok**, onlar için kaynak yalnız Myko sunucusu |
| Not | `WIZ_ITEM_LOG 0x19` | `WIZ_NATION_CHAT 0x19` | Aynı numara, Myko'da farklı ad |
| Paket çerçevesi, LZF, CRC32 | `shared\JvCryption`, `lzf`, `Compression_LZF`, `crc32`, `Packet.h`, `KOSocket` | aynı dosyalar (biraz büyütülmüş) | Biçim aynı: `[sıra u32][opcode][gövde][CRC32]`, `0x42` sıkıştırma (§4 `protokol.md`) |
| JvCryption özel anahtarı | `__VERSION ≥ 1298 < 1453` için **`0x1234567890123456`** (`JvCryption.cpp:9`) | `0x1207500120128966` (`JvCryption.cpp:5`) | OpenKO 1298 anahtarı = bizim `OZEL_ANAHTAR_KLASIK` (resmî 1298). Algoritma aynı: `((x ^ rsk) ^ pkey[i%8]) ^ lkey`, `rkey=2157`, `*=2171` — bizim `jvSifre.ts` ile uyumlu görünüyor (**kod karşılaştırması yapılmadı, doğrulanmadı**) |
| `.tbl` şifresi (`N3TableBase.h:326-350`) | `key_r=0x0816, c1=0x6081, c2=0x1608` | — | Bizim `araclar/tbl/` ile aynı olmalı (**doğrulanmadı**) |
| Client dosyası uyumu | 1298 resmî veri ile çalışır (client kodu `Data\*.tbl`, `.n3*` yükler) | `KnightEmpire\` = Myko'nun DiabloKO istemcisi | Myko'nun değiştirdiği tablo/alanlar (ör. `Item_Org` ek sütunlar, RC4'lü `.lilith`, sürüm 7 dokular) OpenKO'da **yok** — okuyucu birebir uyumu varsayılmamalı (**doğrulanmadı**) |

### 4.5 Bizim için nerede yararlı (öncelik sırasıyla)

| # | Ne | Hangi dosya(lar) | Neye yarar |
|---|---|---|---|
| 1 | **Çözülmemiş formatların resmî okuyucuları** | `Client\N3Base\N3Camera.cpp`, `N3Light.cpp`, `N3Sky.cpp`/`N3SkyMng.cpp`, `N3Scene.cpp`, `N3FXBundle.cpp`, `N3FXPart*.cpp`, `N3Chr.cpp:436,582` (`.n3cplug`), `N3Terrain*.cpp`/`N3TerrainDef.h`, `N3ShapeMgr.cpp`/`N3ShapeExtra.cpp` (`.opd`, çarpışma), `N3River*.cpp`, `N3Pond.cpp` | `docs/formatlar/README.md` ⬜ satırları: **#9** (`.n3scene/.n3camera/.n3light/.n3sky/.n3fxplug/.fx`), **#6** (`.n3cplug`), **#7-8** (`.gtd/.tlt/.opd*/.evt*`, `.tct`'i doğrulama) — tahmin yerine `Load()` kodu okunarak çözülür (CLAUDE.md "kaynak varsa koddan öğren") |
| 2 | **Çözülmüş formatların doğrulaması** | `N3Joint.cpp`, `N3AnimControl.cpp`, `N3AnimKey.cpp`, `N3Skin.cpp`, `N3PMesh.cpp`, `N3Texture.cpp`, `N3UIBase.cpp`+`N3UI*.cpp`, `N3TableBase.h` | `araclar/model/`, `araclar/doku/`, `araclar/tbl/`, UIF çözücüsüyle alan alan karşılaştırma; "kayıpsız gidiş-dönüş" testlerine ek güvence |
| 3 | **Animasyon/silah eşlemesi, kamera, hız sabitleri** (`docs/istemci-kodu.md` §5 "bulunamayanlar") | `Client\WarFare\PlayerBase.cpp`, `PlayerMySelf.cpp`, `PlayerOtherMgr.cpp`, `GameDef.h` (`ANI_*`, sabitler), `N3Camera.cpp`, `GameProcMain.cpp` (kamera/hareket) | Silah türüne göre animasyon seçimi, kısayol tuşları, yürüme/koşma hızları, kamera kuralları: artık "tersine mühendislik" gerekmiyor |
| 4 | **Skill/efekt oynatma kuralları** | `WarFare\MagicSkillMng.cpp` (3.074 satır), `N3FXBundleGame`, `N3FXMgr`, `SkillReport`; sunucu karşılığı `Server\GameServer\MagicProcess.cpp`/`MagicInstance.cpp` | `client/src/oyun/` skill görsel akışı (hazırlık/uçuş/etki fazları) — bugger'ın alanı |
| 5 | **Paket başına istemci yorumu** | `GameProcMain.cpp` `case WIZ_*`, `GameProcedure.cpp`, `PacketDef.h`, `UI*` (envanter, parti, takas, klan, dost, depo, mağaza) | Çözümsüz kalan paketlerin (0x2E/0x5E/0x5F/0x69, ZONEABILITY, FRIEND_PROCESS, KNIGHTS_PROCESS…) alan düzeni; yalnız OpenKO'da bulunan 1298 paketleri için tam kaynak |
| 6 | **Arayüz düzeni/davranışı** | `WarFare\UI*.cpp`, `UIManager`, `N3UIWndBase`, `UIE\` (editör) | `client/src/arayuz/` (ross) için orijinal pencere davranışı; `.uif` düzen kuralları |
| 7 | **Sunucu farkı (1298 ↔ Myko)** | `Server\GameServer\*.cpp` (OpenKO 273 cpp/h) ↔ `oyun-dosyalari\kaynak\LILITH_Game-Server` (431 cpp/h) | Sade, temiz referans: bir sistemin "orijinal 1298 davranışı" ile Myko eklerini ayırmak; Lua (`Server\scripting`, `EvtConverter`) görev betikleri |
| 8 | **Araçlar** | `ItemEditor\Item_Org.tbl`+`ItemInfo.cpp` (eşya sütun anlamları), `MapEditor\N3ME` (harita/`.gtd/.opd` yazma), `UIE` | `.tbl` şemaları, harita yazıcısı mantığı — "çöz + geri yaz" hedefi için yazma tarafı kodu |
| 9 | **Gelecek tek istemci stratejisi (karar gerekir)** | tüm `Client\` | Bizim web istemcisi sıfırdan TS; OpenKO bir **referans** (port değil): kodu birebir WASM'a çevirmek kapsam dışı (DirectX 9/SDL, Win32); ama sınıf mantığı satır satır okunabilir |

### 4.6 Lisans ve belgeler

| Dosya | İçerik |
|---|---|
| `LICENSE` | **MIT** (Copyright 2020 Stephen Meier) — kodu okuyup uyarlamak/kısmen kopyalamak serbest; telif notu korunmalı. Not: kaynağın kendisi "leaked source" tabanlı olduğunu yazıyor (`readme.md`); hukuki risk kullanıcıya ait, **depoya kopyalamadık** (CLAUDE.md kural 1: oyun/kaynak dosyaları depo dışında) |
| `readme.md` | OpenKO: orijinal (sızdırılmış) kaynaktan DX9 + SDL 2.0'a taşıma; amaç **resmî istemciyle birebir davranış**; 1298/9 sürümü + 1298/9 veritabanı şeması **bilinçli seçim**; UIE için VS15 gerekir; "yalnızca akademik amaç"; forum `ko4life.net` |
| `notes.txt` | Geliştirici notları: `UISkillTreeDlg`/`GetChildByID` sorunları, görünmez/GM görünürlüğü hataları, `ITEM_EXCHANGE` eksik eşyalar, "binary istemci vs source istemci" uyumsuzlukları, FOG eksik, Quest UI (`CUIQuest`) — OpenKO istemcisi **tamamlanmış değil**, eksikleri var |
| `Lütfen Okuyun.txt` | Ko-Yardim.com forum reklamı (Türkçe); teknik içerik yok |

### 4.7 Açık sorular / doğrulanmadı

| Soru | Durum |
|---|---|
| OpenKO istemcisi derlenip çalışıyor mu? | Doğrulanmadı (derlemedik; `N3Base.lib` yok, VS yok) |
| OpenKO `N3*.cpp` yükleyicileri Myko `KnightEmpire\` dosya sürümlerini (n3 sürüm numaraları, RC4'lü varyantlar) okur mu? | Doğrulanmadı; alan alan karşılaştırarak test edilmeli |
| `jvSifre.ts` ve `.tbl` şifre kodu OpenKO ile birebir mi? | Beklenen evet; kod satır satır karşılaştırılmadı |
| `docs/istemci-kodu.md` ve `docs/KESIF.md` güncellenmeli | Müdürün işi (docs/ sahibi): "istemci kaynağı yok" ifadeleri düzeltilmeli, bu bölüme bağlantı verilmeli |
| `openko-v1299-masaustu` klasörü silinebilir mi? | İçerik birebir kopya + 6 NuGet dosyası; karar kullanıcıda |


## 5. Hatırlanması gerekenler

### 5.1 Tuzaklar

| Konu | Bilgi |
|---|---|
| Giriş "Account not found" | `TB_USER` yetmez; `CHECK_ACCOUNT` satırı da şart. Karakter seçimi "kod 0" ise `ACCOUNT_PREMIUM_DATA` satırı yok (giriş sunucusu `ACCOUNT_PREMIUM_V2` ile açar; botlar önce `girisSunucusu` çağırır) |
| Giriş ekranı login'e geri atıyorsa | 30 Kas 2026'da sebep client değil: Windows yeniden kurulmuş, SQL Server + ODBC (KO_MAIN, KO_GAME, KO_LOG) yoktu. Önce `netstat` ile 15100/15001'e bak. `PaketYazici.yazi(metin)` zaten 2 baytlık uzunluk yazar; `yazi(..., true)` eklemek etkisiz |
| `sqlcmd` | Klasik sqlcmd `C:\Program Files\Microsoft SQL Server\Client SDK\ODBC\170\Tools\Binn` (makine PATH'inde). SQL kurulumundan önce açılmış oturum görmez: `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`. Git Bash'ten sqlcmd bağlanamaz (Named Pipes), PowerShell kullan. Uyumluluk düzeyi 100: `STRING_AGG` yok |
| PowerShell 5.1 | `&&` yok (`;` kullan); `2>&1` native komutta hata gibi görünür |
| Git | Bu hesapta "dubious ownership" çıkabilir: `git -c safe.directory='*' ...` (config değiştirme). Commit/push yalnız müdür kararıyla; `git checkout/stash/reset/restore` yasak |
| Authority | USERDATA'da **0 = GM**, 1 = oyuncu. GM: online oyuncular vuramaz, kapılar açık |
| Admin tetikleyici | Karakter adı `admin` olan her karakter otomatik GM (seviye 80); `TR_USERDATA_TANRI_GM` 8 tanrı adını GM yapar, Gold 2,1 milyara tamamlar |
| Sunucu yeniden başlatma | Yalnız `CURRENTUSER` boşken, `kopru/sunucu-yeniden-baslat.ps1`, müdüre haber vererek |
| Sunucu değişikliği | Orijinal kaynak (`kaynak/LILITH_Game-Server`) dokunulmaz; değişiklik `derleme/` kopyasında + `araclar/sunucu/yamalar/*.patch`. SQL değişikliği önce `<TABLO>_YEDEK_<tarih>`, sonra `araclar/sunucu/*.sql` |
| Sunucu botları ≠ yaşayan botlar | `USER_BOTS*` (340/1.099, `BotHandler.cpp`) sunucunun kendi botları; bizim 50 bot `botlar/` + `donusturulmus/botlar/hesaplar.json` |
| Resmî 1298 `Ebenezer.exe` | Defender Trojan işaretledi; çalıştırılmaz (`-Eminim` ister) |
| Protokol farkı | Myko: login **şifreli** (anahtar `0x1207500120128966`), oyun sunucusu düz metin. Resmî 1298: login şifresiz, oyun şifreli (`0x1234567890123456`). Yazılar 2 baytlık uzunluk |
| Port | Login 15100, oyun 15001, iç 13001, köprü 8081 (`/giris`, `/oyun`) |
| `.gtd` ↔ `.smd` | Yükseklik ızgarası yalnız Moradon ailesinde x/z yer değiştirmiş (`smd.md`) |
| Sürüm 7 doku/harita | `.gtt` 960 karo ve `.tct` 22 dosya şifreli (parola `KnightOnline.exe` dizelerinden bulundu) |
| Tarayıcı testi | Headless/`?sessiz`; Edge portunu paylaşma (9444); bitince süreçleri kapat; oyun içi kabul testini kullanıcı yapar |
| Skill efektleri | `araclar/` içinde `npm run efekt` temel + terfi sayfalarını dönüştürür. Eklem: `iSelfPart1`/`iTargetPart` (−1 ayak, 7012 = 12 ve 7, iki el). Hazırlık efekti hazırlıkta oynar, `efekt.ts durdur` ile kesilir |
| Skill vuruş animasyonu | Sunucu türüne değil istemci tablosundaki türe bakılır (`vurusAnim`; 106725 Blade of hate sunucuda tür 3) |
| R vuruş aralığı | Silah gecikmesi ÷ saldırı hızı, en az 0,95 sn (sunucu 0,9 ister); pakete giden gecikme alanı küçültülmez (sunucu reddeder) |

### 5.2 Hesaplar ve test (şifreler hiçbir belgeye yazılmaz)

| Hesap grubu | Bilgi |
|---|---|
| 8 tanrı GM hesabı | odin (müdür), ptah (bugger), varuna (bold), amaterasu (ross), pachamama (fast), nuwa, ogun (bugger çok oyunculu), tangaroa (bold çok oyunculu). Hesap adı = karakter adı. Şifreler `donusturulmus/gm-hesaplar.json` (git dışı); üreten: `botlar/gm-hesap-uret.ts`. 30 Kas 2026'da yeniden kuruldu, ırk/sınıf bugger'ın seçimi: odin Karus 1/101, ptah Karus 3/103, nuwa Karus 2/102, ogun El Morad 12/201, varuna El Morad 11/201, tangaroa El Morad 12/203, amaterasu El Morad 13/204, pachamama El Morad 12/202 |
| 50 yaşayan bot | `botlar/hesap-uret.ts` + `botlar/karakter-olustur.ts`; şifreler `donusturulmus/botlar/hesaplar.json` (git dışı). Karus 25 / El Morad 25. 30 Kas'ta yeniden kuruldu; hepsi seviye 1, Moradon (21), 0 coin, eşyasız |
| Gerçek hesaplar | `admin`, `kingces` testte kullanılmaz |
| Eski `kotest*` | Kullanılmaz (bu kurulumda yok) |
| Test karakteri | Tanrı adı dışında ayrı karakter aç, bitince adla süzen dar SQL ile sil; `test-karakter-sil-genel.sql` herkesin karakterini siler |

### 5.3 Kullanıcı kararları (özet; ayrıntı `CLAUDE.md`, `docs/YAPILACAKLAR.md`)

| Karar | Not |
|---|---|
| Sürüm **Myko**; oyun adı **KnightEmpire** | Eski adlar (DiabloKO, MykoNetwork, Lilith) değiştirilmez |
| Oyun içeriği **İngilizce** | `_us` tabloları; `_tk`/`_tr` kullanılmaz. Kullanıcıyla Türkçe |
| Tablolar CSV (VS Code "Edit CSV") | Excel yok |
| "Tam kontrol": bütün okunamayan dosya türleri için çöz + geri yaz (kayıpsız, testli) | Sıra: `docs/formatlar/README.md` |
| Yaşayan botlar: ~50, oyunculardan ayırt edilemez, ırk/sınıfa dengeli; bot sohbeti **Türkçe** (tek istisna) | Mimari `docs/botlar/MIMARI.md`; Türkçe sohbet için API anahtarı/bütçe kullanıcı kararı bekliyor |
| Yeni karakter: 0 coin, eşyasız, başlangıç mektubu yok, NP 500 | `yeni-karakter-sifir-baslangic.sql`, `baslangic-np-500.sql` |
| Beyaz/mor eşya kuralı, +7 ve üstü düşmez, 17+43 eşya silindi | Yedekler `ITEM_*_YEDEK` |
| Moradon PvP (karşıt ulus birbirine saldırabilir), herkes ücretsiz stat/skill sıfırlama, GM eşya dükkânı (grup 999000) | Yamalar, Bölüm 2.4 |
| Orijinal exp kuralları (seviye farkı çarpanı, parti 1+0,3×(üye−1)); tek sapma: yakında üyesi olmayan parti oyuncusu tek başına sayılır (kullanıcı kararı 5 Ara) | `orijinal-exp-kurallari.patch`, `parti-yalniz-ceza.patch` |
| Commit/push yalnız müdür | Ajanlar commit atmaz |

### 5.4 Önemli sayılar

| Ne | Sayı |
|---|---|
| `.tbl` | 245 (+`Zones.tbl`); 244/246 bayt bayt gidiş-dönüş |
| Paket arşivleri (iç dosya) | ui 6.376, item 11.847, object 11.419, fx 8.948 |
| Chr 1.822 dosya, ChrSelect 300, Zones 825 (58 harita ailesi), DTex 1.102, Snd 506 (184 aktarılıyor) | |
| `.lilith` arayüz | 187, çözülen 185 |
| Dönüştürülmüş çıktı | `web/harita` 3.304 dosya 1,5 GB; `web/karakter` 113; `web/giyim` 767; `web/arayuz` 1.489; `web/efekt` 358; `web/giris` 37; `web/ses` 184 |
| GameServer | 179 dosya ~149.500 satır; `Npc.cpp` 7.081, `MagicInstance.cpp` 6.218, `User.cpp` 5.042, `DBAgent.cpp` 5.460; 501 Lua görev dosyası; 61 `.smd` |
| Sunucu opcode | 127 (50'si `docs/protokol.md`'de belgesiz); Myko'ya özgü 37, OpenKO ile ortak 134 (değerler aynı) |
| Veritabanı LILITH_MYKO | 282 tablo (52 yedek), 196 yordam, 2 tetikleyici, 0 görünüm; ITEM 103.821, NEW_UPGRADE 220.545, K_NPCPOS1098 7.332, MAGIC 2.837 |
| OPENKO V1299 | 2.902 dosya 285,9 MB; Client 449 cpp/h (~117 bin satır WarFare + N3Base), Server 273 cpp/h (~64 bin) |

### 5.5 Sıradaki işler (bu taramadan çıkanlar)

1. `docs/istemci-kodu.md` ve `docs/KESIF.md` "istemci kaynağı yok" ifadelerini düzeltmek (müdürün alanı).
2. Çözülmemiş formatlar için OPENKO `N3*.cpp` yükleyicilerinden okuyucu yazmak (`.n3cplug` kalan, `.n3fxplug`, `.n3scene`, `.n3camera`, `.n3light`, `.opdext/.evt`, `.tlt`); önce Myko dosyalarıyla uyumunu doğrulamak.
3. Belgesiz 50 opcode'u yalnız Myko sunucu kaynağından çözmek (OpenKO'da karşılığı yok).
4. `openko-v1299-masaustu` kopyasının silinip silinmeyeceği kullanıcıya sorulacak.

## Devam noktası (2026-12-08): "bot upgrade" listesi

Biten ve commit'li: 1) örs malzemesi ve değerli eşyayı saklama, stat'a göre giyim; 2) 20 Priest bot; 3) Inn Hostess (banka).

**Adım 4 (örs + riskçi botlar): kod hazır, commit edilmedi.** Yama: `donusturulmus/rapor/bot-ors-yarim.patch` (dosyaların kopyası `donusturulmus/rapor/bot-ors-yarim/`; ikisi de git dışı, yalnız bu bilgisayarda). Uygulama: `git apply donusturulmus/rapor/bot-ors-yarim.patch`. Yamayla `tsc` temiz, 69/69 test.

- Yaptığı: giyili eşyaya sırayla + yükseltme, silaha element, zırha baskın stat ya da can enchant'ı. Normal eşya +4, high class/unique +3; botların yaklaşık 5'te 1'i (addan sabit) normal eşyada +5 ya da +6 dener. Yüksek parşömen yalnız değerli eşyaya. Otopilotta kapalı.
- Örs yalnız Moradon'da: kaledeki bot 45 dakikada bir kale kapısından gider (1.000 Coin), sonra kaleye döner (5.000 Coin). Kapının tam noktası haritada kapalı hücrede; 3 m yanına yürünür.
- Canlıda denenen (ptah): Moradon'da yükseltme, element, enchant, geri giyme; kale → Moradon → örs → kale turu (Luferson). Canlıda denenmeyen: riskçi sınır (yalnız birim testi), yanma, El Morad kapısı (4003 / warp 211).
- Kalan: yamayı uygula, test et, commit listesini müdüre ver, botlar yeniden başlayınca `[ors]` satırlarını izle. Yapılmadı: Trina, takı, Reduce.

**Adım 5 (pazar), başlanmadı:** Moradon, aynı anda en çok 5 bot, 10–20 dakika, fiyat = NPC fiyatı × makul çarpan (+ seviyesiyle artar). Sunucunun pazar şartları önce okunacak. Takas isteği yollanmaz, kullanıcıyla ticaret yalnız pazardan.

Test yedek tabloları (silinebilir): `USERDATA_YEDEK_20261208_ORS`, `USERDATA_YEDEK_20261208_BANKA`, `WAREHOUSE_YEDEK_20261208_BANKA`.
