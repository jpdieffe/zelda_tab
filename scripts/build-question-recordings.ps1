$ErrorActionPreference='Stop'
$gameRoot=Split-Path -Parent $PSScriptRoot
node (Join-Path $PSScriptRoot 'question-recording-manifest.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Could not prepare question recording manifest.' }
Add-Type -AssemblyName System.Speech
$speaker=New-Object System.Speech.Synthesis.SpeechSynthesizer
$speaker.SelectVoice('Microsoft Zira Desktop')
$speaker.Rate=-2
$format=New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(16000,[System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,[System.Speech.AudioFormat.AudioChannel]::Mono)
$audioDirectory=Join-Path $gameRoot 'dist/question-recordings'
New-Item -ItemType Directory -Path $audioDirectory -Force | Out-Null
$recordings=Get-Content -Raw -LiteralPath (Join-Path $gameRoot 'test-results/question-recordings.json') | ConvertFrom-Json
try {
 foreach ($recording in $recordings) {
  $audioPath=Join-Path $audioDirectory $recording.file
  if (Test-Path -LiteralPath $audioPath) { continue }
  $speaker.SetOutputToWaveFile($audioPath,$format)
  $speaker.Speak($recording.text)
  $speaker.SetOutputToNull()
 }
} finally { $speaker.Dispose() }
$bytes=($recordings | ForEach-Object { (Get-Item -LiteralPath (Join-Path $audioDirectory $_.file)).Length } | Measure-Object -Sum).Sum
Write-Output ('Prepared {0} spoken prompts, {1:N1} MB.' -f $recordings.Count,($bytes/1MB))
