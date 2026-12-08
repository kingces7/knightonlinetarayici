# Kaynaktan derlediğimiz Myko sunucusunu (LogInServer + GameServer) yerelde başlatır. Ayrıntı: docs/sunucu-derleme.md
# Kullanım:  powershell -ExecutionPolicy Bypass -File kopru\myko-baslat.ps1
$ErrorActionPreference = 'Stop'
$run = Join-Path (Split-Path $PSScriptRoot -Parent) 'oyun-dosyalari\derleme\calistir'
if (-not (Test-Path "$run\GameServer.exe")) { throw "Derlenmiş sunucu yok: $run (docs/sunucu-derleme.md'ye bak)" }
foreach ($d in 'KO_MAIN', 'KO_GAME', 'KO_LOG') {
  if (-not (Get-ItemProperty "HKCU:\Software\ODBC\ODBC.INI\$d" -ErrorAction SilentlyContinue)) { throw "ODBC kaydı $d yok (docs/sunucu-derleme.md)" }
}
function Baslat([string]$exe, [string]$log) {
  if (Get-Process -Name ([IO.Path]::GetFileNameWithoutExtension($exe)) -ErrorAction SilentlyContinue) { "zaten çalışıyor: $exe"; return }
  # Konsol girdisi: hiçbir şey yazmayan uzun ömürlü bir boru (EOF gelmesin diye)
  # WMI ile başlatılır: süreç bu betiği çalıştıran pencereye/oturuma bağlı kalmaz (pencere kapanınca sunucu da kapanıyordu, 2026-12-04)
  $bilgi = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ ShowWindow = [uint16]0 }
  $komut = "cmd.exe /c powershell -NoProfile -Command Start-Sleep 86400 | `"$run\$exe`" > `"$run\$log`" 2>&1"
  $r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $komut; CurrentDirectory = $run; ProcessStartupInformation = $bilgi }
  if ($r.ReturnValue -ne 0) { throw "$exe başlatılamadı (Win32_Process.Create kodu $($r.ReturnValue))" }
}
# Takasa acilan esyalar sunucu okumadan once yeniden hesaplanir (olmazsa sunucu yine acilir, eldeki liste kalir)
try { & node (Join-Path (Split-Path $PSScriptRoot -Parent) 'araclar\oyun\takas-listesi.ts') } catch { "Takas listesi hesaplanamadi: $_" }
Baslat 'LogInServer.exe' 'login.log'; Start-Sleep 4
Baslat 'GameServer.exe' 'game.log'
# Otopilot (arka plandaki sekmeyi botlar gibi oynatır): ayrı süreç; açılamazsa ya da çökerse oyun ve sunucu etkilenmez
if (-not (Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -match 'otopilot\.ts' })) {
  $bilgi = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ ShowWindow = [uint16]0 }
  $r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = "cmd.exe /c node kopru\src\otopilot.ts > `"$run\otopilot.log`" 2>&1"; CurrentDirectory = (Split-Path $PSScriptRoot -Parent); ProcessStartupInformation = $bilgi }
  if ($r.ReturnValue -ne 0) { "otopilot başlatılamadı (kod $($r.ReturnValue)); oyun etkilenmez" }
}
"GameServer açılıyor (NPC'ler yükleniyor, ~20 sn)..."
Start-Sleep 22
$portlar = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { 15100, 15001 -contains $_.LocalPort } | Sort-Object LocalPort | ForEach-Object { $_.LocalPort }
"dinlenen portlar: $($portlar -join ', ')  (beklenen: 15001, 15100)"
