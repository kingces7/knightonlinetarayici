# Harita düzenleyicisi — ortak tasarım (müdür, 2026-12-01)

Kullanıcı isteği: oyundaki nesneleri fareyle taşıyıp düzenleyebileceği, haritada serbestçe gezebileceği, istediği yere NPC koyabileceği bir düzenleyici.
Kullanıcı kararları (2026-12-01): ilk sürümde **nesne taşı/döndür/ölçekle/sil, yeni nesne ekle, NPC yerleştir, canavar bölgeleri** ve **çarpışma** (taşınan/eklenen/silinen nesnenin duvarı da değişir). NPC ve canavar değişiklikleri **sunucu veritabanına yazılır** (önce yedek).

## Temel kurallar
- Orijinal oyun dosyaları (`KnightEmpire\`) **değişmez**. Düzenlemeler depoda ayrı bir katmandır: `harita-duzenlemeleri/<harita>.json` (git'e girer, geri alınabilir).
- Düzenleyici ayrı sayfa: `client/map-editor.html` (+ `client/src/duzenleyici/`), oyunun harita yükleme kodunu yeniden kullanır. Oyun da aynı düzenleme dosyasını yükleyip uygular (düzenleyicide görülen = oyunda görülen).
- Kayıt: Vite geliştirme sunucusuna eklenecek küçük bir uç nokta (`POST /__duzenleme/<harita>`) dosyayı yazar. **Güvenlik:** harita adı yalnız `[a-z0-9_]+` ve `donusturulmus/web/harita/` altında var olan bir klasör olmalı; yalnız geliştirme sunucusunda (yerel) çalışır.
- **İki sekme:** GET cevabı dosyanın sürümünü `X-Surum` başlığında verir; POST aynı başlığı geri yollar. Başlık yoksa ya da disk o arada değiştiyse 409 (hiçbir şey yazılmaz, editör "yeniden yükleyin" der). Veritabanına uygulama aracı yalnız NPC/canavar bölümünü değiştirdiği için, nesne-yalnız kayıt ondan sonra da geçer.
- **Harita seçici:** araç çubuğunun solundaki düğme (açık haritanın adı) `bolgeler.json`daki diğer haritaları listeler; seçim `?harita=<klasör>` adresine gider, kaydedilmemiş değişiklik varsa tarayıcı sorar. Parametresiz açılışta son açılabilen harita gelir. Aynı klasörü paylaşan bölgelerde (ör. Luferson Castle I–III) nesne düzenlemesi hepsinde görünür; NPC/canavar uygularken araca `--bolge` verilir.
- Arayüz metinleri **Türkçe** (CLAUDE.md dil kuralı); orijinal nesne/NPC/canavar adları çevrilmez.

## Düzenleme dosyası biçimi (`harita-duzenlemeleri/<harita>.json`)
```json
{
  "surum": 1,
  "harita": "14th_oldmoradon",
  "nesneler": {
    "degisti": [{ "id": 812, "konum": [x, y, z], "donus": [qx, qy, qz, qw], "olcek": [sx, sy, sz] }],
    "silindi": [813, 900],
    "eklendi": [{ "yeniId": "e1", "ornek": "obj_mora_fence", "konum": [x, y, z], "donus": [0, 0, 0, 1], "olcek": [1, 1, 1] }]
  },
  "npc":     [{ "islem": "ekle|tasi|sil", "kayit": 4, "eski": { "sid": 13001, "x": 283, "z": 438, "yon": 0 }, "sid": 13001, "x": 290, "z": 440, "yon": 90 }],
  "canavar": [{ "islem": "ekle|degistir|sil", "kayit": 12, "eski": { "sid": 0, "x": 0, "z": 0, "alan": 0, "adet": 0, "dogus": 0 }, "sid": 0, "x": 0, "z": 0, "alan": 10, "adet": 5, "dogus": 30 }],
  "kokSayisi": 2841, "kokOzeti": "..."
}
```
- NPC/canavar (2026-12-01, bugger + fast): `kayit` = haritanın `npc.json` / `canavar.json` dizisindeki sıra (yeni kayıtta yok); `eski` = kaydın düzenleme öncesi hali. Yüklemede `eski` haritadakiyle uyuşmazsa o işlem atlanır ve uyarı verilir. Koordinatlar tam sayı (veritabanı int), NPC `yon` derece.
- Canavar bölgesi sunucuda **karedir** (NpcThread: merkez x,z ± `alan`); arayüz x1,z1,x2,z2 gösterir, büyük kenarı alıp kareye çevirir. `dogus` saniye.
- **Ad ve boy** (2026-12-06, fast): isteğe bağlı `"turler": [{ "tur": "canavar|npc", "sid": 250, "eski": { "ad": "Bulcan", "boyut": 100 }, "ad": "…", "boyut": 150 }]`. Türün kendisi değişir (K_MONSTER / K_NPC; bütün haritalar); `boyut` yalnız canavarda (yüzde, 10-1000). Ad en çok 40 harf, Latin1 (ş ğ ı İ yazılamaz). Adı konum satırından okunan NPC'lerde (10000-29999) K_NPCPOS1098 satırları da yazılır. Araç önce tür tablosunun yedeğini alır, `eski` veritabanıyla uyuşmazsa durur; sonra `oyuncu.json`, ilgili `npc.json`'lar ve editör tür listeleri yenilenir. Adı değişen NPC numaraları `harita-duzenlemeleri/adi-degisen-npc.json`'da tutulur (listede client tablosu yerine veritabanı adı görünsün).
- `kokSayisi` + `kokOzeti`: glb sürüm bağı; uyuşmazsa nesne düzenlemeleri uygulanmaz (uyarı).
- Denetim tek yerde: `client/src/duzenleyici/duzenlemeDenetle.ts` (uç nokta ve istemci aynı kodu kullanır).
- Oyun (client) NPC/canavar işlemlerini kendisi uygulamaz: `araclar/harita/duzenleme-uygula.ts` veritabanına yazar, GameServer yeniden başlatılır, `npc.json`/`canavar.json` yeniden dışa aktarılır. Kaydetmek (Ctrl+S) tek başına oyunu değiştirmez; yalnız nesne taşıma/silme/ekleme görüntüsü oyun sayfası yenilenince görünür.
- **"Oyuna uygula" düğmesi** (2026-12-05, `client/vite.uygula.ts`, `/__uygula/<harita>`; yalnız geliştirme sunucusunda): onay penceresi oyunda olanların adlarını gösterir, sonra sırayla `--sina` → `--uygula` (yedekli SQL, çarpışma, karo, dışa aktarım, `oyuncu.json`, eksik model) → veritabanı ya da sunucu ızgarası değiştiyse GameServer yeniden başlatılır (`kopru/myko-durdur.ps1` + `myko-baslat.ps1`). Sonuç ve araç kaydı pencerede görünür; kapatınca editör yenilenir. Aynı anda tek uygulama. Konan (eklenen/taşınan) NPC o bölgede oyunculara kendiliğinden saldıracaksa onay penceresi ve araç kaydı uyarır (`araclar/harita/npc-saldiri.ts`; engellemez). Test: `client/scripts/uygulaDugmesiTesti.mjs` (uygulama taklit edilir).
- Bölge numarası: dosyada `bolge` yoksa ve haritayı birden çok bölge kullanıyorsa `npc.json`'un dışa aktarıldığı bölge seçilir (karus2004 → 1). Bölgede örneği olmayan NPC, o bölgedeki yerinde duran bir NPC satırından kopyalanır.
- `id` = nesnenin `.opd` içindeki **sıra numarası** (kalıcı kimlik). Dönüştürücü her nesne düğümüne `extras.id` yazar; `EK_NESNELER` nesneleri ayrı kimlik alır. Kimlik, glb yeniden üretilse de değişmemeli.
- Koordinatlar oyun dünyası koordinatı (metre; x, z sunucuyla aynı, y yükseklik).

## İş bölümü
| Kim | Ne | Dosyalar |
|---|---|---|
| **bugger** | Düzenleyici çekirdeği: sayfa, harita yükleme, serbest uçan kamera, tıklayarak seçme, taşıma/döndürme/ölçek aracı (`three/examples/jsm/controls/TransformControls`, yeni bağımlılık yok), silme, ekleme, geri al/yinele, kaydet/yükle, Vite uç noktası; oyunun düzenleme dosyasını yükleyip uygulaması | `client/map-editor.html`, `client/src/duzenleyici/` (çekirdek), `client/vite.config.ts` (uç nokta), oyun tarafında yükleme noktası |
| **ross** | Düzenleyici arayüzü: araç çubuğu, nesne kütüphanesi (arama + önizleme), NPC listesi, canavar listesi, seçili öğe özellik paneli (konum/dönüş/ölçek sayıları), kaydet/uygula düğmeleri, kısayol yardımı | `client/src/duzenleyici/arayuz/`, `client/src/duzenleyici/stil.css` |
| **fast** | Veri ve sunucu: nesnelere kalıcı `extras.id`; nesne kütüphanesi listesi (harita başına kullanılabilir `ornek` adları); **çarpışma** (nesne çarpışmasının kaynağını bul, taşınan/eklenen/silinen nesneye göre client `carpisma.bin` ve sunucu `.smd`'yi yeniden üret, sunucu dosyası önce yedeklenir); NPC/canavar değişikliklerini yedekli SQL'e çeviren `araclar/harita/duzenleme-uygula.ts` | `araclar/harita/`, `araclar/sunucu/*.sql` |
| **müdür** | Belge, sözleşme, entegrasyon, GameServer yeniden başlatma (kullanıcı oyunda değilken) | bu belge |
| **bold** | Her adım sonunda entegrasyon ve güvenlik denetimi (uç nokta, yol doğrulama, performans) | `docs/raporlar/` |

Ross ve bugger arasındaki sınır: çekirdek bir olay/komut arayüzü sunar (`secili`, `sec(id)`, `uygula(degisiklik)`, `kaydet()`, `geriAl()`, olaylar: `secimDegisti`, `degisti`); ross yalnız bunu kullanır. Arayüzü bugger tanımlar ve dosyanın başına yazar; ross ondan önce taslak ekranla başlayabilir.

## Sıra (her adım sonunda çalışan bir şey)
1. **Gezinme + seçme + taşıma + kaydet:** Moradon açılır, uçarak gezilir, nesne seçilip taşınır, kaydedilir, oyunda da taşınmış görünür. (bugger + ross; fast: `extras.id`)
2. **Ekle / sil + nesne kütüphanesi.** (bugger + ross + fast)
3. **NPC ve canavar bölgeleri:** düzenleyicide görünür, yerleştirilir, `duzenleme-uygula` ile veritabanına yazılır, GameServer yeniden başlatılınca oyunda görünür. (fast + ross + bugger)
4. **Çarpışma:** taşınan/eklenen/silinen nesnenin duvarı client ve sunucuda güncellenir. (fast; bugger düzenleyicide çarpışmayı göstermek için)
5. Denetim (bold) ve kullanıcı testi.

Başvuru: orijinal düzenleyicinin kaynağı `E:\Knight Online Browser Project\OPENKO SRC - V1299\MapEditor` (yalnız oku; depoya kod kopyalanmaz).

## Çarpışma kararı (2026-12-04)
GameServer .smd çarpışma üçgenlerini yükler ama kullanmaz (NPC yürüyüşü MapTile ızgarası: `IsMovable` → `GetEventID`). Bu yüzden düzenleme uygulanırken oyuncu çarpışması için **client `carpisma.bin`** güncellenir (yedekli); sunucu .smd'sine çarpışma üçgeni yazılmaz. Üretim: `araclar/harita/carpisma-uret.ts`, uygulama: `carpisma-uygula.ts` / `duzenleme-uygula.ts`. Sunucu .smd'sinde yalnız **MapTile ızgarası** güncellenir (`karo-guncelle.ts`): taşınan/silinen binanın eski yeri açılır, yeni yerde duvarın bastığı karolar kapanır; `--dene` sayıları gösterir, `--uygula` önce `oyun-dosyalari/yedek/harita/` altına yedekler. GameServer yeniden başlatılmalı.

## Editör çatısı (`/editor.html`)
Bütün editörler tek sayfada, üstte sekmeler (kullanıcı kararı 2026-12-06). Kod: `client/editor.html`, `client/src/editorCati/giris.ts`. Her sekme mevcut sayfayı çerçevede açar: ilk tıklamada yüklenir, sonra yalnız gizlenir (kaydedilmemiş iş kalır; pencere kapatılırsa tarayıcı sorar). Eski adresler çalışır; `editor.html#drop` sekmeyi doğrudan açar.
Yeni bir 3B çizim döngüsü eklerken gizli sekmede çizme: kabın `clientWidth` değeri 0 iken dön (çerçevede `innerWidth` 0 olmaz). Test: `client/scripts/editorCatiTesti.mjs` (hiçbir şey kaydetmez).

## Item Editor (`/item-editor.html`, çatıda "Item Editor")
Kod: `araclar/oyun/esya-duzenle.ts` (okuma), `esya-yaz.ts` (yazma), `client/vite.esya.ts` (`/__esya/…`; istek/yanıt listesi dosyanın başında), arayüz `client/src/esyaDuzenleyici/` (ross).
- Liste: aynı ad tek satır (oyunda görünen ad, +N atılır). Pencerede numara aileleri (`Num/1000`: normal, Reverse…), + seviyesi, çeşit; bütün `ITEM` sütunları bölümlü. Veritabanında "(+0)" adlı eşya +10 sayılır (hepsi bir +9'un ardından gelir).
- "Oyunda elde edilebilir": sahada doğan canavar düşüşleri ve grupları, kutu bırakan NPC'ler, zar, mağazalar (GM Market 999000 hariç), maden/balık, ödül tabloları, Power Up Store ekipmanı; sahadaki NPC betiklerinin görev istemeden verdikleri ve çalıştırdığı takas satırları (`betikVerisleri`; görev ödülleri ve çağrılmayan takaslar sayılmaz, 2026-12-07); sonra tarifler (değişim, dikiş, örs `NEW_UPGRADE`): bütün girdileri elde edilebilen tarifin sonucu da sayılır. Kayıtlara bakar, oyunda denenmiş değildir.
- "Power Up Store": yalnız mağaza ekipmanı (`KE_PUS_EKIPMAN`). 1098 listeleri kuruluysa (`KE_1098`, `KE_IZINLI`; `araclar/sunucu/ke-1098-listeler-2026-12-07.sql`) bunların, mağaza ekipmanının ve editörün açtığı numaraların dışındakiler listede gizlidir (kayıt silinmez; geri açmak için `INSERT KE_IZINLI VALUES (numara)`).
- **Yazma:** değişiklikler önce `esya-duzenlemeleri/bekleyen.json`'da birikir, "Uygula" hepsini tek veritabanı işleminde yazar (ya hep ya hiç; veritabanı o arada başka yerden değişmişse hiçbir şey yazılmaz), sonra `ek.json`'u (örs/oyuncu kuralı sütunları değiştiyse `oyuncu.json`/`ors.json`'u da) yeniler ve GameServer'ı yeniden başlatır. Oyunda karakter varsa ayrıca onay ister. Map Editor uygulamasıyla aynı anda çalışmaz.
- Yedek: `ITEM_EDITOR_TAM_YEDEK` (satırın ilk hâli), `ITEM_EDITOR_YEDEK` / `ITEM_EDITOR_SATIS_YEDEK` (fiyat; Drop Editor ile ortak), `ITEM_EDITOR_YENI` (açılan numaralar). Geri alma kaynağı `esya-duzenlemeleri/gecmis.jsonl`; geri alma da bekleyene yazar, yine "Uygula" gerekir.
- **Yeni eşya = var olan eşyanın kopyası.** Numara 9 haneli ve kaynakla aynı ilk 3 haneli olmalı. Kullanma etkisi numarasına bağlı eşyalar (iksir, parşömen; `MAGIC.UseItem`) kopyalanamaz. Kopyanın örs (yükseltme) tarifi yoktur. Elde tutulan modeli kaynağınkidir (`modelNo`). Editör yalnız kendi açtığı eşyayı siler (açma kaydını geri alarak).
- Veritabanı metni Windows-1252'dir: ad ve açıklamada ş ğ ı İ yazılamaz. `Num`, `ItemPlusID`, `ItemAlteration`, `maceac` salt okunur; riskli sütunlar (`Kind`, `Slot`, `ItemType`…) ayrıca onay ister; mağazada satılan eşyada satış fiyatı alıştan yüksek olamaz.
- Veri modülü değişince geliştirme sunucusu yeniden başlatılmalı. Testler: `node --test oyun/esya-duzenle.test.ts oyun/esya-yaz.test.ts` (yazma testi `tempdb`'de çalışır), `client/scripts/rossEsyaEditorTesti.mjs` (hiçbir şey yazmaz).

## Drop Editor (`/drop-editor.html`)
Canavar düşüşleri (`K_MONSTER_ITEM`) ve zar düşüşleri (`ZAR_DUSUSU`). Kod: `araclar/oyun/ganimet-duzenle.ts`, `client/vite.ganimet.ts`, `client/src/ganimet/`.
Zar: canavar başına en çok 8 (anahtar `sSid`+`sSira`, her biri ayrı sayılır; şema `zar-dususu.sql` + `zar-coklu-2026-12-04.sql`). Zar bölümü ve her zar `+`/`−` ile açılır. Eşyanın üzerine gelince oyundaki ipucu çıkar (`arayuz/esyaBilgisi.ts`). Düzenleyicinin sunucu kodu değişince geliştirme sunucusu yeniden başlatılmalı.
Seçili canavarın önizlemesi ve listedeki küçük resimler: `client/src/ganimet/onizleme.ts` (oyunun model yükleyicisi, bekleme animasyonu; model = `K_MONSTER.sPid`). Arka plan canavarın en çok doğduğu bölgenin karesi: `donusturulmus/web/ganimet/bolge/<bölge>.jpg`, bir kez `client/scripts/ganimetArkaplan.mjs` ile üretilir (yeni bilgisayarda ya da harita değişince yeniden).
Eşya grupları (`MAKE_ITEM_GROUP`): "+ Eşya grubu ekle" yeni grup açar (numara 20000'den), "Grubu düzenle" içeriğini değiştirir. Adlar `ganimet-duzenlemeleri/grup-adlari.json`'da (`[Desc]` sütunu Türkçe harfleri bozar). Rastgele tablodan okunan grup (8888) düzenlenemez.
Tarayıcı testi `client/scripts/ganimetDuzenleyiciTesti.mjs` ayrı geçmiş dosyasıyla başlatılmış sunucu ister (komut dosyanın başında).
**Fiyat (2026-12-05):** Yüzde ile Ortalama arasındaki sütun eşyanın alış fiyatını (`ITEM.BuyPrice`, 0–2.100.000.000) değiştirir; grup içeriğinde fiyat grup açılınca eşya başınadır. Fiyat **eşyanın geneline** aittir (bütün mağazalar; satış = alış/6, premium'da /4; `SellPrice` fiyat değil "tam fiyata sat" bayrağıdır; tamir ücreti de buna bağlı). İlk hâl `ITEM_EDITOR_YEDEK`'e (yalnız Num + BuyPrice) yazılır, geçmişe ayrı satır düşer. Kayıtta editör `esya-ek.ts`'i çalıştırır (`ek.json` → `fiyat`; client mağaza, ipucu ve satış fiyatını oradan okur). Oyunda geçerli olması için GM `+reload_item` yazar (`+reloaditems` değil: o tabloyu önce boşaltır) ya da sunucu yeniden başlatılır; oyun sayfası F5.
**Kopyalama ("copy drops"):** boş aramada üstte aynı adlı canavarlar, altında diğer bütün canavarlar (ada göre) listelenir; arama hepsinde yapılır, boşluk ve İ/ı farkı önemsizdir ("5 ve üzeri" kutusu yalnız aynı adlı bölümdedir) (kullanıcı isteği 2026-12-06). Toplu seçim yalnız aynı adlılarda ya da en çok 200 sonuçlu aramada açıktır. Birden çok hedef seçilir, özet onaylanır; her yazma geçmişte ayrı satırdır. Listede (aramada da) aynı adlılar alt alta durur (kullanıcı isteği 2026-12-05). **Geçmiş:** satıra tıklayınca canavarın sayfası (grup kaydında grup penceresi) açılır. **Aile ("family"):** aynı modeli (`K_MONSTER.sPid`) paylaşan canavarlar sayfanın altında kart olarak listelenir; kartlar büyük önizlemenin karesini kopyalar (tek WebGL bağlamı, yalnız görünen kartlar).
**Nerede doğuyor:** listede, kartlarda ve canavar başlığında bölge + adet yazar (`K_NPCPOS1098`, `NumNPC > 0`; "sahada yok" = sabit doğuş noktası yok, etkinlik/çağırma ile çıkabilir). Kullanıcı kararı: haritalarda toplam **5'ten az** doğanlar ailede hiç gösterilmez, listede ve kopyalama önerisinde varsayılan gizlidir ("yalnız 5 ve üzeri doğanlar ve değiştirdiklerim" kutusu). Listede ayrıca bizim eklediğimiz canavarlar (numara 32600+) ve düşüşü/zarı bu düzenleyiciden değiştirilenler, doğuşu olmasa da hep görünür (ailede ve kopyalama önerisinde değil). Aynı adlı aile üyeleri varsa düşüş tek tuşla onlara kopyalanabilir.
Kayıttan sonra oyunda GM sohbete `+reloaddrops` yazar. **Geri alma kaynağı `ganimet-duzenlemeleri/gecmis.jsonl`** (her değişikliğin önceki/sonraki hâli); `*_EDITOR_YEDEK` tabloları yalnız ilk yazmadan önceki hâldir, yenilenmez.

Sayfa adları 2026-12-05'te değişti (kullanıcı isteği): `drop-editor.html`, `map-editor.html`, `exchange-editor.html`. Eski `ganimet.html` ve `duzenleyici.html` yeni adrese yönlendirir (yer imleri için; silme). İki düzenleyici sayfasının ortak parçaları `client/src/ganimet/ortak.ts` + `stil.css`, uç nokta güvenliği `client/vite.yerel.ts`.

## Exchange Editor (`/exchange-editor.html`)
Moradon'daki "Traveller" NPC'sinin (K_NPC 31900) listesi: oyuncudan bir eşya (+adet) alır, karşılığında bir eşya (+adet) verir; her zaman %100, coin yok (kullanıcı kararı). Tablo `DEGISIM_LISTESI` (`araclar/sunucu/degisim-listesi.sql`; ad "takas" değil, çünkü o oyuncular arası ticaret). Kod: `araclar/oyun/degisim-duzenle.ts`, `client/vite.degisim.ts`, `client/src/degisim/`. Yığılmayan eşyada (ve `Kind` 255 "kâğıt"ta) adet = ayrı çanta yuvası (en çok 28). Kazançlı döngü kuran satır (1A→2B + 1B→1A gibi) reddedilir, kazançsız döngü uyarıyla kaydedilir. Geçmiş dosyasındaki okunamayan satır atlanır (Drop Editor'de de). Geri alma kaynağı `degisim-duzenlemeleri/gecmis.jsonl`. Sunucu (bugger) ve oyun penceresi (ross) ayrı iş.

## Skill Editor (`/skill-editor.html`)
Skill'lerin `MAGIC` / `MAGIC_TYPE1–4, 7` değerleri: mana, menzil, bekleme, hazırlık, ok isabeti, yavaşlatma/sersemletme tutma şansı, hasar/iyileştirme ve süreli etki sayıları. Gruplar: Karus, El Morad (sınıf → kademe → ağaç), Canavar/NPC, Eşya (iksir/parşömen). Kod: `araclar/oyun/skill-duzenle.ts` (+ `skill-duzenle.test.ts`), `client/vite.skill.ts`, `client/src/skill/` (`alanlar.ts` alan tanımları ve sınırlar, `giris.ts` sayfa, `onizleme*.ts` animasyon + efekt paneli, bold). Alanların anlamı: `docs/bilgi/skill-alanlari.md`.
- Canavar/NPC listesi: resmi (modeli) olmayan **ve** sahada doğmayan (DOS-16 ölçüsü) canavar yok sayılır; başka kullananı kalmayan skill listede görünmez (kullanıcı isteği 2026-12-05; veritabanından silinmez). Model üretilirse kendiliğinden geri gelir.
- **Yalnız sunucunun okuduğu alan düzenlenir;** etkisizler gri satırda nedeniyle yazılır. Yeni alan eklemeden önce sunucu kaynağında okunduğunu doğrula; sınırlar sunucudaki sayı tipine göredir.
- Kopyalar (kutu işaretli gelir): aynı ad, sınıf ailesi ve sayfa numarası; Karus/El Morad. Novice ↔ Master birlikte, temel sınıf ayrı.
- `MAGIC_TYPE1`'de bazı numaralar iki satır: yalnız sunucunun kullandığı ilk satır yazılır.
- Kayıt: geçmiş `skill-duzenlemeleri/gecmis.jsonl` (geri alma kaynağı), ilk hâl `<TABLO>_EDITOR_YEDEK`, `oyuncu.json` yamalanır, iksir miktarı değişirse `iksirler.ts` çalışır.
- Oyunda geçerli olması için GM sohbete `+reloadmagics` yazar (sessizdir) ve oyun sayfası F5; `MAGIC_TYPE7` hasarı için sunucu yeniden başlatılır.
- Veri modülü ya da `alanlar.ts` değişince geliştirme sunucusu yeniden başlatılmalı.
- Tarayıcı testi `client/scripts/skillDuzenleyiciTesti.mjs` ayrı geçmiş ve `oyuncu.json` kopyasıyla başlatılmış sunucu ister (komut dosyanın başında).
- Önizlemenin arka planı seçili ırkın şehir merkezi (Karus: Luferson, El Morad: El Morad Castle; canavar skill'inde düz): `donusturulmus/web/onizleme/arka-{1,2}.jpg`, bir kez `client/scripts/onizlemeArkaPlani.mjs` ile üretilir (yeni bilgisayarda ya da harita değişince yeniden). Dosya yoksa düz zemin.
