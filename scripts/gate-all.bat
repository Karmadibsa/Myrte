@echo off
setlocal
pushd "%~dp0\.." || exit /b 1

echo ============================================================
echo  Myrte - gate locale COMPLETE (core + E2E)
echo ============================================================
echo.
echo Cette procedure utilise UNIQUEMENT Supabase local et des
echo comptes de test synthetiques. Les verifications manuelles
echo PWA, Push, accessibilite et audit securite restent a faire.
echo.
echo ATTENTION : la gate core REINITIALISE la base Supabase locale.
echo Ne pas lancer avec des donnees reelles.
echo.
where node >nul 2>&1 || (
  echo [ERREUR] Node.js est introuvable. Installez-le avant la gate.
  goto :error
)
for /f "delims=" %%V in ('node -p "process.versions.node"') do set "NODE_VERSION=%%V"
if not "%NODE_VERSION%"=="24.21.0" (
  echo [ERREUR] Node.js 24.21.0 est requis. Version detectee : %NODE_VERSION%
  goto :error
)
where docker >nul 2>&1 || (
  echo [ERREUR] Docker Desktop est requis avant la gate.
  goto :error
)
docker info >nul 2>&1 || (
  echo [ERREUR] Docker Desktop ne repond pas. Demarrez-le avant la gate.
  goto :error
)
where corepack >nul 2>&1 || (
  echo [ERREUR] Corepack est introuvable.
  goto :error
)
echo [PRE-VOL] Tests de regression du controle E2E...
node --test scripts\test-e2e-env.mjs
if errorlevel 1 (
  echo [ERREUR] Controle E2E : tests de regression en echec.
  goto :error
)
echo [PRE-VOL] Verification des identifiants E2E avant tout reset...
node scripts\check-e2e-env.mjs
if errorlevel 1 (
  echo [ERREUR] Preparez le fichier .env avant de reinitialiser Supabase local.
  goto :error
)
echo.
choice /c ON /n /m "Confirmez-vous le reset de la base de test locale ? [O/N] "
if errorlevel 2 goto :cancelled
if errorlevel 1 goto :confirmed
goto :error

:confirmed
echo.
echo [1/2] Gate core (installation, reset, pgTAP, lint, types, tests, build)
call scripts\gate-core.bat
if errorlevel 1 goto :error

echo.
echo [2/2] Gate E2E (provisioning synthetique, Playwright web et admin)
call scripts\gate-e2e.bat
if errorlevel 1 goto :error

echo.
echo ============================================================
echo  GATES AUTOMATISEES TERMINEES AVEC SUCCES
echo ============================================================
echo.
echo Ne PAS merger sur main sans :
echo - committer pnpm-lock.yaml et types DB regeneres/revus
echo - tests manuels offline / PWA / Push / accessibilite
echo - audit securite et restauration backup
echo - revue finale Claude / PR #11
popd
exit /b 0

:cancelled
echo.
echo Gate annulee : aucune action lancee.
popd
exit /b 2

:error
echo.
echo ============================================================
echo  GATE INTERROMPUE : NE PAS MERGER SUR MAIN
echo ============================================================
echo Consultez la premiere erreur dans les sorties ci-dessus.
popd
exit /b 1
