@echo off
setlocal
pushd "%~dp0\.." || exit /b 1

where node >nul 2>&1 || (
  echo [ERREUR] Node.js 24.21.0 est requis.
  goto :error
)
for /f "delims=" %%V in ('node -p "process.versions.node"') do set "NODE_VERSION=%%V"
if not "%NODE_VERSION%"=="24.21.0" (
  echo [ERREUR] Node.js 24.21.0 est requis. Version detectee : %NODE_VERSION%
  goto :error
)

where docker >nul 2>&1 || (
  echo [ERREUR] Docker Desktop est requis pour Supabase local.
  goto :error
)
docker info >nul 2>&1 || (
  echo [ERREUR] Docker est installe mais le moteur ne repond pas. Demarrez Docker Desktop.
  goto :error
)

echo [1/6] Activation de Corepack...
call corepack enable
if errorlevel 1 goto :error

if not exist .env (
  echo [2/6] Creation de .env depuis .env.example...
  copy .env.example .env >nul
  if errorlevel 1 goto :error
) else (
  echo [2/6] .env deja present.
)

echo [3/6] Installation des dependances...
if exist pnpm-lock.yaml (
  call pnpm install --frozen-lockfile
) else (
  echo [INFO] pnpm-lock.yaml absent : installation normale pour generer le lockfile.
  call pnpm install
)
if errorlevel 1 goto :error

echo [4/6] Demarrage de Supabase local...
call pnpm db:start
if errorlevel 1 goto :error

echo [5/6] Application des migrations et seeds...
call pnpm db:reset
if errorlevel 1 goto :error

echo [6/6] Generation des types Supabase...
call pnpm db:types
if errorlevel 1 goto :error

echo.
echo Installation locale Myrte terminee.
echo Verifiez le diff de packages\database\src\database.types.ts.
echo Lancez ensuite scripts\check.bat puis les suites E2E documentees.
popd
exit /b 0

:error
echo.
echo [ERREUR] Preparation locale interrompue.
popd
exit /b 1
