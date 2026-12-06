$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"

$envContent = Get-Content "D:\fonder\backend\.env"
$email = ($envContent | Where-Object { $_ -match "^ADMIN_EMAIL=" }) -replace '^ADMIN_EMAIL="?', '' -replace '"?$', ''
$pass  = ($envContent | Where-Object { $_ -match "^ADMIN_PASSWORD=" }) -replace '^ADMIN_PASSWORD="?', '' -replace '"?$', ''
$login = Invoke-RestMethod -Uri "$base/api/auth/login" -Method POST -Body (@{ email = $email; password = $pass } | ConvertTo-Json) -ContentType "application/json"
$headers = @{ Authorization = "Bearer $($login.data.token)" }
Write-Host "Login OK" -ForegroundColor Green
Write-Host ""

# === TEST 1: Calendar semua unit (tanpa filter) ===
Write-Host "=== TEST 1: Calendar semua event ===" -ForegroundColor Cyan
$cal = Invoke-RestMethod -Uri "$base/api/calendar" -Method GET -Headers $headers
Write-Host "  Total event: $($cal.data.total)" -ForegroundColor Green
$cal.data.events | ForEach-Object {
    Write-Host "    - $($_.id) | $($_.title) | $($_.start) -> $($_.end) | color=$($_.backgroundColor) | type=$($_.extendedProps.type)"
}
Write-Host ""

# === TEST 2: Filter unitId=1 ===
Write-Host "=== TEST 2: Filter unitId=1 ===" -ForegroundColor Cyan
$cal1 = Invoke-RestMethod -Uri "$base/api/calendar?unitId=1" -Method GET -Headers $headers
Write-Host "  Event Unit 101: $($cal1.data.total)" -ForegroundColor Green
Write-Host ""

# === TEST 3: Filter tanggal (Okt 2026) ===
Write-Host "=== TEST 3: Filter tanggal Okt 2026 ===" -ForegroundColor Cyan
$cal2 = Invoke-RestMethod -Uri "$base/api/calendar?from=2026-10-01&to=2026-10-31" -Method GET -Headers $headers
Write-Host "  Event Okt: $($cal2.data.total)" -ForegroundColor Green
$cal2.data.events | ForEach-Object { Write-Host "    - $($_.id) | $($_.start) -> $($_.end)" }
Write-Host ""

# === TEST 4: Filter propertyId=1 ===
Write-Host "=== TEST 4: Filter propertyId=1 ===" -ForegroundColor Cyan
$cal3 = Invoke-RestMethod -Uri "$base/api/calendar?propertyId=1" -Method GET -Headers $headers
Write-Host "  Event Property 1: $($cal3.data.total)" -ForegroundColor Green
Write-Host ""

Write-Host "=== SELESAI ===" -ForegroundColor Green
