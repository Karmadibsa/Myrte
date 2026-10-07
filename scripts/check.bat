@echo off
setlocal
pushd "%~dp0\.." || exit /b 1

where pnpm >nul 2>&1 || (
  echo [ERREUR] pnpm est introuvable. Lancez d'abord scripts\install.bat.
  goto :error
)

echo [1/2] Qualite statique, format, lint, TypeScript, unit et build...
call pnpm check
if errorlevel 1 goto :error

echo [2/2] Tests PostgreSQL / pgTAP...
call pnpm test:db
if errorlevel 1 goto :error

echo.
echo Validation code + DB terminee avec succes.
echo Cela ne valide pas encore Playwright, PWA, Push ni les controles manuels.
popd
exit /b 0

:error
echo.
echo [ERREUR] Validation interrompue au premier echec.
popd
exit /b 1
