# `.tlt` — zeminin hazır gölge / ışık dokuları

Her haritanın `Zones/<ad>.tlt` dosyası, zemine yarı saydam olarak serilen küçük hazır dokulardan oluşur: bina ve ağaç gölgeleri (çoğu siyah) ve bazı haritalarda renkli ışık
(elmo2004 sıcak sarı, dungeon_a kırmızı). Okuyucu: `araclar/harita/golge.ts`; test: `araclar/harita/golge.test.ts`; çizim: `client/src/dunya/arazi.ts`.
Yalnız okuma var; geri yazma aracı yok.

## Dosya düzeni (küçük uçlu / little endian)

```
int32  sürüm (0)
int32  adres[yama × yama]     yama = karo sayısı / 8; sıra px + yama*pz; 0 = o yamada doku yok

adres[i] konumunda:
  int32 adet
  adet × {
    int32 tx, tz              yama içindeki çeyrek (0 ya da 1)
    N3Texture                 aşağıda
  }

N3Texture:
  int32 ad uzunluğu, ad
  "NTF" + sürüm baytı         3; 7 = şifreli
  int32 genişlik 32, yükseklik 32, biçim 26 (D3DFMT_A4R4G4B4), mipmap 1
  piksel verisi + mipmap'ler
```

Her doku **16×16 m** (4×4 karo = yamanın çeyreği) kaplar ve kenarlarında **1 piksel pay** taşır: dokunun son iç sütunu, sağ komşusunun pay sütunuyla aynıdır.

**Dikkat:** OpenKO V1299 kodu her kaydı tek bir 4 m karoya serer. Bu dosyalarda o okuma yanlıştır (`tx`, `tz` yalnız 0 ve 1 değerlerini alır; karda kare yamalar çıkıyordu).
Ölçüm (41 harita, 61.830 doku): yan yana 46.081 çiftin ortak sütunundaki ortalama saydamlık farkı 0,004 (0–255 ölçeğinde); rastgele çiftlerde 33,5.

## Karıştırma

Orijinal client dokuyu zeminin üstüne `SRCALPHA / INVSRCALPHA` ile çizer (`N3TerrainPatch.cpp`): `sonuç = zemin·(1−a) + dokuRengi·a`. Bu hesap gama uzayında yapılır;
client'ta renk doğrusal olduğu için shader önce gama uzayına çevirir, karıştırır, geri çevirir. Gölgeler yalnız yakında çizilir: 64–96 m arasında söner.
Orijinaldeki doku × köşe rengi çarpımı ayrıca uygulanmaz (client zemini kendi ışığıyla aydınlatır).

## Dönüştürülmüş biçim

`golge.bin`: `uint16 dizin[h × h]` (h = karo sayısı / 4; satır = z; 0 = gölge yok, yoksa atlas sırası + 1), ardından `uint16` **RGBA4444** atlas (`kolon·32 × satir·32`).
Kaynak da kanal başına 4 bit olduğundan kayıp yoktur. `arazi.json`: `golge: { dosya, kolon, satir, bicim: "rgba4" }`. Client `bicim` alanı farklı olan eski çıktıyı yok sayar.

- `npm run harita <harita>` gölgeyi de yazar.
- Yalnız gölge: `araclar` klasöründe `node harita/golge.ts <harita> [--kaldir]`.
- Oyunda kapatmak: adrese `?golge=0`.

## Durum (2026-12-05)

41 haritada gölge var (toplam 128 MB, sıkıştırılmamış). `dungeon_b1th`, `dungeon_b2th`, `dungeon_b3th2015` dosyaları boş. `ronark` USKO client'ının `freezone_b.tlt` dosyasını kullanır.
