# Yaşayan botlar — mimari (müdür kararı, 2026-11-23)

## Kullanıcı kararları
- **50 bot**, hepsi aynı anda aktif; online oyunculardan **birebir ayırt edilemez**.
- Irk ve sınıfa **dengeli** dağılım: 25 Karus + 25 El Morad; her ulusta savaşçı 7, hırsız 6, büyücü 6, rahip 6; ırklar sınıfın izin verdiği ırklara yayılır.
- 2026-12-08: Moradon'da büyüsünler diye **10 yeni seviye 1 bot** (ulus başına savaşçı 2, diğerleri 1) → toplam **60** (30 + 30). Yeni bot ekleme: `node botlar/hesap-uret.ts --ekle`, sonra `karakter-olustur.ts --ad ...`; yalnız bunları silme: `araclar/sunucu/botlar-ek-hesap-sil.sql`.
- **Sıfırdan başlarlar:** seviye 1, **0 coin, hiç zırh/silah/eşya yok**. Doğum yeri hepsi için **Moradon**. Başka haritalara gitmek botların kendi kararı.
- Dünyayı keşfeder, canavar keserek güçlenir, birbirleriyle iletişim kurar, ticaret döngüsü oluşturur, birlikte vakit geçirir.
- **Sohbet tamamen Türkçe** (son aşama; Claude Haiku 5.5, API anahtarı ve bütçe kullanıcıdan).
- Ekip GM karakterleri (odin, ptah, varuna, amaterasu, pachamama…) dolaşıp botları gözlemler; **öğrenme eğrileri** raporlanır.

## Neden "gerçek oyuncu" botlar (sunucunun CBot sistemi değil)
Sunucudaki `BotHandler.cpp` (CBot) botları görsel sahte oyunculardır: exp kazanıp seviye atlama, ganimet toplama, NPC'den alışveriş, eşya giyme gibi oyuncu sistemleri yok. Sıfırdan büyüyen bir bot için bunların hepsi gerekir.
Bunun yerine her bot **kendi hesabı ve karakteriyle** oyun sunucusuna doğrudan TCP (15001) ile bağlanan bir Node.js istemcisidir; protokol kodu hazırdır (`kopru/protokol/*`, örnekler `kopru/src/pvp-robotu.ts`, `yuruyen-oyuncu.ts`, `oyunBaglantisi.ts`). Sunucu onları normal oyuncu sayar: bütün kurallar (exp, seviye, ganimet, para, mağaza, kapı şartları, ölüm) gerçekten işler, client'ta oyuncu gibi görünürler. Sunucu koduna yalnız botlu parti için dokunuldu (aşağıda "Parti"). CBot ileride yalnız pazar botları için düşünülebilir.

