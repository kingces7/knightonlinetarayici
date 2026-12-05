# Priest skill efektleri — ara rapor (bugger, 2026-12-06)

## Sonuç
- Priest turunda **yeni kod değişikliği yok**: önceki turlardaki düzeltmelerden sonra bütün efektler bozulmadan çiziliyor.
- Skill ↔ efekt numaralarında değişiklik yok. 1298 tablosuyla farklar bizim istemcinin kendi efektleri (aşağıda).
- Sorulacak yeni karar yok.
- Kurian skill'i oyun verisinde yok.

## Skill'ler
Görüntüler: her efekt üç anda (0,1 / 0,35 / 0,9 sn). Sunucusuz çizim: efekt kendi karakterimizin ayağında oynatıldı; oyunda hedefte ya da elde görünür. 3101 (ışık büyüsü hazırlığı) 0,8 sn'de başlayan küçük bir nokta olduğu için görüntülerde yok gibi durur.

Görüntü sayfaları: [1](2026-12-06-bugger-efekt-priest/efektler-1.jpg) · [2](2026-12-06-bugger-efekt-priest/efektler-2.jpg) · [3](2026-12-06-bugger-efekt-priest/efektler-3.jpg)

### Vuruşlar
| Skill | Hedef |
|---|---|
| Stroke, Holy attack, Collision, Wrath, Tilt | 10002 |
| Shuddering, Wield, Bloody | 32059 |
| Ruin, Harsh | 32057 |
| Hellish, Collapse, Hades | 32056 |
| Raving edge | 32058 |
| Judgment | 32055 |
| Helis | 32054 |

### İyileştirme
| Skill | Hazırlık | Hedef |
|---|---|---|
| Tiny / Light / Minor / Major / Great healing, Healing; Tiny / Light / Major restore, Restore; Prayer'lar | 2601 | 601 |
| Great restore, Massive healing / restore | 2602 | 602 |
| Superior healing / restore, Group massive healing, Critical restore, Past Recovery / Restore | 2603 | 603 |
| Complete healing, Group complete healing | 2603 | 605 |
| Resurrection (love, grace, favors) | 2602 | 702 |
| Cure curse, Bless of God / Cure disease | 2701 | 32064 / 32063 |

### Güçlendirme
| Skill | Hazırlık | Hedef |
|---|---|---|
| Strength | 2601 | 3201 |
| Resist'ler, Insensibility skin / shell / armor, Grace, Brave, Strong, Bright mind | 2701 | 701 |
| Insensibility shield, Hardness, Calm mind / Insensibility barrier | 2702 | 702 / 32077 |
| Mightness, Fresh mind | 2703 | 703 |
| Insensibility protector / peel / Guard, Round Insensibility | 2703 | 32076 / 32075 / 32073 / 32075 |
| Undying / Heapness, Greatness / Massiveness | 2703 | 32065 / 32066 / 32067 |
| Imposingness, Massive Binder / Superioris | 2703 | 32068 / 32069 |
| Elysian Web | 2703 | 703 |
| Counter Curse, Curse Refraction | 2701 | 702 |
| Blasting, Wildness, Eruption | — | 701 |
| Daring | — | 10121 |
| Minak's Thorn | — | 32036 |
| Determination, Belief / Whipping | — | 32038 / 10029 |

### Saldırı büyüsü ve lanetler
| Skill | Hazırlık | Hedef |
|---|---|---|
| Light strike, Brightness, Light magic attack, Light Counter, Critical Light, Clear / Sweep mana | 3101 | 1101 |
| Malice, Confusion, Slow, Reverse life, Parasite, Massive, Sleep Wing / Carpet, Subside, Discountis | 2702 | 801 |
| Torment | 2702 | 3211 (Karus) / 3210 (El Morad) |
| Gate | 2401 | 401 |

## Görseli olmayanlar
- Absoluteness, Matchless: anlık skill, atanın efekti oynamaz ve hedef efekti yok.
- Anger Explosion oyundan çıkarıldı (kullanıcı kararı).

## 1298 tablosuyla farklar (değiştirilmedi)
| Skill | Fark |
|---|---|
| Vuruşların terfi / usta olanları (Shuddering … Judgment) | 1298'de genel vuruş kıvılcımı; bizde kendi efektleri |
| Cure curse / disease, Insensibility ve güçlendirmelerin üst kademeleri, Torment | 1298'de genel efekt; bizde kendi efektleri |
| Complete healing | 1298'de 603; bizde 605 |
| Great restore, Massive healing / restore | 1298'de hazırlık efekti eklem 1'de; bizde ayakta |
| Bazı temel skill'ler (healing, Light strike, Strength) | 1298'de aynı numarada başka skill var; karşılaştırma anlamsız |

## Açık kalanlar
- Tek mesh dokusu (`mesh_r003g`; Complete healing ve Determination) iki istemcide de yok; o parça görünmüyor.
- Efektler gerçek 1298 istemcisiyle yan yana karşılaştırılmadı.
- Grup iyileştirmesi ve diriltme efekti sunuculu oyunda denenmedi.
