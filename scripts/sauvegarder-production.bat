@echo off
setlocal EnableExtensions
cd /d "%~dp0.." || goto :error
title Myrte - Sauvegarde chiffree de la base
where node >nul 2>&1 || (echo [ERREUR] Node.js introuvable. & goto :error)
docker info >nul 2>&1 || (echo [ERREUR] Demarre Docker Desktop, puis relance ce fichier. & goto :error)
echo.
echo  Lecture seule : la base n'est pas modifiee.
echo  Dossier : %USERPROFILE%\Myrte-sauvegardes
echo  La phrase secrete ne s'affiche pas quand tu la tapes. Sans elle, la sauvegarde est illisible.
echo.
node scripts\backup-prod.mjs create --linked --dir "%USERPROFILE%\Myrte-sauvegardes"
if errorlevel 1 goto :error
echo.
echo  Sauvegarde terminee.
pause
exit /b 0

:error
echo.
echo  La sauvegarde n'a pas ete faite.
pause
exit /b 1
