@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0.." || goto :error
title Myrte - Initialisation et mise a jour Git
echo === MYRTE : GIT DEV ===
where git >nul 2>&1
if errorlevel 1 (
  echo Installation de Git avec winget...
  where winget >nul 2>&1 || goto :no-winget
  winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements
  if errorlevel 1 goto :error
  set "PATH=%ProgramFiles%\Git\cmd;%PATH%"
)
where git >nul 2>&1 || (echo [ERREUR] Relancez ce script apres installation de Git. & goto :error)
git rev-parse --is-inside-work-tree >nul 2>&1
if errorlevel 1 (
  echo Initialisation du dossier ZIP sans suppression des fichiers...
  git init -b dev || goto :error
  git remote add origin https://github.com/Karmadibsa/Myrte.git || goto :error
  echo Recuperation de la branche dev...
  git fetch origin dev || goto :error
  rem --mixed decrit le snapshot dans Git mais ne remplace aucun fichier extrait.
  git reset --mixed origin/dev || goto :error
  rem Le ZIP peut etre plus ancien que origin/dev : ne jamais appeler cela une mise a jour.
  git diff --quiet
  if errorlevel 1 (
    echo [ATTENTION] Le ZIP extrait differe du dernier dev GitHub.
    echo Aucun fichier n'a ete ecrase. Telechargez un nouveau ZIP de dev
    echo ou examinez les changements locaux avant de poursuivre les tests.
    git status --short
    goto :error
  )
  echo [OK] ZIP rattache au commit courant de dev, sans ecrasement.
) else (
  for /f "delims=" %%U in ('git remote get-url origin 2^>nul') do set "ORIGIN=%%U"
  if not defined ORIGIN (echo [ERREUR] Remote origin absent. & goto :error)
  if /i not "!ORIGIN!"=="https://github.com/Karmadibsa/Myrte.git" if /i not "!ORIGIN!"=="git@github.com:Karmadibsa/Myrte.git" (
    echo [ERREUR] Remote non attendu : !ORIGIN!
    goto :error
  )
  git branch --show-current | findstr /x /c:"dev" >nul || (echo [ERREUR] Ouvrez d'abord la branche dev. & goto :error)
  rem Une premiere tentative interrompue peut laisser un depot Git sans HEAD.
  git rev-parse --verify HEAD >nul 2>&1
  if errorlevel 1 (
    echo Reprise de l'initialisation Git interrompue...
    git fetch origin dev || goto :error
    git reset --mixed origin/dev || goto :error
    git diff --quiet
    if errorlevel 1 (
      echo [ATTENTION] Fichiers ZIP differents de dev : aucune suppression effectuee.
      git status --short
      goto :error
    )
    echo [OK] Initialisation Git reprise sans ecraser les fichiers.
    goto :success
  )
  git diff --quiet || (echo [ERREUR] Changements locaux a conserver : pull annule. & goto :error)
  git diff --cached --quiet || (echo [ERREUR] Changements indexes : pull annule. & goto :error)
  echo Mise a jour rapide de dev sans ecraser les modifications...
  git pull --ff-only origin dev || goto :error
)
:success
echo.
git status --short --branch
echo [OK] Synchronisation terminee. Aucun reset --hard ni clean -fd.
pause
exit /b 0
:no-winget
echo [ERREUR] winget absent. Installez Git pour Windows puis relancez.
:error
echo [ERREUR] Synchronisation incomplete. Verifiez le message ci-dessus.
pause
exit /b 1
