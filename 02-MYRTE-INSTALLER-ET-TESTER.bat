@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0" || goto :failed
title Myrte - Installation et tests locaux
if not exist "package.json" (echo [ERREUR] Placez ce script a la racine du ZIP Myrte. & goto :failed)
echo ==================================================
echo    MYRTE - PREPARATION ET TESTS AUTOMATIQUES
echo ==================================================
echo Ce script installe Node/pnpm si necessaire.
echo Docker Desktop doit deja etre ouvert et operationnel.
echo ATTENTION : la base SUPABASE LOCALE est reinitialisee.
echo Ne l'utilisez pas si elle contient des donnees a garder.
echo.
choice /C ON /M "Continuer et reinitialiser la base locale"
if errorlevel 2 goto :cancel
if not exist "logs" mkdir "logs"
set "LOGFILE=%CD%\logs\myrte-tests.log"
echo Myrte validation - %DATE% %TIME% > "%LOGFILE%"
echo.
echo [1/6] Verification de Node.js 24.21.0...
where node >nul 2>&1
if not errorlevel 1 (
 for /f "delims=" %%V in ('node -p "process.versions.node"') do set "NODE_VERSION=%%V"
)
if not "!NODE_VERSION!"=="24.21.0" (
  where winget >nul 2>&1 || (echo [ERREUR] winget absent. Installez App Installer depuis Microsoft Store. & goto :failed)
  echo Installation de Node.js 24.21.0 via winget...
  winget install --id OpenJS.NodeJS --exact --version 24.21.0 --source winget --accept-package-agreements --accept-source-agreements >> "%LOGFILE%" 2>&1
  if errorlevel 1 (
    echo [ERREUR] Installation Node impossible. Consultez logs\myrte-tests.log
    goto :failed
  )
  set "PATH=%ProgramFiles%\nodejs;!PATH!"
)
where node >nul 2>&1 || (echo [ERREUR] Node introuvable apres installation. Relancez ce script. & goto :failed)
for /f "delims=" %%V in ('node -p "process.versions.node"') do set "NODE_VERSION=%%V"
if not "%NODE_VERSION%"=="24.21.0" (echo [ERREUR] Version Node actuelle : !NODE_VERSION!. Version 24.21.0 requise. & goto :failed)

echo [2/6] Installation / activation de pnpm...
where corepack >nul 2>&1
if errorlevel 1 (
  call npm install --global corepack >> "%LOGFILE%" 2>&1
  if errorlevel 1 goto :failed
)
call corepack enable >> "%LOGFILE%" 2>&1
if errorlevel 1 goto :failed
call pnpm --version >> "%LOGFILE%" 2>&1
if errorlevel 1 goto :failed

echo [3/6] Verification Docker Desktop...
where docker >nul 2>&1 || (echo [ERREUR] Docker Desktop est absent. & goto :failed)
docker info >> "%LOGFILE%" 2>&1
if errorlevel 1 (echo [ERREUR] Ouvrez Docker Desktop puis relancez. & goto :failed)

echo [4/6] Installation du projet et validation core...
echo Les migrations et le reset Supabase local vont s'executer.
call scripts\gate-core.bat >> "%LOGFILE%" 2>&1
if errorlevel 1 (
 echo [ERREUR] Gate core en echec. Fin du journal :
 powershell -NoProfile -Command "Get-Content -LiteralPath '%LOGFILE%' -Tail 45"
 goto :failed
)

echo [5/6] Creation / mise a jour prudente du .env local...
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\prepare-local-env.ps1" >> "%LOGFILE%" 2>&1
if errorlevel 1 (
 echo [ERREUR] Preparation .env impossible. Fin du journal :
 powershell -NoProfile -Command "Get-Content -LiteralPath '%LOGFILE%' -Tail 35"
 goto :failed
)

echo [6/6] Installation Chromium, tests Playwright Web et Admin...
call scripts\gate-e2e.bat >> "%LOGFILE%" 2>&1
if errorlevel 1 (
 echo [ERREUR] Gate E2E en echec. Fin du journal :
 powershell -NoProfile -Command "Get-Content -LiteralPath '%LOGFILE%' -Tail 50"
 goto :failed
)
echo.
echo [OK] Gate core + E2E terminees avec succes.
echo Journal disponible dans logs\myrte-tests.log
echo Les tests manuels Push / PWA et l'audit production restent a effectuer.
pause
exit /b 0
:cancel
echo Operation annulee, aucune base reinitialisee.
pause
exit /b 0
:failed
echo.
echo [ECHEC] Corriger l'erreur ci-dessus puis relancer ce script.
echo Journal : logs\myrte-tests.log (s'il existe).
pause
exit /b 1
