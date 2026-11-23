# Genel test turu — haritalar (fast, 2026-11-21)

Kapsam: müdürün 8 maddesi. Hiçbir düzeltme yapılmadı; yalnız ölçüm. Sessiz headless Edge, test hesabı `kotest` / karakter `KoGm` (iş bitince silindi, `kotest` hesabı 3 karakterli eski haline döndü). Commit atılmadı.

Yeni araçlar (hepsi yalnız okur): `araclar/harita/yerlesim-disa-aktar.ps1` (sunucudan SALT OKUNUR yerleşim), `genel-tarama.ts` (madde 2/3/6/8), `carpisma-uyum.ts` (madde 5), `genel-erisim.ts` (madde 4), `client/scripts/genelKapiTesti.mjs` (madde 3). Ham çıktılar `donusturulmus/tablolar/genel-tarama.json`, `carpisma-uyum.json`.

## Özet tablo

| # | Madde | Sonuç |
|---|---|---|
| 1 | 42 haritanın hepsi yükleniyor mu | **GEÇTİ** (42/42; konsol hatası 0, HTTP 4xx/5xx 0). Yükleme 1,6–11,3 sn (soğuk, headless). Siyah/mor/beyaz alan: 42 ekran görüntüsünün sayısal taramasında yok. Doku eksiği: görünür bir eksik çıkmadı (gözle kontrol önerilir) |
| 2 | Başlangıç/şehir noktaları geçerli zemin | **GEÇTİ** (93 başlangıç + 7 elle şehir noktası: harita dışı/duvar içi/suda yok). Uyarı: freezone_new başlangıcı (53,1974) harita köşesinde, ufukta boş yeşil gökyüzü şeridi (gözle) |
| 3 | Portal / kapı / ışınlanma | **GEÇTİ**, ama aşağıda 2 veri sorunu. Sol tık yeşil halka denenen 11/11 kapıda (Moradon 2, El Morad 2, Luferson 7) görünür ve kapının tam üstünde; sağ tık 11/11 listeyi açıyor, hepsi İngilizce; Moradon→Luferson, Moradon→El Morad, El Morad→Moradon bölge değişimi çalışıyor; varış noktaları geçerli; liste İngilizce; haritası olmayan "Ronark Land" gri |
| 4 | Çarpışma / Moradon / sınır | Moradon **GEÇTİ** (gerçek client 10/10 rota, 7/7 test). Sınır: client 2 m kenar payıyla durduruyor, harita dışına çıkılamıyor; GM payı 0,1 m. Otomatik erişim taraması (adım 2 m) gürültülü (her haritada yüz binlerce "≥4 m düşüş"), eyleme dönük sonuç çıkmadı |
| 5 | .smd/.opd uyumsuzluğu | **KALDI**: 12 haritada ciddi fark, listesi aşağıda |
| 6 | Canavar slotları | **KISMEN**: ölü slot 0; zeminsiz 0; ama bazı slotlar derin suda doğuyor (aşağıda) |
| 7 | Harita müziği | **GEÇTİ** (statik): oyunun yalnız 6 müzik dosyası var (1, 2, 21, 71, 75, 85). Karus/EMC/Moradon/Krowaz/Chaos haritaları doğru eşleşiyor; 71 (Ronark) haritasız. Kulakla kontrol edilmedi (test ortamı sessiz) |
| 8 | NPC konumları | **KISMEN**: 905 NPC'den 34'ü suda; 0'ı harita dışı/duvar içi (aşağıda) |

## Bulunan hatalar (önem sırasıyla)

### Y1 — Moradon kapı varış noktaları harita dışı (sunucu verisi)
Ardream/freezone/Moradon-kapıları "Moradon" bölge 21 hedefi için **yeni Moradon** koordinatlarını (817,530), (807,527), (827,528), (817,450) veriyor; bölge 21'in haritası 14th_oldmoradon (512 m). Bu kapıdan Moradon'a gelen oyuncu harita dışına düşer.
- Nerede: `freezone` kapı 7214, `freezone_new` 7114 ve 7124, `newfreezone_b` 7114 (sunucu.json kapilar). Canlı doğrulanmadı (bu haritalara giden kapı listede yok), statik.
- Çözüm yönü: hedef bölgeyi 21 yerine yeni Moradon'u kullanan bölgeye çevirmek ya da koordinatı (263,300)'e almak (SQL: müdür alanı).

