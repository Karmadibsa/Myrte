@echo off
setlocal

where node >nul 2>&1 || (echo [ERREUR] Node.js 24 LTS est requis. & exit /b 1)
where docker >nul 2>&1 || (echo [ERREUR] Docker Desktop est requis pour Supabase local. & exit /b 1)

echo [1/6] Activation de Corepack...
call corepack enable || exit /b 1

if not exist .env (
  echo [2/6] Creation de .env depuis .env.example...
  copy .env.example .env >nul || exit /b 1
) else (
  echo [2/6] .env deja present.
)

echo [3/6] Installation des dependances...
call pnpm install || exit /b 1

echo [4/6] Demarrage de Supabase local...
call pnpm db:start || exit /b 1

echo [5/6] Application des migrations et seeds...
call pnpm db:reset || exit /b 1

echo [6/6] Generation des types Supabase...
call pnpm db:types || exit /b 1

echo.
echo Installation locale Myrte terminee.
echo Lancez ensuite scripts\check.bat puis scripts\dev.bat.
endlocal
