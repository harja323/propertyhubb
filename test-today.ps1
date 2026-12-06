$base = "http://localhost:3000"
$envContent = Get-Content "D:\fonder\backend\.env"
$email = ($envContent | Where-Object { $_ -match "^ADMIN_EMAIL=" }) -replace '^ADMIN_EMAIL="?', '' -replace '"?$', ''
$pass  = ($envContent | Where-Object { $_ -match "^ADMIN_PASSWORD=" }) -replace '^ADMIN_PASSWORD="?', '' -replace '"?$', ''
$login = Invoke-RestMethod -Uri "$base/api/auth/login" -Method POST -Body (@{ email = $email; password = $pass } | ConvertTo-Json) -ContentType "application/json"
$headers = @{ Authorization = "Bearer $($login.data.token)" }

$today = (Get-Date).ToString("yyyy-MM-dd")
$tomorrow = (Get-Date).AddDays(2).ToString("yyyy-MM-dd")

$body = @{ unitId = 1; guestName = "Dewi Lestari"; guestPhone = "081298765432"; checkIn = $today; checkOut = $tomorrow; totalPrice = 900000 } | ConvertTo-Json -Compress
$created = Invoke-RestMethod -Uri "$base/api/bookings" -Method POST -Body $body -ContentType "application/json" -Headers $headers
Write-Host "Booking test hari ini dibuat:" -ForegroundColor Green
Write-Host "  ID    : $($created.data.id)"
Write-Host "  Tamu  : $($created.data.guestName)"
Write-Host "  In    : $($created.data.checkIn.Substring(0,10))"
Write-Host "  Out   : $($created.data.checkOut.Substring(0,10))"
