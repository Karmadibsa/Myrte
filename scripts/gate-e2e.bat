@echo off
setlocal
pushd "%~dp0\.." || exit /b 1

where node >nul 2>&1 || (
  echo [ERREUR] Node.js est introuvable.
  goto :error
)
where pnpm >nul 2>&1 || (
  echo [ERREUR] pnpm est introuvable.
  goto :error
)

echo [1/5] Auto-tests du preflight E2E (sans acces a la base)...
node --test scripts\test-e2e-env.mjs
if errorlevel 1 goto :error

echo [2/5] Verification des credentials E2E synthetiques...
node scripts\check-e2e-env.mjs
if errorlevel 1 goto :error

echo [3/5] Provisioning Auth local sur les identites seedees...
call pnpm e2e:provision
if errorlevel 1 goto :error

echo [4/5] Playwright web...
call pnpm test:e2e
if errorlevel 1 goto :error

echo [5/5] Playwright admin...
call pnpm test:e2e:admin
if errorlevel 1 goto :error

echo.
echo Suites E2E web + admin terminees avec succes.
echo Les validations PWA/Push/manuelles restent separees.
popd
exit /b 0

:error
echo.
echo [ERREUR] Gate E2E interrompue.
popd
exit /b 1
