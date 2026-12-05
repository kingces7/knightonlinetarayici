# Görünmeyen silahlar (fast, 2026-12-05)

## Tarama sonucu: modeller eksik değil

- Ele takılabilen 60.573 sunucu eşyasından (ITEM, Slot ≤ 4) 60.572'sinin modeli bulunuyor. Kalıcı kontrol: veritabanı taramasında `DOS-17`.
- Ayrı model 1.144: hepsinde geometri ve doku geçerli; görünmez tarayıcıda ırk 7011'in eline takılıp çizildi, 17 silah türü ayrıca 7 ırkta denendi. Tamamen saydam tek model canavar silahı 910077000 (oyuncu silahı değil).
- Yerde duran ganimet, silah ne olursa olsun aynı kutu modeliyle gösterilir (silaha özel yer modeli yok; eksik dosya değil).

## Bulunan ve düzeltilen nedenler

| Neden | Oyunda görünen | Düzeltme |
|---|---|---|
| Client `WIZ_USERLOOK_CHANGE (0x2D)` paketini hiç işlemiyordu | Başka oyuncu yanınızdayken silah/zırh takınca ya da çıkarınca eski hâli görünüyordu (uzaklaşıp dönene kadar) | `paketler.ts gorunumDegisti`, `sunucuDunyasi.ts` |
| Aynı oyuncu yeniden listelenince (yeniden doğuş, bölge listesi) eşyaları yenilenmiyordu | Eski eşya kalıyordu | `sunucuDunyasi.ts gorunumUygula` |
| Silah modeli yüklenirken eşya değişirse eski istek kazanıyordu (`plugTak`) | Çıkarılan silah elde kalıyor ya da yeni silah yerine eskisi görünüyordu | `karakter.ts` |

Görünmez tarayıcıda, sunucuya bağlanmadan paketler elle verilerek doğrulandı: takma, iki ele takma, çıkarma, yüklenmeden çıkarma, art arda değiştirme. Düzeltme geri alınınca son iki durum bozuk sonuç verdi.

## Kalanlar

- **Karakter seçme (taht) ekranında silah gösterilmiyor.** Bilinen eksik; silah elde olunca oturma pozuyla uyumu ayrıca bakılmalı.
- **Symbol of Growth (820120000):** modeli yok. Silah değil, Symbol of Gladiator skill'inin harcadığı eşya; yalnız GM Market'te satılıyor.
- Gerçek sunucuda iki oyuncuyla denenmedi; paket biçimi sunucu kaynağından.
- Kostüm yuvasından yapılan değişiklikte sunucu kostüm sıra numarası yolluyor (orijinal sunucu davranışı); client'ta kostüm paneli olmadığı için şu an oluşmaz.
