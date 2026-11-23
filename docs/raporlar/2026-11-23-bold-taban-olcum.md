> **Not (bold, 2026-11-23):** Bu ilk tur diğer oturumların yükü altında ölçüldü (gürültülü) ve `texSubImage2D` hakkındaki yorumu yanlıştı. Güncel sayılar ve denetim: `2026-11-23-bold-olcum-ve-denetim.md`.

# bold — Taban performans ölçümü (ilk tur)

## Ne ölçüldü
- Ortam: Edge `--headless=new --use-angle=d3d11 --mute-audio` (GPU açık), 1600x900, port 9555, Vite dev sunucusu, çevrimdışı mod (`?giris=0&sessiz`).
- Senaryo: harita aç → 4 sn ısınma → 8 sn boşta → 12 sn daire koşusu. Araçlar: `client/scripts/boldOlcum.mjs` (çok harita), `boldAB.mjs` (aynı sayfada eski/yeni karşılaştırma), `boldProfil.mjs` (CPU profili), `boldMalzeme.mjs`, `boldTuzak.mjs`, `boldSahne.mjs`, `boldGoruntu.mjs`, `boldEkranDisiTesti.mjs`.
- Henüz ölçülmedi: giriş ekranı, taht salonu, sunucu bağlantılı senaryolar (canavar kesme + skill, envanter/mağaza/GM Market, harita geçişi), 10-15 dk uzun oturum, iki hesapla ağ trafiği.

## Güvenilirlik uyarısı
`haritalar.json` turunda (12 yükleme) FPS 2,6 ile 240 arasında oynuyor ve bazı koşularda ~1000 ms'lik tek kareler var. Aynı sayfada yapılan A/B ölçümlerinde en uzun kare ~20 ms idi. Bu nedenle mutlak sayılar bu turda güvenilmez: diğer oturumların aynı GPU'yu kullanması ve yeni sekmenin arka plana düşmesi olası nedenler (doğrulanmadı). Karşılaştırmalar yalnız aynı sayfada dönüşümlü A/B ile yapıldı.

## Bulgular (önem sırasıyla)
1. **Her karede gölgelendirici yeniden hesaplanıyor.** Çift yüzlü saydam malzemelerde (nesneler, su, efektler, hedef halkası) three.js iki geçişte çiziyor ve ikinci geçişte `material.side` değiştiği için `material.version` her karede artıyor. Kanıt: `material.version` tuzağı, Moradon'da kare başına ~1380 artış; CPU profilinde `getParameters` %7,5 öz süre, `setProgram` %35 toplam süre. Yer: `src/dunya/nesneler.ts`, `su.ts`, `efekt.ts`, `main.ts` (hedef halkası).
2. **Kemik/iskelet yükü.** Moradon'da sahnede 3362 nesne, 2479 kemik, 258 iskeletli mesh (50 canavar + 26 NPC). `updateMatrixWorld`+`multiplyMatrices` ~%14 öz süre; `KarakterModeli.guncelle` toplam %11,8, `canavarlariGuncelle` %9,5.
3. **Her karede doku yükleme çağrısı:** `texSubImage2D` ~%4,4. Kaynağı bulunamadı (değişen doku sayısı 0). Muhtemelen canvas/video tabanlı bir doku. Doğrulanmadı.
4. **Yükleme süreleri:** Moradon ilk (soğuk) açılışta 22-24 sn, sonrakilerde 8-9 sn, sıcak önbellekle 2,7 sn. Harita başına ~250 istek ve 48-108 MB aktarım. newfreezone_b bu turda 4,4-6,6 sn, 327 bin üçgen, 250 doku (fast raporundaki 1,7 milyon üçgen/501 MB değerleriyle uyuşmuyor, harita sonradan değişmiş olabilir). Doğrulanmadı: yüklemenin darboğazı ağ mı, çözümleme mi.
5. **Arayüz her karede iş yapıyor:** `hud.etiketGuncelle` %2,6; `izdusum` her karede her varlık için `clone()`/`new Vector3` üretiyor (GC baskısı). Küçük ama kolay.

## Yapılan (commit edilmedi, müdür onayı bekliyor)
Ben bu mesajı almadan önce iki küçük, görsel etkisi olmayan düzeltmeyi uyguladım:
- **A. `forceSinglePass: true`** (7 malzeme, 4 dosya). Moradon, aynı sayfada dönüşümlü 3+3 koşu: ortalama FPS 71,9 → 94,3 (+%31), en kötü %1 FPS 48,1 → 64,3, p99 kare süresi 19,6 → 14,3 ms. Tuzak testi: kare başına sürüm artışı 1380 → 0. Ekran görüntüleri (başlangıç, su, animasyonlu nesne) önce/sonra gözle aynı.
- **B. Ekran dışı canavar/NPC animasyon seyreltmesi** (`karakter.ts`, `main.ts`): görüş alanı dışındakilerin animasyonu ~0,1 sn'de bir ilerler ve matris güncellenmez; ekrana girerken çizimden önce yakalanır. Aynı sayfada A/B: 84,7 → 93,8 FPS (+%11). Doğrulama: kamera 6 sn hızla dönerken 10 803 görünür canavar/NPC-kare içinde 0 "eski animasyonla çizim".
- `npx tsc --noEmit` hatasız.

Değişen dosyalar: `client/src/dunya/nesneler.ts`, `su.ts`, `efekt.ts`, `karakter.ts`, `client/src/main.ts`; yeni betikler `client/scripts/bold*.mjs`, `_bold.mjs`.

## Önerilen ama yapılmayan
- Doku yüklemesinin (bulgu 3) kaynağını bulmak.
- `izdusum`/etiket güncellemesinde nesne üretimini kaldırmak (ross'un alanı: `hud.ts`).
- Soğuk yüklemeyi kısaltmak (parça parça yükleme / önbellek) — fast ile birlikte, önce darboğaz ölçülmeli.

## Doğrulanmadı
Gerçek kullanıcı ekran kartında/görünür pencerede FPS; sunucu bağlantılı senaryolar; bellek sızıntısı; sunucu/köprü gecikmesi.
