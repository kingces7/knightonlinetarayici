# Ajan ve oturum talimatları

Her ajan/oturum, işe başlarken **kendi talimat dosyasını okur**. Önce kökteki `CLAUDE.md` (proje kuralları), sonra aşağıdaki kendi dosyası.
Yeni bir ajan ya da oturum eklenince buraya bir satır ve bir talimat dosyası eklenir.

Roller ve dosya sahipliği: **`docs/ajanlar/EKIP.md`** (tek doğru kaynak).

| Ad | Ne | Talimat dosyası |
|---|---|---|
| müdür | Ana oturum: bütün projenin teknik koordinasyonu, commit kararı | `docs/ajanlar/mudur.md` |
| ross | Ayrı oturum "ross (UI)": yalnız kullanıcı arayüzü | `docs/ajanlar/ross.md` (+ `.claude/agents/ross.md`) |
| bugger | Ayrı oturum: ana oyun sistemlerini geliştirir | `docs/ajanlar/bugger.md` |
| fast | Ayrı oturum "fast (harita)": harita, canavar, NPC, görev ve drop verileri | `docs/ajanlar/fast.md` |
| bold | Ayrı oturum "bold (performans)": kod kalitesi, entegrasyon, sistemler arası uyumluluk + performans | `docs/ajanlar/bold.md` |
| hata-tarayici | Alt ajan (Claude Code çağırır): veri hata taraması | `.claude/agents/hata-tarayici.md` |
| format-cozucu | Alt ajan: okunamayan dosya formatlarını çözer | `.claude/agents/format-cozucu.md` |
| Genel ajanlar (Explore, Plan, general-purpose…) | Claude Code ile gelir | Ayrı talimat gerekmez; liste `docs/AJANLAR.md` |

Her ajan görev sonunda `docs/ajanlar/RAPOR-SABLONU.md` biçiminde standart rapor verir (değiştirilen dosyalar, yapılan işlemler, bağımlı sistemler, test sonuçları, bilinen hatalar, diğer ajanlara notlar).

Alt ajanların talimatı `.claude/agents/*.md` dosyasında durur ve çağrılınca otomatik yüklenir; aynı metni burada tekrar etmeyiz (iki kopya birbirinden ayrılır).
Ayrı oturumların (ross, bugger, müdür) talimatı bu klasördedir ve oturum açılışında elle okunur: "docs/ajanlar/<ad>.md dosyasını oku ve uygula".
