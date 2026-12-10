@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Desplegando SoporTI en Cloudflare... (si se abre el navegador, pulsa Allow)
node scripts\deploy-cloudflare.mjs
echo.
pause
