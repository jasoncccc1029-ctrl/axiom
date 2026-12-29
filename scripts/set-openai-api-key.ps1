# Set OPENAI_API_KEY for local .env and Railway (Gemini/DeepSeek failover).
param([string]$ApiKey = "")

$ErrorActionPreference = "Stop"
$backendEnv = (Resolve-Path (Join-Path $PSScriptRoot "..\backend\.env")).Path

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName Microsoft.VisualBasic

Start-Process "https://platform.openai.com/api-keys"

if ([string]::IsNullOrWhiteSpace($ApiKey)) {
  $ApiKey = [Microsoft.VisualBasic.Interaction]::InputBox(
    "Paste OpenAI API Key (sk-...). Saved to backend\.env + Railway.`r`nhttps://platform.openai.com/api-keys",
    "OpenAI API key",
    ""
  )
}

if ($null -eq $ApiKey) { $ApiKey = "" }
$ApiKey = ([string]$ApiKey).Trim()
if ([string]::IsNullOrWhiteSpace($ApiKey)) {
  [System.Windows.Forms.MessageBox]::Show("Cancelled: no key.", "OpenAI", "OK", "Warning") | Out-Null
  exit 1
}

$text = ""
if (Test-Path $backendEnv) { $text = Get-Content $backendEnv -Raw }
if ($text -match '(?m)^OPENAI_API_KEY=') {
  $text = $text -replace '(?m)^OPENAI_API_KEY=.*$', "OPENAI_API_KEY=$ApiKey"
} else {
  $text = $text.TrimEnd() + "`r`nOPENAI_API_KEY=$ApiKey`r`n"
}
if ($text -notmatch '(?m)^OPENAI_MODEL=') {
  $text = $text.TrimEnd() + "`r`nOPENAI_MODEL=gpt-4o-mini`r`n"
}
if ($text -notmatch '(?m)^OPENAI_BASE_URL=') {
  $text = $text.TrimEnd() + "`r`nOPENAI_BASE_URL=https://api.openai.com/v1`r`n"
}
[System.IO.File]::WriteAllText($backendEnv, $text, [System.Text.UTF8Encoding]::new($false))

Push-Location (Join-Path $PSScriptRoot "..\backend")
try {
  railway variables set "OPENAI_API_KEY=$ApiKey" "OPENAI_MODEL=gpt-4o-mini" "OPENAI_BASE_URL=https://api.openai.com/v1" --service axiom-api
} finally {
  Pop-Location
}

[System.Windows.Forms.MessageBox]::Show(
  "OpenAI key saved.`r`nUse AI=Auto in Tutor so Gemini failover can use OpenAI.",
  "OpenAI ready",
  "OK",
  "Information"
) | Out-Null
Write-Output "OK: OPENAI_API_KEY set"
