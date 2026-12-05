# Skill animasyonu, efekt ve saldırı hızı denetimi (bugger, 2026-12-05)

## Neye bakıldı
- 1328 skill (1296'sı sunucuda tanımlı), 7 oyuncu modeli (Karus 7001-7004, El Morad 7011-7013).
- Oyun tablosu (`SkillMagicTable_us`, `skill_magic_1`) ↔ orijinal istemci kaynağı (OpenKO 1299 `MagicSkillMng.cpp`, `N3FXBundleGame.cpp`) ↔ bizim client.
- Denetim betikleri: `donusturulmus/test-bugger/skill-denetim*.mjs`.

## Bulunan ve düzeltilen hatalar
| # | Hata | Kimi etkiliyordu | Düzeltme |
|---|---|---|---|
| 1 | 115 efekt dosyası hiç dönüştürülmemişti | Bütün terfi skill'leri (4 sınıf, 2 ulus) efektsiz ya da yarım | Dönüştürücü terfi sayfalarını da alıyor (31 → 150 efekt) |
| 2 | Efektlerin bir kısmında 3 boyutlu parça atlanıyordu (dosya yolu yanlış klasörü gösteriyor) | 48 efekt | Dosya, efektin kendi klasöründe aranıyor. Kalan 2 efektte parça oyun dosyalarında gerçekten yok (2203, 2303) |
| 3 | Büyü hazırlık efekti yanlış anda ve yerde: hazırlık bitince ayakta kısa bir parlama | Hazırlıklı büyüler ve oklar | Orijinaldeki gibi hazırlık başında, ellerde/gövdede; hazırlık bitince söner, yürüyünce hemen kesilir |
| 4 | Hedef efekti hep vurulanın ayağında çıkıyordu | Tabloda gövde eklemi yazan skill'ler (büyülerin ve okların çoğu) | Tablodaki eklemde (`iTargetPart`). İksirler değişmedi |
| 5 | Okun bırakılma anındaki ikinci efekt hiç oynamıyordu | Explosive shot, Viper, Ice shot, Lighting shot, Power Shot | Eklendi |
| 6 | Blade of hate / Blade of Hell: animasyon boş, karakter donuyordu | El Morad kadın ve erkek savaşçı (7012, 7013) | Silah vuruşu oynuyor. Orijinal dosyada da boş; bu **bizim kararımız** |
| 7 | Blade of hate / Blade of Hell / Berserk Echo’nun 106/206 sürümlerinde animasyon hiç oynamıyordu (client sunucudaki türe bakıyordu) | Berserker/Guardian ustaları | Orijinal gibi istemci tablosundaki türe bakılıyor |
| 8 | Binding anlıkken animasyon oynuyordu; orijinalde yok | Binding (4 kayıt) | Kaldırıldı |
| 9 | Saldırı hızı büyüleri etkisizdi (bold'un bulgusu) | Slow (%70) ve benzerleri | R vuruş aralığı = silah gecikmesi ÷ hız; vuruş animasyonu da aynı hızda |
| 10 | Başkasının bana yaptığı büyü (Slow, güçlendirme) kaydedilmiyordu; benim başkasına yaptığım bana yazılıyordu | Bütün buff/debuff'lar | Buff, kime uygulandıysa onda tutuluyor |

## Saldırı hızı: sunucu kuralları
- Sunucuya giden gecikme alanı **değişmedi**. Orijinal istemci de silahın tablo gecikmesini yollar; küçültülürse sunucu vuruşu sessizce reddeder.
- Sunucu iki R vuruşu arasında en az 0,9 sn ister. Client en az 0,95 sn bırakıyor. Yani gecikmesi 1,0 sn olan silahta hızlanma neredeyse hissedilmez.
- Gerçek sunucuda ölçüm (gecikme 2,0 sn silah): büyüsüz 2,00 sn, %130 1,54 sn, %70 2,86 sn, %400 0,95 sn; hepsinde sunucu bütün vuruşları kabul etti.
- Hızlanma büyüleri ölçümde client'a elle konarak denendi (aşağıda: parşömen kullanılamıyor).

## Sorun olmayanlar
- Hazırlık bitince ikinci animasyon: tabloda 0 (beklemeye dönüş), client aynı.
- Strength of wolf ve Gate animasyonu yalnız Karus savaşçı modelinde boş; savaşçı bu skill'leri kullanamıyor.
- Anlık güçlendirmelerde animasyon yok (orijinalle aynı). Sprint ve Defense efekt kararları korundu.

## Orijinalden bilerek ya da henüz farklı kalanlar
- Anlık güçlendirmelerde kendi efekti (ör. Defense altın parıltı) oynuyor; orijinalde oynamaz. Eski kullanıcı kararı.
- Orijinalde saldırı hızı büyü hazırlık süresini ve kombo adımını da değiştirir; uygulanmadı.
- Hız parşömenleri (Rage, Attack Speed, Madness) bu client'ta henüz kullanılamıyor.
- Büyü sunucuda erken kaldırılırsa (ör. Cure curse) client süresi dolana kadar sürdürür.
- Başka oyuncuların saldırı hızı ekranda gösterilmiyor.

## Denenmeyenler
- Efektlerin görünüşü tek tek gözle karşılaştırılmadı; yalnız rahip iyileştirmesi ekran görüntüsüyle bakıldı.
- Başka oyuncunun hazırlık efekti, gerçek Slow (iki oyuncu), ikinci ok efekti ve El Morad savaşçısının Blade of hate yedeği canlı denenmedi.
- Canavar skill'leri kapsam dışı.

## Testler
- `node --test kopru/protokol/*.test.ts`: 156/156. `tsc`: temiz.
- Tarayıcı (görünmez), gerçek sunucu: `skill-efekt.mjs` (hazırlık efekti), `saldiri-hizi.mjs` (saldırı hızı ve buff kaydı), `blade.mjs` (Blade of hate animasyonu; yakında hedef olmadığı için sunucu "failed" dedi, bu beklenen davranış).

## Kurulum notu
Dönüştürülmüş dosyalar git'e girmez. Başka bilgisayarda ya da yeni kurulumda `araclar/` içinde `npm run efekt` ve `npm run beceriler` yeniden çalıştırılmalı.
