@echo off
setlocal EnableExtensions
cd /d "%~dp0.." || goto :error
title Myrte - Site unique (vitrine, demo, app)
where node >nul 2>&1 || (echo [ERREUR] Node.js introuvable. Installe Node.js 24.21.0 puis relance. & goto :error)
if not exist "node_modules\vite\bin\vite.js" (
  echo [ERREUR] Il manque les dependances. Lance d'abord scripts\install.bat, puis relance ce fichier.
  goto :error
)
echo.
echo  ==============================================================
echo    MYRTE - SITE UNIQUE EN LOCAL
echo  ==============================================================
echo    Vitrine + version testeurs : http://localhost:5175/
echo    Maquette complete          : http://localhost:5175/demo
echo    Vraie app                  : http://localhost:5175/app
echo    (L'app a besoin de Supabase local : scripts\dev.bat le demarre.)
echo    L'admin chercheur reste a part : http://localhost:5174
echo.
echo    GARDE CETTE FENETRE OUVERTE. Pour arreter : ferme-la.
echo  --------------------------------------------------------------
start "" "http://localhost:5175/"
node scripts\dev-site.mjs
if errorlevel 1 goto :error
exit /b 0

:error
echo.
pause
exit /b 1
