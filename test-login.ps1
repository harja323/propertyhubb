# Baca kredensial dari .env — tidak ada escaping issue
$envContent = Get-Content "D:\fonder\backend\.env"
$adminEmail = ($envContent | Where-Object { $_ -match "^ADMIN_EMAIL=" }) -replace '^ADMIN_EMAIL="?', '' -replace '"?$', ''
$adminPass = ($envContent | Where-Object { $_ -match "^ADMIN_PASSWORD=" }) -replace '^ADMIN_PASSWORD="?', '' -replace '"?$', ''

Write-Host "Email    : $adminEmail"
Write-Host "Password : $([string]::new('*', $adminPass.Length)) (panjang: $($adminPass.Length))"
Write-Host ""

$body = @{ email = $adminEmail; password = $adminPass } | ConvertTo-Json -Compress
Write-Host "Mengirim login..." -ForegroundColor Yellow

try {
    $response = Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method POST -Body $body -ContentType "application/json"
    Write-Host "`n=== LOGIN BERHASIL ===" -ForegroundColor Green
    $response | ConvertTo-Json -Depth 10
} catch {
    Write-Host "`n=== LOGIN GAGAL ===" -ForegroundColor Red
    Write-Host $_.Exception.Message
    if ($_.ErrorDetails) { Write-Host $_.ErrorDetails.Message }
}
