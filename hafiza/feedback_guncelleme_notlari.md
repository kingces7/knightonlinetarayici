---
name: feedback-guncelleme-notlari
description: "Oyuna her güncelleme kurulunca client/src/guncellemeler.json'a kısa Türkçe not eklenir (en çok 10, en eskisi düşer); oyunun üstünde kayan yazı olarak görünür"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 0e0895b2-abe8-4b07-a07e-fcd071191dac
  modified: 2026-12-07T21:26:42.705Z
---

Kullanıcı (2026-12-08): "yapılan değişiklikleri yukarıda kayan yazı olarak birbirinin üzerine en fazla 10 adet ... 11. yi ilk kaydettiğini çıkartarak ekle. ve bu döngüyü oyuna yeni güncellemeler getirdikçe sürdürmeye devam edelim."
Kararlar: oyun ekranının üstünde (bütün oyuncular görür); içerik yalnız bizim kurduğumuz güncellemeler (editör kayıtları değil).

**Why:** Kullanıcı ve oyuncular oyuna neyin geldiğini oyunun içinden görmek istiyor.
**How to apply:** Müdür her kurulumda (sunucu exe/SQL ya da oyuncunun göreceği istemci değişikliği) `client/src/guncellemeler.json` başına `{tarih, metin}` ekler, 10'u aşarsa sondakini siler, aynı commit'e koyar. Metin Türkçe, kısa, oyuncu diliyle; orijinal adlar İngilizce kalır ([[feedback-oyun-ici-turkce]]). İç/araç işleri (editör, botlar, testler) yazılmaz.
