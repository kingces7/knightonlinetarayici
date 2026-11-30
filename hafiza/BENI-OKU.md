# Claude ekip hafızası

Bu klasör Claude oturumlarının (müdür, bugger, bold, ross, fast) ortak hafızasıdır. E: diskinde durur ve depoyla birlikte GitHub'a gider (depo **herkese açık**).

**Kural:** Buraya şifre, e-posta ya da başka kişisel bilgi yazılmaz. Şifreler yalnız git dışı `donusturulmus/` altındaki dosyalarda durur.

## Claude verisi nerede (2026-11-30'dan beri, C:'de hiçbir şey yok)
- Bütün Claude Code verisi (ayarlar, oturum kayıtları, giriş bilgisi): `E:\Knight Online Browser Project\claude-veri` (depo dışı, GitHub'a GİTMEZ; içinde giriş bilgisi var).
  Windows kullanıcı ortam değişkeni `CLAUDE_CONFIG_DIR` bu klasörü gösterir.
- Hafıza: bu klasör. `claude-veri\settings.json` içindeki `autoMemoryDirectory` ayarı buraya yönlendirir. Bağlantı (junction) yok.

## Eklentiler (2026-11-30)
`lot-map` (sohbet yanında canlı harita) ve `ponytail` (en basit çözüm kuralı; görev panosu `ledger` kapalı, C:'ye yazmasın diye) kullanıcı ayarlarında kurulu. Kaynakları `E:\Knight Online Browser Project\lot-map-main` ve `...\claude plugins\ponytail-main`; Claude bu klasörlerden okur, **silinmemeli**.

## Windows yeniden kurulursa
1. PowerShell'de (yönetici gerekmez):
   `[Environment]::SetEnvironmentVariable('CLAUDE_CONFIG_DIR', 'E:\Knight Online Browser Project\claude-veri', 'User')`
2. VS Code'u (ve Claude Desktop'ı) tamamen kapatıp yeniden aç. Gerekirse oturumu kapatıp aç.
3. E: diski de kaybolduysa: `git clone` ile depoyu indir; hafıza `hafiza/` içinde gelir. Claude'a yeniden giriş yap ve `claude-veri\settings.json`'a `"autoMemoryDirectory": "E:/Knight Online Browser Project/knightonlinetarayici/hafiza"` ekle.
