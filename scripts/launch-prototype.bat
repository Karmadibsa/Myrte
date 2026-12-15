@echo off
setlocal EnableExtensions
cd /d "%~dp0.." || goto :error
title Myrte - Maquette (local)
where node >nul 2>&1 || (echo [ERREUR] Node.js introuvable. Installe Node.js 24.21.0. & goto :error)
if not exist "node_modules\.bin\vite.cmd" (
  echo [ERREUR] Dependances manquantes. Lance d'abord scripts\install.bat.
  goto :error
)

echo.
echo  ===============================================
echo   MYRTE - MAQUETTE EN LOCAL
echo  ===============================================
echo.
echo   1. Version test, depuis zero (comme un testeur)
echo   2. Version test, reprendre ou j'en etais
echo   3. Version complete (tous les questionnaires, vue chercheur)
echo   4. Resultats des tests (missions, temps, gestes)
echo   5. Version test sur mon telephone (meme wifi)
echo.
choice /c 12345 /n /m "  Ton choix (1 a 5) : "
set "PICK=%ERRORLEVEL%"
set "HOSTARG="
if "%PICK%"=="1" set "OPENPATH=/?v=public&fresh=1"
if "%PICK%"=="2" set "OPENPATH=/?v=public"
if "%PICK%"=="3" set "OPENPATH=/"
if "%PICK%"=="4" set "OPENPATH=/?admin&tests"
if "%PICK%"=="5" (
  set "OPENPATH=/?admin&tests"
  set "HOSTARG=--host"
)

echo.
echo  Les tests passes en local sont enregistres dans .local-feedback\tests\
echo  (un fichier par testeur, jamais envoye sur Git).
if "%PICK%"=="5" (
  echo.
  echo  Sur le telephone, ouvre l'adresse "Network" affichee ci-dessous,
  echo  en ajoutant  /?v=public^&fresh=1  a la fin.
  echo  En local, l'installation n'est pas possible : touche
  echo  "Je n'arrive pas a l'installer" pour continuer dans le navigateur.
  echo  Le PC ouvre les resultats : ils se mettent a jour a chaque test.
)
echo.
echo  Pour arreter : ferme cette fenetre.
echo.
rem Maquette deja lancee (autre fenetre) : on ouvre simplement la bonne page.
netstat -ano | findstr /r /c:":5175 .*LISTENING" >nul 2>&1
if not errorlevel 1 if not "%PICK%"=="5" (
  echo  La maquette tourne deja : ouverture dans le navigateur.
  start "" "http://localhost:5175%OPENPATH%"
  exit /b 0
)
rem --bypass-lock : un verrou peut rester apres une fermeture brutale ; le port reste exclusif.
call "%CD%\node_modules\.bin\vite.cmd" apps\prototype --port 5175 --strictPort --bypass-lock %HOSTARG% --open "%OPENPATH%"
if errorlevel 1 (
  echo.
  echo [ERREUR] La maquette n'a pas pu demarrer. Copie le message ci-dessus et envoie-le moi.
  goto :error
)
exit /b 0

:error
pause
exit /b 1