## Parçalar ve sahipleri
| Parça | Ne | Sahip | Yer |
|---|---|---|---|
| Bot yönetmeni | 50 botu başlatır, bağlantıları yönetir, kopanı yeniden bağlar; her botun "beyni" (durum makinesi) | **bugger** | `botlar/` (yeni klasör, Node + TypeScript; `kopru/protokol`'ü kullanır) |
| Hesap ve karakter üretimi | 50 hesap (TB_USER + CHECK_ACCOUNT), protokolle karakter oluşturma (`olustur.ts`), dengeli dağılım, oyuncu gibi duran adlar; başlangıçta 0 coin / eşyasız doğrulaması | **bugger** | `botlar/`, SQL `araclar/sunucu/` |
| Harita bilgisi ve yol bulma | `carpisma.bin` + arazi ile Node'da çalışan yol bulma (A*), haritanın canavar bölgeleri ve seviyeleri, kapı grafiği (hedef, seviye şartı, ücret), güvenli şehir noktaları, NPC'ler ve ne sattıkları | **fast** | `botlar/harita/` (modül) + `donusturulmus/web/botlar/harita-<ad>.json` |
| Telemetri ve öğrenme eğrileri | Her botun 30 sn'lik anlık durumu ve olayları; eğri raporları (seviye/zaman, öldürme, ölüm, coin, eşya, gezilen harita); performans (50 oyuncu: client FPS, sunucu CPU) | **bold** | yazım: `donusturulmus/botlar/kayit/*.jsonl`; rapor: `docs/raporlar/*-bold-bot-*.md` |
| Canlı izleme paneli | Kullanıcı ve GM'ler için bot listesi, seviye, harita, durum, eğriler | **ross** | `client/botlar.html` (Vite `/botlar.html`), veri: `/botlar/durum.json` |
| Koordinasyon, kararlar, commit | | **müdür** | `docs/botlar/` |

## Bot beyni (durum makinesi) — aşamalar
Her botun kişilik değerleri olur (cesaret, merak, sosyallik, sabır, açgözlülük); aynı kurallarla farklı öğrenme eğrileri çıkar.
- **Aşama 1 (önce, kullanıcı canlı görsün):** hesaplar + 50 karakter + giriş; Moradon'da doğma; çarpışmaya uyan yürüyüş; keşif (gezilmemiş yerlere gitme); en yakın uygun seviyeli canavara temel saldırı; can azalınca oturup dinlenme; ölüm → yeniden doğma; yere düşen coin/eşyayı alma; telemetri.
- **Aşama 2:** şehir döngüsü (gereksiz eşyayı satma, coin yetince iksir/ekipman alma, giyme), seviye atlayınca stat ve skill puanı dağıtma, skill kullanma.
  - Skill ve iksir (`botlar/beceri.ts`, 2026-12-07; kullanıcı: "botların hepsi skill, can potu kullanmalı"): seviyeye ve ağaç puanına göre açık en yüksek saldırı skill'i (Mage uzaktan büyü; Rogue hançerle); can %65 altında kendini iyileştirme (Priest); biten güçlendirmeyi yenileme. Savaşta can %50 altında can iksiri, mana %30 altında mana iksiri; ikisini de satıcıdan kendi coin'iyle alır (30'ar). Yok: Anger Explosion, Magic blade, ok/taş harcayan, alan, parti ve gizlenme skill'leri. Sunucu cevabı `yonetmen.log`'da `[beceri]` satırlarında.
  - Koşu hızı (2026-12-08; kullanıcı: "sprint skillerini bittikçe tekrar bassınlar"): 15 m'den uzun yola yürürken Sprint (Mage/Priest savaşçınınkini; terfili Rogue'da Swift) atar, bitince yeniler, sunucu kabul edince etki süresince hızlı koşar. Savaşta, dinlenirken ve mana %30'un altına inecekse atmaz.
  - Kaleye geçiş seviye 25'te (sunucu 20'de izin verir; seviye 23 civarında kalede uygun canavar az).
  - Parti (`botlar/parti.ts`, 2026-12-08, kullanıcı kararı): davete 1–4 sn sonra %60 evet (ölüyken hayır). Botlar arası partide en büyük seviye farkı 5 (açılırsa en yükseği ayrılır); kullanıcının davetine bu kural uygulanmaz (sunucunun ±8 kuralı geçerli). Boştaki bot "Seeking Party" listesine "Parti arıyorum" yazar. Yönetmen haritadan bağımsız 2–5'li partiler kurar (her ulusta en çok yarısı partide; davetler 6 sn arayla sırayla, çünkü partide kimse yokken gelen "hayır" sunucuda partiyi siler). Partide davet edeni izler, onun vurduğuna ve yanındaki canavara vurur; rahip üyeyi iyileştirir. 10–30 dk sonra ayrılır.
  - Toplanma (ışınlanma): botlar arası partide azınlık çoğunluğun yanına, eşitlikte (iki kişide hep) düşük seviyeli yükseğin yanına. Partide kullanıcı varsa her bot kullanıcının yanına gider, liderlik ona verilir; kullanıcı hiç taşınmaz.
  - Kullanıcıya davet (admin, admin2, batu, batu2; adlar ACCOUNT_CHAR'dan, oyundakiler CURRENTUSER'dan): partisinde yer olan bot lider uzaktan, boştaki bot yalnız 20 m yakınındayken; seviye farkı en çok 5; aynı bot 3 dk'da bir, iki bot arası 30 sn; kullanıcı partideyken yollanmaz, istemci de gelen daveti sessizce reddeder.
  - Sunucu yaması `araclar/sunucu/yamalar/bot-partisi.patch`: bot hesapları GameServer klasöründeki `KE_BOTLAR.txt` (kaynağı `araclar/sunucu/KE_BOTLAR.txt`, `hesap-uret.ts` yazar; yalnız hesap adı; değişince sunucu yeniden açılır). Taraflardan biri botsa farklı haritadan davet ve kabul serbest (etkinlik/hapis/zindan haritaları hariç). `+keyanina <ad>` yalnız botlarda: kendi partisindeki oyuncunun yanına gider, harita değişse de partide kalır; gönderen ya da hedef ölüyse hiçbir şey olmaz (bot 5 sn arayla 3 kez dener); haritanın seviye/ulus şartı geçerli. Ayrıca farklı haritadaki üye artık "menzilde" sayılmaz (deneyim/ganimet almaz). Bot içermeyen partide oyuncu harita değiştirince partiden düşer (orijinal kural).
  - Botlar kullanıcıyı takip eder (2026-12-08; kullanıcı: "harita değiştirdiğimde yanıma ışınlansınlar"; yama `parti-takip.patch`): botlu partide oyuncu olağan haritaya geçince partiden düşmez, liderlik değişmez. Parti **lideri** oyuncu ışınlanınca (başka harita, kamp geçidi ör. Raon Camp, /town, şehirde dirilme) botlar yanına gider; lider olmayan üye taşınırsa botlar gelmez. Haritanın seviye/NP/ulus şartını tutmayan bot partiden ayrılır (35 altı bot Ardream/Ronark Land’e giremez). Ölü bot dirilince yanına döner. Tarayıcı istemcisi haritalar arasında yeniden bağlandığı için liderken üye adlarını saklar ve girince tekrar davet eder (`client/src/main.ts` `partiyiGeriCagir`); botlar az önce çıkan kullanıcının davetini 2 dk içinde kesin kabul eder ve bu sürede başka partiye girmez. Partideki başka gerçek oyuncunun daveti yeniden onaylaması gerekir.
  - Av hakkı (KS yasağı, `botlar/av.ts` `AvHakki`): bot başkasının savaştığı canavarı seçmez. Kullanıcının ve partisinin vurduğu ya da ona saldıran canavara hiç vurmaz, avlandığı yerin 20 m çevresinden canavar seçmez.
- **Aşama 3:** harita geçişi (seviye ve coin şartlı kapılarla kendi kararıyla), botların birbirine yaklaşması, parti kurma, bot-bot ticaret, Türkçe sohbet.

## Kurallar
- Bot hesapları ve şifreleri depoya girmez: `donusturulmus/botlar/hesaplar.json` (git dışı).
- Botlar gerçek oyunculara saldırmaz/rahatsız etmez (PvP alanı kararı sonra). GM karakterleri gözlemcidir; botlara vurmaz.
- 50 bot bağlıyken GameServer yeniden başlatılacaksa önce yönetmen durdurulur (`botlar` durdurma betiği), sonra yeniden başlatılır.
- Her aşama sonunda standart rapor (`docs/ajanlar/RAPOR-SABLONU.md`), bold'un öğrenme eğrisi raporu ve müdür onayı.
