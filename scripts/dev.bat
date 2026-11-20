@echo off
setlocal
pushd "%~dp0\.." || exit /b 1

where pnpm >nul 2>&1 || (
  echo [ERREUR] pnpm est introuvable. Lancez d'abord scripts\install.bat.
  goto :error
)
where docker >nul 2>&1 || (
  echo [ERREUR] Docker Desktop est requis pour Supabase local.
  goto :error
)
docker info >nul 2>&1 || (
  echo [ERREUR] Docker est installe mais le moteur ne repond pas.
  goto :error
)

call pnpm db:start
if errorlevel 1 goto :error

call pnpm dev
set "DEV_EXIT=%ERRORLEVEL%"
popd
exit /b %DEV_EXIT%

:error
popd
exit /b 1
