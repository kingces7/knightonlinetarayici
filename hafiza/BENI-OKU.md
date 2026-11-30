# Claude ekip hafızası

Bu klasör Claude oturumlarının (müdür, bugger, bold, ross, fast) ortak hafızasıdır. E: diskinde durur ve depoyla birlikte GitHub'a gider (depo **herkese açık**).

**Kural:** Buraya şifre, e-posta ya da başka kişisel bilgi yazılmaz. Şifreler yalnız git dışı `donusturulmus/` altındaki dosyalarda durur.

Claude hafızayı `C:\Users\<kullanıcı>\.claude\projects\e--Knight-Online-Browser-Project-knightonlinetarayici\memory` adresinde arar. O adres bu klasöre bir **junction** (klasör bağlantısı) ile yönlendirilir.

## Windows yeniden kurulursa
Claude bir kez açıldıktan sonra CMD'de (yönetici gerekmez):
```
rmdir "C:\Users\%USERNAME%\.claude\projects\e--Knight-Online-Browser-Project-knightonlinetarayici\memory"
mklink /J "C:\Users\%USERNAME%\.claude\projects\e--Knight-Online-Browser-Project-knightonlinetarayici\memory" "E:\Knight Online Browser Project\knightonlinetarayici\hafiza"
```
`rmdir` yalnız boş klasörü siler. Klasör doluysa önce içindekileri buraya taşı. E: diski de kaybolursa: `git clone` ile depoyu indir, hafıza `hafiza/` içinde gelir.
