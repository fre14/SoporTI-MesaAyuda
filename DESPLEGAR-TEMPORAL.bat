@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Desplegando SoporTI en Cloudflare (cuenta temporal, sin navegador)...
node scripts\deploy-cloudflare-temporal.mjs
echo.
pause
