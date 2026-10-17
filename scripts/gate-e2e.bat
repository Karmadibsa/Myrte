@echo off
setlocal
pushd "%~dp0\.." || exit /b 1

where node >nul 2>&1 || (
  echo [ERREUR] Node.js est introuvable.
  goto :error
)
where pnpm >nul 2>&1 || (
  echo [ERREUR] pnpm est introuvable.
  goto :error
)

for /f "delims=" %%V in ('node -p "process.versions.node"') do set "NODE_VERSION=%%V"
if not "%NODE_VERSION%"=="24.21.0" (
  echo [ERREUR] Node.js 24.21.0 requis. Version detectee : %NODE_VERSION%
  goto :error
)

where docker >nul 2>&1 || (
  echo [ERREUR] Docker Desktop est introuvable.
  goto :error
)
docker info >nul 2>&1 || (
  echo [ERREUR] Docker Desktop ne repond pas.
  goto :error
)

echo [1/7] Auto-tests du preflight E2E (sans acces a la base)...
node --test scripts\test-e2e-env.mjs packages\database\scripts\local-supabase-url.test.mjs packages\database\scripts\verify-seed-identities.test.mjs packages\database\scripts\validate-active-supabase.test.mjs scripts\test-local-restore-guard.mjs
if errorlevel 1 goto :error

echo [2/7] Verification des credentials E2E synthetiques...
node scripts\check-e2e-env.mjs
if errorlevel 1 goto :error

echo [3/7] Verification du service Supabase local...
call pnpm exec supabase status >nul
if errorlevel 1 (
  echo [ERREUR] Supabase local ne repond pas. Lancez scripts\gate-core.bat avant la gate E2E.
  goto :error
)

echo [4/7] Installation du navigateur Chromium Playwright...
call pnpm exec playwright install chromium
if errorlevel 1 (
  echo [ERREUR] Chromium Playwright indisponible. Verifiez la connexion Internet et relancez.
  goto :error
)

echo [5/7] Provisioning Auth local sur les identites seedees...
call pnpm e2e:provision
if errorlevel 1 goto :error

echo [6/7] Playwright web...
call pnpm test:e2e
if errorlevel 1 goto :error

echo [7/7] Playwright admin...
call pnpm test:e2e:admin
if errorlevel 1 goto :error

echo.
echo Suites E2E web + admin terminees avec succes.
echo Les validations PWA/Push/manuelles restent separees.
popd
exit /b 0

:error
echo.
echo [ERREUR] Gate E2E interrompue.
popd
exit /b 1
