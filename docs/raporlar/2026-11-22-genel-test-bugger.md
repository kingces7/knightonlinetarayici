# Genel test turu — oyun sistemleri (bugger, 2026-11-22)

**Koşullar:** sessiz headless Edge; sunucu bağlantılı. Yalnız test hesapları kullanıldı (kotestg1–3; KoGen* karakterleri, test sonunda silindi; admin/kingces'e dokunulmadı).

**Yöntem:** Her madde Playwright ile gerçek arayüz/oyun üzerinden çalıştırıldı (`client/scripts/genel*.mjs`). Ortak yardımcılar `_genel.mjs` dosyasında: Vite HMR kapalı, böylece öteki oturumların dosya düzenlemeleri test sayfasını yenilemez.

**Düzeltme yapılmadı** (yalnız test).

## Sonuç tablosu

| Madde | Sonuç | Kanıt (kısa) |
|---|---|---|
| 1a yanlış şifre | GEÇTİ | "Wrong password." yazısı, giriş formu açık kalıyor |
| 1b ID/şifre boş | GEÇTİ | "Enter your ID and password." (ikisi boş ya da yalnız ID) |
| 1c aynı hesap ikinci giriş | GEÇTİ | 2. sayfada "This account is already in the game."; 1. oturum sürüyor |
| 1d otomatik giriş (F5) | GEÇTİ | Tek karakterli hesapta 5 sn'de oyuna giriyor. 2 karakterli hesapta seçim ekranı açılıyor (tasarım gereği) |
| 1e /swap | GEÇTİ | A→B→A geçişleri çalıştı. Olmayan karakterde "Character "X" was not found on this account." |
| 2a oluşturma: 7 ırk × geçerli sınıflar (15 kombinasyon) | GEÇTİ | Sunucu kodu 0; DB'de ırk/sınıf doğru (1/101, 2/102·104, 3/103, 4/103·104, 11/201, 12/201–204, 13/201–204) |
| 2b geçersiz ırk/sınıf | GEÇTİ | Tümü kod 2 ile reddedildi |
| 2c ulus karışımı | GEÇTİ | Karus hesabına El Morad karakteri: kod 2 |
| 2d isim kuralları | BİLGİ | Sunucu 2 ve 3 harfli adları kabul ediyor (alt sınır yalnız client'ta, 4–20). 21 harf, boşluk, #, Türkçe harf, boş ad → 5. "admin" → 3 (alınmış). "GMKoGen" ve "KoGenfuck" kabul ediliyor (yasaklı kelime/önek filtresi yok) |
| 2e aynı isim | GEÇTİ | Aynı ad ve büyük/küçük harf farklı aynı ad → 3 |
| 2f stat kuralları | GEÇTİ | Toplam >300 → 2; bir stat <50 → 11; toplam tam 300 → 0 |
| 2g / 3n karakter silme | **KALDI** | Delete → "Deleting characters is not available yet." (özellik yok). Mesaj Back düğmesinin altında kalıyor, yarısı okunmuyor |
| 3a üç tahta | GEÇTİ | Tahtlardaki ırklar 12, 13, 0 (iki karakter ve boş tahta) |
| 3b ırk/sınıf/seviye paneli | GEÇTİ | KoGenA / Level 1 / Warrior |
| 3c ◀ sol tahta / 3d ▶ boş sağ tahta | GEÇTİ | Kamera açısı −0,74 / +0,75; panel KoGenB Priest / "Empty slot" |
| 3e Create düğmesi boş tahtta | GEÇTİ | btn_yeni görünür |
| 3f boş tahtta hover ışığı | GEÇTİ | Işık şiddeti 29,9 |
| 3g boş tahta tıklama → oluşturma ekranı | GEÇTİ | Ekran açıldı (görüntü: t3_create.png) |
| 3h Create düğmesi | GEÇTİ | Oluşturma ekranı açıldı |
| 3i hover (kafa kalkar + ışık) / 3j hover bitince geri döner | GEÇTİ | Bakış 1,0 → 0,0 |
| 3k Esc / 3l Back / 3m Exit | GEÇTİ | Üçü de giriş ekranına döndürüyor |
| 3o karaktere tıklama → kalkış + oyuna giriş | GEÇTİ | 4 sn boyunca kalkış ve sec_kalk klibi oynadı, sonra oyuna girildi |
| 4a oyuna giriş | GEÇTİ | KoGenA sv1, can 39/39, (264,302) |
| 4b harita kapıları | KISMEN | Moradon'daki iki kapı listelendi (4013, 4014). **Bölgeye gerçek geçiş bu turda denenmedi** |
| 4d town | GEÇTİ | Işınlıyor ("You returned to town."). Art arda iki town'dan biri 1,2 sn beklemeyle engellendi. HP<%50'de "Caution: HP is less than 50%…" çıkıyor, ışınlanmıyor |
| 4e ölme | GEÇTİ | Sv18 canavara saldırınca 24 sn'de öldü; "You have died. / Respawn" paneli çıktı |
| 4e canlanma | GEÇTİ | "You have been revived.", can 53/53, şehir noktası (264,305). Sv3'te deneyim kaybı yok (13 → 13) |
| 5a oyuncular birbirini görüyor | GEÇTİ | 3 hesap birbirini görüyor |
| 5b chat genel / özel | GEÇTİ | "[Normal] KoGenA: …", "[Private] KoGenA: …" |
| 5b chat bağırma (Shout) | KALDI? | Mesaj B'ye ulaşmadı. Testte Shout sekmesine fareyle tıklandı; sekme seçimi doğrulanmadı. **Çıplak gözle tekrar denenmeli** |
| 5b chat parti | — | Parti kurulamadığı için denenemedi |
| 5c parti (davet/kabul/lider/atma/çıkma) | **KALDI** | Davet gönderiliyor (A'da "You invited KoGenB to a party."), ama B'ye davet ya da onay kutusu gelmiyor, parti kurulmuyor. A'ya hata da dönmüyor. 2026-11-21'de aynı akış kotest hesaplarıyla çalışıyordu |
| 5d diğer oyuncunun saldırı/skill animasyonu | — | Ölçülemedi: B'nin hedefi seçilemedi (canavar listesi gelmeden), skill de çalışmadı (aşağıdaki hata 2) |
| 6a temel saldırı | GEÇTİ | Canavar canı 28 → 21 → 14 → 8 (15 sn) |
| 6b R tuşu | GEÇTİ | Saldırı açılıp kapanıyor |
| 6c canavar ölümü + deneyim | GEÇTİ | "Carrion crawler has been defeated.", deneyim 0 → 10, "Level up!" (betikteki yanlış KALDI işaretinin düzeltilmiş hali) |
| 6d ganimet kutusu | GEÇTİ | 25 Coin, Wood Staff, Priest Cap |
| 6e alma (Hepsi) | GEÇTİ | Altın 0 → 25, çanta 0 → 2, "You obtained …" mesajları |
| 6f skill kullanımı | **KALDI** | Bütün skill'ler sunucudan ret alıyor ("The combo ended."): Stroke, Slash, Hash ve kendine Sprint (sv3 El Morad savaşçı, elde Short Sword) |
| 6f MP yetersiz | GEÇTİ | "Not enough MP." |
| 6g ganimet kutusu ömrü | GEÇTİ | Ömür 89,5 sn, kutu 93. sn'de kalkıyor |
| 6g soluma | GEÇTİ (çıplak göz önerilir) | Son saniyelerde opaklık 1 → 0,07 |
| NP | TEST EDİLMEDİ | PvP (karşı ulus) gerektiriyor |
| 7a eşya çıkar / giy | GEÇTİ | "You unequipped / equipped Short Sword." |
| 7b sınıf uyumsuz zırh | GEÇTİ | "You cannot equip Priest Cap: it can only be used by the Priest class." |
| 7b sınıf uyumsuz silah | **KALDI** (mesaj) | Wood Staff (büyücü) giyilmiyor, ama mesaj yanlış: "You cannot move the item there." |
| 7c (+N) değerleri | **KALDI** | DB'de Dagger(+5) 110110005 hasarı 22. Client'ta adı "Dagger", hasarı 6 (+0 ile aynı) |
| 7d yığın | GEÇTİ | Holy water iki kez alındı → tek yuvada x2 |
| 7e çöp / yok etme | GEÇTİ | "You destroyed Priest Cap." |
| 7f depo | GEÇTİ | Inn Hostess → Access Storage ile depo penceresi açıldı (görüntü o7_depo.png). Eşya koyma/alma bu turda denenmedi |
| 7g mağaza al / sat | GEÇTİ | "You bought Holy water for 63 Coin." ×2, "You sold Wood Staff for 94 Coin." |
| 7h tamir ücreti | **KALDI** | Dayanımı 100/5000 olan giyili Short Sword'da "This item cannot be repaired.", ücret alınmıyor |
| 8a canavar ışınlanması | **KALDI** (seyrek) | 57 canavar 60 sn izlendi. 2'si 250 ms içinde 6,7 ve 7,7 m sıçradı; geri kalanların en büyük adımı ≤0,85 m |
| 8b organik gezinme | GEÇTİ (çıplak göz önerilir) | Hepsi hareket ediyor, hareketsiz kalma oranı %35–45 |
| 8c slotlar | TEST EDİLMEDİ | Slot sınırı/yerleşimi ölçülmedi (harita oturumunun alanı) |
| 9a GM olmayan karakter /item | GEÇTİ | Eşya gelmedi. Uyarı mesajı da yok (sessiz ret) |
| 9 GM özellikleri (GM karakterle) | TEST EDİLMEDİ | Bu turda GM test karakteri açılmadı. Sunucu komut listesi (kaynak): exp, level, np, noah, item, give, zone, mon, npc, kill, tpon, goto … |
| 10 konsol | KALDI (1 kayıt) | Giriş → seçim → oyun → pencereler → yürüyüş → 30 sn boyunca tek kayıt: 1× "Failed to load resource: 404". Hangi kaynak olduğu yakalanamadı. pageerror yok |

## Bulunan hatalar (önem sırasıyla)

### 1. Parti kurulamıyor (yüksek)

**Adımlar:**
1. Aynı ulustan iki hesapla (El Morad, sv1–3) yan yana dur.
2. A, B'yi seçip Party düğmesine bas.

A'da "You invited …" mesajı çıkıyor. B'ye ne davet ne onay kutusu geliyor, parti kurulmuyor, A'ya hata da dönmüyor.

- Dün (2026-11-21) aynı akış çalışıyordu.
- O zamandan beri sunucu birkaç kez yeniden başlatıldı ve yamalar uygulandı (parti deneyim formülü dahil).

**Bakılacak yerler:**
- Sunucu: `PartyHandler.cpp` (PartyCreateRequest/PartyRequest; yeni parti-exp yaması).
- Kopru/client: `kopru/protokol/parti.ts` partiDavetiIstegi, `main.ts` partiDavetEt.

### 2. Skill'ler sunucudan reddediliyor (yüksek)

**Adımlar:**
1. Yeni El Morad savaşçısı (sv3, elde kılıç) ile bir canavarı hedef al.
2. Stroke (205001) / Slash (205003) kullan, ya da hedefsiz Sprint (205002).

Sunucu MAGIC_FAIL döndürüyor, client "The combo ended." yazıyor. MP düşmüyor, hasar yok. Hırsız (207001) da sonuç vermedi.

- Dün Stroke/Sprint çalışıyordu.
- Olası nedenler: sunucu tarafı regresyon (yeniden başlatma/yama), yeni karakterlerin skill verisi (strSkill / USERDATA_SKILLSHORTCUT) ya da `MagicInstance::IsAvailable` / `CheckSkillClass` koşulları.

### 3. Tamir çalışmıyor (orta)

**Adım:** Dayanımı düşük giyili eşyayı demircide tamir et.

"This item cannot be repaired." çıkıyor. Client'taki ekipman nesnesinde `dayanim` alanı yok (yalnız `suru` var). `tamirEt` `azami = e.dayanim ?? 0` olduğu için hep "tamir edilemez" diyor (tum.json'da Short Sword için dayanim 5000 var).

**Dosya:** `client/src/main.ts` tamirEt; sunucudan gelen ekipmanın tablo verisiyle birleştirilmesi (`dayanim` aktarılmıyor).

### 4. (+N) eşya değerleri sunucu envanterinde uygulanmıyor (orta)

**Adım:** Çantaya Dagger(+5) (110110005) koy.

Client'ta adı "Dagger", hasarı 6 (DB'de 22). +N sonekiyle adlandırma ve değer uygulaması (`esyaDegeriUygula`) sunucudan yüklenen çanta eşyalarında devreye girmiyor.

**Dosyalar:** `client/src/main.ts` / `oyun/veri.ts` (esyaBulSunucu, esyaDegeriUygula).

### 5. Seyrek canavar sıçraması (orta-düşük)

60 sn'de 57 canavardan 2'si tek seferlik 6,7–7,7 m'lik konum sıçraması yaptı. Konum düzeltmesi ya da hedef değişiminde snap olabilir.

**Dosyalar:** `client/src/oyun/varliklar.ts` / `sunucuDunyasi.ts` (ağ konumu enterpolasyonu); sunucu `gm-canavar-gezinme` yaması.

### 6. Karakter silme yok (orta; zaten görev f)

Delete düğmesi "not available yet" diyor. Mesaj Back düğmesinin altında kalıyor (yerleşim, ross).

### 7. Sınıf uyumsuz silahta yanlış mesaj (düşük)

Wood Staff savaşçıya giyilmiyor (doğru), ama mesaj "You cannot move the item there." Zırhtaki gibi "can only be used by the Mage class" olmalı.

**Dosya:** `main.ts` esyaKusan / eliHazirla (silahta `giyilemezNedeni` çağrılmadan eliHazirla başarısız oluyor).

### 8. İsim kuralları sunucuda zayıf (düşük)

Sunucu 2–3 harfli adları, "GM" önekli adları ve küfür içeren adları kabul ediyor. Client 4–20 sınırını uyguluyor, ama doğrudan protokolle aşılabilir. Yasaklı kelime listesi önerilir.

### 9. 404 kaynak (düşük)

Oyun akışında 1 adet 404 var; hangi URL olduğu bu turda yakalanamadı.

## Çıplak göz kontrolü gerekenler

- Kutu soluma animasyonu.
- Canavar gezinmesinin doğallığı.
- Bağırma (Shout) sekmesinin seçimi.
- Diğer oyuncunun skill efekti (skill hatası çözülünce).
- Delete mesajı yerleşimi.

## Test edilmeyenler ve nedenleri

- **NP:** PvP gerekiyor.
- **Bölgeye gerçek geçiş:** bu turda yalnız kapı listesi denendi.
- **GM karakter komutları:** GM test karakteri açılmadı.
- **Diğer oyuncunun ölüm animasyonu:** dün GÖREV 9'da doğrulanmıştı, bugün yeniden denenmedi.
- **Canavar slotları.**
- **Depoda eşya koyma/alma:** ayrıca `bankaSunucuTesti.mjs` mevcut.

## Ortam notları

- Test sırasında GameServer en az bir kez yeniden başlatıldı ("Connection closed by the server", "refused the login"). `_genel.mjs`'ye yeniden deneme eklendi.
- Öteki oturumların src düzenlemeleri Vite HMR ile test sayfasını yeniliyordu. `_genel.mjs`'de `@vite/client` stub'lanarak kapatıldı.
- Ortak 9333 Edge portu başka oturumlarca kullanılıyordu. Bu tur 9444/9445 portlarında, ayrı profille yapıldı.
- Hesap paylaşımı: kotestg1–3 artık fast/bold/ross'un. Bugger kotest/kotest2/kotest3 kullanacak.
