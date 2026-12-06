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

# ===== TEST 1: Create Unit 101 (single-room) =====
Write-Host "=== TEST 1: Create Unit 101 (single-room) ===" -ForegroundColor Cyan
$body = @{ propertyId = 1; name = "101"; type = "Deluxe"; capacity = 2; roomCount = 1; basePrice = 450000 } | ConvertTo-Json -Compress
$unit1 = Invoke-RestMethod -Uri "$base/api/units" -Method POST -Body $body -ContentType "application/json" -Headers $headers
$unit1 | ConvertTo-Json -Depth 5
$unit1Id = $unit1.data.id
Write-Host ""

# ===== TEST 2: Create Unit 201 (multi-room) =====
Write-Host "=== TEST 2: Create Unit 201 (multi-room, roomCount=2) ===" -ForegroundColor Cyan
$body = @{ propertyId = 1; name = "201"; type = "Suite"; capacity = 4; roomCount = 2; basePrice = 800000 } | ConvertTo-Json -Compress
$unit2 = Invoke-RestMethod -Uri "$base/api/units" -Method POST -Body $body -ContentType "application/json" -Headers $headers
$unit2 | ConvertTo-Json -Depth 5
$unit2Id = $unit2.data.id
Write-Host ""

# ===== TEST 3: List Units =====
Write-Host "=== TEST 3: List Units ===" -ForegroundColor Cyan
$units = Invoke-RestMethod -Uri "$base/api/units" -Method GET -Headers $headers
Write-Host "  Total unit: $($units.data.Count)" -ForegroundColor Green
$units.data | ForEach-Object { Write-Host "    - $($_.name) ($($_.type)) · roomCount=$($_.roomCount)" }
Write-Host ""

# ===== TEST 4: Add OTA Airbnb ke Unit 101 =====
Write-Host "=== TEST 4: Add OTA Airbnb ke Unit 101 ===" -ForegroundColor Cyan
$body = @{ platform = "airbnb"; importUrl = "https://www.airbnb.com/calendar/ical/test123.ics?s=abc" } | ConvertTo-Json -Compress
$ota1 = Invoke-RestMethod -Uri "$base/api/units/$unit1Id/ota-sources" -Method POST -Body $body -ContentType "application/json" -Headers $headers
Write-Host "  platform: $($ota1.data.platform), connectionType: $($ota1.data.connectionType)" -ForegroundColor Green
Write-Host "  exportToken: $($ota1.data.exportToken)"
Write-Host ""

# ===== TEST 5: Add OTA Booking ke Unit 101 =====
Write-Host "=== TEST 5: Add OTA Booking ke Unit 101 ===" -ForegroundColor Cyan
$body = @{ platform = "booking"; importUrl = "https://ical.booking.com/v1/export?t=xyz" } | ConvertTo-Json -Compress
$ota2 = Invoke-RestMethod -Uri "$base/api/units/$unit1Id/ota-sources" -Method POST -Body $body -ContentType "application/json" -Headers $headers
Write-Host "  platform: $($ota2.data.platform)" -ForegroundColor Green
Write-Host ""

# ===== TEST 6: Add OTA Agoda ke Unit 101 (single-room, harus OK) =====
Write-Host "=== TEST 6: Add OTA Agoda ke Unit 101 (roomCount=1, harus sukses) ===" -ForegroundColor Cyan
$body = @{ platform = "agoda"; importUrl = "https://ycs.agoda.com/ical/xyz.ics" } | ConvertTo-Json -Compress
$ota3 = Invoke-RestMethod -Uri "$base/api/units/$unit1Id/ota-sources" -Method POST -Body $body -ContentType "application/json" -Headers $headers
Write-Host "  Agoda OK" -ForegroundColor Green
Write-Host ""

# ===== TEST 7: Add OTA Agoda ke Unit 201 (multi-room, harus DITOLAK) =====
Write-Host "=== TEST 7: Add OTA Agoda ke Unit 201 (roomCount=2, harus DITOLAK) ===" -ForegroundColor Cyan
try {
    $body = @{ platform = "agoda"; importUrl = "https://ycs.agoda.com/ical/zzz.ics" } | ConvertTo-Json -Compress
    $r = Invoke-RestMethod -Uri "$base/api/units/$unit2Id/ota-sources" -Method POST -Body $body -ContentType "application/json" -Headers $headers
    Write-Host "  GAGAL: seharusnya ditolak" -ForegroundColor Red
} catch {
    Write-Host "  OK: ditolak (Agoda tidak support multi-room)" -ForegroundColor Green
}
Write-Host ""

# ===== TEST 8: Add OTA Trip (channel manager, tanpa importUrl) =====
Write-Host "=== TEST 8: Add OTA Trip ke Unit 101 (channel_manager) ===" -ForegroundColor Cyan
$body = @{ platform = "trip" } | ConvertTo-Json -Compress
$otaTrip = Invoke-RestMethod -Uri "$base/api/units/$unit1Id/ota-sources" -Method POST -Body $body -ContentType "application/json" -Headers $headers
Write-Host "  connectionType: $($otaTrip.data.connectionType), importUrl: $($otaTrip.data.importUrl)" -ForegroundColor Green
Write-Host ""

# ===== TEST 9: List OTA Unit 101 =====
Write-Host "=== TEST 9: List OTA Unit 101 (harus ada 4) ===" -ForegroundColor Cyan
$otaList = Invoke-RestMethod -Uri "$base/api/units/$unit1Id/ota-sources" -Method GET -Headers $headers
Write-Host "  Total OTA: $($otaList.data.Count)" -ForegroundColor Green
$otaList.data | ForEach-Object { Write-Host "    - $($_.platform) [$($_.connectionType)]" }
Write-Host ""

# ===== TEST 10: Toggle importEnabled =====
Write-Host "=== TEST 10: Toggle importEnabled (matikan Airbnb) ===" -ForegroundColor Cyan
$body = @{ importEnabled = $false } | ConvertTo-Json -Compress
$toggled = Invoke-RestMethod -Uri "$base/api/units/$unit1Id/ota-sources/$($ota1.data.id)" -Method PATCH -Body $body -ContentType "application/json" -Headers $headers
Write-Host "  Airbnb importEnabled sekarang: $($toggled.data.importEnabled)" -ForegroundColor Green
Write-Host ""

Write-Host "=== SEMUA TEST SELESAI ===" -ForegroundColor Green
