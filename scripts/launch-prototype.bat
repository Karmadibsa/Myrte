@echo off
setlocal EnableExtensions
cd /d "%~dp0.." || goto :error
title Myrte - Prototype interactif V2 (Local)
where node >nul 2>&1 || (echo [ERREUR] Node.js introuvable. Installez Node.js 24.21.0 ou 22+. & goto :error)
if not exist "node_modules\.bin\vite.cmd" (
  echo [ERREUR] Dependances manquantes. Lancez scripts\install.bat ou pnpm install a la racine.
  goto :error
)
echo === MYRTE : LANCEMENT PROTOTYPE V2 ===
echo Ouverture de http://localhost:5175 dans votre navigateur...
start "" "http://localhost:5175"
call "%CD%\node_modules\.bin\vite.cmd" apps\prototype --port 5175
exit /b %ERRORLEVEL%
:error
pause
exit /b 1
