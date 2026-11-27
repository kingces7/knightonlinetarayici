## Görev: devnotes 26 (kalkanla saldırıda vuruş animasyonu bozuk) ve 27 (R ile süren vuruşu kesme, combo) (bugger, 2026-11-28)

Kullanıcı notları (devnotes.md): **26.** "Kalkanlı bir şekilde attack yapmak görüntü bug'ına sebep oluyor. Vuruş animasyonları buglı çalışıyor." **27.** "Attack yaparken R tuşuyla basic attack başlattığımız zaman yapılan atağın vuruş animasyonu kesilsin. Bu sayede combo mekaniğini geliştirebiliriz."

### 1. Değiştirilen dosyalar
- `client/src/main.ts` (ortak dosya, cerrahi):
  - temel saldırı animasyon döngüsü (`saldiriAnimiBaslat`, `saldiriAnimDongusu`; `saldirTik` süren vuruş klibini yeniden başlatmaz);
  - kovalama eşik payı (`KOVALAMA_PAYI` 0,6 m, `DURMA_PAYI` 0,8 m, `kovalama` durumu; canavar ve PvP dalı);
  - R'de `saldiriAniminiKes` (aç/kapa, canavar ve PvP).
- `client/src/dunya/karakter.ts` — `saldiriKlibiSuruyor()` (bir saldir0/saldir1 klibi hâlâ oynuyor mu).
- `client/scripts/kalkanSaldiriTesti.mjs` (yeni) — headless Edge (port 9463, `?sessiz`) doğrulama betiği.
- Veritabanı / sunucu: yok.

### 2. Yapılan işlemler
**Orijinal client kaynağından doğrulananlar (`OPENKO SRC - V1299/Client/WarFare`):**
- **Animasyon seçimi** (`PlayerBase.cpp` `JudgeAnimationBreath`/`JudgeAnimationAttack`, `GameDef.h` `ANI_*`):
  - Sağ elde kılıç + solda kalkan → kılıç ailesi (`ANI_SWORD_BREATH_A` 32, saldırı 33/34; ağırsa B ailesi 35–37).
  - Kalkan ailesi (`ANI_SHIELD_BREATH_A` 98, saldırı 99/100) YALNIZ sağ el boşken.
  - Bizim seçimimiz bununla zaten aynıydı; ölçümde de doğrulandı (kılıç+kalkan → silahTipi 21, kalkan → 1060).
- **Kalkan modeli** ön kola (`iJointLH2`, eklem 5) takılıyor (`PlayerBase::PlugSet`); bizde de öyleydi.
- **Sürekli saldırı:**
  - `PlayerMySelf::Tick` → `Action(PSA_ATTACK, bLooping = true)` yalnız saldırı durumunda değilken çağrılıyor.
  - `PlayerBase::TickAnimation`: klip bitince `Action(m_eStateNext = PSA_ATTACK)` yeni A0/A1 seçiyor.
  - Sonuç: vuruş klibi her zaman sonuna kadar oynuyor, vuruşlar arasında bekleme duruşuna dönülmüyor. Saldırı paketi silah aralığıyla ayrıca gidiyor.
- **R** (`CommandToggleAttackContinous` → `CommandEnableAttackContinous`): açarken de kapatırken de `Action(PSA_BASIC, …)` çağrılıyor. Bu çağrı animasyon kuyruğunu temizleyip bekleme duruşuna geçiriyor, yani süren vuruşu kesiyor. Geçiş tablosunda ATTACK→BASIC ve SPELL_MAGIC→BASIC izinli.

**Kök nedenler (ölçümle; `kalkanSaldiriTesti.mjs`, yerel mod):**
1. **Vuruş kesiliyordu:** client vuruşlar arasında aralığın son 0,4 sn'sinde `bekle`ye geçiyordu. 2,2 sn'lik `34_attack_sword0_B` vuruşu 1,14 sn aralıkta **%45'te kesiliyordu**; ölçümde her B vuruşu böyle. Bu, kalkanla oynayan Warrior'da (Short Sword + kalkan) en çok görülen durum.
2. **Titreme:** hedef menzil sınırında (5 m) hareket edince her karede "dışarıda → koş / içeride → bekle" kararı veriliyordu. İlk ölçümde ~1 sn içinde ~60 koş↔bekle geçişi kaydedildi. Canavarlar devnotes 24'ten beri neredeyse hiç durmadığı için sunucuda sık görülür.

Kalkana özgü ayrı bir hata bulunmadı. Kullanıcının gördüğü bozukluk büyük olasılıkla bu ikisi; oyunda kullanıcıyla doğrulanmadı.

