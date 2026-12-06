$ErrorActionPreference = "Stop"
$base = "http://localhost:3000"

$envContent = Get-Content "D:\fonder\backend\.env"
$email = ($envContent | Where-Object { $_ -match "^ADMIN_EMAIL=" }) -replace '^ADMIN_EMAIL="?', '' -replace '"?$', ''
$pass  = ($envContent | Where-Object { $_ -match "^ADMIN_PASSWORD=" }) -replace '^ADMIN_PASSWORD="?', '' -replace '"?$', ''

$loginBody = @{ email = $email; password = $pass } | ConvertTo-Json -Compress
$login = Invoke-RestMethod -Uri "$base/api/auth/login" -Method POST -Body $loginBody -ContentType "application/json"
$token = $login.data.token
Write-Host "Login OK" -ForegroundColor Green
Write-Host ""

$headers = @{ Authorization = "Bearer $token" }

Write-Host "=== TEST 1: Create Properti ===" -ForegroundColor Cyan
$propBody = @{ name = "Grand Melati Hotel"; address = "Jl. Merdeka 1, Jakarta" } | ConvertTo-Json -Compress
$created = Invoke-RestMethod -Uri "$base/api/properties" -Method POST -Body $propBody -ContentType "application/json" -Headers $headers
$created | ConvertTo-Json -Depth 10
Write-Host ""

Write-Host "=== TEST 2: List Properti ===" -ForegroundColor Cyan
$list = Invoke-RestMethod -Uri "$base/api/properties" -Method GET -Headers $headers
$list | ConvertTo-Json -Depth 10
Write-Host ""

Write-Host "=== TEST 3: Get Properti by ID ===" -ForegroundColor Cyan
$one = Invoke-RestMethod -Uri "$base/api/properties/1" -Method GET -Headers $headers
$one | ConvertTo-Json -Depth 10
Write-Host ""

Write-Host "=== TEST 4: Update Properti ===" -ForegroundColor Cyan
$updBody = @{ name = "Grand Melati Hotel (Updated)"; address = "Jl. Merdeka 1A, Jakarta" } | ConvertTo-Json -Compress
$upd = Invoke-RestMethod -Uri "$base/api/properties/1" -Method PATCH -Body $updBody -ContentType "application/json" -Headers $headers
$upd | ConvertTo-Json -Depth 10
Write-Host ""

Write-Host "=== TEST 5: Akses tanpa token (harus 401) ===" -ForegroundColor Cyan
try {
    Invoke-RestMethod -Uri "$base/api/properties" -Method GET
    Write-Host "GAGAL: seharusnya kena 401" -ForegroundColor Red
} catch {
    Write-Host "OK: ditolak - " $_.Exception.Response.StatusCode -ForegroundColor Green
}
Write-Host ""

Write-Host "=== SEMUA TEST SELESAI ===" -ForegroundColor Green
