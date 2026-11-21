# Moradon (14th_oldmoradon) köprü, merdiven, kanal ve bina sorunları — kök neden ve düzeltme (fast, 2026-11-21)

Kaynak: ces devnotes maddeleri 11, 13, 14, 19, 20 (müdür görev paketi: Görev 3 köprüler, Görev 4 merdivenler/kanal, Görev 5 bina).

## Kök neden (tek, hepsini açıklıyor)
Client'ın çarpışma verisi (`carpisma.bin`) **sunucu haritasından** (`old_moradon.smd`) yazılıyordu. Bu `.smd`, client'ın **ekranda gösterdiği nesnelerden farklı (eski) bir yerleşim**: üçgenlerin yalnız %79-83'i ortak, 2406 üçgen yalnız client'ta (`.opd`), 1692 üçgen yalnız sunucuda.
- **Köprü** (171,370): `.smd`'deki köprü gövdesi görünen köprüden ~2 kat uzun/geniş ve kaymış; yan duvarları −21…+6 m yüksekliğinde dikey kutu → köprünün iki ucunda dışarı taşan **görünmez duvar** (devnotes 11b = (167,348)-(176,356), 20 = (198,398)).
- **Merdivenler** (318,354 / 282,419): `.smd`'de merdivenlerin hiç çarpışması yok → yürüme kodu görünen merdivene "çıkamıyor" (zemin 8,7'de düz, merdiven görseli 13,5'e kadar yükseliyor), inerken/geçerken "düşüyor" (devnotes 13).
- **Kanal** (410,432 / 346,458): `.smd`'de kanal üzerindeki geçit/kaldırım zeminleri yok → karakter kanal tabanına (y 2,7; kaldırım 13,5-17) iniyor (devnotes 13/14). Orijinal `.opd`'de 346,458'de **görünmez bir bariyer** (4 üçgen, y ±5000, z≈458, x 295-377) var: orada karşıya geçiş zaten orijinalde yoktu.
- **Bina** (256,451): `.smd`'de bu binanın çarpışması yok (yalnız arka duvarın parçaları var) → içine girilebiliyordu (devnotes 19).
İstemcinin kendi `.opd` çarpışması bunların hepsini doğru içeriyor (opd 10.085 üçgen; `docs/formatlar/smd.md`'de zaten "`.smd`'den daha ayrıntılı" notu vardı).

## Düzeltme
1. `araclar/harita/eslesme.ts`: `CARPISMA_OPD = {'14th_oldmoradon'}`; `araclar/harita/cli.ts` bu haritada `carpisma.bin`'i `Zones/<harita>.opd` yüzlerinden yazar (kapı/olay verisi `sunucu.json` hâlâ `.smd`'den; harita yeniden üretilince (`npm run harita -- 14th_oldmoradon` ya da `--sadece-sunucu`) düzeltme kaybolmaz).
2. **Köprü kaplaması** (devnotes 11a): köprü gövdesi `obj_mora_bri_bd` parçasında doku listesi iki kez aynı dosya (`obj_mora_bri_wint.dxt`) + fps 10 → "animasyonlu" sayılıyor, client bunu `depthWrite:false` ile çizdiği için gövde derinlik yazmıyor ve **su yüzeyi güvertenin üstüne çiziliyordu** (güverte ortası su gibi görünüyordu). `araclar/harita/nesneler.ts`: yalnız **farklı** dokulardan oluşan listeler animasyon sayılır. Moradon'da etkilenen tek nesne bu köprü (taranan 42 haritada başka yok).
3. Yeni araçlar (hepsi `araclar/harita/`, Node'da, tarayıcıdan bağımsız): `carpisma-analiz.ts` (nokta çevresi üçgenler), `carpisma-plan.ts` (yukarıdan plan PNG: smd kırmızı/opd yeşil), `yuruyus-sim.ts` (client hareket kodu — `varliklar.ts` hareketEt/zeminBul + `carpisma.ts` — birebir), `merdiven-tara.ts`, `ulasim.ts` (erişilebilirlik + uçurum sayımı). Tarayıcı: `client/scripts/carpismaGorunum.mjs` (kamera + çarpışma kafesi fotoğrafı), `client/scripts/yuruyusDogrula.mjs` (gerçek client'ta rota testi).

