@echo off
chcp 65001 >nul
setlocal
set "REPO_ROOT=%~dp0..\..\.."
set "DIST_DIR=%REPO_ROOT%\apps\prototype\dist"

if not exist "%DIST_DIR%\index.html" (
  echo [Myrte] Build introuvable dans "%DIST_DIR%".
  echo Lancez d'abord : pnpm --filter @myrte/prototype build
  pause
  exit /b 1
)

where python >nul 2>&1
if errorlevel 1 (
  echo [Myrte] Python est introuvable dans le PATH.
  pause
  exit /b 1
)

echo [Myrte] Serveur local de la maquette V3 sur http://127.0.0.1:5175 (retours -> .local-feedback\retours.md)
echo [Myrte] Appuyez sur Ctrl+C pour arreter le serveur apres la presentation.
start "" "http://127.0.0.1:5175"
python "%REPO_ROOT%\scripts\serve-prototype-local.py" --port 5175
endlocal
