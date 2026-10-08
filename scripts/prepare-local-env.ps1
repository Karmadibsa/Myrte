$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root '.env'
$template = Join-Path $root '.env.example'
if (!(Test-Path $template)) { throw 'Le fichier .env.example est absent.' }
$lines = @(Get-Content -LiteralPath $template -Encoding UTF8)
if (Test-Path $envFile) { $lines = @(Get-Content -LiteralPath $envFile -Encoding UTF8) }
$status = & pnpm exec supabase status -o env 2>$null
if ($LASTEXITCODE -ne 0) { throw 'Supabase local ne repond pas.' }
$values = @{}
foreach ($line in $status) {
  if ($line -match '^\s*([A-Z_]+)=(.*)$') { $values[$Matches[1]] = $Matches[2].Trim('"').Trim("'") }
}
if (!$values.ContainsKey('API_URL') -or $values['API_URL'] -notin @('http://127.0.0.1:54321','http://localhost:54321')) {
  throw 'API_URL Supabase non locale ou absente.'
}
$key = if ($values.ContainsKey('ANON_KEY')) { $values['ANON_KEY'] } elseif ($values.ContainsKey('PUBLISHABLE_KEY')) { $values['PUBLISHABLE_KEY'] } else { '' }
if (!$key) { throw 'Cle publique Supabase locale introuvable.' }
$overrides = @{
  VITE_SUPABASE_URL = $values['API_URL']
  VITE_SUPABASE_PUBLISHABLE_KEY = $key
  MYRTE_E2E_EMAIL = 'ptest01@myrte.local'
  MYRTE_ADMIN_E2E_EMAIL = 'research-admin@myrte.local'
}
$rand = New-Object byte[] 24
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $rng.GetBytes($rand) } finally { $rng.Dispose() }
$password = [Convert]::ToBase64String($rand)
foreach ($name in @('MYRTE_E2E_PASSWORD','MYRTE_ADMIN_E2E_PASSWORD')) {
  $current = @($lines | Where-Object { $_ -match ('^\s*(?:export\s+)?' + $name + '\s*=') })
  if ($current.Count -eq 0 -or $current[-1] -match ('^\s*(?:export\s+)?' + $name + '\s*=\s*$')) {
    $overrides[$name] = $password
  }
}
foreach ($name in $overrides.Keys) {
  $pattern = '^\s*(?:export\s+)?' + [regex]::Escape($name) + '\s*='
  $lines = @($lines | Where-Object { $_ -notmatch $pattern })
  $lines += $name + '=' + $overrides[$name]
}
[IO.File]::WriteAllLines($envFile, [string[]]$lines, [Text.UTF8Encoding]::new($false))
Write-Host '[OK] Fichier .env local configure (identifiants non affiches).'
