# Generates a SHAREABLE, allowlisted diagnostic. Never read or zip raw logs,
# environment files, dumps, credentials, browser artifacts or user data.
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('startup', 'node', 'pnpm', 'docker', 'core', 'e2e')]
  [string]$Stage,

  [Parameter(Mandatory = $true)]
  [ValidateSet('success', 'failure', 'cancelled')]
  [string]$Outcome,

  [string]$RepositoryRoot = (Join-Path $PSScriptRoot '..')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$root = (Resolve-Path -LiteralPath $RepositoryRoot).Path
if (-not (Test-Path -LiteralPath (Join-Path $root 'package.json') -PathType Leaf)) {
  throw 'Dossier Myrte invalide : package.json absent.'
}

$reports = Join-Path $root 'reports'
if (-not (Test-Path -LiteralPath $reports)) {
  New-Item -Path $reports -ItemType Directory -Force | Out-Null
}

# Only strictly formatted, non-personal values can enter the report.
$commit = 'unavailable'
try {
  $gitOutput = @(& git -C $root rev-parse --verify HEAD 2>$null)
  if ($LASTEXITCODE -eq 0 -and $gitOutput.Count -gt 0 -and $gitOutput[0] -match '^[0-9a-fA-F]{40}$') {
    $commit = $gitOutput[0].ToLowerInvariant()
  }
} catch {
  # Git may not be installed when setup fails. Do not record exception text.
}

$nodeVersion = 'unavailable'
try {
  $nodeOutput = @(& node --version 2>$null)
  if ($LASTEXITCODE -eq 0 -and $nodeOutput.Count -gt 0 -and $nodeOutput[0] -match '^v[0-9]+\.[0-9]+\.[0-9]+$') {
    $nodeVersion = $nodeOutput[0]
  }
} catch {
  # Never emit native process errors in a shareable diagnostic.
}

$stages = @('node', 'pnpm', 'docker', 'core', 'e2e')
$labels = @{
  node   = 'Node.js'
  pnpm   = 'Corepack et pnpm'
  docker = 'Docker Desktop'
  core   = 'Migrations, pgTAP et controles de code'
  e2e    = 'Playwright Web et Admin'
}
$failedStageIndex = [Array]::IndexOf($stages, $Stage)
$lines = @(
  'MYRTE - DIAGNOSTIC MINIMAL PARTAGEABLE'
  ''
  'Ce rapport est une synthese a champs autorises, pas un journal brut expurge.'
  'Ne prouve pas a lui seul la reussite des tests.'
  ('Horodatage UTC: ' + [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ', [Globalization.CultureInfo]::InvariantCulture))
  ('Commit Git: ' + $commit)
  ('Version Node: ' + $nodeVersion)
  ('Resultat du lanceur: ' + $Outcome.ToUpperInvariant())
  ('Etape terminale: ' + $Stage.ToUpperInvariant())
  ''
  'ETAPES'
)

for ($i = 0; $i -lt $stages.Count; $i++) {
  $step = $stages[$i]
  $state = 'NON_EXECUTE'
  if ($Outcome -eq 'success') {
    $state = 'REUSSI'
  } elseif ($Outcome -eq 'failure') {
    if ($failedStageIndex -ge 0 -and $i -lt $failedStageIndex) {
      $state = 'REUSSI'
    } elseif ($i -eq $failedStageIndex) {
      $state = 'ECHEC'
    }
  }
  $lines += ($labels[$step] + ': ' + $state)
}

$lines += @(
  ''
  'LIMITE DES VERIFICATIONS'
  'PWA reelle, Web Push, accessibilite manuelle et audit de securite restent a verifier.'
  ''
  'FICHIERS EXCLUS DU ZIP'
  'Aucun log brut, .env, mot de passe, token, cle, cookie, dump, capture, trace navigateur ou donnee participant.'
  'Le journal brut local logs/myrte-tests.log doit rester prive.'
  'Relire le fichier partageable avant tout envoi.'
)

$id = [DateTime]::UtcNow.ToString('yyyyMMddTHHmmssfffZ', [Globalization.CultureInfo]::InvariantCulture)
$id = $id + '-' + [Guid]::NewGuid().ToString('N').Substring(0, 8)
$baseName = 'MYRTE-DIAGNOSTIC-' + $id
$textPath = Join-Path $reports ($baseName + '.txt')
$zipPath = Join-Path $reports ($baseName + '.zip')

[IO.File]::WriteAllLines($textPath, [string[]]$lines, [Text.UTF8Encoding]::new($false))

# Intentionally include exactly one newly constructed report file; NEVER
# zip a directory, wildcard, archive of logs or the user's project tree.
Compress-Archive -LiteralPath $textPath -DestinationPath $zipPath -CompressionLevel Optimal -ErrorAction Stop

Write-Host ('[DIAGNOSTIC] Rapport: reports\' + $baseName + '.txt')
Write-Host ('[DIAGNOSTIC] ZIP partageable: reports\' + $baseName + '.zip')
Write-Host '[DIAGNOSTIC] Ne transmettez pas logs/myrte-tests.log ; relisez le rapport avant envoi.'
