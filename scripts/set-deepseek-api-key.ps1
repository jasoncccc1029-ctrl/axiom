# Set DEEPSEEK_API_KEY for local .env and Railway (Gemini failover).
param(
  [string]$ApiKey = ""
)

$ErrorActionPreference = "Stop"
$backendEnv = (Resolve-Path (Join-Path $PSScriptRoot "..\backend\.env")).Path

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName Microsoft.VisualBasic

Start-Process "https://platform.deepseek.com/api_keys"

if (-not $ApiKey) {
  $ApiKey = [Microsoft.VisualBasic.Interaction]::InputBox(
    "Paste DeepSeek API Key (saved to backend\.env + Railway).`r`nGet key: https://platform.deepseek.com/api_keys",
    "DeepSeek backup",
    ""
  )
}

if ($null -eq $ApiKey) { $ApiKey = "" }
$ApiKey = [string]$ApiKey
$ApiKey = $ApiKey.Trim()
if ([string]::IsNullOrWhiteSpace($ApiKey)) {
  [System.Windows.Forms.MessageBox]::Show("Cancelled: no key.", "DeepSeek", "OK", "Warning") | Out-Null
  exit 1
}

$text = ""
if (Test-Path $backendEnv) { $text = Get-Content $backendEnv -Raw }
if ($text -match '(?m)^DEEPSEEK_API_KEY=') {
  $text = $text -replace '(?m)^DEEPSEEK_API_KEY=.*$', "DEEPSEEK_API_KEY=$ApiKey"
} else {
  $text = $text.TrimEnd() + "`r`nDEEPSEEK_API_KEY=$ApiKey`r`n"
}
if ($text -notmatch '(?m)^DEEPSEEK_MODEL=') {
  $text = $text.TrimEnd() + "`r`nDEEPSEEK_MODEL=deepseek-chat`r`n"
}
if ($text -notmatch '(?m)^DEEPSEEK_BASE_URL=') {
  $text = $text.TrimEnd() + "`r`nDEEPSEEK_BASE_URL=https://api.deepseek.com`r`n"
}
Set-Content -Path $backendEnv -Value $text -Encoding UTF8

Push-Location (Join-Path $PSScriptRoot "..\backend")
try {
  railway variables set "DEEPSEEK_API_KEY=$ApiKey" "DEEPSEEK_MODEL=deepseek-chat" "DEEPSEEK_BASE_URL=https://api.deepseek.com" --service axiom-api
} finally {
  Pop-Location
}

[System.Windows.Forms.MessageBox]::Show(
  "DeepSeek key saved.`r`nUse AI=auto in Tutor so Gemini failover uses DeepSeek.",
  "DeepSeek ready",
  "OK",
  "Information"
) | Out-Null

Write-Output "OK: DEEPSEEK_API_KEY set locally and on Railway."
