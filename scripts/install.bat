@echo off
setlocal
pushd "%~dp0\.." || exit /b 1

where node >nul 2>&1 || (
  echo [ERREUR] Node.js 24.21.0 est requis.
  popd
  exit /b 1
)

for /f "delims=" %%V in ('node -p "process.versions.node"') do set "NODE_VERSION=%%V"
if not "%NODE_VERSION%"=="24.21.0" (
  echo [ERREUR] Node.js 24.21.0 est requis. Version detectee : %NODE_VERSION%
  popd
  exit /b 1
)

echo [1/2] Activation de Corepack...
call corepack enable
if errorlevel 1 goto :error

echo [2/2] Installation des dependances...
if exist pnpm-lock.yaml (
  call pnpm install --frozen-lockfile
) else (
  echo [INFO] pnpm-lock.yaml absent : installation normale pour generer le lockfile.
  call pnpm install
)
if errorlevel 1 goto :error

echo.
echo Installation terminee.
popd
exit /b 0

:error
echo.
echo [ERREUR] Installation interrompue.
popd
exit /b 1
