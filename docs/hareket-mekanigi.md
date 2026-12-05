# Orijinal hareket mekaniği (OpenKO v1299 istemci kaynağından)

Kaynak: `OPENKO SRC - V1299/Client/WarFare/` — `GameProcMain.cpp` (girdi), `PlayerMySelf.cpp` (hareket), `PlayerBase.cpp` (dönüş), `GameEng.cpp` (kamera), `GameDef.h` (sabitler).

## 1. Hız
| Durum | Değer | Kaynak |
|---|---|---|
| Yürüme | **1,5 m/sn** | `MOVE_SPEED_WHEN_WALK` |
| Koşma | yürüme × **3,0** = **4,5 m/sn** | `MOVE_DELTA_WHEN_RUNNING` |
| Geri yürüme | **−1,5 m/sn** (koşuyor olsan bile hep yürüme hızı) | `MoveSpeedCalculationAndCheckCollision` |
| Buff/skill çarpanı | `m_fMoveDelta` (Sprint vb.) hız ve animasyon hızını çarpar | |
| Engele çarpma | hız 0 olur, durma paketi gider | |

## 2. Dönüş
- A/D (veya ←/→): karakter **60°/sn** döner (`RotAdd`; yaw anında uygulanır, yumuşatma yok).
- Hedefe yönelme (`RotateTo`): saniyede **270°** (`m_fRotRadianPerSec`) en kısa yoldan.
- Tıklayarak/hedefe yürürken (`TargetOrPosMove`): yön her kare **anında** hedefe çevrilir; hedefe < 0,5 m kalınca durur (canavara ise saldırı menziline girince durur ve otomatik saldırı başlar).
- Fare sol tuşu basılı tutulunca 0,1 sn sonra karakter imlecin yönüne döner ve oraya yürür.

## 3. Kamera
- Sağ tuş sürükleme: yatay `180° × dx × 0,02` kamera yaw'ı; dikey hareket zoom; imleç sürükleme sonunda eski yerine geri konur.
- Eğim (Home/End): **45°/sn**; sınır −50°…+70° (üçüncü şahısta alt sınır 10°).
- Zoom: 2 … 10 m arası (3. şahıs mesafesi `m_fOffsetVPGod`, varsayılan 7).
- Kameranın varsayılan eğimi 25°.

## 4. Sunucuya gönderim (`GameDef.h`)
- Hareket paketi (`WIZ_MOVE`): x·10, z·10, y·10 (**1,5 sn sonraki tahmini konum**), hız·10, bayrak (1 = hareket, 2 = sürekli).
- Hareket sürerken **her 1,5 sn** yeniden gönderilir; durunca ayrıca durma paketi.
- Dururken yön değiştiyse `WIZ_ROTATE` (yaw·100) **her 4 sn**.
- Hedef bilgi isteği her 2 sn.

## 5. Bizim uygulamayla fark (`client/src/main.ts`)
| Konu | Orijinal | Bizde | Durum |
|---|---|---|---|
| Koşma hızı | 4,5 | 4,5 | doğru |
| Yürüme hızı | 1,5 | 1,5 | doğru |
| Geri hız | 1,5 sabit | 1,5 sabit | doğru |
| A/D dönüş hızı | 60°/sn | 60°/sn | doğru |
| Hedefe dönüş | 270°/sn | model yumuşak döner (≈515°/sn) | küçük görsel fark |
| Hareket paketi aralığı | 1,5 sn + 1,5 sn sonraki konum | aynı | doğru |
| `WIZ_ROTATE` | dururken 4 sn'de bir | aynı, iki yönde (2026-12-05) | doğru |
| Yürürken temel saldırı | hedef menzilde ve önde (bakış · yön > 0,7) | aynı (2026-12-05) | doğru |
| Oturma (C) | saldırı durur, hedef seçili kalır | aynı (2026-12-05); C için 3 sn sınırı yok | küçük fark |
| Hedefe varma | <0,5 m | tıklanan nokta | küçük fark |
