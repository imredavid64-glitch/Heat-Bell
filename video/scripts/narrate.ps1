# Turns src/script.json narration into one WAV per scene (public/audio/<id>.wav)
# using the offline Windows voice. Usage: npm run narrate
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Speech

$root = Split-Path -Parent $PSScriptRoot
$script = Get-Content -Raw -Encoding UTF8 (Join-Path $root "src\script.json") | ConvertFrom-Json
$out = Join-Path $root "public\audio"
New-Item -ItemType Directory -Force $out | Out-Null

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voices = $synth.GetInstalledVoices() | Where-Object { $_.Enabled -and $_.VoiceInfo.Culture.Name -like "en-*" }
if (-not $voices) { throw "No English Windows voice installed." }
$pick = $voices | Where-Object { $_.VoiceInfo.Name -match "Aria|Jenny|Guy|Zira|David|Mark" } | Select-Object -First 1
if (-not $pick) { $pick = $voices | Select-Object -First 1 }
Write-Host ("Voice: " + $pick.VoiceInfo.Name)
$synth.SelectVoice($pick.VoiceInfo.Name)
$synth.Rate = $script.voiceRate

foreach ($scene in $script.scenes) {
  $text = $scene.narration
  if ($scene.id -eq "intro") {
    $text = "We are entering the " + $script.division + " division of Cosmo Hacks 2026. " + $scene.narration
  }
  $file = Join-Path $out ($scene.id + ".wav")
  $synth.SetOutputToWaveFile($file)
  $synth.Speak($text)
  $synth.SetOutputToNull()
  Write-Host ("  " + $scene.id)
}
$synth.Dispose()
