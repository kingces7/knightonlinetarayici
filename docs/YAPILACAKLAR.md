# KnightEmpire — Yapılacaklar Listesi

Son güncelleme: 2026-11-14 · Biten işler `[x]` ile işaretlenir. Görmek için: dosyaya sağ tık → **Open Preview** (Ctrl+Shift+V).

---

## 🟢 Şu an sıradaki

- [x] **Sürüm 7 (şifreli) dokuların çözülmesi** — çözüldü (RC4, parola `KnightOnline.exe` içinde); 588 `.dxt`/`.tct` ve `.gtt` içindeki 960 karo dokusu okunuyor. Ayrıntı ve kanıtlar: [formatlar/model.md](formatlar/model.md).
- [x] **Harita dönüştürücüyü Moradon için yeniden çalıştırmak** — yapıldı (430 doku, şifreli/gri doku kalmadı).
- [x] **Zeminde gerçek renk haritası (`.tct`)** — yerleşim düzeni ölçülerek bulundu (r=0,83/0,86) ve istemci zemini artık bununla çiziyor. Kalan: geçiş karolarının birebir karışım kuralı (şimdi: renk haritası + parlaklığa göre karo katmanları).
- [x] **Görüntü kalitesi ("yırtık" görünüm)** — kök neden: `.n3pmesh` kademeli ağ verisi yanlış okunuyordu (çökmeler uygulanmıyordu). Düzeltildi; ayrıca anizotropik filtre. Ayrıntı: [formatlar/model.md](formatlar/model.md).
- [x] **Moradon'u oynanabilir yapmak** — `?harita=moradon`: şehir meydanında doğma, çarpışma, köprü/kat zemini, güvenli şehir (canavar yok). Ayar: `client/src/oyun/haritalar.ts`. Gerçek başlangıç noktası ve NPC/canavar yerleşimi sunucu veritabanından gelecek.
- [ ] **Zeminin birebir görünümü:** geçiş karolarının gerçek karışım kuralı ve karo yön kodlarının anlamı (renk haritası artık okunabiliyor, kural araştırılacak).
- [x] **Çarpışma** — sunucu `.smd` çarpışma üçgenleriyle duvarlar, zemin yüksekliği ve dik yamaç sınırı uygulanıyor (Moradon). Belge: [formatlar/smd.md](formatlar/smd.md). Kalan: `new_runawar` için sunucu `.smd` eşleşmesi, kapıların/kolların işlevi, kameranın duvardan geçmesi.

## 🧩 Eksikler ve sonraki işler (2026-11-14 oturumundan)

