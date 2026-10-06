@echo off
where node >nul 2>&1 || (echo Node.js 24 LTS est requis. & exit /b 1)
call corepack enable
call pnpm install
