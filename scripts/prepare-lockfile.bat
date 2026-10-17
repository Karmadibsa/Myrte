@echo off
setlocal EnableExtensions
pushd "%~dp0\.." || exit /b 1

echo === MYRTE - GENERATION DU LOCKFILE (SANS DOCKER) ===
echo Aucune commande Supabase, aucune suppression des donnees locales.

where node >nul 2>&1 || goto :missing_node
for /f "delims=" %%V in ('node -p "process.versions.node"') do set "NODE_VERSION=%%V"
if not "%NODE_VERSION%"=="24.21.0" (
  echo [ERREUR] Node 24.21.0 requis. Version actuelle : %NODE_VERSION%
  goto :failed
)
where corepack >nul 2>&1 || goto :missing_corepack
if not exist package.json goto :failed

echo [1/3] Verification pnpm du projet...
for /f "delims=" %%V in ('corepack pnpm --version') do set "PNPM_VERSION=%%V"
if not "%PNPM_VERSION%"=="12.9.1" (
  echo [ERREUR] pnpm 12.9.1 requis par package.json. Version detectee : %PNPM_VERSION%
  goto :failed
)

echo [2/3] Generation du lockfile uniquement...
call corepack pnpm install --lockfile-only
if errorlevel 1 goto :failed
if not exist pnpm-lock.yaml (
  echo [ERREUR] pnpm-lock.yaml non genere.
  goto :failed
)

echo [3/3] Controle de reproductibilite sans installation...
call corepack pnpm install --lockfile-only --frozen-lockfile
if errorlevel 1 goto :failed

echo [OK] Lockfile prepare. Relire puis committer pnpm-lock.yaml sur dev.
echo La compilation, Supabase, pgTAP et Playwright restent NON VALIDES.
popd
exit /b 0

:missing_node
echo [ERREUR] Node.js 24.21.0 introuvable.
goto :failed

:missing_corepack
echo [ERREUR] Corepack introuvable.
:failed
echo [ECHEC] Lockfile non valide. Aucun reset de base n'a ete execute.
popd
exit /b 1
