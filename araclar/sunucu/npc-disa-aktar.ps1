# Sunucu veritabanindan (SQL Server, LILITH_MYKO) bir bolgenin NPC yerlesimini JSON'a yazar.
# Kullanim (araclar klasorunde):
#   powershell -File sunucu\npc-disa-aktar.ps1 -Bolge 21 -Harita 14th_oldmoradon
# Cikti: ..\donusturulmus\web\harita\<harita>\npc.json
# NPC = sunucunun kurali: ActType >= 100 olan kayit (NpcThread.cpp), kimligi K_NPC'dedir. Numara araligi yoktur (Delos saticilari 501-528).
# Ad: 29990 (GM Market: konum satirlarinda sablonun "Zarta" adi duruyor) ve 10000-29999 disindakilerde K_NPC adi (konum tablosundaki ad eskimis olabilir: 7001 "Orc Bandit" aslinda "Teleport Gate").
param(
  [int]$Bolge = 21,
  [string]$Harita = '14th_oldmoradon',
  [string]$Sunucu = '.\SQLEXPRESS',
  [string]$Veritabani = 'LILITH_MYKO'
)
$ErrorActionPreference = 'Stop'
$depo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$hedef = Join-Path $depo "donusturulmus\web\harita\$Harita"
if (-not (Test-Path $hedef)) { throw "Harita klasoru yok: $hedef (once: npm run harita -- $Harita)" }
$cs = "Server=$Sunucu;Database=$Veritabani;Integrated Security=True;TrustServerCertificate=True"
$c = New-Object System.Data.SqlClient.SqlConnection $cs
$c.Open()
$q = $c.CreateCommand()
# Ayni haritayi kullanan oteki acik bolgeler (bolgeler.json): ana bolgede olmayan NPC'leri "ek" listesine, bulunduklari bolgelerle yazilir.
$bolgeler = Get-Content -Raw (Join-Path $depo 'donusturulmus\web\harita\bolgeler.json') | ConvertFrom-Json
$zonlar = @($Bolge) + @($bolgeler.PSObject.Properties | Where-Object { $_.Value.ad -eq $Harita } | ForEach-Object { [int]$_.Name })
$q.CommandText = @"
SELECT p.ZoneID, p.NpcID, CASE WHEN p.NpcID >= 10000 AND p.NpcID < 30000 AND p.NpcID <> 29990 THEN p.strName ELSE n.strName END AS strName, p.LeftX, p.TopZ, p.NumNPC, p.iRange, p.byDirection, p.ActType,
       n.sPid, n.sSize, n.byType, n.byGroup, n.sLevel, n.iSellingGroup
FROM K_NPCPOS1098 p JOIN K_NPC n ON n.sSid = p.NpcID
WHERE p.ZoneID IN ($($zonlar -join ',')) AND p.ActType >= 100
  AND (p.ZoneID = @z OR EXISTS (SELECT 1 FROM ZONE_INFO1098 i WHERE i.ZoneNo = p.ZoneID AND i.Status = 1))
ORDER BY CASE WHEN p.ZoneID = @z THEN 0 ELSE 1 END, p.NpcID, p.LeftX, p.ZoneID
"@
[void]$q.Parameters.AddWithValue('@z', $Bolge)
$r = $q.ExecuteReader()
$liste = @()
$ek = @()
$gorulen = @{} # "sid:x:z": ayni noktadaki yinelenen satirlar (oda kopyalari: Chaos Dungeon 1020 satir, 17 nokta) tek kez cizilir
while ($r.Read()) {
  $zon = [int]$r['ZoneID']
  $anahtar = '{0}:{1}:{2}' -f $r['NpcID'], $r['LeftX'], $r['TopZ']
  if ($gorulen.ContainsKey($anahtar)) {
    $eski = $gorulen[$anahtar]
    if ($eski.Contains('bolgeler') -and $eski.bolgeler -notcontains $zon) { $eski.bolgeler += $zon }
    continue
  }
  $kayit = [ordered]@{
    sid = [int]$r['NpcID']; ad = [string]$r['strName']; x = [double]$r['LeftX']; z = [double]$r['TopZ']
    adet = [int]$r['NumNPC']; alan = [int]$r['iRange']; yon = [int]$r['byDirection']; davranis = [int]$r['ActType']
    model = [int]$r['sPid']; boyut = [int]$r['sSize']; tur = [int]$r['byType']; grup = [int]$r['byGroup']
    seviye = [int]$r['sLevel']; satis = [int]$r['iSellingGroup']
  }
  $gorulen[$anahtar] = $kayit
  if ($zon -eq $Bolge) { $liste += $kayit } else { $kayit.bolgeler = @($zon); $ek += $kayit }
}
$c.Close()
$json = [ordered]@{ kaynak = "K_NPCPOS1098 bolge $Bolge"; npc = $liste; ek = $ek } | ConvertTo-Json -Depth 5
[System.IO.File]::WriteAllText((Join-Path $hedef 'npc.json'), $json, (New-Object System.Text.UTF8Encoding($false)))
"{0} NPC kaydi (+{1} baska bolge) yazildi -> {2}" -f $liste.Count, $ek.Count, (Join-Path $hedef 'npc.json')
