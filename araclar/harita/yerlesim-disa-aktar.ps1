# Sunucu veritabanindan (SALT OKUNUR) butun bolgelerin canavar/NPC yerlesimini JSON'a yazar: K_NPCPOS1098 + K_MONSTER / K_NPC.
# Kullanim (araclar klasorunde):  powershell -ExecutionPolicy Bypass -File harita\yerlesim-disa-aktar.ps1
# Cikti: ..\donusturulmus\tablolar\yerlesim-tum.json  (git'e girmez; harita/genel-tarama.ts okur)
param([string]$Sunucu = '.\SQLEXPRESS', [string]$Veritabani = 'LILITH_MYKO')
$ErrorActionPreference = 'Stop'
$depo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$c = New-Object System.Data.SqlClient.SqlConnection "Server=$Sunucu;Database=$Veritabani;Integrated Security=True;TrustServerCertificate=True;ApplicationIntent=ReadOnly"
$c.Open(); $q = $c.CreateCommand()
$q.CommandText = "SELECT p.ZoneID, p.NpcID, p.strName, p.ActType, p.LeftX, p.TopZ, p.NumNPC, p.iRange, p.RegTime, p.RegenType, p.DotCnt, CASE WHEN m.sSid IS NULL THEN 0 ELSE 1 END AS mon, CASE WHEN n.sSid IS NULL THEN 0 ELSE 1 END AS npc, ISNULL(m.sPid, n.sPid) AS model FROM K_NPCPOS1098 p LEFT JOIN K_MONSTER m ON m.sSid = p.NpcID LEFT JOIN K_NPC n ON n.sSid = p.NpcID ORDER BY p.ZoneID, p.NpcID"
$r = $q.ExecuteReader(); $l = New-Object System.Collections.ArrayList
while ($r.Read()) {
  [void]$l.Add([ordered]@{ zone = [int]$r['ZoneID']; sid = [int]$r['NpcID']; ad = [string]$r['strName']; act = [int]$r['ActType']; x = [double]$r['LeftX']; z = [double]$r['TopZ']; adet = [int]$r['NumNPC']; alan = [int]$r['iRange']; dogus = [int]$r['RegTime']; regen = [int]$r['RegenType']; nokta = [int]$r['DotCnt']; mon = ([int]$r['mon'] -eq 1); npc = ([int]$r['npc'] -eq 1); model = $(if ($r['model'] -is [DBNull]) { $null } else { [int]$r['model'] }) })
}
$r.Close(); $c.Close()
$yol = Join-Path $depo 'donusturulmus\tablolar\yerlesim-tum.json'
[System.IO.File]::WriteAllText($yol, ($l | ConvertTo-Json -Depth 4 -Compress), (New-Object System.Text.UTF8Encoding($false)))
"Yazildi: $yol ($($l.Count) kayit)"
