@echo off
setlocal
chcp 65001 >nul

set "NO_PAUSE=0"
for %%A in (%*) do (
    if /I "%%~A"=="--no-pause" set "NO_PAUSE=1"
)

where python >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Python est introuvable dans le PATH Windows.
    if "%NO_PAUSE%"=="0" pause
    exit /b 1
)

python "%~dp0verify-livrable-2.py" %*
set "EXIT_CODE=%ERRORLEVEL%"

echo.
if %EXIT_CODE% neq 0 (
    echo [ECHEC] Le controle du Livrable 2 a retourne une erreur ^(code %EXIT_CODE%^).
) else (
    echo [OK] Controle termine sans erreur.
)

if "%NO_PAUSE%"=="0" pause
exit /b %EXIT_CODE%
