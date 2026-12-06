$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"

# Login
$envContent = Get-Content "D:\fonder\backend\.env"
$email = ($envContent | Where-Object { $_ -match "^ADMIN_EMAIL=" }) -replace '^ADMIN_EMAIL="?', '' -replace '"?$', ''
$pass  = ($envContent | Where-Object { $_ -match "^ADMIN_PASSWORD=" }) -replace '^ADMIN_PASSWORD="?', '' -replace '"?$', ''
$loginBody = @{ email = $email; password = $pass } | ConvertTo-Json -Compress
$login = Invoke-RestMethod -Uri "$base/api/auth/login" -Method POST -Body $loginBody -ContentType "application/json"
$token = $login.data.token
$headers = @{ Authorization = "Bearer $token" }
Write-Host "Login OK" -ForegroundColor Green
Write-Host ""

# Ambil OTA list untuk unit 1 (Unit 101)
Write-Host "=== Ambil exportToken dari Unit 101 ===" -ForegroundColor Cyan
$otaList = Invoke-RestMethod -Uri "$base/api/units/1/ota-sources" -Method GET -Headers $headers
$otaList.data | ForEach-Object { Write-Host "  - $($_.platform): $($_.exportToken)" }
$airbnb = $otaList.data | Where-Object { $_.platform -eq 'airbnb' }
if (-not $airbnb) { throw "Airbnb tidak ditemukan" }
$exportToken = $airbnb.exportToken
Write-Host ""

# Akses URL export
Write-Host "=== GET /ical/$exportToken.ics ===" -ForegroundColor Cyan
$ics = Invoke-WebRequest -Uri "$base/ical/$exportToken.ics" -Method GET -UseBasicParsing
Write-Host "Status: $($ics.StatusCode)" -ForegroundColor Green
Write-Host "Content-Type: $($ics.Headers['Content-Type'])"
Write-Host ""
Write-Host "=== ISI FILE .ics ===" -ForegroundColor Cyan
Write-Host $ics.Content
Write-Host ""

# Test token salah
Write-Host "=== Test token salah (harus 404) ===" -ForegroundColor Cyan
try {
    Invoke-WebRequest -Uri "$base/ical/invalidtoken.ics" -Method GET -UseBasicParsing
    Write-Host "GAGAL: seharusnya 404" -ForegroundColor Red
} catch {
    Write-Host "OK: ditolak - $($_.Exception.Response.StatusCode)" -ForegroundColor Green
}
Write-Host ""

Write-Host "=== SELESAI ===" -ForegroundColor Green
