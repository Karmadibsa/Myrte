# Windows PowerShell 5.1 compatible regression test.
# Simulates sensitive local files; NONE may enter the shareable ZIP.
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest

$generator = Join-Path $PSScriptRoot 'create-safe-diagnostic.ps1'
$fixture = Join-Path ([IO.Path]::GetTempPath()) ('myrte-safe-diagnostic-test-' + [Guid]::NewGuid().ToString('N'))
$reports = Join-Path $fixture 'reports'
$extract = Join-Path $fixture 'extracted'
$privateMarker = 'SYNTHETIC_SERVICE_ROLE_SECRET_NEVER_EXPORT_4711'
$authMarker = 'SYNTHETIC_AUTH_TOKEN_NEVER_EXPORT_6321'

function Assert-Condition([bool]$condition, [string]$message) {
  if (-not $condition) { throw ('Diagnostic test failed: ' + $message) }
}

try {
  New-Item -ItemType Directory -Path $fixture -Force | Out-Null
  New-Item -ItemType Directory -Path (Join-Path $fixture 'logs') -Force | Out-Null
  [IO.File]::WriteAllText((Join-Path $fixture 'package.json'), '{"private":true}')
  [IO.File]::WriteAllText((Join-Path $fixture '.env'), ('SERVICE_ROLE_KEY=' + $privateMarker))
  [IO.File]::WriteAllText((Join-Path $fixture 'logs/myrte-tests.log'), ('error: key=' + $privateMarker + ' token=' + $authMarker))
  [IO.File]::WriteAllText((Join-Path $fixture 'private-export.json'), ('{"token":"' + $authMarker + '"}'))

  & $generator -Stage core -Outcome failure -RepositoryRoot $fixture

  $zipFiles = @(Get-ChildItem -LiteralPath $reports -Filter '*.zip' -File)
  Assert-Condition ($zipFiles.Count -eq 1) 'failure must produce exactly one ZIP'

  Expand-Archive -LiteralPath $zipFiles[0].FullName -DestinationPath $extract -ErrorAction Stop
  $entries = @(Get-ChildItem -LiteralPath $extract -File)
  Assert-Condition ($entries.Count -eq 1) 'ZIP must contain only one allowlisted summary file'
  Assert-Condition ($entries[0].Extension -eq '.txt') 'only text summary is allowed'
  $content = Get-Content -LiteralPath $entries[0].FullName -Raw -Encoding UTF8

  Assert-Condition ($content.Contains('Resultat du lanceur: FAILURE')) 'failure status missing'
  Assert-Condition ($content.Contains('Migrations, pgTAP et controles de code: ECHEC')) 'core failure not identified'
  Assert-Condition ($content.Contains('Playwright Web et Admin: NON_EXECUTE')) 'unrun E2E must not be marked passed'

  foreach ($forbidden in @($privateMarker, $authMarker, 'SERVICE_ROLE_KEY=', 'error: key=', 'private-export.json')) {
    Assert-Condition (-not $content.Contains($forbidden)) ('sensitive value or raw log found in report: ' + $forbidden)
  }

  # Success and cancellation must remain distinguishable from failure.
  & $generator -Stage e2e -Outcome success -RepositoryRoot $fixture
  & $generator -Stage startup -Outcome cancelled -RepositoryRoot $fixture
  Assert-Condition (@(Get-ChildItem -LiteralPath $reports -Filter '*.zip' -File).Count -eq 3) 'one unique ZIP expected per outcome'
  $allText = @(Get-ChildItem -LiteralPath $reports -Filter '*.txt' -File | ForEach-Object { Get-Content -LiteralPath $_.FullName -Raw -Encoding UTF8 })
  Assert-Condition (@($allText | Where-Object { $_.Contains('Resultat du lanceur: SUCCESS') }).Count -eq 1) 'success report missing'
  Assert-Condition (@($allText | Where-Object { $_.Contains('Resultat du lanceur: CANCELLED') }).Count -eq 1) 'cancelled report missing'
  Assert-Condition (@($allText | Where-Object { $_.Contains($privateMarker) -or $_.Contains($authMarker) }).Count -eq 0) 'private values leaked'

  Write-Host '[OK] Report ZIP: only allowlisted data; failure/success/cancellation handled; synthetic secrets excluded.'
} finally {
  if (Test-Path -LiteralPath $fixture) {
    Remove-Item -LiteralPath $fixture -Recurse -Force
  }
}
