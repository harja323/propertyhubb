$base = "http://localhost:3000"

# Login
$envContent = Get-Content "D:\fonder\backend\.env"
$email = ($envContent | Where-Object { $_ -match "^ADMIN_EMAIL=" }) -replace '^ADMIN_EMAIL="?', '' -replace '"?$', ''
$pass  = ($envContent | Where-Object { $_ -match "^ADMIN_PASSWORD=" }) -replace '^ADMIN_PASSWORD="?', '' -replace '"?$', ''
$login = Invoke-RestMethod -Uri "$base/api/auth/login" -Method POST -Body (@{ email = $email; password = $pass } | ConvertTo-Json) -ContentType "application/json"
$headers = @{ Authorization = "Bearer $($login.data.token)" }

# Update importUrl Airbnb ke 127.0.0.1
$otaList = Invoke-RestMethod -Uri "$base/api/units/1/ota-sources" -Method GET -Headers $headers
$airbnb = $otaList.data | Where-Object { $_.platform -eq 'airbnb' }
$patchBody = @{ importUrl = "http://127.0.0.1:3000/sample.ics" } | ConvertTo-Json -Compress
$patched = Invoke-RestMethod -Uri "$base/api/units/1/ota-sources/$($airbnb.id)" -Method PATCH -Body $patchBody -ContentType "application/json" -Headers $headers
Write-Host "Airbnb importUrl: $($patched.data.importUrl)" -ForegroundColor Green