**NPC ve dünya**
- [~] NPC mağazaları: tüccar NPC'ye tıklayınca orijinal `re_tradeinventory` penceresi açılır; satış grupları sunucu `ITEM_SELLTABLE`'dan (7 grup, 287 eşya, sayfa değiştirme: sayfa yazısına tık), fiyat eşya tablosundan, tıklayınca satın alma (Noah/çanta kontrolü) — `araclar/sunucu/magaza-disa-aktar.ps1` + `npm run magaza`. Banka (Inn Hostess → orijinal `re_el_warehouse`: 8 sayfa × 24 yuva, tıkla-taşı, Noah yatır/çek) yapıldı, depo yalnızca oturum boyunca saklanır (kalıcı değil), Clan Bank yok. Eşya SATMA da yapıldı (mağaza açıkken çanta eşyasına tıkla; fiyat = alış/6, sunucu `NPCHandler.cpp`; "tam fiyat" bayrağı olan eşyalar ayrıştırılmadı). Kalan: adetli eşyalar (iksir/ok yığını; envanterde yığın yok), onay/adet penceresi (`re_tradecount`), tamir, mağaza açıkken uzaklaşınca kapanma; banka, konuşma/görev (`.lua`), Sanctuary.
- [x] NPC bakış yönü (`byDirection`, derece; 0 = yön verilmemiş): 751 dost NPC içinden yönü verilmiş 170'i ve 17 haritanın çarpışma verisiyle 8 yorum sınandı; bakış vektörü (cos θ, −sin θ) en iyi çıktı (önü arkasından açık: 19'a 4; eski yorum 3'e 9). Güven orta (çarpışma verisi seyrek, ±90° belirsizliği tam kapanmadı). Araçlar: `client/scripts/npcyonAnaliz.mjs`, `araclar/sunucu/npc-tum-disa-aktar.ps1`.
- [x] Moradon canavarları sunucu yerleşiminden: 84 kayıt / 436 canavar (K_NPCPOS1098 bölge 21 + K_MONSTER), her kayıt kendi alanında doğar, sunucu RegTime ile yeniden doğar, oyuncu 90 m yaklaşınca doğurulur / 130 m uzaklaşınca kaldırılır (`client/src/oyun/yerlesim.ts`, `araclar/sunucu/canavar-disa-aktar.ps1`). Pasif canavarlar (ActType 1) yalnız saldırılınca kovalar; izleme menzili sunucudan. Kalan: ActType 3-4 yardımlaşma, saldırgan canavar arama menzili test edilmedi (Moradon'da hepsi pasif), yer/duvar içine doğma kontrolü yok.
- [ ] Zemin geçişlerinin birebir karışım kuralı bilinmiyor (şimdi: renk haritası + parlaklığa göre karo katmanları).
- [ ] Işınlanma kapıları (Delos, Luferson Castle, El Morad Castle, Ardream, Ronark Land…; `old_moradon.smd` kapıları x=506,z=249 çevresinde, ücret 17000 Noah) okunuyor ama işlevsiz: hedef haritalar dönüştürülmedi (bölge → istemci harita adı eşleşmesi gerek; `npm run harita -- <ad>`), kapı/kol nesne olayları da kullanılmıyor.
- [x] Kamera duvar/tavan çarpışması: kamera ile oyuncu başı arasındaki doğru parçası sunucu `.smd` üçgenleriyle kesiştirilir; engelde kamera anında yaklaşır, engel kalkınca yavaşça açılır (`Carpisma.dogruKesisimi`, kontrol: `client/scripts/kameraduvar.mjs`). Görünmez çarpışma yüzeyleri varsa kamera beklenmedik yaklaşabilir.

**Hareket ve karakter (2026-11-14, ikinci oturum)**
- [x] **Oyuncu görünümü:** `upc_el_rm` iskeleti artık çalışıyor (sorun: bağlanma pozu 0. anahtar karesi olmalıydı — [formatlar/model.md](formatlar/model.md)); oyuncu modeli 31137 (155 animasyon). Kalan: oyuncu zırhı/silahı seçimi (look/Complete setleri), silah türüne göre saldırı/bekleme animasyonları (şimdilik kılıç: `attack_sword0_A/B`), `.n3cplug` ile silah gösterimi.
- [x] **Oturma** artık oyunun gerçek `SitDown` / `SitDown_Breath` / `StandUp` animasyonlarıyla. Kemik pozu yalnızca bu animasyonları olmayan modeller için yedek.
- [ ] Oturma yenilenme oranları (can %4, mana %5 / sn) ve "savaştan 4 sn sonra otur" kuralı ilk tahmin; ayarlanacak (`main.ts` sabitleri).
- [x] Hız sabitleri sunucudan: oyuncu koşusu 4,5 m/sn (sunucu hız sınırı 45 → savaşçıda 67 = 45×1,5 Sprint; birim 0,1 m/sn), canavar gezinme/kovalama hızı `bySpeed1/2` (m/sn). Kalan belirsizlik: yürüme hızı (şimdi koşunun yarısı) orijinalden doğrulanmadı; bazı canavarlarda `bySpeed2` (kovalama) `bySpeed1`'den küçük (veri böyle, aynen uygulandı).
- [ ] Sohbet kutusu yalnızca yerel yankı yapıyor (sunucu yok); sekmeler (Normal/Private/Shout/Party/Knights) işlevsiz, kullanıcı listesi gizli.
- [x] Bilgi penceresi (ross, 2026-11-19): orijinal 3 sekme çalışıyor (Information / Merchant Chat / Recent Notices), orijinal kaydırma çubuğu (ok düğmeleri, sürüklenen kutucuk, yola tıklama) bilgi ve sohbet pencerelerine bağlandı, yalnız tam satırlar görünür (`client/src/arayuz/mesajListesi.ts`). Merchant Chat'e sohbet türü 14 (tüccar), Recent Notices'a duyuru türleri (7, 8, 11, 17, 24-29) yazılır. Orijinalden doğrulanamayan: Myko'nun bu sekmeleri tam olarak neyle doldurduğu (adlarından çıkarıldı) ve Information'a dönüş biçimi (Information yazısına ya da basılı sekmeye yeniden basmak).
- [x] Katlama düğmeleri (ross, 2026-11-19): sohbet (`btn_off`) ve bilgi (`btn_minimizeui`) pencereleri orijinal küçük sürümlerine (`el_chat_small_us`, `el_msgoutput_small_us`) iner; küçük pencere açık pencerenin sol-alt köşesine oturur, `▲` ile geri açılır. Seçili sohbet sekmesi artık "basılı" görünür; `!` Shout, `#` parti, `$` klan ön ekleri çalışır. Bilgi penceresinin kilit topu `▼` düğmesine yer açmak için 17 px sola alındı, "Information" yazısı 68 px'e daraltıldı. Not: Enter'a basınca katlı sohbet kendiliğinden açılır (orijinalden doğrulanmadı).
- [ ] **Shout (sunucu işi, müdür/kullanıcı kararı bekliyor):** Kullanıcı isteği: Shout, azami mana'nın **dörtte biri** kadar mana yesin (dolu manayla 4 mesaj). Client tarafı hazır (`client/src/arayuz/sohbetKurallari.ts`, `SHOUT_MANA_BOLEN = 4`: mana yetmezse "Not enough MP to shout" der). Ama mana'yı sunucu düşürüyor ve orijinal/derlenen kod **beşte bir**: `GameServer/ChatHandler.cpp` `case SHOUT_CHAT` → `m_MaxMp / 5`  (iki yerde: kontrol ve `MSpChange`). **`/ 5` → `/ 4` yapılıp GameServer yeniden derlenmeli**; yapılana kadar client "yeter" der, sunucu fark edebilir. Menzil (orijinal): `SendToRegion` = oyuncunun bölgesi + 8 komşu bölge (bölge = 48 m, `VIEW_DISTANCE`), yani her yönde en az 48 m, çoğu zaman ~48-96 m; haritanın tamamına gitmez. Uzak mesafe isteniyorsa karar gerekir: haritanın tamamı (`SendToZone`) mı, yoksa orijinal menzil mi? Ayrıca sunucu kuralı: **seviye 35 altı karakterler Shout için 3.000 Coin öder** (`SHOUT_COIN_REQUIREMENT`, GM hariç); coin yoksa mesaj sessizce yok sayılıyor (client şimdilik bunu bilmiyor). Kaldırılsın mı, kalsın mı?
- [x] Pencere kenarları (ross, 2026-11-19): sürüklenen pencerelerin (envanter, skill, durum, mağaza, diyaloglar, sohbet, bilgi, skill çubuğu) GÖRÜNEN resmi ekranın dört kenarına sıfır sıfır oturabilir, dışına taşamaz (`UiPencere.ekranIcinde`). Skill çubuğunun sol kenara "geri sıçrama" davranışı kaldırıldı (bırakıldığı yerde kalır; sağ tık yine varsayılana alır). Kayarak açılan pencerelerin varsayılan yeri değişmedi. Sohbet penceresinin taşıma tutamacı 76→62 px'e daraldı (katlama düğmesini kapatıyordu).
- [x] Buff/bekleme şeridi (ross, 2026-11-19): Sprint gibi süreli skill'lerin simge şeridi artık varsayılan olarak ekranın SAĞ ÜST köşesinde; simgeler 28→34 px (arayüz ölçeğiyle büyür; kullanıcı isteğiyle önce 42 yapılmış, sonra küçültüldü). Soldaki süslü tutamaçtan sürüklenir, konum hatırlanır (`ke.buffKonum2`), tutamaca sağ tık varsayılana döndürür.
- [x] Karakter (stat) penceresi sekme düğmeleri (ross, 2026-11-19): Character Report / Quest / Clan / Friends düğmeleri CSS ile çizilmişti; artık oyunun kendi düğme resimleriyle (`ui_el_myinfo.dxt`: normal, basılı, üzerinde; sarı yazı) orijinal konumda (67×37, pencerenin 44. pikseli). Quest ve Clan pencerelerinde ikinci (CSS) şerit kalktı, dosyadaki orijinal düğmeler bağlandı (seçili sekme basılı). Friend ve Character Report'ta aynı resimlerle çizilir. Not: durum penceresindeki `P` (puan ver) düğmeleri, `btn_reset_stat` ve gizli Perks paneli bu işte değiştirilmedi; istenirse ayrı iş.
- [x] Skill ve Envanter aynı yerden açılır (ross, 2026-11-19): ikisinin görünen üst kenarı birebir aynı (70 px; önce skill 50 px aşağıdan açılıyordu), biri sürüklenirse öbürü de oraya gelir (`sagYerineOturt`). Command penceresi de aynı üst kenardan açılır.
- [x] U penceresi sekme çerçevesi (ross, 2026-11-19): Character Report ve Friend pencerelerine Quest/Clan'daki ortak üst çerçeve eklendi (el süsü, koyu şerit, orijinal X düğmesi; `client/src/arayuz/pencereCercevesi.ts`). Sekme değiştirirken pencere dosyalarının koordinat başlangıcı farkı (-3, -1, 0) hesaba katılıyor, Clan'daki sekme ve X konumları Quest'teki orijinal yerlere eşitlendi: X ve dört sekme bütün pencerelerde ekranda piksel piksel aynı yerde (ölçüldü).
- [x] Envanter Coin kutusu (ross, 2026-11-19): kutunun sol iç köşesine Coin simgesi (`/esya/noah.png`) eklendi. Orijinal `btn_gold` düğmesi taş şeklinde bir simge çiziyor, o gizli kalıyor.
- [x] Sohbet ve bilgi pencereleri artık köşelere geri atılmıyor (ross, 2026-11-19): bırakıldıkları yerde kalırlar (görev çubuğuna ya da birbirine binseler bile), yeniden yüklemede hatırlanır; yalnızca ekranın içinde tutulurlar. Taşıma hâlâ pencerenin alt şeridindeki etiketten (Chat / Information) yapılır.
- [x] Envanter Coin simgesi (ross, 2026-11-19): küçük `noah.png` yerine pencerenin kendi orijinal Coin simgesi (`btn_gold`, 24×27, kutunun solunda) görünür yapıldı; üzerine gelince "Coin" yazar, tıklayınca bir şey yapmaz.
- [x] Envanter karakter önizlemesi (ross, 2026-11-19): önizleme açılışta bir kez insan modeliyle kuruluyordu; artık oyuncunun şu anki ırk/cinsiyet modelini izler (sunucudan ırk gelince ya da karakter değişince güncellenir). Karus, El Morad kadın, Barbar ve başlangıç modeliyle denendi.
- [x] Işınlanma ve NPC pencereleri (ross, 2026-11-19): ışınlanma kapısı artık oyunun kendi "Zone List" penceresi (`re_el_warp` / Karus için `re_ka_warp`; `client/src/arayuz/isinlanmaPenceresi.ts`, mantık OpenKO `UIWarp.cpp`): bölge adları, seçili satırda yeşil çubuk, altta sunucunun kapı duyurusu (+ ücret satırı), Confirm/Enter ya da çift tık ışınlar, Cancel/Esc kapatır. Mağaza tüccarı ve Inn Hostess menüleri Lua NPC'lerle aynı orijinal konuşma penceresini (`re_Quest_Npc_Menu`) kullanır; kendi çizdiğimiz `duzDiyalog.ts` kaldırıldı. Not: orijinal pencerenin "lv35 ~ lv45" seviye satırı gizli (sunucu seviye aralığını yollamıyor); ücret ve duyuru alttaki kutuda gösterilir.
- [x] Işınlanma duyurusu bozuk yazı + NPC penceresi şeridi (ross, 2026-11-19): kapı duyuruları veritabanında Korece (CP949) ve protokol okuyucusu windows-1252 sanıp çözdüğü için bozuk görünüyordu. Karar (ces): oyunda hiçbir yerde Korece yazı görünmeyecek. `main.ts` kapı adı/duyurusunu sunucu.json'daki İngilizce metinden alır (müdür); Zone List penceresi son güvenlik ağı olarak ASCII dışı her karakteri atar (`sadeceAscii`, `isinlanmaPenceresi.ts`; önce yazdığım CP949→Korece çözücü bu karara aykırı olduğu için kaldırıldı). UI'da Korece/bozuk yazı görülürse düzeltmek ross'un işi. NPC konuşma penceresinin sağındaki 10 px'lik koyu şerit (dosyadaki kutu 373 px, resimler 363 px) kaldırıldı.
- [x] Karakter seçme/oluşturma ve U sekmeleri (ross, 2026-11-20): seçme ekranı eski Myko çubuğuna (co_characterselect_us: Create Character / Start / Delete Character / Back / Exit; Delete henüz işlevsiz, mesaj verir), oluşturma ekranı eski taş panelli sürüme (el_/ka_charactercreate_us: 3B önizleme oyunun kendi kutusunda, açıklama kutusu, ad satırı) geçirildi; büyük Karus modelleri kırpılmıyor. U sekmeleri arası geçiş anlık (durum penceresinin kayarak açılma animasyonu kapatıldı, sekme pencereleri önceden yüklenir). Skill penceresinde terfili sınıfın ağaç puanı paneline (Attack/Defence/Fervor/Master) altın çizgiler eklendi. Test: client/scripts/rossGirisSahte.mjs (sahte sunucuyla ekranları açar).
- [x] Pencere şablonlarında Korece yazı (bugger K-5, ross 2026-11-20): `UiPencere` artık pencere dosyalarındaki ASCII dışı (Korece/bozuk) şablon yazısını boş geçer (`temizYazi`, `orijinal.ts`); böylece ileride açılacak tüm `re_*` pencerelerde Korece görünmez. re_target_framebar (1), re_seed_helper (16-17), co_show_icon (2), re_el_dailyoverallrank (3) pencereleri tarayıcıda açılıp tarandı: ekranda ASCII dışı yazı kalmadı. Oyun verisiyle sonradan yazılan metinler (`metin()`) süzülmez (veri tarafı müdürde).
- [x] U sekmeleri düzeltmeleri (ross, 2026-11-20): U, Quest/Clan/Friend penceresindeyken o pencereyi kapatır (arkada Character Report açılmıyordu). Sekme yazısı "Character"; üzerine gelince skill sekmeleriyle aynı gri (#c4c9ce), seçili sekme krem (#f1e6c0). Skill ağaç paneli: orijinal resmin kendi üst/yan kenarları varken fazladan çizgiler çift görünüyordu; yalnız iç ayırıcılar (orta yatay, alt, orta dikey) kaldı.
- [x] Giriş akışı + eşya ipucu (ross, 2026-11-20, müdür isteği): (A) eşya bilgisi yazısı tamamen kalın (stil.css .ipucu), renkler yerinde. (B) ID/şifreden sonra orijinal sunucu listesi paneli (re_login_intro Group_ServerList_01; tek sunucu ATAKUM; çift tık / Enter / Connect, Esc geri); otomatik giriş (F5) ve /swap (SWAP_ANAHTARI) bu ekranı atlar. Boş hesapta orijinal ulus seçimi (re_nation_select) → oluşturma ekranı. Karakter seçim ekranında karartılmış arka plan üstünde animasyonlu 3B karakter (karakter değişince model de değişir); Start/Enter: karakter kameraya yürür, sonra oyuna girilir (mevcut klasik yükleme ekranı). Test: client/scripts/rossGirisAkis.mjs. Sekme renkleri: üzerine gelince krem #fcda81 (orijinal skill sekmesi), seçili gri #c4c9ce; sekme yazısı her pencerede " Character\.
- [x] Ulus seçimi yazısı + NPC tek pencere kuralı (ross, 2026-11-20, müdür isteği): Karus/El Morad yazısı üzerine gelince kayboluyordu (dosyada yalnız normal durum resminde); kalıcı kopyası konup sabitlendi. NPC pencereleri (mağaza, diyalog, banka, Zone List) açıkken başka NPC'ye ya da kapıya sağ tık yok sayılır (main.ts: npcEtkilesim, sağ tık NPC, kapiyaGit).
- [x] Yama notları (N) ve Friend kısayolu (ross, 2026-11-20, müdür isteği): N tuşu yama notları panelini açar/kapatır (Esc ya da × ile kapanır; `client/src/arayuz/yamaNotlari.ts`). Veri `client/src/veri/yama-notlari.json` ([{tarih, baslik, maddeler[]}]); yalnız bu dosya güncellenir (vite publicDir donusturulmus/web olduğu için `client/public` kullanılamadı, dosya koda derlenir). N eskiden boş `re_el_notice` penceresini açıyordu; o eşleme kaldırıldı. F (Friend) kısayolu kaldırıldı: Friend yalnız U sekmesinden; H/F10 listelerinde F satırı yoktu.
- [x] Mini harita (M) konumu, skill çubuğu, NPC noktaları (ross, 2026-11-20, müdür/ces): harita her açılışta SABİT yerde: sol üst, HP/MP çubuğunun altı (görünen resmin sol/üst kenarı x 45, y 105; ayar: `MINIHARITA_KONUMU`, oyunArayuzu.ts başı). Skill çubuğu haritayla çakışıyorsa haritanın altına iner (çakışmıyorsa yerinde kalır; sabit konum için `CUBUK_HARITA_KONUMU`), harita kapanınca kullanıcının yerine döner. Zoom'da haritanın görünür çerçevesinin dışına taşan mavi NPC noktaları gizlenir (`MINIHARITA_IC_PAYI` = kutunun %12'si). GenelPencereler'e `acildi` ve `kapaninca` kancaları eklendi.
- [x] Parti listesi, HP etiketi, Mage baskın statı (ross, 2026-11-20, müdür devnotes 7-9): parti listesi yalnız en az 2 üye varken doluyor (tek başına liste yok); P kısayolu kaldırıldı (Invite/Command > Party akışı dokunulmadı). Karakter penceresinde HP etiketi (img_sta) artık baskın renge boyanmıyor, Stamina değeri boyanıyor. Mage baskın statları Intelligence + Magic Power (`baskinStat.ts`: int + cha; terfili mage sınıfları aynı mesleğe bağlı); oyun içi karakter penceresi aynı kaynağı kullanıyor (MP etiketi ve Magic değeri maviye döner, mage sınıfıyla doğrulandı).
- [x] Karakter seçim ekranı = Karus taht odası (ross, 2026-11-20, müdür/ces referans fotoğrafı): oyunun orijinal sahne dosyaları (ChrSelect/ka_cave + ka_chairs) `client/scripts/girisSahnesiCevir.ts` ile `donusturulmus/web/giris/{ka,el}.glb` yapılır (`node client/scripts/girisSahnesiCevir.ts`, depo kökünden; glb git'e girmez, yeni makinede yeniden çalıştırılmalı). `client/src/arayuz/girisSahnesi.ts` (Three.js: oda, loş ışık, tahtta oturan animasyonlu karakter, Start'ta kameraya yürüyüş) ve `secimEkrani.ts` (16:9 sahne, vinyet, sağ panel bilgi kutusu + Start/Create/Back/Exit, altta ◀ ▶, üstte "Tam ekran için tıkla" ve sağ üst simge: Fullscreen API) eklendi; girisEkrani.ts bağlandı (otomatik giriş, /swap, çift oturum, Enter/Start akışı korundu). Kamera/karakter yerleşimi `SAHNE_AYAR` ile ayarlanır (orijinal .n3camera dosyaları çözülmedi, göz kararı referansa yaklaştırıldı). **Eksik:** El Morad odası (el.glb çevrildi) kamera/yerleşimi ayarlanmadı, şimdilik tüm uluslar Karus odasını kullanır; karakter çıplak model (giyili eşyalar gösterilmiyor).
- [ ] Moradon merdivenleri (kullanıcı bildirdi, 2026-11-20): ross taradı (client/scripts/rossRampaTara.mjs): haritada 355 rampa ayağından yukarı yürüme denendi, 288'i çıkıldı. Çarpışma verisi (carpisma.bin, 18 Kasım) ve yürüme kodu son günlerde DEĞİŞMEMİŞ; kodda gerileme bulunamadı. Çıkılamayan 67 noktanın 13'ünde ayak seviyesinden başlayan duvar engelliyor (ör. 263,305; 307,280; 310,436; 80,244; 46,175; büyük olasılıkla bina girişi/çıkmaz). Asıl sorunlu merdivenin koordinatı (HUD sol üstteki x, z) bilinmiyor: öğrenilince o noktaya özel bakılacak.
- [ ] Hasar bilgisi mesajları yalnızca bilgi penceresinde; ganimet penceresi eski arayüzde.
- [x] Hedef çerçevesi orijinal `re_target_framebar` ile (isim, can çubuğu/yazısı, seviye farkı rengi). Kalan: `frame_N` hedef türüne göre çerçeve seçimi ve renk eşikleri orijinalden bilinmiyor (şimdi sade çerçeve + tahmin eşikleri).
- [ ] `animAdi` artık özgün animasyon adlarına bakıyor; 155 animasyonlu modellerde saldırı animasyonları `attack_sword0_A` gibi adlarla duruyor (`saldir0/1` olarak eşlenmedi).

**Orijinal arayüz — eksikler**
- [x] Ganimet penceresi orijinal `re_droppeditem` ile (12 yuva, ilk yuva Noah). Kalan: Noah simgesi (şimdi sarı kare), "hepsini al" kısayolu.
- [x] Otur (C) ve yürü/koş (T): tuşlar ve görev çubuğundaki düğmeler çalışıyor (ayrı bir düğme yapılmayacak).
- [ ] Görev çubuğunun çoğu düğmesi işlevsiz (Map, Control, Invite, Option, Exit); ortadaki 4 simge (`re_el_hotkey` hızlı çubuk) bağlı değil.
- [ ] Skill penceresi: yalnızca "Basic Skill" sekmesi ve El Morad Savaşçı temel skilleri listeleniyor; skill **kullanılamıyor** (MP harcama, hasar, etki yok). Sınıf sekmeleri ve skill puanı harcama yok; üstteki "P" (premium) düğmeleri gizlenemedi.
- [ ] Durum penceresi: Myko'nun "perk" paneli gizli; direnç ve silah savunma değerleri 0; ağırlık yalnızca yuva sayısı; Knight Cash / TL bakiyesi 0.
- [ ] Envanter: yalnızca silah (yuva 6) ve zırh (yuva 4) ekipman olarak çiziliyor; diğer 13 ekipman yuvası, çanta kilidi/kozmetik paneli, eşya yok etme çalışmıyor. Sürükle-bırak yok (tıkla-kuşan).
- [x] Pencere ölçeği: durum/skill/envanter pencereleri görev çubuğunun üstünde kalacak şekilde otomatik küçülür (en az 0,45; CSS `scale`), dar ekranda sohbet + skill çubuğu + bilgi penceresi birlikte küçülür, yeniden boyutlandırmada konumlar ekran içinde tutulur; ölçekli pencere sürüklenebilir. Kullanıcıdan ayarlanan ölçek seçeneği yok (otomatik).
- [ ] `.lilith` arayüz geri yazıcısı (pencere düzenleyip tekrar şifreleme).
- [ ] U / K / I kısayol tuşları istek üzerine verildi; oyunun kendi varsayılan kısayol tablosu (KnightOnline.exe) çözülmedi.

## 🔒 Erişemediğimiz istemci kodu (`KnightOnline.exe`, paketli, kaynağı yok)

Veri dosyaları açık; kapalı olan, veriyi **nasıl kullanacağını** söyleyen istemci kuralları. Elimizde: tam sunucu kaynağı, tablolar ve N3BASE'in yalnızca arayüz/doku/animasyon-anahtarı parçası (`N3Joint`, `N3Chr`, `N3AnimControl` yok). Yöntem sırası: **1)** veriden çıkarım, **2)** `.exe` içindeki düz metin/sabit arama, **3)** paketi açıp tersine mühendislik (ancak 1-2 yetmezse; önce kullanıcıya sorulur). İlke: oyunu uyarlıyoruz, kural icat etmiyoruz.

Bilinmeyenler (bulunca işaretle):
- [x] Varsayılan **kısayol tuşu tablosu** — OpenKO 1299 istemci kaynağından (`GameDef.h` eKeyMap, `GameProcMain.cpp`) alındı: 1-8 skill, F1-F8 sayfa, PageUp/PageDown sayfa ±1 (uçlarda durur), T koş/yürü, E otomatik ilerleme, R sürekli saldırı aç/kapa, C otur, I/K/U pencereler, M mini harita, H komut listesi, F10 yardım, Home/End kamera eğimi (45°/sn), Z en yakın düşman (ona döner). Sınama: `client/scripts/kisayolTesti.mjs`. Kalan: F9 bakış değiştirme (birinci şahıs kamerası yok), X en yakın partili (parti yok); Q/Tab hedef seçimi ve P/F/L/N pencere tuşları orijinalde yok, istek üzerine duruyor; ses aç/kapa artık Shift+M; A/D dönüş hızı bizde 2,4 rad/sn (orijinal 60°/sn) — kullanıcı kararı bekliyor.
- [ ] **Silah türüne göre** bekleme/saldırı/skill animasyon seçimi (`breath_sword0`, `attack_sword0_A`… hangi eşya türü hangisini kullanıyor)
- [ ] Animasyon **hız/geçiş/vuruş anı** kuralları, hareket ve koşma **hız sabitleri**, yürüme↔koşma geçişi
- [ ] **Kamera** kuralları (mesafe, açı sınırları, çarpışma)
- [~] **Skill efekti:** `.fxb` okuyucu (OpenKO kaynağından, %96) + oynatıcı yapıldı, skill kullanımına bağlı (Sprint, Defense, vuruş efekti çalışıyor). Kalan: 17 dosya, mesh parçaları, uçan efekt, ses — bkz. [formatlar/fxb.md](formatlar/fxb.md).
- [ ] Dokuların/ışığın **render ayarları** (zemin karışım kuralı, gökyüzü, su, sis değerleri)
- [ ] `.n3joint`, `.n3chr`, `.n3anim` okuyucu sınıflarının **gerçek kodu** (formatlar şimdilik hex incelemeyle çözüldü; bazı alanların anlamı belirsiz)
- [ ] Arayüz **olay mantığı** (hangi düğme ne yapar: Map, Control, Invite, Option, hızlı çubuk…)
- [ ] `modify_us.tbl` gibi okunamayan dosyaların istemcide nasıl çözüldüğü
- [ ] Ağ paketi **istemci tarafı** düzeni (sunucu kaynağından çıkarılacak; istemci doğrulaması için `.exe`)

İlerleme:
- [ ] **Yöntem 1** (veriden çıkarım) — sürekli uygulanır
- [x] **Yöntem 2** (`.exe` düz metin taraması) yapıldı: bulgular [istemci-kodu.md](istemci-kodu.md). Çıkan en önemli sonuç: istemcinin okuduğu 45 tablo, kuralların çoğunu veri olarak taşıyor.
- [x] **Oyuncu kuralları orijinale çevrildi:** deneyim eğrisi (sunucu `LEVEL_UP`), başlangıç statüleri/puanı (`NewChrValue.tbl`), can/mana formülü ve seviye atlama (sunucu kaynağı). Ayrıntı: [istemci-kodu.md](istemci-kodu.md).
- [x] **Savaş formülleri sunucudan:** normal vuruş, canavar vuruşu, isabet tablosu, silah gecikmesi, canavar değerleri (`K_MONSTER`), deneyim ödülü — [istemci-kodu.md](istemci-kodu.md). Kritik vuruş ve eski uydurma formüller kaldırıldı.
- [ ] **Hâlâ tahmin olanlar:** canavar yerleşimi (`K_NPCPOS1098` konumları; şimdi başlangıç çevresine halka), altın/eşya düşme kuralları (`K_MONSTER_ITEM`, `iMoney`), oturunca yenilenme oranı, normal HP/MP yenilenmesi (sunucu), saldırı menzili.
- [x] **Başlangıç eşyaları** (`NewChrValue.tbl`): Hepa's Exceptional Raptor + 5 parça Chitin Shell zırhı artık ekipmanda; tam ekipman yuvaları (15) ve çıkarma (yuvaya tıkla). Kalan: eşyaların karakter modelinde görünmesi; eşya eklenti kodları (numaranın son 3 hanesi: 048); sol el/yüzük/küpe gibi yuvalar için eşya yok.
- [x] **Skill çubuğu ve skill kullanımı:** `re_el_hotkey` penceresi (1-8 tuşları, skill penceresinden sürükle-bırak, sağ tık siler, çift tıkla skill kullan, bekleme sayacı); sunucu kuralları: MP harcama, tekrar kullanım (ReCastTime×90 ms), Type1 hasar (ıskalamaz), Type4 buff (Sprint hızı, Defense savunması, süre).
- [ ] **Skill eksikleri:** skill efektleri (`fx.tbl`, `.fxb`) ve sesleri yok; skill animasyonları gerçeği bilinmiyor (şimdi saldırı/`magic_heal` kullanılıyor, `MAGIC.t_1` alanı anlamı); aktif buff simgesi yok (yalnızca sohbet mesajı); silah min/maks hasarının skill'e eklenmesi; diğer sınıfların skill sayfaları ve skill puanı harcama; menzil kontrolü sunucuda kapalı (biz yakın dövüş menzili kullanıyoruz).
- [x] Statü sıfırlama (`btn_reset_stat`): harcanan puanları geri verir (ücretsiz). Sunucuda eşya/altın gerekebilir, bakılacak.
- [x] Karar: yeni karakter **0 serbest statü puanıyla** başlar (sunucu NewChrValue 10 puan verir; kullanıcı kararıyla kaldırıldı). Seviye atlayınca 3 puan (60'tan sonra 5).
- [x] W+A / W+D basılıyken 360° sürekli dönüş (direksiyon); tuş bırakılınca yön korunur.
- [x] Envanterde karakter alanında animasyonlu oyuncu önizlemesi (sürükleyerek döner). Kalan: giyilen eşyaların önizlemede görünmesi.
- [x] `Data/DefaultCamera.N3Camera` okundu (`npm run kamera`, testli): göz (15,5,−15), bakış (0,0,0), görüş açısı tam 55°, yakın 0,7, uzak 512. İstemci görüş açısı/yakın/uzak düzlemi ve sis bitişini bundan alır. `Zones/Camera/*.n3camera` dosyalarının kullanımı (bölgeye özel kamera) bilinmiyor.
- [ ] **Yöntem 3** (paket açma + tersine mühendislik) — yalnızca gerekirse, kullanıcıya sorarak

---

## 🎮 Tek oyunculu mod (tarayıcı oyunu)

- [x] Harita: arazi + karo dokuları + binalar/ağaçlar
- [x] Kamera: takip, döndürme, yakınlaştırma
- [x] Oyuncu karakteri (El Morad şövalyesi modeli, animasyonlu), WASD ve tıklayarak yürüme
- [x] Canavarlar: Worm, Bandicoot, Kecoon, Bulcan, Gavolt, Werewolf — gezinme, kovalama, saldırı, ölüm, yeniden doğma
- [x] Savaş, deneyim, seviye atlama, ölüm ve yeniden doğma
- [x] Ganimet sandıkları, Noah (altın), eşyalar (oyunun İngilizce adları ve simgeleri), envanter, silah/zırh kuşanma
- [ ] Canavar değerleri (can, hasar, seviye) şu an elle verildi → sunucu veritabanındaki gerçek değerler kullanılacak
- [x] Canavarların gerçek yerleşimi (Moradon): bkz. yukarıda. Diğer haritalar için `canavar-disa-aktar.ps1 -Bolge N -Harita ad` çalıştırılır.
- [~] Kuşanılan eşyanın karakter üzerinde görünmesi: oyuncu artık başlangıç eşyalarının görünümüyle (savaşçı Chitin Shell seti = `Chr/upc_el_rm_chitin_w.n3chr`, model 931137) çiziliyor (`npm run karakter -- 931137=31137:Chr/upc_el_rm_chitin_w.n3chr`). Eşya değişince görünümün değişmesi yapılmadı. Bulgu: klasik zırh eşyalarında parça adı eşya tablosu sütun 7'den (`20010121` → `item/2_0010_12_1.n3cpart`) türüyor görünüyor; Myko'nun özel setlerinde (Chitin) tek tek parça dosyası yok, komple `.n3chr` var. Silah: eşya tablosu sütun 7 → `item/A_BBBB_CC_D.n3cplug`; `.n3cplug` biçimi çözüldü (ad, tür, eklem no, konum, 4×4 yönelim, ağ ve doku yolu) ve 121 silah elde görünüyor: sağ el = eklem 12, sol el/kalkan = eklem 7 (`npm run silahlar`, `client/src/dunya/karakter.ts` plugTak); envanter önizlemesinde de görünür. Kalan: elde duruş animasyonları silah türüne göre (`breath_sword0`…), kalkanlar/çift silah denenmedi, yönelim bazı silahlarda yanlış olabilir.
- [ ] Skill'ler, iksirler, NPC'ler, mağaza
- [x] Sesler: karakter/canavar saldırı-darbe-ölüm sesleri (NPC_Looks sütun 23-27 → sound.tbl), oyuncu adım sesleri (Move_Sound), bölge müziği (`Snd/21_moradon.ogg`), M tuşu ile kapat/aç — `araclar/oyun/ses.ts` (`npm run ses`), `client/src/oyun/ses.ts`. Kalan: yürüme sesi canavar/NPC için, zemin türüne göre adım, skill/eşya/arayüz sesleri, NPC sesleri, adım aralığı (orijinal değer bilinmiyor).
- [~] Gökyüzü: `.n3sky` biçimi çözüldü (10 doku yolu + 43 anahtarlı gün döngüsü: şafak/öğle/gün batımı/gece × gökyüzü, sis, güneş, parıltı, bulut, ışık renkleri; testli, `npm run gokyuzu`). Oyunda gökyüzü kubbesi, sis, ışıklar ve güneş yönü gün saatine göre değişir; oyun saati = gerçek yerel saat (sunucu `m_sHour` gibi), `?saat=12` ile zorlanır. Kalan: güneş/ay diski, parıltı, bulut katmanları ve yıldız dokuları (`misc/sky/*.bmp/tga`), anahtar zamanlarının (öğle=06:00?) yorumu doğrulanmadı, hava hep açık.
- [~] Efektler ve su: **su yapıldı** (nehir, kanal, deniz; `.gtd` kuyruğu, kostik animasyonu — bkz. formatlar/model.md). **Animasyonlu dokular** (ateş, duman, işaret) çalışıyor. Beceri efektleri (`.fxb`, 1219 dosya) çözülmedi: bulgular [formatlar/fxb.md](formatlar/fxb.md).
- [x] Ufukta uzun yeşil şeritler: incelendi, hata değil görünüyor — kaynak `obj_el_treea` ağaç modeli (52 örnek, ölçekler normal 0,4–1,2; ağ kenarları ≤17 m); kameraya yakın büyük bir ağacın yaprak kartları kenardan görününce ince şerit gibi duruyor. Düzeltme gerekmez.
- [x] Oyunun orijinal arayüzü: HP çubuğu, görev çubuğu, durum (U), skill (K), envanter (I) pencereleri oyunun kendi UIF/doku dosyalarından ([formatlar/uif.md](formatlar/uif.md)). Kalanlar: "Eksikler ve sonraki işler".
- [ ] Performans: dokuların sıkıştırılması (KTX2), uzak nesnelerin sadeleştirilmesi, büyük haritaların parça parça yüklenmesi

## 📦 Dosya formatlarını çözme (tam kontrol hedefi)

Ayrıntılı durum: [formatlar/README.md](formatlar/README.md)

- [x] `.tbl` oyun tabloları → CSV/JSON ve geri (244/246, bayt bayt kayıpsız)
- [x] `.hdr` + `.src` paket arşivleri (okuma + yeniden paketleme)
- [x] `.dxt` / `.gtt` / `.tct` dokular → PNG (sürüm 7 şifreli olanlar dahil; 39 `.dxt` dosyasında "NTF" imzası yok, doku değil)
- [ ] `.dxt` geri yazıcı (PNG → .dxt)
- [x] `.n3pmesh`, `.n3shape` statik modeller → glTF
- [x] `.n3joint`, `.n3cskins`, `.n3cpart`, `.n3anim` karakterler ve animasyonlar → glTF
- [ ] `.n3chr`, `.n3cplug`, `.n3chrplug`, `.n3vmesh`, `.n3mesh`
- [x] `.gtd` arazi (58 `.gtd`'nin hepsi okunuyor; 2026-11-19'da ikinci başlık biçimi eklendi; yalnız `.lilith` şifreli client haritaları okunmuyor)
- [x] `.opd` harita nesneleri (kayıtlar arasındaki bilinmeyen ek alan atlanıyor)
- [ ] `.tct` (renk haritası, şifreli), `.tlt` (ışık haritası), `.glo`, `.gmd`, `.gev`, `.gfo`, `.ens`, `.flag`, `.brd`
- [ ] `.opdext`, `.opdsub`, `.evt`, `.evtsub` harita nesne ekleri ve olayları
- [x] `.uif` / `.lilith` arayüz dosyaları — okunuyor (185/187). Geri yazıcı (düzenleyip tekrar şifreleme) henüz yok.
- [ ] `.n3scene`, `.n3camera`, `.n3light`, `.n3sky`, `.n3fxplug`, `.fxb` sahne, ışık, gökyüzü, efektler
- [ ] `.mob` yaratık yerleşimleri
- [ ] Diğer küçük harita dosyaları (`.navimesh`, `.rvr`, `.wap`, `.wal`, `.tsd`, `.trn`, `.tld`, `.tcm`, `.sdt`, `.pvr`, `.grs`, `.tgx`, `.swal`, `.dtx`, `.mcn`, `.gea`, `.n3m`, `.n3pp`, `.n3me_lightmap`)
- [ ] Server tarafı formatlar: `.smd` ✅ okunuyor ([formatlar/smd.md](formatlar/smd.md)); Lua script'leri ⬜

## 🔍 Sonra dönüp bakılacaklar (açık sorular)

**Tablolar**
- [ ] `Data/modify_us.tbl` hiçbir bilinen yöntemle açılmıyor — sunucuya özel şifre olabilir. Oyunun bu dosyayı kullanıp kullanmadığı da kontrol edilecek.
- [ ] Çift şifreli tabloların başındaki **5 baytlık önekin** anlamı bilinmiyor (şimdilik aynen korunuyor).
- [ ] CSV başlıklarında sadece sütun türü var (`1:DWORD`…). **Gerçek sütun adları** kaynak koddaki yapılardan (`GameDef.h` → `TABLE_ITEM_BASIC` vb.) çıkarılıp eklenecek.
- [ ] `Item_Org_us.tbl` içinde **tekrar eden ID'ler** var (261001000, 261002000… — oyun sadece ilkini kullanıyor). İncelenecek.
- [ ] Tablolardaki **Korece iç adlar** anlamsız karakterler olarak görünüyor. Zararsız (baytlar korunuyor).
- [ ] Oyunun hangi tabloyu okuduğu netleştirilecek: `_us` olmayan 82 tablonun hangileri doğrudan kullanılıyor.
- [ ] `Slander_us.tbl` boş (0 bayt) — oyunun buna ihtiyacı var mı?
- [ ] Edit CSV eklentisi çok büyük tablolarda yavaşlarsa alternatif düzenleyici düşünülecek.

**Modeller ve haritalar**
- [ ] `.n3anim` kayıtlarının başındaki 2 bayt ve bazı float alanların anlamı (şimdilik başlangıç/bitiş/hız/vuruş kullanılıyor).
- [ ] `.opd` nesne listesinde kayıt işareti (1051 / 5147) ve nadir ek alanın anlamı.
- [x] Bazı `.gtd` dosyaları farklı başlıkta (`clanfight`, `clanfight_c`, `elmorad_start`, `karus_start`, `freezone`, `freezone_new`): çözüldü (2026-11-19, `arazi.ts` + `arazi.test.ts`; biçim `formatlar/model.md`). `moradon_xmas` ayrı sorundu, o da çözüldü.
- [ ] 30 deri ve 11 iskelet dosyası özel durumlar nedeniyle okunamıyor (çok kemikli / çok çocuklu).
- [ ] `misc\river\caust36_*.dxt` (39 dosya) anti-cheat'in oyun çalışırken bıraktığı geçici dosyalar; silinebilir.

**Server ve veritabanı**
- [x] **SQL Server 2022** — bilgisayarda zaten kuruluydu (Express, örnek `.\SQLEXPRESS`, Windows girişi). `LILITH_MYKO.bak` **2026-11-14'te `LILITH_MYKO` adıyla geri yüklendi** (229 tablo; dosyalar `C:\Program Files\Microsoft SQL Server\MSSQL16.SQLEXPRESS\MSSQL\DATA\`). `LILITH_LOG.bak` henüz geri yüklenmedi (4,5 GB veri; oyun için gerekmiyor).
- [x] **Moradon haritası kararı:** sunucu NPC dizilimi (K_NPCPOS1098 bölge 21), başlangıç noktası (264, 302) ve kapılar **eski Moradon**a (`14th_oldmoradon.gtd`, 512 m) uyuyor; Sanctuary kristali tam NPC bölgesinde çıktı. Oyunda Moradon = `?harita=14th_oldmoradon`, sunucu eşi `old_moradon.smd` (1098moradon_0826.smd 1024 m'lik başka bir haritadır, NPC'ler ona uymuyor). `moradon_xmas` aynı yeni Moradon'un kış sürümü.
- [x] **Eski Moradon'da NPC'leri göstermek** — veritabanındaki 26 dost NPC (esnaf, rahip, Sanctuary, Clan Bank, Iron Scarecrow…) modelleriyle yerlerinde. Dışa aktarma: `araclar/sunucu/npc-disa-aktar.ps1` (SQL Server'dan `npc.json`). Tıklayınca yürür ve adını yazar.
- [ ] **NPC konuşmaları ve işlevleri:** `.lua` görev/konuşma dosyaları (`Depo/Quests`), mağaza (K_NPC `iSellingGroup` → ITEM_SELLTABLE), banka, Sanctuary. NPC'lerin bakış yönü (`byDirection`) kabaca ayarlandı; doğrulanacak.
- [ ] `LILITH_MYKO.bak` geri yüklenince `VERSION` tablosundaki **2401 / 2450** kayıtlarının gerçek olup olmadığı kontrol edilecek.
- [ ] `LILITH_LOG.bak` içeriği incelenecek.
- [ ] Veritabanındaki eşya / NPC / görev adlarının dili kontrol edilecek — **oyun İngilizce** olacak.
- [ ] Server'daki görünen adlar (**MykoNetwork → KnightEmpire**) server kurulurken güncellenecek (kullanıcıya sorularak).
- [ ] `LogInServer.ini` içindeki eski yama adresi ve client `Server.ini` içindeki eski sunucu adresi (`lilith-acs.diabloko.com`) değiştirilecek.
- [ ] Server'ın **anti-cheat** (LilithACS / Pearl Guard) bekleyip beklemediği kontrol edilecek. Tarayıcıda bu program olmayacak.

**Araçlar ve depo**
- [x] `araclar/` için TypeScript tür denetimi: `npm run kontrol` (araclar klasöründe), 37 dosya hatasız.
- [x] `.gitattributes` eklendi (LF); satır sonu uyarıları kalktı.
- [ ] `KnightOnline.exe` bir koruma yazılımıyla paketlenmiş; ancak sürüm 7 doku parolası paketli dosyada düz metin olarak bulundu (çalıştırmaya gerek kalmadı). Başka bilgiler için gerekirse yine önce düz metin aranmalı.
- [ ] Çözülmüş/dönüştürülmüş veriler (`donusturulmus/`) sadece bu bilgisayarda; bulut oturumu bunlara erişemez.

**Hukuki**
- [ ] Knight Online'ın hak sahibi Mgame, 10 Kasım 2026'da GitHub'daki açık kaynak KO projesini (OpenKO) telif şikâyetiyle kaldırttı. Oyunu herkese açmadan önce telif durumu değerlendirilmeli. Depo şu an orijinal oyun dosyası içermiyor; sadece kendi kodumuz ve belgeler var.

## 🙋 Kararı sizde olanlar

- [ ] `knight online ham proje.rar` (8,3 GB) silinsin mi? İçinde her şeyin (Homeko dahil) yedeği var. Şimdilik **tutuluyor**.
- [ ] Server sahibinin değiştirdiği oyun içi adlar (MykoNetwork vb.) yerine ne yazılacak?

## 🗺️ Yol haritası (CLAUDE.md)

- [x] Aşama 0 — Keşif
- [x] Aşama 1 — Tablolar
- [x] Aşama 2 — Harita ve model okuyucuları, glTF çıktısı (sürüm 7 şifreli dokular sonradan çözüldü)
- [x] Aşama 3 — İlk görüntü: tarayıcıda harita + yürüyen karakter + kamera (+ tek oyunculu av modu)
- [ ] Aşama 4 — Sunucu bağlantısı: WebSocket köprüsü, şifreleme, login, karakter seçimi
  - [x] Protokol incelemesi (kaynaktan): `docs/protokol.md` (çerçeve, JvCryption, login ve oyun sunucusu akışı, XSafe notu)
  - [x] Karar: önce hazır `.exe` sunucuyla (Knight All in one + JPKO yedeği) denenecek, sonra Myko'ya geçilecek
  - [x] Köprü (`kopru/`): çerçeve + JvCryption + WebSocket↔TCP köprüsü, 16 test (sahte login server ile uçtan uca)
  - [x] Gerçek sunucu denemesi (resmî 1298 `.exe`'ler): login + oyun sunucusu giriş akışı çalıştı (`docs/protokol.md` §11). SQL'de `KN_online` veritabanı ve kullanıcıya özel ODBC kaydı `KN_online` duruyor (silmek istenirse: `DROP DATABASE KN_online`, `HKCU:\Software\ODBC\ODBC.INI\KN_online`)
  - [x] **Myko sunucusu kaynaktan derlendi ve çalıştırıldı** (VS 2022 Build Tools; `docs/sunucu-derleme.md`, `kopru/myko-baslat.ps1`). Defender derlenen dosyalarda bir şey bulmadı, istisna eklenmedi
  - [x] Myko'ya karşı tam akış doğrulandı: giriş (şifreli) → sunucu listesi → oyun sunucusu giriş → karakter listesi → karakter seç → oyun başlat (`docs/protokol.md` §12, `kopru/src/deneme-myko.ts`)
  - [x] `WIZ_MYINFO` (0x0E) tam çözüldü (1596 bayt, envanter dahil, veritabanıyla birebir doğrulandı), karakter listesi/seçimi, saat, hava (`kopru/protokol/paketler.ts`, gerçek yakalamalı testler)
  - [x] Tarayıcı client'ı sunucuya bağlandı (`client/src/ag/sunucu.ts`): konsoldan `await ke.sunucuyaBaglan(hesap, sifre)` → giriş → karakter → oyuna giriş; seviye/stat/can/mana/altın/eşya/konum/ad oyuncuya uygulanır (`client/scripts/sunucuTesti.mjs`)
  - [x] **Giriş ve karakter seçim ekranı:** oyunun kendi `re_login_intro` (ID/Password, Remember Me, hata iletileri) ve `re_characterselect` (karakter adı/seviye/sınıf, ok düğmeleri, Start Game, Back) pencereleriyle tam ekran (`client/src/arayuz/girisEkrani.ts`). Sayfa açılınca varsayılan olarak gelir; `?giris=0` kapatır, otomatik tarayıcılarda (testler) kapalıdır. Giriş ekranındaki "Play offline (single player)" bağlantısı tek oyunculu moda geçirir. Sınama: `client/scripts/girisAkisTesti.mjs` (gerçek sunucuyla giriş → Back → yeniden giriş → Start Game). Kalan: **karakter oluşturma** (`re_charactercreate` + sunucu paketi) ve 3B karakter sahnesi yok; sunucu listesi penceresi gizli (sunucu tek, adı girişten sonra gelir); Option düğmesi boş; hesap ve şifre uzunluk sınırı orijinalden bilinmiyor (30).
  - [ ] İstemci eşya listesi sunucudaki tüm eşyaları kapsamıyor (6 eşyadan 1'i eşleşmedi): `Item_Org_us.tbl` tamamından üret
  - [x] **Karakter modeli ırka göre** (kendimiz ve diğer oyuncular): 1-4 Karus ırkları, 11 Barbar, 12 Erkek, 13 Kadın → `client/src/oyun/veri.ts` `IRK_MODELLERI` (zırhlı hazır görünümler; Lilith artık kadın El Morad). Kalan: sınıfa/eşyaya göre giydirme (diğer oyuncuların `WIZ_USER_INOUT` eşya listesi hazır, çizilmiyor), yüz/saç; klan üyesi karakterlerin `WIZ_MYINFO` klan bloğu
  - [x] **Aşama 5 başlangıcı:** canlı dünya — sunucudan canavarlar (giriş/çıkış/hareket), diğer oyuncular (liste/giriş/çıkış/hareket) görünür ve yürür; kendi hareketimiz sunucuya bildirilir (kurallara uygun, testli) — gerçek sunucuda ve tarayıcıda doğrulandı (docs/protokol.md §14)
  - [x] **Savaş sunucuya bağlandı:** saldırı isteği, isabet/ıska, hasar, canavar canı, canavarın karşı vuruşu, ölüm, deneyim, seviye atlama, yeniden doğma (docs/protokol.md §15; tarayıcıda doğrulandı)
  - [x] Envanter: sağ tık ile giy/çıkar, sol tuşla sürükle-bırak (çanta ↔ çanta ↔ ekipman); sol+sağ tuşla dönüşte karakter kamerayla birlikte döner (kullanıcı isteği, 2026-11-17)
  - [ ] Sunucu modunda eşya taşıma/giyme sunucuya bildirilsin (WIZ_ITEM_MOVE 0x1F); şimdilik yalnızca istemcide (sunucuya yansımaz)
  - [ ] Ganimet: ölen canavarın torbasını aç/al (0x23, 0x24, 0x26), altın (0x4a); sunucu skill'leri (0x31 WIZ_MAGIC_PROCESS); oyuncu-oyuncu savaşı
  - [x] Sohbet (0x10 gönder/al), NPC etkileşimi (0x20, diyalog 0x55 + görev 0x64), envanter/eşya (0x1F, 0x21, 0x32…), skill (0x31) paketleri — hepsi gerçek sunucuyla çalışıyor (`kopru/protokol/`, `docs/protokol.md`).
  - [ ] Diğer oyuncuların eşyaları/modeli görünsün (şimdi hepsi aynı model); ırk/sınıfa göre model
  - [ ] Dost NPC'ler (tür 2) sunucudan gelsin (şimdi yerel npc.json); bölge/harita değişimi (WIZ_ZONE_CHANGE)
  - [ ] Test için ikinci hesap/karakter (kotest1/KoTest) yerel veritabanında; GitHub'a girmeyen yerel veri
  - [ ] Eski 1298 `.exe` sunucuları (Defender: Trojan) çalıştırılmayacak; `kopru/sunucu-baslat.ps1` varsayılan olarak reddeder
  - [ ] Client'ın (KnightOnLine.exe) gerçek paket sırasını bir bağlantı kaydıyla doğrula (şimdiye kadar yalnızca sunucu tarafı doğrulandı)
- [ ] Aşama 5 — Oyun sistemleri (çok oyunculu): oyuncular, mob'lar, chat, envanter, savaş, skill'ler

---

## ✅ Tamamlananlar

- [x] Keşif raporu ([KESIF.md](KESIF.md))
- [x] Myko seçildi, Homeko dosyaları silindi
- [x] Client klasörü `KnightEmpire` olarak adlandırıldı
- [x] Node.js kuruldu
- [x] `.tbl` şifresi çözüldü (USKO çift şifre + iki XOR çeşidi) — [formatlar/tbl.md](formatlar/tbl.md)
- [x] Tablolar CSV olarak VS Code'da düzenlenebilir (Edit CSV eklentisi kuruldu)
- [x] Oyun dili İngilizce kararı: `_us` tabloları kullanılıyor
- [x] Paket arşivleri, dokular, arazi, nesneler, karakterler ve animasyonlar çözüldü — [formatlar/model.md](formatlar/model.md)
- [x] Tarayıcıda tek oyunculu av modu (harita, karakter, canavar, savaş, ganimet, envanter) — nasıl açılacağı [README](../README.md)'de


**Arayüz — tüm pencereler (2026-11-15)**
- [x] Oyundaki bütün arayüz pencereleri dışa aktarıldı (`npm run arayuz -- hepsi`: 980 dosya; 25'i eski sürüm biçiminde olduğu için okunamadı: `ka_*` ırk-eski seti, `co_login`, `re_auction_register`, `re_powerup_store`). Oyun `re_*`/`re_el_*` pencerelerini kullanıyor; 289'unun hepsi hatasız açılıyor (`client/scripts/pencereTesti.mjs`).
- [x] Genel pencere yöneticisi (`client/src/arayuz/genelPencereler.ts`): sürükleme, öne gelme, kapatma düğmesi, sekme düğmeleri, Esc. Görev çubuğu düğmeleri ve kısayollar (P parti, F dost, Q görev, L klan, N duyuru, O çerçeve, Esc çıkış menüsü) bağlandı. Eşleşmeler pencere metinlerinden tahmin edildi.
- [~] Pencere içerikleri (2026-11-17): mini harita (gerçek harita + oyuncu noktası), skill/envanter/karakter/mağaza/banka/diyalog dolu; **görev sayfası** artık sunucudaki görev durumlarını ve oyunun görev adlarını gösterir (sürüyor önce, tamamlananlar sonda; tekerlekle sayfa). Kalan kabuklar: görev ayrıntıları (av hedefi/ödüller), parti üye listesi, dost listesi, klan, mektup, komut listesi içeriği, çıkış menüsü "Run option after exiting".
- [ ] `ka_*` ve `co_login` için eski UIF sürümü okuyucusu (şimdilik gerekmiyor).

**İstemci düzenlemeleri (2026-11-15, 2. tur)**
- [x] Skill çubuğu: üstteki topla sürüklenip taşınıyor (konum kaydediliyor), çift tıklama dikey/yatay değiştiriyor; 8 sayfa × 8 yuva (sunucu en çok 64 kısayol), sayfa okları işlevli; altındaki kilit düğmesi çubuğun taşınmasını kilitliyor (sayfa değişimi serbest).
- [x] Klavye: A/D karakteri döndürür (kamera birlikte döner), W karakterin baktığı yöne gider, S geri gider; ilerlerken kamera yavaşça arkaya geçer.
- [x] Ganimet kutusu 4 kareli; yürümeye başlayınca / hedef değişince kapanır.
- [x] Sohbet ve bilgi pencereleri: köşelerden büyütülür, üst kenardan taşınır, sağ alttaki top kilitler (\`serbestPencere.ts\`).
- [x] Durum penceresi üstünde Character / Clan / Friends sekmeleri; dost listesi yerel (kırmızı partide, yeşil çevrimiçi, gri çevrimdışı). Sunucu olmadığı için eklenen dostlar çevrimdışı (gri) görünür; durum sunucudan gelecek. Klan sekmesi şimdilik boş ("No Clan").
- [x] Canavar/NPC adları oyunun kendi yazı tipiyle (\`fonts/mg basic.ttf\`, \`npm run yazitipi\`), can çubukları kaldırıldı.
- [ ] Dost listesindeki renk açıklamasının yanındaki küçük nokta simgeleri hâlâ orijinal renkte (mavi/yeşil/gri); yazı renkleri düzeltildi.

**İstemci düzenlemeleri (2026-11-15, 3. tur)**
- [x] Skill çubuğu: top yalnızca sürükleme; yön düğmesi (►►►) ve kilit düğmesi oyunun \`knight1.dxt\` simgelerinden, iki yönde de görünür; F1–F8 sayfa tuşları, sayfa numarası gizli.
- [x] Sohbet penceresi oyunun \`el_chat_us\` düzeniyle (Chat/Normal/Private/Shout/Party/Clan/Ally), iletiler 14 px, sistem iletileri sarı. Bilgi penceresi arka planı sohbetle aynı saydamlıkta (0,55 elle ayarlandı, orijinal değer ölçülmedi), köşe tutamağı görünür, kilit topu sol altta.
- [x] Z (en yakın) / Q / Tab hedef seçer, R temel saldırıyı başlatır (fareyle tıklama eskisi gibi saldırtır). Q artık görev penceresi kısayolu değil. A/D kamerayı döndürmez.
- [x] Canavar adları 16 px aşağıda, hepsi seçili-renk (#ff8a7a). Orijinal client kaynağı olmadığından orijinal ad rengi/konumu doğrulanamadı.
- [x] Düşen kutu oyunun \`Misc/itembox.n3shape\` modeli, Noah simgesi eşya tablosundaki "Coin" (90001000) (\`npm run itembox\`). Düşen paranın ayrı bir yer modeli bulunamadı; tek kutu kullanılıyor.

**İstemci düzenlemeleri (2026-11-15, 4. tur)**
- [x] Hedef halkası: oyunun \`Misc/target_symbol_plane.dxt\` (yeşil halka) resmi, seçili canavarın ayağında (toplamalı karışım); \`npm run itembox\` resimleri üretir. Baş üstü işareti (\`target_symbol.dxt\`) henüz çizilmiyor.
- [x] Kamera uzaklığı 3 m ile varsayılan kamera mesafesi arasında (≈21,8 m, \`DefaultCamera.N3Camera\`). Orijinalin gerçek yakınlaştırma sınırları okunabilir veride bulunamadı; bu değer türetilmiştir.
- [x] Düşen kutu yerde sabit (zıplama/dönme kaldırıldı), orijinal boyutta.
- [x] Karakter adı başın üstünde (partideyse sarı, değilse beyaz: \`re_el_hpbar\` ad rengi). O tuşu oyuncu adlarını açıp kapatır (O artık çerçeve penceresi kısayolu değil). Parti sistemi henüz yok (\`oyuncu.partide\`).
- [x] Canavar adı seçim kutusunun hemen üstünde (kutu üstü + 4 px).
- [x] Sohbet/bilgi pencereleri sekme yazısından (Chat / Information) tutulup taşınır; kilit topu sohbette solda, bilgide sağda. Durum penceresi sekmeleri 4 eşit parçalı (Character/Clan/Friends/Title) ve pencere genişliğine oturuyor.

**Orijinal savaş kuralları (2026-11-15)**
- [x] Ölüm: bölgede ExpLost varsa ve seviye ≥ 6 ise seviyenin en çok deneyiminin 1/20'si kaybolur; deneyim sıfırın altına inerse seviye düşer (sunucudaki hesapla). Yeniden doğma: START_POSITION (264..267, 302..305), can tam dolar (mana değişmez), 10 sn göz kırpma (canavarlar fark etmez, skill kullanılamaz, saldırınca biter). Kaynak: `Npc.cpp`, `UserHealtMagicSpSystem.cpp`, `AttackHandler.cpp` (Regene), `User.cpp` (BlinkStart).
- [x] Ganimet: canavar başına sunucu tablosu (K_MONSTER_ITEM + MAKE_ITEM_GROUP) ve para (iMoney × %70–100, en çok 32000); `npm run ganimet`. Ölçümle doğrulandı (Worm: para 15–22, eşya oranları tablodaki yüzdelere uygun).
- [ ] Ganimette yığın adedi (ok 20 adet, iksir) yok; her eşya bir yuva. Ganimet yalnızca son vuran/en çok hasar veren içindir (tek oyuncuda fark yok).
- [ ] Sıradaki: skill türleri (MAGIC_TYPE 2-9), buff/direnç, canavar yapay zekâsı.

**Animasyon, kamera, pencere (2026-11-15, 5. tur)**
- [x] Oyuncu animasyonları silah türüne göre (bekleme, saldırı A/B, skill A/B; silahsızken yumruk); S = geri yürüme (`geri`); canavar/oyuncu darbe ve ölüm animasyon çeşitleri rastgele. Silah türü → animasyon eşleşmesi adlardan çıkarıldı (varsayım): `client/src/dunya/karakter.ts SILAH_AILESI`. İki silahlı (dual) ve oyuncu skill'lerinde silah dışı hareketler (selamlama, savaş çığlığı, balık tutma, kanat…) henüz tetiklenmiyor.
- [x] Kamera: varsayılan açı ve mesafe `DefaultCamera.N3Camera` dosyasından (eğim ≈ 13°, mesafe ≈ 21,8 m). Bu dosyanın oyun içi takip kamerası olduğu doğrulanamadı.
- [x] Sohbet/bilgi pencereleri: alt sekme şeridi esnemez; yalnızca yazı alanı büyür (`serbestPencere.ts` seritY).

**Skill çubuğu, imleç, skill animasyonu (2026-11-15, 6. tur)**
- [x] Skill animasyonu skill tablosundaki iSelfAnimID1 numarasından (oyuncu iskeletinde doğrudan animasyon numarası: 153 dribble, 154 shoot, 24 magic4…). 26 (yakın dövüş skill'lerinde yazılı, adı Shoot_Arrow_A) yay animasyonu olduğundan silahın saldırı animasyonu kullanılıyor (varsayım). Skill efektleri (`fx.tbl`/.fxb) hâlâ yok.
- [x] Oyunun fare imleci (cursorel01/02 normal/tıklanmış, cursorattack canavar üstünde). Karus imleçleri ve tamir imleci kullanılmıyor.
- [x] Çubuk: seviyesi yetmeyen skill konamaz; skill penceresinde sağ tık = ilk boş yuvaya koy; çubukta sol tuşla sürükleyip bırakmak yuvaları değiştirir; çubukta sağ tık skill'i kaldırır.

**Savaş/arayüz iyileştirmeleri (2026-11-15, 7. tur)**
- [x] Sol+sağ tuş birlikte: karakter baktığı yönde düz ilerler (A/D ile çevrilir); çubuktan dışarı sürüklenen skill atılır.
- [x] Skill penceresindeki P kutuları kaldırıldı. Canavar: doğduğu yere dönüş ve 200 m sınırı. Yığınlanan eşyalar (adet, ok 20, satış). Kamera açısı PageUp/PageDown. Mini harita (oyunun kendi resmi, oyuncu noktası, yakınlaştırma).
- [ ] Skill efektleri (.fxb): çözülemedi, bulgular `formatlar/fxb.md`. Mini harita: NPC listesi/ışınlanma işaretleri yok. Boş kalan pencereler (parti, dost listesi sunucusu, klan, görev…) sunucu ile gelecek.

- [ ] **Parti sistemi (devam):** Party düğmesi ve davet gönderme/alma yapıldı (`kopru/protokol/parti.ts`), ama canlı sunucuda iki oyuncuyla denenmedi. Eksikler: parti üye listesi/can çubukları (PARTY_INSERT üye paketi), partiden çıkma/dağıtma, lider devri; gelen davet şimdilik tarayıcı onay kutusuyla soruluyor (özel pencere yapılabilir). Alış-veriş (Trade) düğmesi Party'ye dönüştüğü için yok.
- [ ] **Bilgi penceresi taşması:** Kullanıcı yazıların taştığını bildirdi; geliştirme ortamında yeniden üretilemedi (1280×800 ve 1920×1080'de yazı pencerede kırpılıyor, köşeden büyütünce açılıyor). Uzun sözcükler artık satır kırıyor. Sürerse kullanıcıdan ekran görüntüsü iste.

- [ ] **Skill combo (orijinal):** `MagicSkillMng.cpp` — yakın dövüş skill'i (`CastTime == 0`) tablodaki `iNumCombo` kadar animasyon adımı (`iAct[0..2]`) oynatır; her adım `saldırıHızı × 1,2 sn`; adımlar sürerken (`m_iSkillStep > 0`) sürekli saldırı (R) bekler, bitince kendiliğinden devam eder; son adımdan sonra `iReCastTime / 10` sn skill bekleme başlar. Bizde şimdilik skill tek animasyon; "R beklemesi/devamı" yapıldı, çok adımlı combo ve `SkillMagicTable Type1` (iNumCombo, iAct) henüz okunmuyor.

## Sunucu bağlantısı: kalanlar (2026-11-17)
- [ ] Parti tam: üye listesi, ayrılma, lider, üye canı (0x2F alt komutları; şimdilik yalnız davet/kabul)
- [ ] NPC konuşmaları ve görevler (WIZ_NPC_EVENT 0x20, SELECT_MSG, Lua görevleri): NPC'lere tıklayınca sunucu diyalogu
- [ ] Diğer oyuncuların ekipmanı/görünümü (WIZ_USER_LOOK_CHANGE) ve kendi giysi değişimimizin başkalarına görünmesi
- [ ] Eşya kullanma (iksir, kâğıt…): WIZ_ITEM_USE; eşya yere atma (0x1F tür 5)
- [ ] Takas (0x30), pazar/mağaza açma, klan, dost listesi
- [ ] Parti/klan dışındaki küçük paketler: WIZ_ROTATE (0x09), emote (0x29 tür 4), hava/saat
- [ ] İstemcide tanımı olmayan canavar/NPC modelleri (`bilinmeyenTurler`): tüm K_MONSTER (2.169) için model + tür tablosu
- [ ] Eşyalarda 413 simge yok (genel simge yer tutucu), yükseltme/ek kod gösterimi

## Veritabanı düzenlemeleri (2026-11-17, yedekleri `*_YEDEK` tablolarında)
- Yeni karakter eşyasız başlar (`CREATE_NEW_CHAR_SET` boşaltıldı; eski hali `CREATE_NEW_CHAR_SET_YEDEK`).
- Moradon (bölge 21) canavar slotları: her slot 5 canavar, yarıçap en çok 5 (`K_NPCPOS1098`). Çakışan 9 slot 13–17 m kaydırıldı; geri kalan koordinatlar orijinal. Tek canavarlık 2 özel slot (Glyptodont, Chaotic generator) dokunulmadı.
- Worm / Earth Worm / Blood worm (750–752) ganimeti: %20 düşük seviye silah (grup 9001), %25 dört sınıfın başlangıç zırhı (grup 9002).
- Sunucu veritabanı değişikliklerini yalnız açılışta yükler: değişiklikten sonra GameServer yeniden başlatılmalı.
- [ ] Su: kullanıcının işaretlediği kıyı şeritlerinin su olup olmadığı netleşmeli (nehir şeridini genişletme denemesi sonuç vermedi).

**NPC diyalogları ve 10. seviye sonrası (2026-11-17, kullanıcı isteği)**
- [x] **NPC diyalog sistemi (temel):** NPC'ye sağ tıkla `WIZ_NPC_EVENT 0x20` → sunucu Lua (`Quests/<sid>_*.lua`) `SelectMsg` ile `WIZ_SELECT_MSG 0x55` yollar (başlık/düğme metin numaraları + olay numaraları); düğmeye basınca olay numarası geri gider. Metinler client'ta `NpcMenu_us`/quest metin tablolarından çözülmeli. Sunucu: `oyun-dosyalari/kaynak/.../NPCHandler.cpp` (`CUser::SelectMsg`, satır 570), `lua_bindings.cpp`.
- [~] **Grand Merchant (Kaishan, sid 18004, tür 46):** terfi çalışıyor (seviye ≥ 10, 3000 Noah, sınıf 205); kalan: stat/skill sıfırlama, ırk değişimi, geri satın alma (3000 Noah, `PromoteUserNovice`), stat/skill sıfırlama, ırk/millet değişimi, geri satın alma. Betik: `Quests/18004_Kaisan.lua`.
- [ ] **10. seviye üstü skill'ler:** terfi sonrası (Novice/Master) skill tabloları, iş sınıfına göre skill penceresi ve kullanım.
- [ ] Diğer Moradon NPC'leri (Priest Iris, Blacksmith Heppa, Operator Moira, Coliseum Artes, Hepa Pupil Shozin, Manager Vilbore, Peddler Hemes, Sanctuary): hepsi aynı diyalog sistemine bağlanacak.

**Novice/Master skill'leri (2026-11-17)**
- [x] Skill verisi: 1328 skill (temel + terfi sayfaları 1050–1129, 2050–2129; `npm run beceriler`), sunucu kuralları 1216 skill (`araclar/sunucu/oyuncu-disa-aktar.ps1`; tür 0–9).
- [x] Skill penceresi: sekmeler (Basic / 3 ağaç / Master), sayfalama (6 yuva), boş skill puanı ve ağaç puanları, `P` düğmesiyle puan verme (`WIZ_SKILLPT_CHANGE 0x32`, sunucu yalnız reddederken cevap verir), ağaç puanı yetmeyen skill soluk.
- [~] Novice/Master skill'lerinin **kullanımı**: Warrior ve Rogue ağaçları sunucuda denendi (Rogue: yakın dövüş, tüm okçuluk skill'leri, Blood drain/Vampiric touch, gizlenme ve buff'lar; Illusion, Safety, Cure curse, Strength of wolf "failed") (saldırı skill'leri animasyon + vuruş efekti, buff'lar, Binding, Provoke alan skill'i); kalan: Rogue/Mage/Priest ağaçları, Master sekmesi, Kurian, parti skill'leri (Descent, Sacrifice) ve bazı iyileştirmelerin (Rise, Frenzy, Regeneration) sunucuda "failed" vermesinin nedeni.
- [ ] Skill puanı sıfırlama (Kaishan, `btn_reset_skill`), Karus tarafı testi.

**PvP**
- [x] Öldürme sayacı (üst orta plaka + "TRIPLE KILL" gibi bildirim), sunucunun `WIZ_KILLASSIST 0xC8` paketini kullanır (`client/src/arayuz/oldurmeSayaci.ts`). Sunucu bu paketi yalnızca PK bölgelerinde (Ardream, Ronark Land, özel etkinlik) yollar; şu an oynanan Moradon'da çıkmaz. **Gerçek PvP ile denenmedi** (önizleme: `client/scripts/oldurmeGorunum.mjs`).
- [ ] Client'ta oyuncuya saldırı/skill hedeflemesi yok (yalnız canavar hedeflenir): PvP için diğer oyuncuyu hedef alıp saldırma gerekir.


**Henüz boş kalan pencere içerikleri (2026-11-17, kullanıcı isteği)**
- [ ] Görev ayrıntıları (av hedefi ve ödüller), parti üye listesi, dost listesi, klan, mektup, komut listesi ve çıkış menüsündeki "Run option after exiting".
**Skill ve parti (2026-11-17)**
- [x] Sunucuda tanımı olmayan 88 skill sunucuya tanıtıldı (`araclar/sunucu/skill-tanit.ts` + `sql-calistir.ps1`; Wink, Cutting, Shock, Wind, Rage, Blade of hate… Warrior'da sunucuda denendi). Dribble/Shoot (tür 8 etkinlik skill'leri) gizlendi; tür 8'li skill'ler (ışınlanma/diriltme) sunucuya eklenmedi.
- [x] Pasif skill'ler: sunucu bunları skill puanı eşiklerine göre `UserAbilityHandler.cpp` içinde uygular. Warrior Defense ağacı 55+ puanda savunmaya +13 verdiği doğrulandı. Diğer sınıfların pasifleri ve direnç bonusları ayrıca denenmedi.
- [x] PvP skill'i: seçili başka oyuncuya (düşman skill'i) atılabilir; sunucu Moradon'da karşıt ulus oyuncularının birbirine saldırmasına izin verir (`yamalar/moradon-pvp.patch`). Temel saldırı (R) ve oyuncu seçip otomatik vurma yok, yalnızca skill. Öldürme sayacı Moradon'da istemci tarafında sayılır.
- [~] Parti: üye listesi, kabul/davet, ayrılma/dağıtma/lider devri paketleri ve orijinal `re_el_party` penceresi (can/mana çubukları) yapıldı; iki hesapla denendi. Eksik: partiden çıkma paketine sunucu 2 kişilik partide cevap vermedi (dağıtma çalışıyor), parti skill'leri (Descent, Sacrifice…), parti sohbeti, üye can yazısı, parti HP'si HUD'da, parti aranıyor panosu.

## Moradon paketi, PvP robotu, Kecoon Boss
- [x] `moradon/` klasörü: `node araclar/oyun/moradon-paketi.ts` ile üretilir (canavar, drop, NPC, boss listeleri + görünüm paketi listesi).
- [x] PvP robotu: `kopru/pvp-robotu-baslat.ps1` / `pvp-robotu-durdur.ps1` (PvPRobot, Moradon 272,300, can 1501, savunma 600).
- [ ] Kecoon Boss (K_MONSTER 32601, Moradon 158,462, 60 sn doğuş) veritabanında; sunucu yeniden başlatılınca oyunda görünür (kullanıcı oyundayken yeniden başlatılmadı). Doğuş süresini ben seçtim, istenirse değişir.

## PvP temel saldırı, parti, sunucu güncellemesi (2026-11-18)
- [x] R ile seçili oyuncuya sürekli temel saldırı (yakın dövüş silahıyla; yayla sunucu R saldırısını reddeder — orijinal kural). Seçili oyuncunun canı hedef çerçevesinde (saniyede bir istenir).
- [x] Parti: üye oluşunca parti penceresi kendiliğinden açılır; pencerede üyeye tıklamak onu seçer (buff/iyileştirme ona gider).
- [ ] Kecoon Boss sunucuda yüklü değil: kullanıcı oyundan çıkınca `araclar\sunucu\sunucu-guncelle.ps1` (veritabanı + yeniden başlatma) çalıştırılacak.
- [ ] Yay ile R temel saldırısı (PvP/canavar) — orijinalde ok atma ayrı yol; bakılacak.

## NPC konuşma menüleri, boss ganimeti (2026-11-18)
- [x] Inn Hostess ve [Sundries] için orijinal görünümlü konuşma menüsü (önce `duzDiyalog.ts` ile kendi çizimimizdi; 2026-11-19'da kaldırıldı, şimdi orijinal `re_Quest_Npc_Menu` penceresi). Test: `client/scripts/npcDiyalogTesti.mjs` (eski çizime göre yazılmıştı, güncellenmeli).
- [ ] Inn Hostess: "Create a Clan" ve "Power Up Store" henüz işlevsiz (mesaj verir). Sundries: "I want to exchange." gri (işlevsiz). Diğer tüccarlar (Armor/Weapon/Potion…) hâlâ mağazayı doğrudan açar; istenirse aynı menü verilir.
- [x] Dragon tooth Mentor ganimeti oyunda doğrulandı (`client/scripts/bossGanimetTesti.mjs`; test için geçici HP=1 ve %100 oran kullanıldı, sonra geri alındı).

## Işınlanma kapıları (2026-11-18)
- [x] Luferson (`karus2004`) ve El Morad (`elmo2004`) haritaları dönüştürüldü (harita, gökyüzü, NPC, canavar, modeller); `?harita=karus2004` / `?harita=elmo2004`.
- [x] Moradon'daki iki ışınlanma kapısı (Karus 4014, El Morad 4013) sağ tıkla kullanılır; kapı listesi orijinal görünümlü menüyle açılır; seçim → bölge değişimi → harita yeniden yüklenir (kayıtlı girişle otomatik). Protokol: `kopru/protokol/isinlanma.ts` (+ test).
- [x] Kök neden: sunucu Moradon için `1098moradon_0826.smd` kullanıyordu; kapılar client'ta olmayan x≈800-840'taydı (seçim "kapıya yakın değil" diye reddediliyordu). `ZONE_INFO1098` bölge 21 → `old_moradon.smd` yapıldı (`araclar/sunucu/moradon-smd.sql`, özgün değer yedekli). **Sunucu yeniden başlatılınca geçerli olur.**
- [x] Işınlanma uçtan uca doğrulandı (2026-11-18): El Morad kapısı (kotestkar → El Morad Castle 1594,411) ve Karus kapısı (PvPRobot → Luferson 441,1622); `client/scripts/isinlanmaTesti.mjs`.
- [ ] Haritası olmayan bölgeler (Delos, Ronark Land, Ardream) kapı listesinde gri. (Kaynak tarafı: client'ta dosyası hiç olmayan bölgeler 65 Moradon War, 67 Test Zone, 88 Lk War, 109 Moradon War (kısmen); liste için `npm run harita-eslesme -- --eksik`. Sunucu `.smd`'si client haritasıyla uyuşmayan 32 bölge: `formatlar/smd.md`.)
- [ ] `Town` komutu Moradon koordinatına ışınlar (Luferson/El Morad'da yanlış yer).

## Büyük haritalarda performans (2026-11-18, El Morad / Luferson)
- [x] Kök neden: arazi tek geometriydi (513×513 → ≈526 bin üçgen) ve aynı dokulu nesneler tüm harita boyunca tek geometride birleşiyordu; ikisi de görüş alanı kırpmasına takılmadan hep çiziliyordu (El Morad ≈797 bin üçgen/kare; Moradon ≈200 bin).
- [x] Çözüm: arazi 32×32 karelik parçalara (`dunya/arazi.ts`), nesneler 256 m'lik hücrelere (`dunya/nesneler.ts`, `?hucre=0` eski davranış) bölündü: El Morad ≈126 bin, Luferson ≈140 bin üçgen. Görüntü piksel piksel aynı. Ölçüm: `client/scripts/fpsOlcum.mjs`.
- [ ] Test makinesinde (güçlü GPU) kare süresi değişmedi (≈8-9 ms, çizim çağrısı sınırlı: ≈385); asıl kazanç zayıf ekran kartlarında beklenir. Daha fazlası için dokuları atlasa birleştirmek (çizim çağrısını düşürür) gerekir.
- [ ] Zemin geçiş karolarının (yol kenarındaki turuncu lekeler) birebir karışım kuralı hâlâ bilinmiyor.

## GM esya dukkani, GM kapi yetkisi (2026-11-18)
- [x] `[Item Master] GM Market` (K_NPC 29990, satis grubu 999000): ITEM tablosundaki 3005 esya (126 sayfa), Moradon (268,308), Luferson (447,1630), El Morad (1601,417). Yalniz GM ucretsiz ve agirliksiz alir (`araclar/sunucu/yamalar/gm-esya-dukkani.patch`; sunucu normalde sayfa<12 sinirini uygular, bu grupta 255). SQL: `araclar/sunucu/gm-dukkani.sql`. Test: `client/scripts/gmDukkanTesti.mjs`.
- [x] GM kapi yetkisi: irk ayrimi yok (`gm-isinlanma-kapilari.patch`) ve rakip irkin sehrinde yeniden giriste Moradon'a atilmaz (`gm-giriste-rakip-bolge.patch`). El Morad GM test hesabi Karus kapisindan Luferson'a gidip orada kaldi (dogrulandi).
- [ ] Dukkanda 56 sunucuya ozel esyanin simge/bilgisi yok (Item_Org_us.tbl'de yok): gorunmuyor.
- [ ] Magaza listesinde esya sirasi yalnizca numaraya gore (silah/zirh/taki ayrimi yok); istenirse kategori sayfalari.

## Luferson tüccarları (2026-11-18)
- [x] Luferson ana şehrine Accessory Merchant Hera (13001, grup 203002) ve Scrolls Charon (22301, 254000) / Amon (23400, 281000) eklendi: (421,1644), (428,1651), (435,1644). `araclar/sunucu/luferson-tuccarlar.sql`; sunucuda doğrulandı (alım çalışıyor).
- [ ] Luferson'un diğer iki yerleşiminde (Linate ~ (361,673), Bellua ~ (1752,816)) ve El Morad'da bu üç tüccar yok.
- [ ] Test notu: sunucu bölgesi ile client haritası eşleşmeli; testte `?harita=karus2004` için karakterin bölgesi de 1 olmalı (aksi halde NPC/canavar gelmez).

## Güncelleme (2026-11-18, ikinci)
- [x] Blessed Item Upgrade Scroll (379152000) simgesi: Myko/client tablosunda 37907900 (mavi parşömen) idi; oyunun Blessed Upgrade Scroll ailesi simgesi 37902100 → veritabanı (`araclar/sunucu/blessed-ikon.sql`) ve tarayıcı client'ı (`araclar/oyun/simge-duzeltme.json`) düzeltildi.
- [x] Simgesi olmayan sunucuya özel eşyalar: 57 eşyadan madalyalar (ItemIconID2 kullanılmalıydı) bulundu; 17'sinin simgesi **hiçbir** kaynakta yok (KnightEmpire UI/Item arşivleri, 9 Myko yama zip'i, resmî 1298 client, Homeko client arşivi — ikisi aynı boyutta/aynı, Item arşivi birebir aynı): Certificate ×3, Bronze Box, Gold Box, UTC Chest, Team Hazir Paket, VIP Package, AryaOnlineWorld ×2, 6 adet [Box] (Dark Knight/Holy Knight/Rosetta/Secret/Krowaz/Dragon). Geçici simge: Red Treasure Chest. İstenirse bu 17 için yeni simge çizilebilir/seçilebilir.
- [x] Mağaza çıktısı artık tabloda olmayan sunucu eşyalarını da içerir (GM dükkânında 3178 eşya görünür).
- [x] El Morad merkezine Accessory/Scrolls tüccarları eklendi (1636-1648, 430); Linate/Bellua gibi uzak köylere eklenmeyecek (ces kararı).
- [ ] **Bosslar:** Kekurikekukaka doğma süresi 5 sn yapıldı (sunucu yeniden başlatınca geçerli). **Tüm boss sürelerini ayarla** (Dragon tooth Mentor 5 sn, Kekurikekukaka 5 sn; diğer bosslar sonra).
- [ ] **Moradon canavar donması** (kullanıcı bildirdi, 2026-11-18): test makinemde yeniden üretilemedi (54 canavardan 49'u 12 sn'de hareket etti; 3,5×/7× hızda koşup ikinci bir client'la karşılaştırınca canavar konumları aynı). Ayrıntı için kullanıcıdan nerede/ne zaman olduğu istenecek; olası sebepler: bölge değişimi paketleri, sunucu Moradon haritasının old_moradon.smd olması.

## Arazi dokusu ve diğerleri (2026-11-18, üçüncü)
- [x] Arazi dokusu: orijinal client kaynağından (N3Terrain.cpp m_fTileDirU/V, N3TerrainPatch.cpp Render) alındı: 8 yön için köşe UV tablosu (eskiden 5 yön yanlıştı) ve iki katman D3DTOP_ADD (doku1+doku2). Yamaç gölgesi azaltıldı (orijinalde arazi normali sabit). **Görsel doğrulama yetersiz:** yol kenarları net, ama yamaçlarda koyu şeritler duruyor; `git revert` ile eski hale dönülebilir. Eski sürüm: `E:/tmp/arazi.ts.bak`.
- [ ] .tlt / .glo (lightmap?) dosyaları ve karo "tam_karo" biti client'ta kullanılmıyor (orijinalde lightmap katmanı ve renk haritası×Terrain_Base.bmp var). Fast'in Görev B belgesine göre yapılacak.
- [x] Town komutu yalnız Moradon'da çalışır (başka bölgede sunucu bölgesiyle uyuşmuyordu: admin karakter "boyuta" takıldı). Admin karakter (kingces) Moradon town'a (305,342, bölge 21) alındı.
- [x] Mağazası olan her NPC'ye konuşma menüsü (trade/repair/exchange/walk away); Skeleton orijinal değerler; Luferson'a 5 orijinal canavar eklendi (sunucu yeniden başlatınca).

## Güncelleme (2026-11-18, dördüncü)
- [x] **Arazi dokusu bulanıklığı (kullanıcının UI.png'si):** kök neden benim hatamdı: yeni shader'da "geçerli karo" denetiminde ızgara boyutunu (128) karo sayısı (226/275/181) yerine kullanmıştım; 128'den büyük numaralı karolar renk haritasına düşüp bulanık görünüyordu. Düzeltildi (`karoAdedi`). Orijinal yön tablosu + iki katman ADD artık varsayılan; `?dokuv=0` eski çizimi gösterir (karşılaştırma). `tam_karo` biti `yon1` bit 7'ye yazılıyor (henüz kullanılmıyor).
- [x] NPC diyalogları ve ışınlanma menüsü: oyunun UI dokusundan süslü çerçeve, NPC adı başlıkta, ekranın ortasında; sunucu Lua konuşma penceresi de dikey ortalanır.
- [x] Eşya listesi sınıfa göre: `docs/esya-siniflar/` (herkes, savasci, rogue, buyucu, rahip, ozel).
- [x] El Morad (982,664) attila (Lv85), 5 sn doğma (`araclar/sunucu/elmorad-attila.sql`) — sunucu yeniden başlayınca.
- [x] Buff şeridi: solda süslü tutaç, sol tıkla sürüklenir, konum hatırlanır (`ke.buffKonum`).
- [ ] **Warrior skill vuruş animasyonları:** animasyon numaraları orijinal kaynakla (GameDef.h ANI_SKILL_*) tutarlı (iAct[0], NumCombo hepsinde 1); hangi skill'in neresinin yanlış göründüğü kullanıcıdan istenecek (vuruş anı, hedefin tepkisi, efekt?).
- [ ] Orijinalde yakın dövüş skill'inde `iSelfAnimID1` (başlangıç) ve `iSelfAnimID2` (bitiş) ayrı oynar; büyülerde uygulanıyor, melee için kombo yoksa tek animasyon.

## Güncelleme (2026-11-19)
- [x] Command → Town her haritanın kendi noktasına: Moradon (305,342), emc (1600,408), lufer (başlangıç 441,1625).
- [x] ~~Arazi karo yönü: `karo-yon-arastirma.ts`'in "yön = dönüşüm numarası" eşlemesi~~ **YANLIŞTI (2026-11-20):** araç global dönüşümün dikişleri değiştirmediğini varsayıyordu; oysa değiştirir. Bu eşleme yollarda kırık karo (merdiven/elmas) üretiyordu. Düzeltildi: shader orijinal N3Terrain yön tablosunu aynen kullanıyor (`client/src/dunya/arazi.ts` `yonUv`), ölçüm `araclar/harita/karo-denetim.ts` (karus2004 bozuk dikiş %6,6 → %2,2).
- [x] Eşya nadirliği: `docs/esya-nadirlik/` (low/middle/high/unique/aksesuar/özel); sınıf listesi `docs/esya-siniflar/`.
- [x] Eşya statları: resmî 1298 veritabanıyla karşılaştırma: ortak 56 280 satırdan yalnız **152**'si farklıydı (Dark Vane +7…+10 hasar, Tooth/Sword of Beast serisi gecikme 114→108) → orijinale döndürüldü (`araclar/sunucu/esya-stat-orijinal.sql`, yedek `ITEM_STAT_YEDEK`). Myko'ya özel 48 755 satır (resmî tabloda olmayan) olduğu gibi kaldı.
- [x] **Kekuri Ring**: oyundaki gerçek eşya 330310014 (Dex +8, ateş/buz/şimşek direnci 15; Kekurikekukaka'nın özgün ganimeti %20). Kekurikekukaka boss'una yanlış eşya (810864000, fiyatı 100 olan etkinlik eşyası) konmuştu; düzeltildi (oran %15 kaldı).
- [ ] Sword dancing / Howling Sword vuruş animasyonu: tablo iAct = 113 (skill_axe01_B), 135, 150 (NumCombo 1); "bir ayağı havaya kalkan vuruş" için hangi klibin doğru olduğu görsel karşılaştırma ister (adaylar: 135 twoH_sword_B, 143 attack_Kick0_A, 150 attack_jamadar_B).
- [ ] Item tooltip'te canavar ganimetindeki yükseltmeli eşyaların (+bonus) değerleri client tablosunda yok (tum.json'da bonus alanları tutulmuyor).

## Harita klasörü ve diğerleri (2026-11-19)
- [x] `harita/<harita adı>/` (77 bölge): canavarlar, drop, npc, mağaza, kapılar/olaylar, bölge bilgisi, istemci dosyaları; `harita/README.md` + `_tum-haritalar.csv`. Üretici: `node araclar/oyun/harita-klasoru.ts` (CSV'ler yenilenir, `NOTLAR.md` yenilenmez). Fast'in okuma erişimi var.
- [x] Dragon tooth Mentor: 62 kağıtları tek gruba (900062): %15 tutarsa 4 kağıttan **yalnız biri** düşer; Blessed Item Upgrade Scroll %50 (`araclar/sunucu/dragon-62-grubu.sql`).
- [x] Simgesiz 17 eşya oyundan kaldırıldı (ITEM'den; `ITEM_SILINEN_YEDEK` tablosunda ve `docs/esya-silinen.csv`'de saklı; drop/mağaza kayıtlarından da çıkarıldı; hiçbir oyuncuda yoktu). Geri almak için yedek tablodan ITEM'e kopyala. Sunucu yeniden başlayınca geçerli.

## Güncelleme (2026-11-19, ikinci)
- [x] NPC diyalogları (ışınlanma dahil) artık opak (şeffaf kısım kaldırıldı).
- [x] PvP hedefi: seçili oyuncunun ayağında yeşil halka; can çubuğunun yavaş akan "geriden gelen" animasyonu oyuncu hedefinde de çalışır (hedef nesnesi kare kare yeniden yaratılıyordu).
- [x] GM komutları: sohbete `/statsıfırla` ve `/skillsıfırla` (yalnız GM; ücretsiz, giyili eşya olsa da). Sunucu yaması `araclar/sunucu/yamalar/gm-stat-skill-sifirla.patch` (`+statsifirla`, `+skillsifirla`); client komuttan sonra karakteri yeniden yükler. **Sunucu yeniden başlatılınca geçerli.**
- [x] Klasik Knight Online yükleme ekranı (`ka_loading_us` / `el_loading_us`: sanat + ilerleme çubuğu): harita açılışında ve haritalar arası geçişte; ulus son girişten.
- [x] Giriş ekranı: Myko'nun Lilith arka planı kaldırıldı; resmî 1298 giriş görseli (KNIGHT ONLINE logolu) — `araclar/arayuz/giris-orijinal.ts` (npm run arayuz sonrası yeniden çalıştırılmalı). Orijinal 3D giriş sahnesi (`Intro/intro.n3chr` orc + ay animasyonu) henüz yok.
- [x] Eşya nadirliği: `docs/esya-nadirlik/` (low/middle/high/unique; iksir/kâğıt/kutu "nadirliksiz").

## Veri tarayıcı ve bulgular (tarama-2026-11-18)
- [x] **Veri tarayıcı:** `npm run tara` (araclar klasöründe, `araclar/tarama/`). Eşya/NPC/mob/doğuş/ganimet/mağaza tabloları, harita dosyaları, kapılar ve `haritalar.ts` ayarını kontrol eder; salt okunur. Rapor: `docs/raporlar/tarama-<tarih>.md/.json`. Ajan: `.claude/agents/hata-tarayici.md` (bulur, doğrular, raporlar; düzeltme için onay ister).
- [x] Kapı adları: `sunucu.json` üretilirken İngilizceye çevrilir (özgün Korece `adKorece`). Tek kaynak `client/src/oyun/kapiAdlari.ts` (client menüsü de bunu kullanır). Yalnız sunucu.json'u yenilemek: `node harita/cli.ts <harita> --sadece-sunucu`.
- [x] `moradon` haritası (yeni Moradon, 1024 m): sunucuda **bölge 18 (Kecoon Valley)** bu haritayı kullanır; `npc.json` (4 dost NPC) ve `canavar.json` (21 kayıt) bölge 18'den aktarıldı, `haritalar.ts` ayarı bölge 21'den 18'e düzeltildi. `?harita=moradon` artık müziksiz (bölge 18'in müziği yok) ve canavar kapalı (`canavar: false`).
- [x] **`moradon_xmas` gereksiz olarak işaretlendi:** sunucuda `moradon_xmas.smd` yok, hiçbir `ZONE_INFO1098` bölgesi ona bağlı değil, `haritalar.ts`'te tanımlı değil, NPC/mob verisi üretilemez. Oyunda kullanılamaz; klasör `donusturulmus/` içinde durur (git'e girmez), silinebilir. İstenirse yalnız görsel kış Moradon'u olarak bakılabilir.
- [x] **Eşya çakışmaları çözüldü (2026-11-19, ces kararı):** `araclar/sunucu/esya-cakisma-duzelt.sql`. Staff'lar client tablosuna göre doğru numaraya taşındı (Wood/Wizard Staff +10 → 180130070/100 ve 180330070/100, +11 → …071/…101; `(+1)` yerinde kaldı). Silinen 8 satır (`ITEM_SILINEN_YEDEK`'te): `Felankor(+1…+5)` ("Ring of the Felankor" kaldı), `Messenger Pendant` ("Mage Pendant" kaldı), `Lugias(+10)`'un (+21) satırının kopyası olan ikinci satırı, `Premium Potion MP (5000)`'in PUS kuponu kalıntısı (asıl: süre 5000, 3.000.000). Hâlâ duran: 4 birebir aynı fazlalık satır, 3 boş (NULL) satır, `Felankor(+6…+10)` adlarında "Ring of the" yok.
- [x] **19 ganimetsiz mobun tablosu yazıldı (2026-11-19, ces kararı):** liste `docs/ganimet-yeni-moblar.md`, betik `araclar/sunucu/ganimet-eksik-moblar.sql`, yedek `K_MONSTER_ITEM_YEDEK_20261119`. Dark eyes, Dire wolf, Felankor aynı adlı kardeşinin tablosunun kopyası; kalanı seviye bandına göre. **Değişiklik isterseniz söyleyin.** `[ ]` Treasure Chest ve [Quest] mobları (Eslant) için özel bir ödül düşüncesi varsa konuşulacak (görev eşyaları görev betiğinden gelebilir).
- [x] **Eşya adlarında kesme işareti düzeltildi:** 234 satır (`Hunter??s Bow` → `Hunter's Bow`, `Master??s Teaching`); `araclar/sunucu/esya-adi-kesme-isareti.sql`, özgün adlar `ITEM_ADI_YEDEK`'te. Not: oyuncunun gördüğü ad veritabanından değil client tablosundan (`tum.json`) gelir; orada hâlâ `Hunter? Bow` yazar. `[ ]` Client'ta görünen adlar için `tumEsyalar.ts` üretimine düzeltme listesi eklenebilir. `[ ]` Kalan 50 adda `?` (Mjolnir 40, `Premium ?ksir Kuponu` 2, birkaç tek eşya).
- [x] **43 sunucu eşyası oyundan çıkarıldı (2026-11-19):** `araclar/sunucu/esya-sil-43.sql`; satırlar `ITEM_SILINEN_YEDEK`'te, tam liste `docs/esya-cikarilan-43.csv` (ad, ne işe yarar, nerede geçiyor). Aurora GM dükkanındaki yuvaları boşaltıldı. Bu eşyalar arka planda şuna bağlı kaldı: 5 takas tarifi (`ITEM_EXCHANGE` 5015, 5041, 7007, 7027, 7041), 11 büyü (`MAGIC.UseItem`: Halloween ve pirinç keki/sebze büyüleri) ve 3 set bonusu (`SET_ITEM`: iki rozet, War wing); eşya geri eklenirse bunlar yine çalışır.
  - [x] **Karar (2026-11-19): 19 eşya oyuna geri eklendi** (`araclar/sunucu/esya-19-geri-ekle.sql`, Aurora dükkanı `gm-dukkani.sql` + `magaza-disa-aktar.ps1` + `npm run magaza` ile yenilendi): 389556000, 800386000, 810921–810924000, 814613/623/633/643000, 900028000, 910248000, 910351/451/551/651000, 931657000, 931766000, 999000000. **Kalan 24 eşya çıkarılmış kalıyor** (`docs/esya-cikarilan-43.csv`; hâlâ yedek tabloda). Aurora dükkanı veya ITEM değişince client için `magaza-disa-aktar.ps1` ve `npm run magaza` çalıştırılmalı.
- [x] **Hesaplar ve kayıtlar sıfırlandı (2026-11-19, ces isteği):** bütün karakter/hesap kayıtları silindi (`araclar/sunucu/kayitlari-sil.sql`; geri alma: `LILITH_MYKO_silme_oncesi_2026-11-19.bak`). Kalan hesaplar: `admin` (şifre `admin`, ces karakterini kendisi oluşturacak; ACCOUNT_CHAR satırı bilerek yok, ulus ilk karakterde seçilir) ve Claude'un testleri için `kotest`. Klan tanımları (Karus/Human) ve sunucunun otomatik klana katma ayarı (`KNIGHTS_AUTO`) duruyor, yeni karakterler otomatik katılıyor. `[ ]` İstenirse otomatik klan katılımı kapatılabilir.
- [x] **Her yeni karakter 0 coin ve eşyasız başlar** (`araclar/sunucu/yeni-karakter-sifir-baslangic.sql`: `CREATE_NEW_CHAR_VALUE.Gold` 50.000 → 0, `CREATE_NEW_CHAR_SET` ve `LETTER_GIFT` zaten/artık boş; yedekler `*_YEDEK_20261119`). Test: yeni karakter altın 0, envanter ve ekipman boş.
- [x] **`/swap` komutu ve admin karakteri:** sohbete `/swap admin` yazınca (aynı hesapta) `admin` adlı karaktere geçilir; yoksa hesabın ulusunda (ilk karakterin ırkı/yüzüyle, Warrior) otomatik oluşturulur. `/swap <karakter adı>` hesabın herhangi bir karakterine geçer (geri dönüş de böyle). `admin` adlı karakter oluşunca bütün GM yetkileri otomatik verilir (`araclar/sunucu/admin-karakter-tetikleyici.sql`: `USERDATA` tetikleyicisi, `Authority = 0` + `GAME_MASTER_SETTINGS` 37 yetkinin tümü 1). Çalışma: `/swap` hedefi `sessionStorage`'a yazar, sayfa yenilenir, kayıtlı şifreyle otomatik girişte `client/src/arayuz/girisEkrani.ts` karakteri seçer (**giriş ekranında "Remember" açık olmalı**, kapalıysa yenilemeden sonra elle girilir ve geçiş o zaman olur). Test: `client/scripts/swapTesti.mjs` (Edge `--headless=new --remote-debugging-port=9333` ile; sonra `araclar/sunucu/test-karakter-sil.sql`). Tetikleyiciyi kaldırmak: `DROP TRIGGER TR_USERDATA_YONETICI`. Not: adı "admin" olan herkes GM olur (tek oyunculu yerel sunucu için).
- [x] Ganimet kutusunda para adı **Coin** (ganimet penceresi satırı ve "You obtained N Coin." mesajları).
- [ ] **Sonra bakılacak: ganimette olmayan `8888` grubu** (haritada duran 43 mobun ganimet slotu, şansı %0,01–%1; 44 satır). **Kullanıcı, bunu "daha detaylı ve kendi anlayacağı dilde" anlatmamı isteyecek; o zaman şunlar sade dille anlatılmalı:** ganimet tablosu/grup nedir, 8888 grubunun neden "boş" olduğu, bu mobların bugün ne düşürdüğü, seçenekler (dokunma / slotları boşalt / kendi eşya havuzunu oluştur) ve her birinin sonucu.
- [ ] Düşük öncelik (tarama): 940 eşya adında NBSP/sekme, 183 adsız eşya, 15 adda Türkçe harf, 80 ölü doğuş kaydı (tanımsız bölgeler 26, 91…), kullanılmayan 20 mob adı bozuk, 104 yerleşik olmayan mobun ganimet tablosu yok.

## Admin yetkileri, pelerin ve düzeltmeler (2026-11-19, üçüncü)
- [x] **`admin` karakteri her zaman tam güçlü** (`araclar/sunucu/admin-karakter-tetikleyici.sql`, `USERDATA` tetikleyicisi): GM yetkisi (her kayıtta), seviye 80, 5 stat 255, usta sınıf ve tüm skill ağaçları dolu; karakter oluşurken ve seviyesi 80'in altına düşünce uygulanır. `/statsıfırla` ya da `/skillsıfırla` sonrası sıfırlama kalıcıdır (tetikleyici tekrar doldurmaz); yeniden tam güç için ces'in söylemesi yeterli. Kaldırmak: `DROP TRIGGER TR_USERDATA_YONETICI`.
- [x] **GM ekipman kısıtları kalktı** (sunucu yaması `yamalar/gm-admin-serbest-ekipman-ve-pelerin.patch`, client `Oyuncu.yonetici`): seviye/stat/sınıf şartı yok; her el eşyası (tek/çift elli, sağ/sol) iki el yuvasına da takılır (çift elli silah + öbür elde ikinci silah). Yalnız **el eşyaları** (hand slot kodları 0–4); zırh parçaları el yuvasına konmaz. Ayrıca GM Market'te GM coin olmadan alır (mağaza penceresinin coin sınırı da kalktı).
- [x] **Beyaz kral pelerini (cape 99):** sunucu yalnız GM `admin` karakterine kral pelerini kimliği 99'u gönderir (`KingCapeType::KNIGHTS_KNIG_CAPE`); gerçek kral 97/98 almaya devam eder. Client çizimi: `araclar/oyun/pelerin.ts` (`npm run pelerin`) ırka göre `item/cloak_0RR.n3cplug` + `.n3mesh` ve `item/cloak_c_99.dxt` dokusundan `.glb` üretir, `KarakterModeli.pelerinTak` sırttaki eklem 13'e takar. **Yaklaşımlar:** model sert (kumaş fiziği yok); kral pelerinin orijinal modeli dosyalarda yok, ırka özel standart pelerin modeli + beyaz doku kullanıldı. Klan pelerinleri henüz çizilmez. `[ ]` Sunucudan gelen kimliğin gerçek `admin` karakterinde çalıştığı **kullanıcı tarafından doğrulanacak** (GM test karakteriyle istemci çizimi doğrulandı).
- [x] **Ganimet kutusunda "Coin" adı:** coin yuvasına gelince ipucu (Coin + miktar) görünür (satır ve mesaj metinleri zaten Coin).
- [x] **Eşya ipucu renkleri (orijinale göre, 2026-11-19):** sınıf (low/middle/high) renk vermez, yalnız yeşil "Item Grade : … Class" satırında yazar. Yükseltilmiş eşya (+N): tüm ad mor + ortalı mor "(Upgrade Item)". Unique eşya (`ITEM.ItemType = 4`, 6.212 eşya): sarı ad + sarı "(Unique Item)" + yeşil bonus satırları (Flame/Glacier Damage, Strength/Health… Bonus, Resistance to …) + altta yeşil "Unique". Veri: `npm run esya-ek` → `donusturulmus/web/esya/ek.json` (veritabanı değişince yeniden çalıştırın). Yuva çerçeveleri kaldırıldı. Kod: `esyaBilgisi.ts`, `veri.ts` (`esyaUniqueMi`, `esyaEkAlanlari`).
- [x] **`/statsıfırla` ve `/skillsıfırla` düzeltildi:** komut yalnız GM'de işleniyordu; GM olmayan karakterde yazı **herkese sohbet olarak yayılıyor** ve statlar sıfırlanmıyordu. Artık her karakter için sunucuda sohbet yayınlanmadan önce işlenir (yazı kimseye gitmez), giyili eşya şartı kalktı (`yamalar/herkes-stat-skill-sifirla.patch`). Test: stat 120/100/90/60/50 → 65/65/60/50/50 (97 boş puan), skill sıfırlanıp 42 boş puan; ikinci oyuncu hiçbir sohbet görmedi.
- [x] **Elde görünmeyen eşyalar:** el slotuna giyilen her eşyaya elde model verildi. El slotuna giyilen ama tablo türü "sarf" olan 345 eşya (ör. Hero Mace) hiç üretilmiyordu (artık üretiliyor); oyun dosyalarında modeli hiç olmayan 172 eşya (Dark Knight, Ruler of the Legend…) için **aynı türden en yakın seviyeli gerçek model yedek olarak** gösterilir (`silah.json` `glb` alanı; Jamadar yoktu, hançer kullanılır). Model sayısı 829 → 1.138 + 171 yedek. Yeniden üretmek: `npm run silahlar` (araclar). Tek eşya modelsiz: `Symbol of Growth` (silah değil).
- [x] **Jamadar ve Kurian/Portu veritabanından silindi** (`araclar/sunucu/jamadar-kurian-sil.sql`; oyun kodu olduğu gibi duruyor): 1.165 eşya (Kind 140 + adı Jamadar/Kurian/Portu + sınıf 13–15), 253 Kurian/Portu skill'i (+ `MAGIC_TYPE1..9`), sınıf tanımları (`CREATE_NEW_CHAR_SET/VALUE`, `CHARACTER_VALIDS`, `COEFFICIENT`), 13 Portu/Kurian NPC-mob tanımı, bu eşyalara bağlı takas/yükseltme/`ITEM_OP` kayıtları ve mağaza slotları. Yedekler: `JK_YEDEK_<tablo>`, `ITEM_SILINEN_YEDEK`, tam yedek `LILITH_MYKO_jamadar_kurian_oncesi_2026-11-19.bak`. Client eşya listesi (Item_Org_us) ve Aurora dışındaki client verileri değişmedi.
- [x] **Para birimi her yerde "Coin" (2026-11-19):** "Noah" yazıları client kodunda Coin yapıldı; ayrıca `paraBirimi.ts` ekranda kalan "Noah"u Coin'e çevirir (veri dosyalarındaki adlar değişmedi).
- [x] **Aurora (GM dükkanı) artık +N ve unique eşyaları da satıyor (2026-11-19):** dükkan penceresinin sol üstündeki düğme sekme değiştirir (tıkla = sonraki, sağ tık = önceki): Normal → Upgrade +1 … +9 (her seviyede ~540 eşya, mor ad) → Unique (6.212 eşya, sarı ad + yeşil bonus satırları). Veri `npm run esya-ek` (`ek.json`); sunucu yaması `araclar/sunucu/yamalar/gm-dukkani-tum-esya.patch` (GM, 999000 dükkanında tabloda olmayan eşya numarasını da alabilir; GameServer yeniden derlendi). Normal sekme eskisi gibi; düz eşyalar oyunda da beyazdır (orijinalde yalnız +N / unique / magic eşyalar renkli).
- [x] **Sohbet komutu `/item <eşya numarası> [adet]`** (yalnız GM; sunucu `+item`): herhangi bir +N / unique eşyayı numarasıyla verir. Unique listesi: `docs/unique-esyalar.csv`. +N numarası = taban numara + N (ör. Sword Breaker +7 = 110810007).

## Mor (Upgrade) ve beyaz eşya kararı (2026-11-19, dördüncü)
**Tanım (ces):** mor = adı `(+N)` ile biten "(Upgrade Item)" giyilebilir eşya (`Num % 10 > 0`, unique değil); beyaz = yükseltmesiz, unique olmayan giyilebilir eşya (`Num % 10 = 0`, adında `(+N)` yok; ör. Leather Shoes, Hand Axe). "Giyilebilir" = Kind 11,21,22,31,32,41,42,51,52,60,70,71,91–94,110,181,210–240. Beyaz eşya yalnız GM Market'te (999000) ve veritabanında kalır; ganimetten ve diğer dükkanlardan kaldırıldı.
- [x] **Mor eşyalar giyilebilir oldu:** veritabanında +N eşyanın stat/seviye şartı her seviyede artıyordu (Hand Axe(+6): Str 98) ama client ipucu taban şartı gösteriyordu (78); oyuncu giyebilir sanıp sunucudan ret alıyordu (72.771 eşya, 2.137'sinde seviye de yüksekti). Şart client ipucundaki değere **indirildi** (hiç artırılmadı; sınıf şartı olduğu gibi). Araç: `araclar/sunucu/mor-esya-giyilebilir.ts` (`--dene` yalnız sayar). Yedek: `ITEM_GEREKSINIM_YEDEK_20261119` + tam `.bak` (`oyun-dosyalari/yedek/LILITH_MYKO_mor_beyaz_oncesi_2026-11-19.bak`).
- [x] **Beyaz eşya ganimetten ve dükkanlardan kaldırıldı** (`araclar/sunucu/beyaz-esya-kaldir.sql`; yedek `MAKE_ITEM_GROUP_BEYAZ_YEDEK`, `ITEM_SELLTABLE_BEYAZ_YEDEK`): mob ganimetinde beyaz giyilebilir eşya yalnız 9001 (Worm silahları) ve 9002 (Worm zırhları) gruplarındaydı (Worm / Earth Worm / Blood worm, Moradon). Yerlerine mor +1…+9 kardeşleri kondu (9002: 20 zırh × 9 = 180; 9001: yükseltilemeyen 8 başlangıç silahı yerine aynı türde en düşük hasarlı 2'şer mor hat × 9 = 90). Dükkanlarda 139 beyaz yuva boşaltıldı (hepsi hiçbir NPC'ye bağlı olmayan 101000/201000/202000 gruplarındaydı). GM Market (124 sayfa) aynen duruyor.
- [ ] **GameServer yeniden başlatılmalı** (ITEM ve ganimet tabloları açılışta okunur). `kingces` çevrimiçiyken betik durdu; oyundan çıkınca `kopru/sunucu-yeniden-baslat.ps1`.
- [ ] **Karar bekleyen (ces):** beyaz eşyaya hâlâ giden başka yollar var, istenirse kapatılır: takas tarifleri `ITEM_EXCHANGE` (≈39 yuva), Cinderella War ödülü `CINDWAR_ITEMS1` (5), `TRASH_ITEMLIST` (6), kullanılmayan "Hello" üretim grupları 954/960/963/966/968 (mobda yok), yükseltme tarifleri `NEW_UPGRADE` (yükseltme sistemi gelince beyaz → mor yolu olarak kalmalı). Worm ganimetinde mor seviyeler +1…+9 eşit şansla düşer; istenirse düşük seviyelerle (+1…+3) sınırlanır.
- [x] `araclar/sunucu/ganimet-disa-aktar.ps1`: K_MONSTER_ITEM'de NULL yuva (Worm 750–752'nin 12. yuvası) betiği çökertiyordu; NULL artık boş sayılır.

## Liste (2026-11-19, beşinci): ganimet sınırı, beyaz yollar, GM Market, town, portal, tarayıcı kilidi
- [x] **Hiçbir canavar +6'dan yüksek eşya düşürmez:** +7…+10 eşyalar ganimet gruplarından (`MAKE_ITEM_GROUP`), rastgele gruptan (8888: 1.501 satır) ve doğrudan yuvalardan çıkarıldı; Worm gruplarındaki +7…+9 de kırpıldı (artık +1…+6). Betik: `araclar/sunucu/ganimet-arti6-ve-beyaz-yollar.sql` (yedek `*_ARTI6_YEDEK`). Kontrol: ganimet kaynaklarında +6'dan yüksek eşya 0.
- [x] **Beyaz eşyaya giden kalan yollar kapandı:** üretim/ganimet grupları (954/960/963/966/968 dâhil, beyaz yerine mor +1…+6), takas tarifleri (`ITEM_EXCHANGE`: çıktısı beyaz olan 27 tarif silindi, kardeşi olanlarda mor kardeş), yükseltme tarifleri (`NEW_UPGRADE`: 849 sonuç mor +1 kardeşe çevrildi, silinen yok), Cinderella War seti (`CINDWAR_ITEMS1`: 5 satır silindi). Geriye yalnız girdi/görsel alanlar kaldı (takas ve yükseltme girdisi, canavar/NPC elindeki silah modeli `iWeapon`); bunlardan eşya alınamaz. Beyaz eşya yalnız GM Market'te (999000) ve `ITEM` tablosunda.
- [x] **GM Market:** NPC adı `[Item Master] GM Market` (`K_NPC`, `K_NPCPOS1098`, `gm-dukkani.sql`, `npc.json` yeniden üretildi). Client'ta NPC yalnız GM karakterlere görünür ve tıklanır (`main.ts` `gmNpcler`; GM olmayana sahneye hiç eklenmez). `[ ]` **Konumlar ces'ten gelecek** (her harita için); şimdilik eski yerlerinde (Moradon 268,308 · Luferson 447,1630 · El Morad 1601,417).
- [x] **Town noktaları:** Moradon 304,341 · El Morad 1600,412 · Luferson 433,1629 (`client/src/oyun/haritalar.ts` `sehir`). Ayrıca `main.ts`'te `sehreDon` içindeki satır `//` yorumunun içinde kalmıştı (ışınlanma hiç çalışmıyordu); düzeltildi.
- [x] **Portal sonrası karakter seçme ekranı kalktı:** bölge değişiminde sayfa yenilenirken mevcut karakter adı `sessionStorage`'a (`SWAP_ANAHTARI`) bırakılır; yeni sayfa aynı karakterle doğrudan girer. **Gerçek sunucuyla elle doğrulanmadı** (Remember açık olmalı).
- [x] **Tarayıcı kilidi:** oyun açıkken sağ tık menüsü, metin seçme, sürükle-bırak, orta tık ve Ctrl+S/P/U engellenir (`client/src/arayuz/tarayiciKilidi.ts`); yazı kutularında serbest, F5 ve F12 açık. Test: `client/scripts/tarayiciKilidiTesti.mjs`.
- [ ] **GameServer yeniden başlatılmalı** (ganimet/tarif/NPC adı değişti): oyundan çıkınca `kopru/sunucu-yeniden-baslat.ps1`. Not: `harita/*/npc-listesi.csv` ve `magaza-listesi.csv` hâlâ "Aurora" yazıyor; `node araclar/oyun/harita-klasoru.ts` ile yenilenir (fast'ın klasörü, dokunulmadı).

## Harita hata raporu (bugger, 2026-11-19) — fast
Rapor: `docs/raporlar/2026-11-19-harita-hata-raporu-fast.md`. Kod: `araclar/harita/` (`smd.ts`, `eslesme.ts`, `eslesme-tara.ts`, `cli.ts`, `arazi.ts`), testler 20/20, `npx tsc --noEmit` temiz.
- [x] **H-1 bozuk çarpışma üçgenleri:** `freezone_a` ailesinde (5 dosya) 11.319 üçgenin 1586'sı bozuk, kendim de doğruladım. `saglamYuzler()` bunları atar, `cli.ts` "N bozuk üçgen atlandı" yazar; `smdOku().bozukYuz`; testler `eslesme.test.ts`.
- [x] **H-2 `.smd` ↔ `.gtd` eşleşme denetimi:** `npm run harita -- <ad>` (ve `--sadece-sunucu`) uyuşmayan (boyut farklı ya da benzerlik < %50) `.smd`'den `carpisma.bin`/`sunucu.json` YAZMAZ, `--zorla` ile geçilir. Doğrulanmış tablo `SUNUCU_HARITASI` (`eslesme.ts`) bölge bazında ölçülerek genişletildi. Tarama: `npm run harita-eslesme` (`-- --en-iyi`, `-- --eksik`). Uyuşmayan bölgeler `formatlar/smd.md`'de.
- [x] **H-3 eksik harita dosyaları:** `npm run harita-eslesme -- --eksik` (844 yoldan 27'si yok, 4 bölge: 65, 67, 88, 109); `npm run harita -- <ad>` eksik `.gtd` için "Kaynak yok" uyarısı verip duruyor. Kapı listesinde gri gösterme `[ ]` arayüz tarafı (müdür/ross).
- [x] **H-4 okunamayan 6 `.gtd`:** ikinci başlık biçimi çözüldü, hepsi okunuyor (`formatlar/model.md`).
- [x] **H-5 `smd.md` x/z notu:** yalnız `moradon`, `moradon_xmas`, `bossmode` devrik; geri kalan eşleşenler aynı sırada (düzeltildi).
- [ ] **Karar (müdür/kullanıcı):** client `Zones` tablosu bölge 75 için `itemzone_a.gtd` (sunucu `.smd`'siyle %13), 51-55/92 için `clanfight_b/_d.gtd` (%25) gösteriyor; oysa sunucunun dosyaları client'ın `freezone_new.gtd` (%100) ve `clanfight_c.gtd` (%100) haritalarıyla örtüşüyor. Bu bölgeler oyuna alınacaksa hangi client haritası kullanılacak?
- [ ] **Karar:** `eslantzone` için `k_eslant.smd` mi `e_eslant.smd` mi (bölgeye göre; yükseklikleri aynı, kapı listeleri farklı)? Tablo yok, bu yüzden `eslantzone` için sunucu verisi yazılmaz.
- [ ] **Sonra bakılacak:** `.lilith` şifreli client haritaları (bölge 21-24, 71, 109, 112, 114) hâlâ okunmuyor; `freezone_a` ailesindeki bozuk üçgenlerin nedeni (dosya bozulması mı?) ve sunucuya etkisi doğrulanmadı; `freezone_b` ve `newfreezone_b` eşleşmesi %50,9 (eşiğin hemen üstünde); bölge 63 ve 18 için `Zones.csv`'de iki satır var, client'ın hangisini kullandığı doğrulanmadı.

## Güncelleme (2026-11-19, altıncı): Korece yasağı, kilit, NPC listeleri
- [x] **Oyunda Korece yazı görünmez (ces kararı).** Ross'un bekleyen sorusu (kapı duyuruları İngilizce mi Korece mi) cevaplandı: İngilizce. Kapı adı/duyurusu client'ta `sunucu.json`'daki İngilizce metinden gelir (`main.ts` `kapiMetinleri`); ASCII dışı ya da bozuk her yazı `yalnizAscii` ile elenir. `ikili.ts` okuyucusuna dokunulmadı (sunucu yazıları windows-1252 çözülüyor; Korece görünmesin diye CP949'a çevrilmedi). `[ ]` Eşya/NPC açıklamalarında bozuk metin ross ve bugger'a bildirildi (UI/veri taramasında ayıklanacak).
- [x] **Tarayıcı kilidi genişledi:** sağ tık menüsü yazı kutularında da kapalı; F12, Ctrl+Shift+I/J/C engelli (tarayıcı menüsünden açılan araçlar engellenemez). F5 açık. `client/scripts/tarayiciKilidiTesti.mjs` güncellendi.
- [x] **NPC listeleri:** `node araclar/oyun/harita-klasoru.ts` yeniden çalıştırıldı (`harita/*` npc/magaza/drop CSV'leri), `luferson/` CSV'lerinde "Aurora" → "GM Market". ross, fast ve bugger bilgilendirildi.
- [x] GameServer yeniden başlatıldı (22:50): ganimet/tarif/NPC adı değişiklikleri sunucuda geçerli.

## Güncelleme (2026-11-20): /swap, silah sınıfları, ATAKUM ve kalın ipucu
- [x] **`/swap` düzeltildi:** portal için eklenen "mevcut karakteri sakla" satırı `/swap`'ın hedef karakterini eziyordu (hep aynı karaktere dönülüyordu); artık hedef zaten bırakılmışsa ezilmez (`main.ts` `haritayaGec`).
- [x] **Silahlar sınıfa özel:** `ITEM.Class` silahlarda 0'dı (herkes giyiyordu; Warrior, Mage asası takıyordu). Eşleme: hançer/yay/tatar yayı = Rogue; kılıç/balta/gürz/mızrak = Warrior; asa (110) = Mage; Priest topuzu (181) = Priest (`araclar/sunucu/silah-sinifi.sql`, yedek `ITEM_SINIF_YEDEK_20261120`). Zırhlar zaten sınıf kısıtlıydı; kalkan ve takılar herkese açık. İpucunda meslek satırı için `tum.json` da güncellendi (`tumEsyalar.ts`). **Sunucu yeniden başlatılınca geçerli** (kingces oyundaydı).
- [ ] **ross'a verildi:** (A) eşya ipucu yazısı kalın; (B) ID/şifre sonrası "ATAKUM" server ekranı → (karakter yoksa ırk seçimi → karakter oluşturma) → animasyonlu karakter ekranı → Start/Enter ile karakter yürür + loading ekranı.

## Arazi karo taraması (fast, 2026-11-20): yollardaki bozuk karolar
Kullanıcı: "haritada hâlâ bozuk karolar var, özellikle yollarda". Rapor: `docs/raporlar/2026-11-20-karo-taramasi-fast.md`.
- [x] **Kök neden:** shader'daki karo yön eşlemesi ("yön numarası = dönüşüm numarası") yanlıştı; orijinal `N3Terrain` yön tablosu aynen kullanılınca yollar kesintisiz çıkıyor. 58 haritanın hepsinde ölçüldü: orijinal tablo hemen her haritada daha az bozuk dikiş veriyor. Gerçek client'ta (Luferson, Moradon, El Morad) ekran görüntüsüyle doğrulandı.
- [x] Araçlar: `araclar/harita/karo-denetim.ts` (yukarıdan çizim + dikiş ölçümü), `karo-tara.ts` (58 harita: `.gtt` konumları, karo çözümü, tablo tutarlılığı, dikişler), `client/scripts/arazKarsilastir.mjs` (aynı noktadan ekran görüntüsü, `?dokuv=` kipleri); test `karo-denetim.test.ts` (shader tablosu kaynakla aynı kalmalı).
- [x] `cli.ts` kuşbakışı önizleme (`--onizleme`) da aynı yanlış tabloyu kullanıyordu; orijinal tabloya bağlandı.
- [ ] **Veri eksikleri (düzeltilemez):** `Worldwar.gtd` `dtex\04el_ground_0.gtt` dosyasını istiyor ama client'ta yok (3 karo gri); `itemzone_a.gtd` karo 153-156 kaynak dosyada baştan sona sıfır (orijinalde de siyah; 504 köşe); `bossmode`/`dungeon*`'daki siyah `invisible__0.gtt` karoları kasıtlı. Bu haritalar oyunda değil.
- [ ] Sonra: `.tlt` gölge katmanı (client'ta yok), uzakta renk haritasına geçiş, `Terrain_Base.bmp` çarpımı (bkz. `luferson/arazi-doku-notlari.md` bölüm 5).

## Canavar donması (2026-11-20, ces: "bir anda duruyorlar, birkaç sn sonra yürüyorlar")
- Ölçüm (`client/scripts/canavarDurmaTesti.mjs`, test karakteri El Morad'da, 45 sn): **client kare takılması yok** (500 ms üstü kare aralığı 0), sorun client'ta değil. Sunucu hareket paketleri canavar başına ~1 sn'lik kısa bir adım (3–4 m) ve ardından 1,5–6 sn boşlukla geliyor; 45 sn'de 16–24 donma olayı, 5 canavar aynı anda duruyor.
- Kök neden (sunucu kodu `Npc.cpp` RandomMove/NpcStanding + `NpcThread.cpp`): gezinen canavar ±hız metre içinde rastgele bir hedefe 1 sn'de gider (`SendMoveResult` hız = mesafe) ve `K_MONSTER.sStandtime` kadar (1871 canavarda **3000 ms**) hareketsiz kalır; oyuncu görüş alanında yoksa hiç hareket etmez (`GetUserInView`). Önceki "canavar donması" düzeltmesi (hız-0 paketi, 2026-11-17) client tarafıydı ve duruyor.
- [x] Düzeltme: `araclar/sunucu/canavar-bekleme.sql` bekleme süresi 3000–5000 ms olan 2.132 canavar için **1500 ms** (yedek `K_MONSTER_STANDTIME_YEDEK_20261120`; geri almak: yedekten `UPDATE`). 1000 ve 10000 ms'lik özel canavarlara dokunulmadı. GameServer yeniden başlatıldı.
- [ ] Orijinal oyuna sadakat notu: bu davranış (kısa adım + 3 sn bekleme) özgün veridir; kısaltma ces isteğiyle yapıldı. İstenirse yürüme adımı uzatılabilir (kod gerekir) ya da süre 1000/2000'e ayarlanır.
- [x] **Özel droplar (ces, 2026-11-20)** (`araclar/sunucu/ozel-droplar-20261120.sql`; yedek `K_MONSTER_ITEM_OZEL3_YEDEK_20261120`): Werewolf (500/530/550/9318) %5 → grup 9101'den biri (379221000 Upgrade Scroll, 810582000 Two-Handed Sword +8, 810584000 Bow +8, 810587000 Wood Staff +8, 810590000 Maul +8; +8'ler ces'in açık isteği, "+6 üstü düşmesin" kuralının istisnası); Orc Watcher (1671/1697/9773) %5 → 379016000 Upgrade Scroll; Bandicoot ailesi (adında Bandicoot, 12 canavar) → 379221000 Upgrade Scroll (Low Class). **Teyit bekliyor:** (1) Werewolf maddesinde yazı "Middle Class" ama numara 379221000 (= Low Class); Middle Class numarası 379205000, numara esas alındı. (2) Bandicoot "50 öldürmede bir %20": 50'de bir = %2 olduğundan **%2** yazıldı (%20 istenirse `sPersent` 200 → 2000). GameServer yeniden başlatılınca geçerli.

## devnotes ilk 5 görev (2026-11-20)
- [x] **1. +N eşya statları:** DB'de +N satırında savunma/saldırı/dayanıklılık ve stat şartı seviyeyle artıyor (Small Shield: +3 → Ac 49 / Str 61, +6 → Ac 64 / Str 67, +9 → Ac 97); client ipucu taban eşyanın değerini gösteriyordu. İpucu artık her +N için gerçek değeri gösterir (`ek.json` `deger` alanı, 91.185 eşya; `veri.ts` `esyaDegeriUygula`). **Önceki "stat şartını ipucuna indir" işlemi geri alındı** (72.771 satır özgün değerine döndü; `mor-esya-giyilebilir.ts` aracı silindi). Sonuç: yüksek +N eşya yüksek stat ister (orijinal kural); şart artık ipucunda doğru görünür.
- [ ] **2. N tuşu yama notları** ve **3. F kısayolu kaldırma:** ross'a verildi.
- [x] **4. Slotlar yakınlaştı:** birden çok canavarlı gezinen slotlarda doğma yarıçapı (`K_NPCPOS1098.iRange`) %60'a indirildi, en az 3 m (1.170 slot; Luferson/El Morad ortalama 10 → 6 m). `araclar/sunucu/slot-yakinlastir.sql`, yedek `K_NPCPOS1098_RANGE_YEDEK_20261120`. GameServer yeniden başlatılınca geçerli.
- [x] **5. Yığın adedi:** ipucu başlığında "(N)" yok (`esyaBilgisi.ts`).
- [x] **Özel drop düzeltmesi (ces, 2026-11-20):** Werewolf grubu 9101'de ilk eşya 379221000 yerine **379205000 Upgrade Scroll (Middle Class)**; Bandicoot ailesi (13 slot) 379221000 Upgrade Scroll (Low Class) oranı **%20** (`sPersent` 2000). Önceki "teyit bekliyor" maddesi kapandı. GameServer yeniden başlatılınca geçerli.

## devnotes 7-10 (2026-11-20)
- [x] **10. Başlangıç National Point:** `USERDATA.Loyalty` sütun varsayılanı 501 → **500** (`araclar/sunucu/baslangic-np-500.sql`); yeni karakterler 500 ile başlar, mevcut karakterlere dokunulmadı. Gerçek karakter oluşturmayla uçtan uca denenmedi (varsayılan kısıt + `CREATE_NEW_CHAR` USERDATA.Loyalty'yi yazmıyor).
- [ ] 7 (parti listesi/P kısayolu), 8 (HP etiketi mavilik), 9 (Mage baskın stat Int + Magic Power): ross'a verildi.

## Admin karakterine giriş (2026-11-20)
- Neden: admin karakterinde veri/sunucu hatası yok (admin USERDATA satırı bir test karakterine kopyalanıp giriş denendi: sorunsuz). Sunucu **aynı hesabın ikinci oturumunu reddediyor** ("This account is already in the game"): `admin` hesabı hem `kingces` hem `admin` karakterini taşıyor; `kingces` oturumu açıkken (başka sekme ya da `/swap`/portal yenilemesinde eski oturum henüz kapanmamışken) `admin`e giriş bu hatayla düşüyor.
- [x] Düzeltme (`girisEkrani.ts` `girisYap`): `/swap` ve portal/otomatik girişte bu hata gelirse client "Waiting for the previous session to close…" yazıp eski oturum kapanana kadar 2,5 sn arayla (en çok 12 kez) yeniden dener. Test (test hesabıyla, ikinci sekme açıkken): eski oturum kapanınca ikinci giriş otomatik tamamlandı. **İki sekmede aynı hesapla elle giriş** hâlâ reddedilir (sunucu kuralı); önce diğer sekmeyi kapatın ya da aynı sekmede `/swap admin` kullanın.

## Bölge → harita eşlemesi, tüm haritalar (fast, 2026-11-20; müdür/ces: "admin her haritada dolaşabilsin")
Ayrıntı: `docs/raporlar/2026-11-20-bolge-haritalari-fast.md`.
- [x] 77 sunucu bölgesinden 71'i client haritasına eşlendi (47 tam, 24 görsel), 42 ayrı harita dönüştürüldü (`donusturulmus/web/harita/`), hepsi tarayıcıda açıldı. Eşleme: `donusturulmus/web/harita/bolgeler.json`; `haritalar.ts` okuyor (elle 4 harita korundu). Araçlar: `araclar/harita/bolge-disa-aktar.ps1`, `bolge-tara.ts [--donustur]`; test `bolge.test.ts`, `client/scripts/haritaAcmaTesti.mjs`.
- [ ] **Eksik 6 bölge:** 65 ve 109 (Moradon War: `BattleZone_f.gtd` yok / `moradonwar_gtd.lilith`), 67 (`battlezone_67.gtd` yok), 88 (`LK_war_a01.gtd` yok), 71 (Colony Zone: `Freezone_b.lilith`), 112 (Folk War: `folk_war.lilith`). `.lilith` biçimi okunamıyor (eski karar: bilinmeyen biçim).
- [ ] **Görsel bölgeler (24):** çarpışma/kapı yok; ızgara boyu farklı olanlarda sunucu koordinatı haritaya uymayabilir (Felankor, Delos Basement, Oreads, Ronark Land Base, Chaos Dengueon, Party War, Dungeon Defence, Border Defance War, Snow War, Clan War Ronark…). Gerçek ışınlanma testi müdürde; harita dışında doğan karakter olursa bu bölgelere bakılacak.
- [ ] **Karar:** Eslant (11–16) iki .smd'den Karus'unkini (`k_eslant`) kullanıyor; Elmorad tarafının kapı listesi için `e_eslant` mi (ya da birleştirme) — ces'e sorulacak.
- [ ] **Performans:** `newfreezone_b` (bölge 113 Ronark Land) 1,7 milyon üçgen, ~510 MB JS belleği: zayıf makinede ağır; gerekirse nesne sadeleştirme.
- [x] **devnotes 24 (canavar hareketi):** gezinen canavarların bekleme süresi 1000–5000 ms → **100 ms** (`araclar/sunucu/canavar-bekleme-24.sql`; yedek `K_MONSTER_STANDTIME_YEDEK_24`). Ölçüm (El Morad, 40 sn, 24 canavar): hareket paketi 691 (1,5 sn bekleme) → **1.539**; canavarlar neredeyse sürekli hareket ediyor. 1 sn'den uzun duran olay sayısı hâlâ ~100 (oyuncu görüş alanı dışındaki canavarlar sunucuda hareket etmez, bazı adımlar kısa). Çok hızlı görünürse 300–500 ms'e çıkarılır.
- [ ] devnotes 23 (yama notları Türkçe): bekliyor.
- [x] **devnotes 25 (uyumsuz eşya giyince eldeki düşüyor):** iki elli silah (ör. Mage asası) giyilirken client önce öbür eldeki eşyayı çantaya alıyor, sonra sunucu asayı sınıf şartı yüzünden reddediyordu. Artık giymeden önce sınıf/seviye/stat şartı denetlenir (`main.ts` `giyilemezNedeni`; +N eşyada gerçek değerlerle) ve sebep sohbet/bilgi satırına yazılır ("You cannot equip X: it can only be used by the Mage class."); eldeki eşyaya dokunulmaz. Çift tık, sağ tık ve sürükle-bırak yolları. GM kısıtsız.
- [ ] devnotes 23: ross'a verildi. devnotes 26: dosyada henüz yok, ces'e sorulacak.
- [x] devnotes 23: yama notları Türkçe (`yama-notlari.json`, pencere başlığı "Yama Notları"); ross oturumu kapalı olduğundan müdür yaptı.

## Canavar hareketi: kök neden ve düzeltme (2026-11-20, ces: "yapay, hepsi aynı anda duruyor, ışınlanıyor")
- **Kök neden 1 (sunucu portu):** gezinme alanı kutusu sıfır boyutlu kuruluyordu (`NpcThread.cpp` Limit Min = Max), `isInSpawnRange` hep yanlış → her gezinme adımı "doğduğu yere dön" koluna düşüp canavarı **anında ışınlıyor** ve 4–10 m/sn ile fırlatıyor, her 3. adımda eve çekiyordu.
- **Kök neden 2:** aynı slot/bölgedeki canavarlar sunucu açılışında aynı anda başlayıp aynı süreleri kullandığından **kilit adım** yürüyüp birlikte duruyordu.
- **Düzeltme** (`yamalar/gm-canavar-gezinme.patch`, GameServer yeniden derlendi): gerçek gezinme alanı (≥10 m), ışınlama kolu kapalı; yön sürekli, tek adımlık (≤4,5 m) hedefler **1–4 adımlık zincir** (adımlar `m_sSpeed` aralığında kesintisiz); doğuşta 0–6 sn rastgele gecikme, bekleme her seferinde %60–180 × `sStandtime` (1000 ms; `canavar-bekleme-dogal.sql`). Client: sunucu canavarı yönünü yumuşak çevirir (`sunucuDunyasi.ts`).
- **Ölçüm** (El Morad, 24 canavar, 30 sn; önce → sonra): ışınlanma örneği 109 → **0**; adım hızı 4–10 m/sn zıplamalar → **2,6 m/sn yürüme**; adımlar arası 1,5 sn kesintisiz, zincir sonu duruş 1,5–3 sn; canavarların ~%56'sı aynı anda hareketli, sayı sürekli değişiyor (bağımsız fazlar). Gözle doğrulama ces'te.
