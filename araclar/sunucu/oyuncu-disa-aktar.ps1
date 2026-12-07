# Sunucu veritabanindan (SQL Server, LILITH_MYKO) oyuncu kurallarini JSON'a yazar:
#   - LEVEL_UP: seviye basina gereken deneyim (yeniden dogus 0)
#   - COEFFICIENT: sinif katsayilari (can/mana ve vurus formulleri; sunucu kaynagi: UserHealtMagicSpSystem.cpp, UserAbilityHandler.cpp)
#   - DAMAGE_SETTINGS: hasar carpanlari (Unit.cpp CUser::GetDamage)
#   - MAGIC + MAGIC_TYPE1/4: dort sinifin temel skill sayfalari (Karus 1010-1040, El Morad 2010-2040) skill kurallari (MagicInstance.cpp ExecuteType1/ExecuteType4)
#   - MAGIC_TYPE4: yavaslatan butun skill'ler (canavarlarinki dahil)
#   - MAGIC_TYPE9: gizlenme / goz skill'lerinin turu ve suresi
#   - K_MONSTER: herhangi bir bolgede yerlesimi olan butun canavar turleri + sunucunun yerlesimsiz dogurduklari (rastgele patronlar, cagirma asasi) (client burada olmayan turu HIC cizmez)
# Kullanim (araclar klasorunde):  powershell -File sunucu\oyuncu-disa-aktar.ps1
# Cikti: ..\donusturulmus\web\oyun\oyuncu.json ve ors.json (yukseltme: NEW_UPGRADE + ITEM_UPGRADE_SETTINGS)
param([string]$Sunucu = '.\SQLEXPRESS', [string]$Veritabani = 'LILITH_MYKO')
$ErrorActionPreference = 'Stop'
$depo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$hedef = Join-Path $depo 'donusturulmus\web\oyun'
New-Item -ItemType Directory -Force $hedef | Out-Null
$c = New-Object System.Data.SqlClient.SqlConnection "Server=$Sunucu;Database=$Veritabani;Integrated Security=True;TrustServerCertificate=True"
$c.Open()
function Sorgu($sql) { $q = $c.CreateCommand(); $q.CommandText = $sql; $r = $q.ExecuteReader(); $l = @(); while ($r.Read()) { $s = @{}; for ($i = 0; $i -lt $r.FieldCount; $i++) { $s[$r.GetName($i)] = $r.GetValue($i) }; $l += $s }; $r.Close(); $l }
$deneyim = @{}
foreach ($s in (Sorgu 'SELECT level, Exp FROM LEVEL_UP WHERE RebithLevel = 0 ORDER BY level')) { $deneyim[[string]$s.level] = [int64]$s.Exp }
$katsayi = @{}
foreach ($s in (Sorgu 'SELECT * FROM COEFFICIENT')) { $katsayi[[string]$s.sClass] = @{ hp = [double]$s.Hp; mp = [double]$s.Mp; sp = [double]$s.Sp; ac = [double]$s.Ac; isabet = [double]$s.Hitrate; kacis = [double]$s.Evasionrate; kisaKilic = [double]$s.ShortSword; jamadar = [double]$s.Jamadar; kilic = [double]$s.Sword; balta = [double]$s.Axe; sopa = [double]$s.Club; mizrak = [double]$s.Spear; mace = [double]$s.Pole; asa = [double]$s.Staff; yay = [double]$s.Bow } }
$ds = @(Sorgu 'SELECT TOP 1 mondef, montakedamage, rdamage FROM DAMAGE_SETTINGS')[0]
$hasarAyar = @{ mondef = [double]$ds.mondef; canavarHasarCarpani = [double]$ds.montakedamage; rdamage = [double]$ds.rdamage }
$canavar = @(Sorgu 'SELECT m.sSid,m.strName,m.sPid,m.sSize,m.sLevel,m.iHpPoint,m.sAc,m.sHitRate,m.sEvadeRate,m.sDamage,m.sAttackDelay,m.bySpeed1,m.bySpeed2,m.bySearchRange,m.byTracingRange,m.iExp,m.iMoney,ISNULL(SUM(p.NumNPC),0) AS adet FROM K_MONSTER m LEFT JOIN K_NPCPOS1098 p ON p.NpcID=m.sSid WHERE p.NpcID IS NOT NULL OR m.sSid IN (SELECT MonsterID FROM MONSTER_BOSS_RANDOM_SPAWN UNION SELECT sSid FROM MONSTER_SUMMON_LIST) GROUP BY m.sSid,m.strName,m.sPid,m.sSize,m.sLevel,m.iHpPoint,m.sAc,m.sHitRate,m.sEvadeRate,m.sDamage,m.sAttackDelay,m.bySpeed1,m.bySpeed2,m.bySearchRange,m.byTracingRange,m.iExp,m.iMoney ORDER BY m.sLevel,m.sSid' | % { @{ sid = [int]$_.sSid; ad = [string]$_.strName; model = [int]$_.sPid; boyut = [int]$_.sSize; seviye = [int]$_.sLevel; hp = [int]$_.iHpPoint; ac = [int]$_.sAc; isabet = [int]$_.sHitRate; kacis = [int]$_.sEvadeRate; hasar = [int]$_.sDamage; gecikme = [int]$_.sAttackDelay; hizGez = [int]$_.bySpeed1; hizKovala = [int]$_.bySpeed2; arama = [int]$_.bySearchRange; izleme = [int]$_.byTracingRange; exp = [int]$_.iExp; para = [int]$_.iMoney; adet = [int]$_.adet } })
$beceri = @{}
# Temel skill sayfaları (Warrior/Rogue/Mage/Priest): El Morad 2010-2040, Karus 1010-1040; terfi sonrası (novice/master) sayfalar 1050-1129 ve 2050-2129 (ağaçlar dahil)
# Not: 108 sinif becerisinin EnName'i bozuk (mojibake); ad ASCII disiysa KrName (temiz Ingilizce) kullanilir.
foreach ($m in (Sorgu 'SELECT MagicNum, EnName, KrName, Msp, ReCastTime, CastTime, Type1, Type2, SkillLevel, Moral, Range, Skill, UseStanding, UseItem, (SELECT RTRIM(strName) FROM ITEM WHERE Num = MAGIC.UseItem) AS UseItemAd FROM MAGIC WHERE (Skill IN (1010,1020,1030,1040,2010,2020,2030,2040) AND SkillLevel > 0) OR Skill BETWEEN 1050 AND 1129 OR Skill BETWEEN 2050 AND 2129')) {
  $no = [int]$m.MagicNum
  $b = @{ no = $no; ad = $(if (([string]$m.EnName) -match '[^\x20-\x7E]') { ([string]$m.KrName).Trim() } else { ([string]$m.EnName).Trim() }); msp = [int]$m.Msp; yenidenKullanim = [int]$m.ReCastTime; seviye = [int]$m.SkillLevel; tip = [int]$m.Type1; tip2 = [int]$m.Type2; moral = [int]$m.Moral; hazirlik = [int]$m.CastTime; menzil = [int]$m.Range; sayfa = [int]$m.Skill; ayakta = [int]$m.UseStanding }
  # Cantada aranan ama harcanmayan esya (sunucu MagicInstance::ConsumeItem listesi): skill ipucunda "Gerekli esya" satiri
  if (@(370001000, 370002000, 370003000, 379063000, 379064000, 379065000, 379066000, 379069000, 379070000) -contains [int]$m.UseItem) { $b.gerekliEsya = [string]$m.UseItemAd }
  if ($b.tip -eq 1) {
    $t = @(Sorgu "SELECT * FROM MAGIC_TYPE1 WHERE iNum = $no")[0]
    $b.tip1 = @{ isabetTuru = [int]$t.Type; isabet = [int]$t.HitRate; vurus = [int]$t.Hit; ekHasar = [int]$t.AddDamage; canavarYuzde = [int]$t.AddDmgPercToNpc }
  } elseif ($b.tip -eq 2) {
    $t = @(Sorgu "SELECT * FROM MAGIC_TYPE2 WHERE iNum = $no")[0]
    if ($t) { $b.tip2v = @{ isabet = [int]$t.HitRate; hasar = [int]$t.AddDamage } }
  } elseif ($b.tip -eq 3) {
    $t = @(Sorgu "SELECT * FROM MAGIC_TYPE3 WHERE iNum = $no")[0]
    if ($t) { $b.tip3 = @{ turu = [int]$t.DirectType; ilk = [int]$t.FirstDamage; sureli = [int]$t.TimeDamage; sure = [int]$t.Duration; yaricap = [int]$t.Radius } }
  } elseif ($b.tip -eq 7) {
    $t = @(Sorgu "SELECT * FROM MAGIC_TYPE7 WHERE nIndex = $no")[0]
    if ($t) { $b.tip7 = @{ hasar = [int]$t.shDamage; yaricap = [int]$t.byRadius; sure = [int]$t.shDuration } }
  } elseif ($b.tip -eq 4) {
    $t = @(Sorgu "SELECT * FROM MAGIC_TYPE4 WHERE iNum = $no")[0]
    $b.tip4 = @{ turu = [int]$t.BuffType; sure = [int]$t.Duration; hiz = [int]$t.Speed; ac = [int]$t.AC; acYuzde = [int]$t.ACPct; saldiriHizi = [int]$t.AttackSpeed; yaricap = [int]$t.Radius }
  }
  # Gizlenme / goz skill'leri (ikinci tur de olabilir): client sag ustteki simgenin suresini buradan alir
  if ($b.tip -eq 9 -or $b.tip2 -eq 9) {
    $t = @(Sorgu "SELECT * FROM MAGIC_TYPE9 WHERE iNum = $no")[0]
    if ($t) { $b.tip9 = @{ turu = [int]$t.StateChange; sure = [int]$t.Duration } }
  }
  $beceri[[string]$no] = $b
}
# Yavaslatma (sunucu m_bSpeedAmount'u 100'un altina indiren buff turleri: 22 donma, 28 Wall of Iron, 40 Cold wave ailesi, 52). Cogu skill'de
# ikinci tur (Type2) oldugu icin beceri.tip4'e girmez. 47 = sersemletme: hizi 100'dur, client onu hiz icin degil kilitleme icin kullanir.
$yavaslatma = @{}
foreach ($s in (Sorgu 'SELECT t.iNum, t.BuffType, t.Speed FROM MAGIC_TYPE4 t JOIN MAGIC m ON m.MagicNum = t.iNum WHERE ((t.BuffType IN (22,28,40,52) AND t.Speed BETWEEN 1 AND 99) OR t.BuffType = 47) AND (m.Type1 = 4 OR m.Type2 = 4)')) { $yavaslatma[[string]$s.iNum] = @{ turu = [int]$s.BuffType; hiz = [int]$s.Speed } }
# Ors (yukseltme) kurallari -> ors.json (okuyan: kopru/protokol/yukseltme.ts orsKurali). Parsomenler ORS_PARSOMENLERI ile ayni
# (4 yukseltme, 4 element, 18 dispel, 20 enchant, 4 Reduce) + 6 taki parsomeni (379159000 birlestirme, 379160000-164000 bonus); sunucu gibi (esya, parsomen) basina ilk NEW_UPGRADE satiri; ayni hedeflere sahip esyalar tek grupta, numaralari fark olarak.
$parsomen = @(379221000, 379205000, 379016000, 379021000, 379020000, 379025000, 379214000, 379229000, 379034000, 379035000) + @((379138..379141) + (379215..379220) + (379230..379235) | ForEach-Object { $_ * 1000 })
$taki = @(379159000, 379160000, 379161000, 379162000, 379163000, 379164000)
# enchant: sunucu gibi yalniz zirh (Kind 210-240) ve kalkan (60); stat bonusu olan esyaya basilmaz
$enchant = @(379017000, 379022000, 379206000) + @((379026..379033) + (379208..379211) + (379222..379226) | ForEach-Object { $_ * 1000 })
$parsomen += $enchant + @(379019000, 379024000, 379213000, 379228000) # son dordu Reduce
$parsomen += $taki
$trina = @(0, 700002000, 352900000, 353000000, 354000000) # 0 = Trina'siz satir; 354000000 = Accessory Trina
$ayar = New-Object System.Collections.ArrayList
foreach ($s in (Sorgu 'SELECT ReqItemID1, ReqItemID2, ItemType, ItemGrade, ItemReqCoins, keGrup FROM ITEM_UPGRADE_SETTINGS')) {
  $p = [int]$s.ReqItemID1; $t = [int]$s.ReqItemID2
  if ($parsomen -contains $t) { $p, $t = $t, $p }
  if ($parsomen -contains $p -and $trina -contains $t) { [void]$ayar.Add(@($p, [int]$s.ItemType, [int]$s.ItemGrade, [int]$s.ItemReqCoins, $t, [int]$s.keGrup)) }
}
# sunucu gibi: normal pencerede taki (Kind 91-94) yok, yalniz taki parsomenleriyle
$q = $c.CreateCommand(); $q.CommandTimeout = 300
# aile sinifi (+0 esya, Num - Num % 10) ve keGrup sunucudaki AileSinifi / KeGrubu ile ayni
$aile = 'ISNULL(f.ItemClass, i.ItemClass)'
$keGrup = "CASE WHEN i.ItemType = 5 AND $aile IN (1, 2) THEN 1 WHEN i.ItemType = 5 AND $aile = 3 THEN 3 WHEN i.ItemType = 4 AND i.Kind NOT BETWEEN 91 AND 94 THEN 4 ELSE 2 END"
$q.CommandText = "SELECT i.Num, i.ItemType, i.byGrade, $aile, x.s, y.Num, $keGrup FROM (SELECT nOriginNumber o, nNewNumber n, nReqItem s, ROW_NUMBER() OVER (PARTITION BY nOriginNumber, nReqItem ORDER BY nIndex) r FROM NEW_UPGRADE WHERE nReqItem IN ($($parsomen -join ','))) x JOIN ITEM i ON i.Num = x.o JOIN ITEM y ON y.Num = x.n LEFT JOIN ITEM f ON f.Num = i.Num - (i.Num % 10) WHERE x.r = 1 AND i.ItemType IN (SELECT ItemType FROM ITEM_UPGRADE_SETTINGS) AND (x.s NOT IN ($($enchant -join ',')) OR (i.StrB = 0 AND i.StaB = 0 AND i.DexB = 0 AND i.IntelB = 0 AND i.ChaB = 0 AND i.MaxHpB = 0 AND i.MaxMpB = 0 AND i.Kind IN (60, 210, 220, 230, 240))) AND (x.s IN ($($taki -join ',')) OR i.Kind NOT BETWEEN 91 AND 94) ORDER BY i.Num, x.s"
$grup = @{}; $no = 0; $ozellik = ''; $farklar = New-Object System.Collections.Generic.List[string]
function GrubaEkle { if ($no) { $a = "$ozellik|$($farklar -join ' ')"; if (-not $grup.ContainsKey($a)) { $grup[$a] = New-Object System.Collections.Generic.List[int] }; $grup[$a].Add($no) } }
$r = $q.ExecuteReader()
while ($r.Read()) {
  $o = [int]$r[0]
  if ($o -ne $no) { GrubaEkle; $no = $o; $ozellik = "$($r[1]),$($r[2]),$($r[3]),$($r[6])"; $farklar.Clear() }
  $farklar.Add("$($r[4] - 379000000):$([int]$r[5] - $o)")
}
GrubaEkle; $r.Close()
$gruplar = @($grup.GetEnumerator() | Sort-Object Name | ForEach-Object { $p = $_.Key.Split('|'); $once = 0; $f = foreach ($e in $_.Value) { $e - $once; $once = $e }; , @($p[0], $p[1], ($f -join ',')) })
ConvertTo-Json -InputObject @{ ayar = $ayar; grup = $gruplar } -Depth 4 -Compress | Set-Content -Encoding UTF8 (Join-Path $hedef 'ors.json')
"Yazildi: ors.json (ayar: $($ayar.Count), grup: $($gruplar.Count))"
$c.Close()
$gecici = Join-Path $hedef 'oyuncu.json.yeni'
@{ deneyim = $deneyim; katsayi = $katsayi; hasarAyar = $hasarAyar; canavar = $canavar; beceri = $beceri; yavaslatma = $yavaslatma } | ConvertTo-Json -Depth 5 -Compress | Set-Content -Encoding UTF8 $gecici
# yeniKarakter bolumu olmadan client acilista cokuyor: once eklenir, sonra dosya yerine konur
& node (Join-Path $depo 'araclar\oyun\oyuncu.ts') $gecici
if ($LASTEXITCODE -ne 0) { throw 'oyuncu.ts basarisiz; eski oyuncu.json yerinde birakildi' }
Move-Item -Force $gecici (Join-Path $hedef 'oyuncu.json')
"Yazildi:$(Join-Path $hedef 'oyuncu.json') (deneyim: $($deneyim.Count) seviye, sinif: $($katsayi.Count), canavar: $($canavar.Count))"