### Y2 — Suya gömülü derin canavar/NPC slotları (ölçeklenmiş su ya da yanlış zemin?)
- `freezone_new` (bölge 75): 32 canavar slotu ve 31 NPC suda, derinlik 1,6–16,4 m (31'i "Saw blade" 32153, ayrıca 2 "White Shadow" NPC). Ekran görüntüsü: (826,1440) dar bir kanyonun dibinde su dolu. Ya su düzlemi çok yüksek ya da bu bir su/lav tuzağı. **Gözle kontrol gerekli.**
- `dungeon_a` (bölge 31): 12 slot suda; "Guard Tower" 6751 (479–635, 770–798) 36,6 m derinlikte. Büyük olasılıkla su ağı yanlış yükseklikte. **Gözle kontrol gerekli.**
- Sığ (≤0,6 m, sorun değil gibi): eslantzone 5 Troll, battlezone_e_fl 4 slot, 14th_oldmoradon 2 Werewolf (113,234) (134,143), battlezone_e 2 NPC.
- 14th_oldmoradon "Burns Log" 30233 (403,433): 4,1 m suda (kanal içinde, gözle).
- dungeon_b1th: 2 Cave Leech (49,49) (49,169) duvar/nesne içinde (0,4–0,5 m itilir, önemsiz).

### Y3 — Çarpışma (.smd) ile görünen nesneler (.opd) uyuşmuyor, 12 harita
Ölçüt: 2 m hücrelerde duvar hücrelerinin ortak oranı; "yalnız opd" = nesnenin içinden geçilir, "yalnız smd" = görünmez duvar. Moradon (opd'ye çevrilen) 100%, kontrol amaçlı.

| Harita | Ortak % | Yalnız opd | Yalnız smd | En yoğun bölgeler (x,z) |
|---|---|---|---|---|
| newfreezone_b (113) | 17 | 131134 | 63861 | — |
| freezone_a_event2012 / warfreezone_a_event2012 (77, 115) | 13 | 8214 | 34031 | freezone_a.smd başka haritanın |
| dungeon_a (31) | 29 | 32194 | 8902 | zemin %26 |
| in_dungeon01/02/03 | 40/40/28 | ~2200–3250 | ~1300–2060 | — |
| freezone_b (114) | 37 | 61237 | 43127 | — |
| karus2004 (Luferson, 1) | 55 | 29385 | 10246 | (1872,1200) (1776,1648) (1040,272) (1840,528) |
| dungeon_b1th | 57 | 3299 | 5585 | — |
| battlezone_d / _e / _e_fl / _b / battlezone | 58/62/52/65/69 | 4–10k | 5–9k | battlezone: görünmez duvar (80,752) (944,880) |
| eslantzone | 64 | 9286 | 5134 | (48,656) (400,976) (240,432) (624,560) |
| moradon (yeni) | 65 | 12544 | 11830 | (912,880) (848,176) (432,208) (1008,176) |
| freezone_a (Ardream) | 85 | 5552 | 1452 | (912,112) (720,848) (336,912) |
| elmo2004 (EMC) | 99 | 845 | 18 | iyi |
| war_a, bossmode, arena, dungeon_b2th | 97/98/100/73 | küçük | küçük | iyi |

Ağır etkilenen şehir haritası: **karus2004** (Luferson): 29385 hücre yalnız opd = görünen binalar/ağaçlar geçilebilir. Çözüm yönü Moradon'daki gibi `CARPISMA_OPD`'ye almak (kapı/olay verisi smd'den kalır); koordinat örneği yok, kullanıcı geri bildirimiyle ya da toplu geçişle yapılabilir. EMC (elmo2004) %99, dokunmaya gerek yok.
Ardream (bölge 72) kaldırılacaksa freezone_a/event2012 sonuçları önemsiz.

### Y4 — Ronark Land (71/109/112) haritası yok
Her şehir kapı listesinde gri satır, tıklanınca "This zone is not available yet." (bilinen eksik, bölge 65/67/88 de aynı).

### Y5 — Eslant (bölge 11–16) tek harita, iki .smd
Karus'un `k_eslant.smd`'si kullanılıyor; El Morad Eslant bölgeleri (12/15/16) kapı listesi farklı. Karar bekliyor.

### Notlar (hata değil)
- Karakter ulusu ile kapı: Karus karakter Moradon'daki El Morad kapısında "El Morad Castle" satırını görüyor (kapı listeleri ulusa göre süzülmüyor gibi) — orijinal davranışla karşılaştırıp karar (müdür).
- Heaviest haritalar: newfreezone_b 10,9 sn/501 MB JS yığını/1,7M üçgen; karus2004 9,7 sn/244 MB; freezone_new 276 MB; freezone_b 268 MB; elmo2004 227 MB. Düşük donanımda yavaş olabilir.
- Moradon (bölge 21) 14th_oldmoradon: harita müziği çalışıyor, test sessiz.

## Gözle kontrol gerekenler
1. freezone_new kanyonları (826,1440), (160,1310), (840,1430): su düzlemi gerçekten bu yükseklikte mi?
2. dungeon_a (479–635, 770–798) "Guard Tower" yeri.
3. freezone_new başlangıcı (53,1974) ufuk şeridi.
4. karus2004 (1872,1200) ve (1776,1648) bölgesi: binalar içinden geçiliyor mu?
5. 346,458 kanalında görünür çit yok (önceki rapordan).

## Yapılamayanlar / sınırlar
- Her bölgenin canlı sunucu girişi (77 bölge × giriş) yapılmadı; yalnız Moradon, EMC ve Luferson akışları canlı. Diğer bölgelerin giriş/varış noktaları statik (arazi + çarpışma + su) doğrulandı.
- Erişilebilirlik taraması (`genel-erisim.ts`): adım 2 m ve ≥4 m düşüş ölçütüyle gürültülü; sonuç raporda kullanılmadı.
- Müzik sesli doğrulanmadı.

## Ek: düzeltme turları (müdür a–f)
Ayrıntı ve doğrulama için `docs/YAPILACAKLAR.md` "Genel test sonrası düzeltmeler" bölümüne bak. Özet: (a) hata değil (GM bypass), (b) 12 kapı kaydı yamalandı (yedekli), (c) uygulanmadı (tasarım mı su hatası mı belirsiz), (d) çit eklendi, (e) 8 haritada çarpışma .opd'ye alındı.
