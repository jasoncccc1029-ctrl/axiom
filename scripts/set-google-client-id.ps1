# Usage:
#   powershell -File scripts\set-google-client-id.ps1 -ClientId "xxxx.apps.googleusercontent.com"
param(
  [Parameter(Mandatory = $true)]
  [string]$ClientId
)

$ErrorActionPreference = "Stop"
$id = $ClientId.Trim()
if ($id -notmatch '\.apps\.googleusercontent\.com$') {
  throw "Client ID 格式應以 .apps.googleusercontent.com 結尾"
}

$envPath = Join-Path $PSScriptRoot "..\backend\.env" | Resolve-Path
$text = Get-Content $envPath -Raw
if ($text -match '(?m)^GOOGLE_CLIENT_ID=.*$') {
  $text = [regex]::Replace($text, '(?m)^GOOGLE_CLIENT_ID=.*$', "GOOGLE_CLIENT_ID=$id")
} else {
  $text = $text.TrimEnd() + "`r`nGOOGLE_CLIENT_ID=$id`r`n"
}
if ($text -notmatch '(?m)^CORS_ORIGINS=') {
  $text = $text.TrimEnd() + "`r`nCORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000`r`n"
}
if ($text -notmatch '(?m)^AUTH_SECRET=') {
  $text = $text.TrimEnd() + "`r`nAUTH_SECRET=axiom-local-dev-secret-change-me`r`n"
}
Set-Content -Path $envPath -Value $text -NoNewline
Write-Host "已寫入 backend\.env → GOOGLE_CLIENT_ID"
Write-Host "請重新啟動後端：cd backend; .\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000"
