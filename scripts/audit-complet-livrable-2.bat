@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul

set "REPO_ROOT=%~dp0.."
for %%I in ("%REPO_ROOT%") do set "REPO_ROOT=%%~fI"

set "VERIFY_PY=%REPO_ROOT%\scripts\verify-livrable-2.py"
set "AUDIT_PY=%REPO_ROOT%\scripts\audit_integrite_memoire.py"
set "DOCX_PATH=%REPO_ROOT%\docs\memoire\livrable-2\06 — Livrable 2 — Revue de littérature et protocole méthodologique.docx"
set "PDF_PATH=%REPO_ROOT%\docs\memoire\livrable-2\06 — Livrable 2 — Revue de littérature et protocole méthodologique.pdf"
set "WORK_DIR=%REPO_ROOT%\reports\plagiat"
set "BLOCS_DIR=%TEMP%\myrte-plagiat-blocs"

set "MODE=complet"
set "HORS_LIGNE=0"
set "EMAIL="
set "NO_OPEN=0"
set "NO_PAUSE=0"

:parse_args
if "%~1"=="" goto after_args
if /I "%~1"=="--complet" (set "MODE=complet" & shift & goto parse_args)
if /I "%~1"=="--rapide" (set "MODE=rapide" & shift & goto parse_args)
if /I "%~1"=="--hors-ligne" (set "HORS_LIGNE=1" & shift & goto parse_args)
if /I "%~1"=="--no-open" (set "NO_OPEN=1" & shift & goto parse_args)
if /I "%~1"=="--no-pause" (set "NO_PAUSE=1" & shift & goto parse_args)
if /I "%~1"=="--email" (set "EMAIL=%~2" & shift & shift & goto parse_args)
if /I "%~1"=="--help" goto show_help
if /I "%~1"=="-h" goto show_help
echo [ERREUR] Option inconnue : %~1
goto show_help

:show_help
echo Utilisation : %~nx0 [--complet ^| --rapide ^| --hors-ligne] [--email votre@mail] [--no-open] [--no-pause]
if "%NO_PAUSE%"=="0" pause
exit /b 0

:after_args
where python >nul 2>&1
if errorlevel 1 (
    echo [ERREUR] Python est introuvable dans le PATH Windows.
    if "%NO_PAUSE%"=="0" pause
    exit /b 1
)

for %%F in ("%VERIFY_PY%" "%AUDIT_PY%" "%DOCX_PATH%" "%PDF_PATH%") do (
    if not exist "%%~F" (
        echo [ERREUR] Fichier introuvable : "%%~F"
        if "%NO_PAUSE%"=="0" pause
        exit /b 1
    )
)

echo ========================================================================
echo   MYRTE - AUDIT GLOBAL DU LIVRABLE 2 (Conformite Word + PDF + Plagiat)
echo ========================================================================
echo.
echo [1/3] Controle de conformite Word + export des blocs DupliChecker ...
python "%VERIFY_PY%" --out "%BLOCS_DIR%" --no-pause
if errorlevel 1 (
    echo [ERREUR] Echec du controle Word Livrable 2.
    if "%NO_PAUSE%"=="0" pause
    exit /b 1
)

echo.
echo [2/3] Verification des dependances Python et de la structure PDF ...
set "MISSING_PKGS="
python -c "import pypdf" >nul 2>&1 || set "MISSING_PKGS=!MISSING_PKGS! pypdf"
python -c "import requests" >nul 2>&1 || set "MISSING_PKGS=!MISSING_PKGS! requests"
if /I "%MODE%"=="complet" (
    python -c "import sentence_transformers" >nul 2>&1 || set "MISSING_PKGS=!MISSING_PKGS! sentence-transformers"
)

if not "%MISSING_PKGS%"=="" (
    echo [ATTENTION] Paquet(s^) Python manquant(s^) pour le mode "%MODE%" :%MISSING_PKGS%
    if "%NO_PAUSE%"=="1" (
        echo Lancez d'abord : python -m pip install%MISSING_PKGS%
        exit /b 1
    )
    set /p "DO_INSTALL=Installer maintenant via pip ? [o/N] : "
    if /I "!DO_INSTALL!"=="o" (
        python -m pip install%MISSING_PKGS%
        if errorlevel 1 (
            echo [ERREUR] Echec de python -m pip install%MISSING_PKGS%.
            pause
            exit /b 1
        )
    ) else (
        echo Annule. Installez avec : python -m pip install%MISSING_PKGS%
        pause
        exit /b 1
    )
)

python -c "import re, zlib, pathlib; from pypdf import PdfReader; p=pathlib.Path(r'%PDF_PATH%'); r=PdfReader(str(p)); n=len(r.pages); raw=p.read_bytes(); ns={'re':re,'zlib':zlib,'raw':raw,'chunks':[raw.decode('latin-1','ignore')]}; exec('for m in re.finditer(rb\'stream\\r?\\n(.*?)\\r?\\nendstream\', raw, re.S):\n try: chunks.append(zlib.decompress(m.group(1)).decode(\'latin-1\',\'ignore\'))\n except Exception: pass\n', ns); txt='\n'.join(ns['chunks']); links=len(re.findall(r'/Subtype\s*/Link', txt)); dests=len(re.findall(r'/Dest\s*\[', txt)); outlines=bool(re.search(r'/Type\s*/Outlines', txt)); assert n==45 and links>=90 and dests>=50 and outlines, (n, links, dests, outlines); print(f'[OK] PDF verifie : {n} pages, {links} liens cliquables, {dests} cibles internes, signets={outlines}')"
if errorlevel 1 (
    echo [ERREUR] Echec du controle structurel du PDF.
    if "%NO_PAUSE%"=="0" pause
    exit /b 1
)

echo.
echo [3/3] Audit maison integrite, OA texte integral, web FR, multi-modeles et liens (%MODE%) ...
if not exist "%WORK_DIR%" mkdir "%WORK_DIR%"

set "EXTRA_ARGS=--mode %MODE%"
if "%HORS_LIGNE%"=="1" set "EXTRA_ARGS=!EXTRA_ARGS! --hors-ligne"
if not "%EMAIL%"=="" set "EXTRA_ARGS=!EXTRA_ARGS! --email "%EMAIL%""

python "%AUDIT_PY%" --docx "%DOCX_PATH%" --out-dir "%WORK_DIR%" !EXTRA_ARGS!
set "RC=%ERRORLEVEL%"

if not "%RC%"=="0" (
    echo [ERREUR] audit_integrite_memoire.py a echoue avec le code %RC%.
    if "%NO_PAUSE%"=="0" pause
    exit /b %RC%
)

echo.
echo ========================================================================
echo [OK] AUDIT GLOBAL LIVRABLE 2 TERMINE
echo - Blocs DupliChecker   : "%BLOCS_DIR%"
echo - Rapport complet HTML : "%WORK_DIR%\rapport_integrite_complet.html"
echo - Resume JSON          : "%WORK_DIR%\resume_audit_v2.json"
echo ========================================================================

if exist "%WORK_DIR%\rapport_integrite_complet.html" (
    if "%NO_OPEN%"=="0" if "%NO_PAUSE%"=="0" (
        start "" "%WORK_DIR%\rapport_integrite_complet.html"
    )
)

if "%NO_PAUSE%"=="0" pause
exit /b 0
