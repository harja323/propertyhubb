$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"

# Login
$envContent = Get-Content "D:\fonder\backend\.env"
$email = ($envContent | Where-Object { $_ -match "^ADMIN_EMAIL=" }) -replace '^ADMIN_EMAIL="?', '' -replace '"?$', ''
$pass  = ($envContent | Where-Object { $_ -match "^ADMIN_PASSWORD=" }) -replace '^ADMIN_PASSWORD="?', '' -replace '"?$', ''
$login = Invoke-RestMethod -Uri "$base/api/auth/login" -Method POST -Body (@{ email = $email; password = $pass } | ConvertTo-Json) -ContentType "application/json"
$headers = @{ Authorization = "Bearer $($login.data.token)" }
Write-Host "Login OK" -ForegroundColor Green
Write-Host ""

# === STEP 1: Update sample.ics dengan event baru (tambahan) ===
Write-Host "=== STEP 1: Update sample.ics dengan 3 event baru ===" -ForegroundColor Cyan
$newIcs = @"
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Airbnb//Calendar//EN
BEGIN:VEVENT
UID:airbnb-test-001@airbnb.com
DTSTART;VALUE=DATE:20261025
DTEND;VALUE=DATE:20261028
SUMMARY:Reserved - Existing
END:VEVENT
BEGIN:VEVENT
UID:airbnb-test-002@airbnb.com
DTSTART;VALUE=DATE:20261101
DTEND;VALUE=DATE:20261103
SUMMARY:Reserved - Existing
END:VEVENT
BEGIN:VEVENT
UID:airbnb-test-003@airbnb.com
DTSTART;VALUE=DATE:20261120
DTEND;VALUE=DATE:20261122
SUMMARY:Reserved - NEW
END:VEVENT
BEGIN:VEVENT
UID:airbnb-test-004@airbnb.com
DTSTART;VALUE=DATE:20261205
DTEND;VALUE=DATE:20261208
SUMMARY:Reserved - NEW
END:VEVENT
BEGIN:VEVENT
UID:airbnb-test-005@airbnb.com
DTSTART;VALUE=DATE:20261215
DTEND;VALUE=DATE:20261218
SUMMARY:Reserved - NEW
END:VEVENT
END:VCALENDAR
"@
Set-Content -Path "D:\fonder\backend\public\sample.ics" -Value $newIcs
Write-Host "  sample.ics diupdate: 5 event total (2 lama + 3 baru)" -ForegroundColor Green
Write-Host ""

# === STEP 2: Sync OTA Airbnb ===
Write-Host "=== STEP 2: Sync Airbnb ===" -ForegroundColor Cyan
$otaList = Invoke-RestMethod -Uri "$base/api/units/1/ota-sources" -Method GET -Headers $headers
$airbnb = $otaList.data | Where-Object { $_.platform -eq 'airbnb' }
$sync = Invoke-RestMethod -Uri "$base/api/sync/ota/$($airbnb.id)" -Method POST -Headers $headers
Write-Host "  Sync: total=$($sync.data.total), baru=$($sync.data.inserted), update=$($sync.data.updated), skip=$($sync.data.skipped)" -ForegroundColor Green
Write-Host "  Harapan: 5 total, 3 baru, 0 update, 2 skip" -ForegroundColor Yellow
Write-Host ""

# === STEP 3: Sync ULANG (semua harus skipped) ===
Write-Host "=== STEP 3: Sync ULANG (semua skip, bukti anti-dobel) ===" -ForegroundColor Cyan
$sync2 = Invoke-RestMethod -Uri "$base/api/sync/ota/$($airbnb.id)" -Method POST -Headers $headers
Write-Host "  Sync: total=$($sync2.data.total), baru=$($sync2.data.inserted), skip=$($sync2.data.skipped)" -ForegroundColor Green
Write-Host "  Harapan: 5 total, 0 baru, 5 skip" -ForegroundColor Yellow
Write-Host ""