**Düzeltmeler:**
- **26a:** Saldırı sürerken vuruş klibi bitmeden yenisi başlatılmıyor, bekleme duruşuna geçilmiyor. Klip bitince yeni rastgele A0/A1 başlıyor. Vuruş/paket zamanlaması değişmedi (silah aralığı).
- **26b:** Kovalamaya eşik payı eklendi:
  - menzil + 0,6 m aşılınca kovalamaya başlanıyor, menzil − 0,8 m'ye girince duruluyor;
  - kovalarken menzildeyse yürürken vuruluyor (orijinalde de hareket ederken saldırı var: üst gövde, `ANI_ATTACK_WITH_WEAPON_WHEN_MOVE`);
  - PvP dalına da aynısı uygulandı.
- **27:** R'ye basınca (aç ya da kapa) süren vuruş ya da skill animasyonu anında kesiliyor (0,05 sn geçişle bekleme duruşu) ve skill animasyon kilidi kalkıyor.
  - Saldırı açıldıysa silah aralığı uygunsa temel saldırı hemen yeni vuruşla başlıyor.
  - Büyü hazırlığı (cast), oturma, ölüm ve yürürken üst gövde vuruşu kesilmiyor.

### 3. Bağımlı olduğu sistemler
- Oyuncu modelinin numaralı klipleri (`donusturulmus/web/karakter/70xx.glb`: 33/34, 99/100, 128…).
- Skill akışı: `animKilidi` (skill animasyon kilidi; temel saldırı kilit bitene kadar bekler).
- Sunucu tarafı değişmedi; saldırı paketi aralığı aynı.

### 4. Test sonuçları
- `client`: `npx tsc --noEmit` temiz. Bu pakette `npm test` yok.
- `kopru`: `tsc` temiz, `npm test` 113/113. Botlar: 26/26.
- **`node scripts/kalkanSaldiriTesti.mjs 9463`** (headless Edge, `?sessiz`, karus2004, yerel mod; hedef uygulamanın kendi `Canavar` sınıfıyla konuldu): **SONUÇ: bütün denetimler geçti** (14/14).

  | Senaryo | Sonuç |
  |---|---|
  | A — kılıç | 7 vuruş klibi; hepsi %99–100'de bitti; kesilen 0, arada `bekle` 0 |
  | A — kılıç + kalkan | 6 vuruş klibi; kesilen 0, arada `bekle` 0 |
  | A — kalkan | 11 vuruş (99/100 Bash); kesilen 0 |
  | B — hedef 5 m ± 0,4 m'de gidip geliyor | koş↔dur geçişi **0** (öncesinde ~60/sn) |
  | C — vuruş ortasında (t = 0,87 sn) R | anında `bekle`, saldırı kapalı; R kapalıyken 1 sn yeni vuruş yok |
  | C — skill (`128_skill_sword01_A`) sürerken R | kesildi, kilit 0, saldırı açık; yeni vuruş 6 ms sonra |

  Sayfa hatası 0; Edge süreci kapandı (9463'te dinleyen yok).
- **Doğrulanmadı:**
  - Sunucuya bağlı gerçek oyunda görünüm (test hesabının şifresi yok; görsel karşılaştırma kullanıcıda).
  - Orijinal `m_iSkillStep` (çok adımlı skill combo adımı) R ile sıfırlanıyor mu: kaynakta R yalnız animasyonu kesiyor; skill adımı sayacına dokunduğu görülmedi. Bizde çok adımlı combo henüz yok (YAPILACAKLAR "Skill combo").

### 5. Bilinen hatalar
- Vuruş efekti/hasar zamanı klibin ≈%55'ine göre yalnız yeni klip başladığında ayarlanıyor. Klip sürerken gelen ikinci vuruşta sabit 0,45 sn kullanılıyor (orijinal de paketi aralıkla, animasyondan bağımsız yolluyor).
- Saldırı kapatılınca (R dışında, ör. hedef ölünce) süren klip son 0,4 sn kuralıyla eskisi gibi bitiyor; buna dokunulmadı.

### 6. Diğer ajanların dikkat etmesi gereken noktalar
- **Ortak dosya** `client/src/main.ts`:
  - yeni sabitler `KOVALAMA_PAYI`/`DURMA_PAYI`;
  - yeni fonksiyonlar `saldiriAnimiBaslat`, `saldiriAnimDongusu`, `saldiriAniminiKes`;
  - yeni durum `kovalama`;
  - R işleyicisi değişti.
- **ross:** arayüz etkilenmedi.
- **bold:** `kalkanSaldiriTesti.mjs`, `_bold.mjs`'in `edgeAc`/`haritaAc` fonksiyonlarını kullanıyor (port 9463).
- **müdür:** devnotes 26/27 için `docs/YAPILACAKLAR.md` maddesi eklenmedi (dosya senin). Kullanıcıdan oyunda kalkanla (Short Sword + kalkan) sürekli saldırı ve skill + R combo'sunu denemesi istenmeli.
