@echo off
chcp 65001 >nul
cd /d "%~dp0"
set /p MESAJ=Bu guncellemede ne degisti (bos birakabilirsin): 
node scripts\yayinla.mjs %MESAJ%
echo.
pause
