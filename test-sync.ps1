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

# STEP 1: Pastikan importUrl Airbnb sudah ke sample.ics
Write-Host "=== STEP 1: Cek Airbnb Unit 101 ===" -ForegroundColor Cyan
$otaList = Invoke-RestMethod -Uri "$base/api/units/1/ota-sources" -Method GET -Headers $headers
$airbnb = $otaList.data | Where-Object { $_.platform -eq 'airbnb' }
if (-not $airbnb) { throw "Airbnb tidak ditemukan" }
$airbnbId = $airbnb.id
Write-Host "  id=$airbnbId, importUrl=$($airbnb.importUrl)" -ForegroundColor Green
Write-Host ""

# STEP 2: Trigger sync manual
Write-Host "=== STEP 2: Trigger sync manual OTA id=$airbnbId ===" -ForegroundColor Cyan
$syncResult = Invoke-RestMethod -Uri "$base/api/sync/ota/$airbnbId" -Method POST -Headers $headers
$syncResult | ConvertTo-Json -Depth 5
Write-Host ""

# STEP 3: Cek isi export .ics (harus ada VEVENT)
Write-Host "=== STEP 3: Export .ics (harus punya VEVENT) ===" -ForegroundColor Cyan
$ics = Invoke-WebRequest -Uri "$base/ical/$($airbnb.exportToken).ics" -UseBasicParsing
Write-Host $ics.Content
Write-Host ""

# STEP 4: Status OTA source
Write-Host "=== STEP 4: Status OTA source setelah sync ===" -ForegroundColor Cyan
$otaUpdated = Invoke-RestMethod -Uri "$base/api/units/1/ota-sources" -Method GET -Headers $headers
$otaUpdated.data | Where-Object { $_.id -eq $airbnbId } | ConvertTo-Json -Depth 5
Write-Host ""

# STEP 5: Sync ulang (harus jadi "skipped", tidak dobel)
Write-Host "=== STEP 5: Sync ulang (harus 'skipped', TIDAK dobel) ===" -ForegroundColor Cyan
$sync2 = Invoke-RestMethod -Uri "$base/api/sync/ota/$airbnbId" -Method POST -Headers $headers
$sync2 | ConvertTo-Json -Depth 5
Write-Host ""

Write-Host "=== SELESAI ===" -ForegroundColor Green
