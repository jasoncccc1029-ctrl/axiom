# Set GEMINI_API_KEY for local .env and Railway.
param([string]$ApiKey = "")

$ErrorActionPreference = "Stop"
$backendEnv = (Resolve-Path (Join-Path $PSScriptRoot "..\backend\.env")).Path

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName Microsoft.VisualBasic

Start-Process "https://aistudio.google.com/apikey"

if ([string]::IsNullOrWhiteSpace($ApiKey)) {
  $ApiKey = [Microsoft.VisualBasic.Interaction]::InputBox(
    "Paste a NEW Gemini API key from AI Studio (usually starts with AIza...).`r`nhttps://aistudio.google.com/apikey",
    "Gemini API key",
    ""
  )
}

if ($null -eq $ApiKey) { $ApiKey = "" }
$ApiKey = ([string]$ApiKey).Trim()
if ([string]::IsNullOrWhiteSpace($ApiKey)) {
  [System.Windows.Forms.MessageBox]::Show("Cancelled: no key.", "Gemini", "OK", "Warning") | Out-Null
  exit 1
}

$text = ""
if (Test-Path $backendEnv) { $text = Get-Content $backendEnv -Raw }
if ($text -match '(?m)^GEMINI_API_KEY=') {
  $text = $text -replace '(?m)^GEMINI_API_KEY=.*$', "GEMINI_API_KEY=$ApiKey"
} else {
  $text = $text.TrimEnd() + "`r`nGEMINI_API_KEY=$ApiKey`r`n"
}
if ($text -notmatch '(?m)^GEMINI_MODEL=') {
  $text = $text.TrimEnd() + "`r`nGEMINI_MODEL=gemini-2.5-flash`r`n"
} else {
  $text = $text -replace '(?m)^GEMINI_MODEL=.*$', "GEMINI_MODEL=gemini-2.5-flash"
}
[System.IO.File]::WriteAllText($backendEnv, $text, [System.Text.UTF8Encoding]::new($false))

Push-Location (Join-Path $PSScriptRoot "..\backend")
try {
  railway variables set "GEMINI_API_KEY=$ApiKey" "GEMINI_MODEL=gemini-2.5-flash" --service axiom-api
} finally {
  Pop-Location
}

[System.Windows.Forms.MessageBox]::Show(
  "Gemini key saved. Wait ~30s then try Tutor with AI=Gemini or Auto.",
  "Gemini ready",
  "OK",
  "Information"
) | Out-Null
Write-Output "OK: GEMINI_API_KEY set"
