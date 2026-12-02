@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul

set "REPO_ROOT=%~dp0.."
for %%I in ("%REPO_ROOT%") do set "REPO_ROOT=%%~fI"

set "SCRIPT_PY=%REPO_ROOT%\verif_plagiat.py"
set "PDF_PATH=%REPO_ROOT%\docs\memoire\livrable-2\06 — Livrable 2 — Revue de littérature et protocole méthodologique.pdf"
set "WORK_DIR=%REPO_ROOT%\reports\plagiat"
set "PAGES=3-23,26-27"

set "MODE="
set "EMAIL="
set "SEUIL=0.80"
set "CHECK_ONLY=0"
set "NO_OPEN=0"
set "NO_PAUSE=0"

:parse_args
if "%~1"=="" goto after_args
if /I "%~1"=="--rapide" (set "MODE=rapide" & shift & goto parse_args)
if /I "%~1"=="--complet" (set "MODE=complet" & shift & goto parse_args)
if /I "%~1"=="--hors-ligne" (set "MODE=hors-ligne" & shift & goto parse_args)
if /I "%~1"=="--check-only" (set "CHECK_ONLY=1" & shift & goto parse_args)
if /I "%~1"=="--no-open" (set "NO_OPEN=1" & shift & goto parse_args)
if /I "%~1"=="--no-pause" (set "NO_PAUSE=1" & shift & goto parse_args)
if /I "%~1"=="--email" (set "EMAIL=%~2" & shift & shift & goto parse_args)
if /I "%~1"=="--seuil" (set "SEUIL=%~2" & shift & shift & goto parse_args)
if /I "%~1"=="--help" goto show_help
if /I "%~1"=="-h" goto show_help
echo [ERREUR] Option inconnue : %~1
goto show_help

:show_help
echo Utilisation : %~nx0 [--rapide ^| --complet ^| --hors-ligne] [--email votre@mail] [--seuil 0.80] [--check-only] [--no-open] [--no-pause]
if "%NO_PAUSE%"=="0" pause
exit /b 0

:after_args
where python >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Python est introuvable dans le PATH Windows.
    if "%NO_PAUSE%"=="0" pause
    exit /b 1
)

if not exist "%SCRIPT_PY%" (
    echo [ERREUR] Script introuvable : "%SCRIPT_PY%"
    if "%NO_PAUSE%"=="0" pause
    exit /b 1
)

if not exist "%PDF_PATH%" (
    echo [ERREUR] PDF Livrable 2 introuvable : "%PDF_PATH%"
    if "%NO_PAUSE%"=="0" pause
    exit /b 1
)

if "%CHECK_ONLY%"=="1" (
    echo === DIAGNOSTIC LANCEUR VERIF_PLAGIAT ===
    echo - Script Python : "%SCRIPT_PY%"
    echo - PDF L2 cible  : "%PDF_PATH%"
    echo - Dossier sortie: "%WORK_DIR%"
    echo - Pages PDF     : %PAGES% (Corps + Annexe A^)
    python -c "import importlib.util; mods=('pypdf','requests','sentence_transformers'); print('\n'.join(f'- Module {m:21s}: ' + ('OK' if importlib.util.find_spec(m) else 'MANQUANT') for m in mods))"
    if errorlevel 1 (
        if "%NO_PAUSE%"=="0" pause
        exit /b 1
    )
    echo [OK] Pre-requis verifies.
    if "%NO_PAUSE%"=="0" pause
    exit /b 0
)

if "%MODE%"=="" (
    echo ==============================================================
    echo   MYRTE - Analyse locale des resumes & DOI ^(verif_plagiat.py^)
    echo ==============================================================
    echo Dossier de sortie ^(ignore par Git^) : "%WORK_DIR%"
    echo Pages analysees                     : %PAGES% ^(Corps + Annexe A^)
    echo.
    echo Choisissez un mode :
    echo   [1] Rapide     ^(--sans-modele^) : verifie les passages identiques + liens Google ^(sans telecharger ~1 Go^)
    echo   [2] Complet    ^(semantique FR/EN^) : detecte aussi les traductions litterales ^(telecharge ~1 Go au 1er lancement^)
    echo   [3] Hors-ligne ^(--hors-ligne^)  : reutilise uniquement le cache et resumes_manuels/
    echo.
    set /p "CHOIX=Votre choix [1/2/3, defaut 1] : "
    if "!CHOIX!"=="" set "CHOIX=1"
    if "!CHOIX!"=="1" set "MODE=rapide"
    if "!CHOIX!"=="2" set "MODE=complet"
    if "!CHOIX!"=="3" set "MODE=hors-ligne"
    if "!MODE!"=="" (
        echo [ERREUR] Choix invalide : !CHOIX!
        if "%NO_PAUSE%"=="0" pause
        exit /b 1
    )
    echo.
    set /p "EMAIL=Email optionnel pour OpenAlex/Crossref (Entree pour ignorer) : "
)

set "MISSING_PKGS="
python -c "import pypdf" >nul 2>&1 || set "MISSING_PKGS=!MISSING_PKGS! pypdf"
python -c "import requests" >nul 2>&1 || set "MISSING_PKGS=!MISSING_PKGS! requests"
if /I "%MODE%"=="complet" (
    python -c "import sentence_transformers" >nul 2>&1 || set "MISSING_PKGS=!MISSING_PKGS! sentence-transformers"
)

if not "%MISSING_PKGS%"=="" (
    echo.
    echo [ATTENTION] Paquet(s^) Python manquant(s^) pour le mode "%MODE%" :%MISSING_PKGS%
    if "%NO_PAUSE%"=="1" (
        echo Lancez : pip install%MISSING_PKGS%
        exit /b 1
    )
    set /p "DO_INSTALL=Installer maintenant via pip ? [o/N] : "
    if /I "!DO_INSTALL!"=="o" (
        pip install%MISSING_PKGS%
        if errorlevel 1 (
            echo [ERREUR] Echec de pip install%MISSING_PKGS%.
            pause
            exit /b 1
        )
    ) else (
        echo Annule. Vous pouvez installer plus tard avec : pip install%MISSING_PKGS%
        pause
        exit /b 1
    )
)

if not exist "%WORK_DIR%" mkdir "%WORK_DIR%"

set "EXTRA_ARGS=--seuil %SEUIL%"
if /I "%MODE%"=="rapide" set "EXTRA_ARGS=!EXTRA_ARGS! --sans-modele"
if /I "%MODE%"=="hors-ligne" set "EXTRA_ARGS=!EXTRA_ARGS! --hors-ligne"
if not "%EMAIL%"=="" set "EXTRA_ARGS=!EXTRA_ARGS! --email "%EMAIL%""

echo.
echo [INFO] Execution dans "%WORK_DIR%" ^(pages %PAGES%, mode %MODE%^) ...
pushd "%WORK_DIR%"
python "%SCRIPT_PY%" "%PDF_PATH%" --pages %PAGES% !EXTRA_ARGS!
set "RC=%ERRORLEVEL%"
popd

if not "%RC%"=="0" (
    echo [ERREUR] verif_plagiat.py a echoue avec le code %RC%.
    if "%NO_PAUSE%"=="0" pause
    exit /b %RC%
)

if exist "%WORK_DIR%\rapport_similarite.html" (
    echo.
    echo [OK] Rapport HTML genere : "%WORK_DIR%\rapport_similarite.html"
    if "%NO_OPEN%"=="0" if "%NO_PAUSE%"=="0" (
        start "" "%WORK_DIR%\rapport_similarite.html"
    )
)

if "%NO_PAUSE%"=="0" pause
exit /b 0