## Kanıt
**1) Yukarıdan plan** (smd kırmızı, opd yeşil; 171,370 çevresi): kırmızı köprü yeşilden çok daha büyük ve kaymış; 256,451 ve 318,354'te yeşilde bina/merdiven var, kırmızıda yok.

**2) Benzetim: aynı başlangıçtan (264,302) client hareket koduyla yürünebilen alan ve uçurum (>1,5 m tek adımda düşüş) sayısı, her noktanın 12 m çevresinde:**

| Nokta | Sorun | .smd (eski) | .opd (yeni) |
|---|---|---|---|
| 167,348 / 176,356 | görünmez duvar | 6 m çevrede ulaşılan hücre 327 / 210 | 473 / 453 (açıldı) |
| 198,398 | görünmez engel + düşme | uçurum 88 | 9 |
| 318,354 | merdiven | uçurum 220, merdiven çıkılamıyor | uçurum 0, çıkılır/inilir |
| 282,419 | merdiven | uçurum 182 | 0, çıkılır |
| 410,432 | kanala düşme | uçurum **1012** | 0 (kanal tabanına inilemiyor) |
| 346,458 | kanal | uçurum 83 | 0 (bariyerde durur, y 13,5 kalır) |
| 256,451 | bina | 6 m çevrede hücre 453 (içine girilir) | 106 (girilmez) |

**3) Gerçek client'ta (headless Edge, `yuruyusDogrula.mjs`):** köprü iki yönde geçiliyor; 318,354 ve 282,419 merdivenleri çıkılıp iniliyor (y 8,7→13,5); bina merkezine üç yönden varılamıyor (smd ile doğudan varılıyordu); 346,458'de kuzey/güney yürüyüş bariyerde duruyor (y düşmüyor); 167,348 ve 198,398'de 12 yönün hepsinde 8 m yürünüyor (176,356'da 3 yönde 4-5 m: ağaç/çalı çarpışması).

**4) Görüntü:** köprü fotoğrafı (önce/sonra: `donusturulmus/`'e girmedi, geçici klasör) — güvertenin üstündeki su kalktı, kaplama kesintisiz.

**5) Test:** `araclar/harita/moradon-carpisma.test.ts` (7 test; `.smd` ile merdivenin çıkılamadığını ve binaya girilebildiğini de doğrular = kök neden kanıtı). Tüm araclar testleri 73/73, `tsc` araclar + client temiz.

## Kalan risk / yapılmayanlar
- **Görünür çit yok (devnotes 14):** 346,458'deki geçiş orijinalde görünmez bariyerle kapalı; artık karakter kanala düşmeden duruyor. İstenen "çitlerle görsel kapatma" için `nesneler.glb`'ye çit nesnesi eklemek gerekir (nesne ekleme hattı henüz yok); karar bekliyor.
- 410,432'deki kanal geçidi/ara platform için rota testi yazılmadı (yalnız uçurum 1012 → 0 ölçüldü).
- **Aynı sorun başka haritalarda olabilir:** `.smd` ↔ `.opd` üçgen örtüşmesi: karus2004 %66/41, moradon %57/54, freezone_a %58/54, dungeon_a **%17/6** (elmo2004 ve arena %100, war_a %96, battlezone %92-95). Luferson, Bifrost (dungeon_a) ve Ardream için aynı geçiş (`CARPISMA_OPD`'ye ekleme) düşünülmeli; bu görevde dokunulmadı (kullanıcı raporu yok, ayrı doğrulama gerekir).
- `.opd`'deki ±5000 m'lik bariyer üçgenleri (orijinal tasarım) korunuyor; saglamYuzler bunları bozuk saymıyor.
- Sunucu tarafı (hareket doğrulaması) yürüme konumlarını `.smd` ile denetlemiyor; sunucu hareketi etkilenmedi.
