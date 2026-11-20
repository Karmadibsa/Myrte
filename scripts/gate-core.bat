@echo off
setlocal
pushd "%~dp0\.." || exit /b 1

echo ============================================================
echo  Myrte - gate locale automatisable
echo ============================================================
echo.
echo Ce script valide uniquement la partie automatisable localement.
echo Playwright, PWA, Push, accessibilite manuelle et audit #10
echo restent a executer separement.
echo.

where node >nul 2>&1 || (
  echo [ERREUR] Node.js 24.21.0 est requis.
  goto :error
)
for /f "delims=" %%V in ('node -p "process.versions.node"') do set "NODE_VERSION=%%V"
if not "%NODE_VERSION%"=="24.21.0" (
  echo [ERREUR] Node.js 24.21.0 est requis. Version detectee : %NODE_VERSION%
  goto :error
)

where docker >nul 2>&1 || (
  echo [ERREUR] Docker Desktop est requis.
  goto :error
)
docker info >nul 2>&1 || (
  echo [ERREUR] Docker ne repond pas. Demarrez Docker Desktop.
  goto :error
)

echo [PRE-VOL] Tests du controle E2E (aucun acces base)...
node --test scripts\test-e2e-env.mjs packages\database\scripts\local-supabase-url.test.mjs packages\database\scripts\verify-seed-identities.test.mjs packages\database\scripts\validate-active-supabase.test.mjs scripts\test-local-restore-guard.mjs
if errorlevel 1 goto :error

echo [PRE-VOL] Test du diagnostic ZIP minimal partageable...
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\test-safe-diagnostic.ps1"
if errorlevel 1 goto :error

echo [1/8] Corepack...
call corepack enable
if errorlevel 1 goto :error

echo [2/8] Dependances...
if exist pnpm-lock.yaml (
  call pnpm install --frozen-lockfile
) else (
  echo [INFO] pnpm-lock.yaml absent : pnpm install va le generer.
  call pnpm install
)
if errorlevel 1 goto :error

echo [3/8] Supabase local...
call pnpm db:start
if errorlevel 1 goto :error

echo [4/8] Reset complet DB...
call pnpm db:reset
if errorlevel 1 goto :error

rem Le lanceur complet demande la preparation automatique du .env apres le reset local.
rem Le lanceur core utilise seul conserve son comportement existant.
if /i "%MYRTE_AUTO_PREPARE_ENV%"=="1" (
  echo [AUTO] Configuration du .env local avant le build...
  powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\prepare-local-env.ps1"
  if errorlevel 1 goto :error
)

echo [5/8] Types DB...
call pnpm db:types
if errorlevel 1 goto :error

echo [6/8] Tests DB...
call pnpm test:db
if errorlevel 1 goto :error

echo [7/8] Audit/format/lint/types/unit/build...
call pnpm check
if errorlevel 1 goto :error

echo [8/8] Verification lockfile...
if not exist pnpm-lock.yaml (
  echo [ERREUR] pnpm-lock.yaml absent apres installation.
  goto :error
)

echo.
echo ============================================================
echo  GATE CORE REUSSIE
echo ============================================================
echo.
echo A FAIRE AVANT DE DECLARER LA GATE COMPLETE :
echo - verifier le diff de packages\database\src\database.types.ts
echo - committer/revoir pnpm-lock.yaml
echo - pnpm test:e2e avec compte synthetique
echo - pnpm test:e2e:admin avec compte admin synthetique
echo - tests PWA/offline dans un vrai navigateur
echo - Web Push avec cles VAPID de test
echo - audit qualite #10 et backup/restauration
echo.
popd
exit /b 0

:error
echo.
echo ============================================================
echo  GATE CORE EN ECHEC
echo ============================================================
echo Corrigez la premiere erreur ci-dessus puis relancez ce script.
popd
exit /b 1
