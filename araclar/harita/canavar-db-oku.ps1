# K_MONSTER tablosundan canavar türlerini oku (SQL Server)
$server = ".\SQLEXPRESS"
$database = "LILITH_MYKO"
$outputFile = "..\donusturulmus\duzenleyici\canavar-turleri.json"

try {
    $conn = New-Object System.Data.SqlClient.SqlConnection "Server=$server;Database=$database;Integrated Security=true;"
    $conn.Open()

    $query = @"
SELECT
    [sSid] as sid,
    [sName] as ad,
    [sLevel] as seviye,
    ISNULL([NpcQuest_ID], 0) as model
FROM K_MONSTER
ORDER BY [sSid]
"@

    $cmd = New-Object System.Data.SqlClient.SqlCommand $query, $conn
    $cmd.CommandTimeout = 30
    $adapter = New-Object System.Data.SqlClient.SqlDataAdapter $cmd
    $table = New-Object System.Data.DataTable
    $adapter.Fill($table) | Out-Null

    $result = @()
    foreach ($row in $table.Rows) {
        $result += @{
            sid = [int]$row["sid"]
            ad = [string]$row["ad"]
            seviye = [int]$row["seviye"]
            model = [int]$row["model"]
        }
    }

    $json = $result | ConvertTo-Json
    $json | Set-Content $outputFile -Encoding UTF8

    Write-Host "✓ $($result.Count) canavar türü yazıldı: $outputFile"
    $conn.Close()
} catch {
    Write-Error "SQL hatasi: $_"
    exit 1
}