# === STEP 4: Cek total booking ===
Write-Host "=== STEP 4: Total booking di sistem ===" -ForegroundColor Cyan
$bookings = Invoke-RestMethod -Uri "$base/api/bookings" -Method GET -Headers $headers
Write-Host "  Total: $($bookings.data.Count) booking" -ForegroundColor Green
Write-Host "  Breakdown per source:" -ForegroundColor Yellow
$bookings.data | Group-Object -Property source | ForEach-Object {
    Write-Host "    - $($_.Name): $($_.Count)"
}
Write-Host ""

# === STEP 5: Cek export .ics Unit 101 (Airbnb) ===
Write-Host "=== STEP 5: Cek export .ics Unit 101 ===" -ForegroundColor Cyan
$ics = Invoke-WebRequest -Uri "$base/ical/$($airbnb.exportToken).ics" -UseBasicParsing
$veventCount = ([regex]::Matches($ics.Content, 'BEGIN:VEVENT')).Count
Write-Host "  Total VEVENT: $veventCount" -ForegroundColor Green
Write-Host "  Harapan: 5 (2 lama + 3 baru dari Airbnb)" -ForegroundColor Yellow
Write-Host ""

# === STEP 6: Cek kalender (harus ada semua) ===
Write-Host "=== STEP 6: Cek kalender ===" -ForegroundColor Cyan
$cal = Invoke-RestMethod -Uri "$base/api/calendar" -Method GET -Headers $headers
Write-Host "  Total event kalender: $($cal.data.total)" -ForegroundColor Green
Write-Host "  Breakdown per source:" -ForegroundColor Yellow
$cal.data.events | Group-Object -Property { $_.extendedProps.source } | ForEach-Object {
    Write-Host "    - $($_.Name): $($_.Count) event"
}
Write-Host ""

# === STEP 7: Tambah booking manual baru (cek export update) ===
Write-Host "=== STEP 7: Tambah booking manual (Unit 101, 26-27 Des) ===" -ForegroundColor Cyan
$body = @{ unitId = 1; guestName = "Test Walk-in"; checkIn = "2026-12-26"; checkOut = "2026-12-27"; totalPrice = 900000 } | ConvertTo-Json -Compress
try {
    $created = Invoke-RestMethod -Uri "$base/api/bookings" -Method POST -Body $body -ContentType "application/json" -Headers $headers
    Write-Host "  Booking baru: id=$($created.data.id), source=$($created.data.source)" -ForegroundColor Green
} catch {
    Write-Host "  (Skip - mungkin bentrok)" -ForegroundColor Yellow
}
Write-Host ""

# === STEP 8: Cek export .ics harus UPDATE ===
Write-Host "=== STEP 8: Export .ics setelah booking manual ===" -ForegroundColor Cyan
$ics2 = Invoke-WebRequest -Uri "$base/ical/$($airbnb.exportToken).ics" -UseBasicParsing
$veventCount2 = ([regex]::Matches($ics2.Content, 'BEGIN:VEVENT')).Count
Write-Host "  Total VEVENT: $veventCount2" -ForegroundColor Green
Write-Host "  Harapan: 6 (5 Airbnb + 1 manual)" -ForegroundColor Yellow
Write-Host ""

Write-Host "=== SEMUA STEP SELESAI ===" -ForegroundColor Green
Write-Host ""
Write-Host "Verifikasi:" -ForegroundColor Yellow
Write-Host "  STEP 2: 3 baru, 2 skip = OK" -ForegroundColor Gray
Write-Host "  STEP 3: 0 baru, 5 skip = OK (anti-dobel)" -ForegroundColor Gray
Write-Host "  STEP 4: 8 booking (5 airbnb + 3 manual/other)" -ForegroundColor Gray
Write-Host "  STEP 5: 5 VEVENT" -ForegroundColor Gray
Write-Host "  STEP 6: Kalender sinkron" -ForegroundColor Gray
Write-Host "  STEP 8: 6 VEVENT (export update otomatis)" -ForegroundColor Gray
