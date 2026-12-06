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

# === TEST 1: List semua booking (dari sync sebelumnya, harus ada 2) ===
Write-Host "=== TEST 1: List semua booking ===" -ForegroundColor Cyan
$list = Invoke-RestMethod -Uri "$base/api/bookings" -Method GET -Headers $headers
Write-Host "  Total booking: $($list.data.Count)" -ForegroundColor Green
$list.data | ForEach-Object { Write-Host "    - id=$($_.id) | unit=$($_.unit.name) | $($_.source) | $($_.checkIn.Substring(0,10)) -> $($_.checkOut.Substring(0,10)) | $($_.status)" }
Write-Host ""

# === TEST 2: Create booking manual di Unit 201 (5-7 Nov, kosong) ===
Write-Host "=== TEST 2: Create booking manual (Unit 201, 5-7 Nov) ===" -ForegroundColor Cyan
$body = @{
    unitId = 2
    guestName = "Budi Santoso"
    guestPhone = "081234567890"
    guestIdNumber = "3201234567890001"
    checkIn = "2026-11-05"
    checkOut = "2026-11-07"
    totalPrice = 1600000
    notes = "Tamu walk-in"
} | ConvertTo-Json -Compress
$created = Invoke-RestMethod -Uri "$base/api/bookings" -Method POST -Body $body -ContentType "application/json" -Headers $headers
$newBookingId = $created.data.id
Write-Host "  Booking dibuat: id=$newBookingId, nama=$($created.data.guestName)" -ForegroundColor Green
Write-Host ""

# === TEST 3: Test bentrok — create booking di Unit 101 tanggal 26-27 Okt (bentrok dengan sync) ===
Write-Host "=== TEST 3: Test bentrok (harus ditolak 409) ===" -ForegroundColor Cyan
try {
    $body = @{ unitId = 1; guestName = "Test Bentrok"; checkIn = "2026-10-26"; checkOut = "2026-10-27" } | ConvertTo-Json -Compress
    Invoke-RestMethod -Uri "$base/api/bookings" -Method POST -Body $body -ContentType "application/json" -Headers $headers
    Write-Host "  GAGAL: seharusnya ditolak" -ForegroundColor Red
} catch {
    Write-Host "  OK: ditolak - $($_.ErrorDetails.Message)" -ForegroundColor Green
}
Write-Host ""

# === TEST 4: Check-in booking baru ===
Write-Host "=== TEST 4: Check-in booking id=$newBookingId ===" -ForegroundColor Cyan
$checkinBody = @{ guestName = "Budi Santoso"; guestIdNumber = "3201234567890001"; guestPhone = "081234567890" } | ConvertTo-Json -Compress
$checkin = Invoke-RestMethod -Uri "$base/api/bookings/$newBookingId/check-in" -Method POST -Body $checkinBody -ContentType "application/json" -Headers $headers
Write-Host "  Status: $($checkin.data.status)" -ForegroundColor Green
Write-Host "  checkedInAt: $($checkin.data.checkedInAt)" -ForegroundColor Green
Write-Host ""

# === TEST 5: Check-out booking ===
Write-Host "=== TEST 5: Check-out booking id=$newBookingId ===" -ForegroundColor Cyan
$checkout = Invoke-RestMethod -Uri "$base/api/bookings/$newBookingId/check-out" -Method POST -Headers $headers
Write-Host "  Status: $($checkout.data.status)" -ForegroundColor Green
Write-Host "  checkedOutAt: $($checkout.data.checkedOutAt)" -ForegroundColor Green
Write-Host ""

# === TEST 6: Block tanggal 10-12 Nov di Unit 101 (kosong, harus sukses) ===
Write-Host "=== TEST 6: Block Unit 101 10-12 Nov (kosong) ===" -ForegroundColor Cyan
$blockBody = @{ unitId = 1; startDate = "2026-11-10"; endDate = "2026-11-12"; reason = "Maintenance AC" } | ConvertTo-Json -Compress
$block = Invoke-RestMethod -Uri "$base/api/blocks" -Method POST -Body $blockBody -ContentType "application/json" -Headers $headers
$blockId = $block.data.id
Write-Host "  Block dibuat: id=$blockId, reason=$($block.data.reason)" -ForegroundColor Green
Write-Host ""

# === TEST 7: Block tanggal bentrok dengan booking (harus ditolak) ===
Write-Host "=== TEST 7: Block tanggal 26-27 Okt (bentrok booking, harus ditolak) ===" -ForegroundColor Cyan
try {
    $blockBody = @{ unitId = 1; startDate = "2026-10-26"; endDate = "2026-10-27"; reason = "Test" } | ConvertTo-Json -Compress
    Invoke-RestMethod -Uri "$base/api/blocks" -Method POST -Body $blockBody -ContentType "application/json" -Headers $headers
    Write-Host "  GAGAL: seharusnya ditolak" -ForegroundColor Red
} catch {
    Write-Host "  OK: ditolak - $($_.ErrorDetails.Message)" -ForegroundColor Green
}
Write-Host ""

# === TEST 8: List blocks ===
Write-Host "=== TEST 8: List blocks ===" -ForegroundColor Cyan
$blocks = Invoke-RestMethod -Uri "$base/api/blocks?unitId=1" -Method GET -Headers $headers
Write-Host "  Total block: $($blocks.data.Count)" -ForegroundColor Green
$blocks.data | ForEach-Object { Write-Host "    - id=$($_.id) | $($_.startDate.Substring(0,10)) -> $($_.endDate.Substring(0,10)) | $($_.reason)" }
Write-Host ""

# === TEST 9: Export .ics Unit 101 (harus ada 2 VEVENT booking + 1 VEVENT block) ===
Write-Host "=== TEST 9: Export .ics Unit 101 (harus ada block juga) ===" -ForegroundColor Cyan
$otaList = Invoke-RestMethod -Uri "$base/api/units/1/ota-sources" -Method GET -Headers $headers
$airbnb = $otaList.data | Where-Object { $_.platform -eq 'airbnb' }
$ics = Invoke-WebRequest -Uri "$base/ical/$($airbnb.exportToken).ics" -UseBasicParsing
$veventCount = ([regex]::Matches($ics.Content, 'BEGIN:VEVENT')).Count
Write-Host "  Total VEVENT: $veventCount (harus 3: 2 booking + 1 block)" -ForegroundColor Green
Write-Host ""

# === TEST 10: Cancel booking manual yang sudah check-out (harus ditolak) ===
Write-Host "=== TEST 10: Cancel booking yang sudah check-out (harus ditolak) ===" -ForegroundColor Cyan
try {
    $cancelBody = @{ reason = "Test" } | ConvertTo-Json -Compress
    Invoke-RestMethod -Uri "$base/api/bookings/$newBookingId/cancel" -Method POST -Body $cancelBody -ContentType "application/json" -Headers $headers
    Write-Host "  GAGAL: seharusnya ditolak" -ForegroundColor Red
} catch {
    Write-Host "  OK: ditolak - $($_.ErrorDetails.Message)" -ForegroundColor Green
}
Write-Host ""

# === TEST 11: Delete block ===
Write-Host "=== TEST 11: Hapus block id=$blockId ===" -ForegroundColor Cyan
$del = Invoke-RestMethod -Uri "$base/api/blocks/$blockId" -Method DELETE -Headers $headers
Write-Host "  $($del.message)" -ForegroundColor Green
Write-Host ""

Write-Host "=== SELESAI ===" -ForegroundColor Green
