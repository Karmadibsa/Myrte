@echo off
setlocal EnableExtensions
cd /d "%~dp0.." || goto :error
title Myrte - Maquette en local
where node >nul 2>&1 || (echo [ERREUR] Node.js introuvable. Installe Node.js 24.21.0 puis relance. & goto :error)
if not exist "node_modules\.bin\vite.cmd" (
  echo [ERREUR] Il manque les dependances. Lance d'abord scripts\install.bat, puis relance ce fichier.
  goto :error
)

cls
echo.
echo  ==============================================================
echo    MYRTE - LANCER LA MAQUETTE SUR CET ORDINATEUR
echo  ==============================================================
echo.
echo    Que veux-tu faire ? Tape le chiffre correspondant.
echo.
echo    [1] TESTER COMME UN NOUVEAU TESTEUR
echo        Version test remise a zero : la page d'accueil, puis le
echo        panneau "Merci de tester Myrte" (test guide ou libre).
echo        C'est exactement ce que verront tes testeurs.
echo.
echo    [2] REPRENDRE LA VERSION TEST
echo        La meme chose, sans rien effacer : tu reprends ou tu en etais.
echo.
echo    [3] VERSION COMPLETE (pour toi)
echo        Tous les profils (Axel, Prisca, Stephane...), tous les
echo        questionnaires (T0, J14, J28, Volet E) et la vue chercheur.
echo.
echo    [4] VOIR LES RESULTATS DES TESTS
echo        Par mission et par testeur, journal detaille de chaque test,
echo        export pour Excel (CSV).
echo.
echo    [5] FAIRE TESTER SUR UN TELEPHONE (meme wifi que ce PC)
echo        Le telephone ouvre la maquette, ce PC affiche les resultats.
echo.
echo    Astuce : en haut de la page, "Ordinateur / Telephone" bascule
echo    entre la vue PC et un cadre de telephone.
echo.
choice /c 12345 /n /m "   Ton choix (1, 2, 3, 4 ou 5) : "
set "PICK=%ERRORLEVEL%"
set "HOSTARG="
if "%PICK%"=="1" set "OPENPATH=/?v=public&fresh=1"
if "%PICK%"=="2" set "OPENPATH=/?v=public"
if "%PICK%"=="3" set "OPENPATH=/"
if "%PICK%"=="4" set "OPENPATH=/?admin&tests"
if "%PICK%"=="5" set "OPENPATH=/?admin&tests"
if "%PICK%"=="5" set "HOSTARG=--host"

echo.
echo  --------------------------------------------------------------
if "%PICK%"=="1" echo   La page s'ouvre dans ton navigateur dans quelques secondes.
if "%PICK%"=="2" echo   La page s'ouvre dans ton navigateur dans quelques secondes.
if "%PICK%"=="3" echo   La page s'ouvre dans ton navigateur dans quelques secondes.
if "%PICK%"=="4" echo   Les resultats s'ouvrent dans ton navigateur dans quelques secondes.
if "%PICK%"=="5" goto :phone
goto :afterinfo

:phone
echo   1. Connecte le telephone au meme wifi que ce PC.
echo   2. Sur le telephone, ouvre une de ces adresses :
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
  for /f "tokens=*" %%b in ("%%a") do echo         http://%%b:5175/?v=public^&fresh=1
)
echo   3. "Installer l'appli" n'est pas possible en local : touche
echo      "Je n'arrive pas a l'installer" pour continuer.
echo   4. Ce PC ouvre les resultats : recharge la page apres chaque test.
echo   Si Windows demande d'autoriser Node.js sur le reseau, accepte
echo   pour les reseaux prives.

:afterinfo
echo.
echo   Chaque test est enregistre dans .local-feedback\tests\
echo   (un fichier par testeur, jamais envoye sur Git).
echo.
echo   GARDE CETTE FENETRE OUVERTE pendant les tests.
echo   Pour arreter la maquette : ferme cette fenetre.
echo  --------------------------------------------------------------
echo.

rem Maquette deja lancee (autre fenetre) : on ouvre simplement la bonne page.
netstat -ano | findstr /r /c:":5175 .*LISTENING" >nul 2>&1
if not errorlevel 1 if not "%PICK%"=="5" (
  echo   La maquette tourne deja dans une autre fenetre : ouverture de la page.
  start "" "http://localhost:5175%OPENPATH%"
  ping -n 3 127.0.0.1 >nul
  exit /b 0
)
rem --bypass-lock : un verrou peut rester apres une fermeture brutale ; le port reste exclusif.
call "%CD%\node_modules\.bin\vite.cmd" apps\prototype --port 5175 --strictPort --bypass-lock %HOSTARG% --open "%OPENPATH%"
if errorlevel 1 (
  echo.
  echo [ERREUR] La maquette n'a pas pu demarrer. Fais une capture de cette fenetre et envoie-la moi.
  goto :error
)
exit /b 0

:error
echo.
pause
exit /b 1
