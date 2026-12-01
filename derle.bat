@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [Turkcord] Derleniyor...
call pnpm build || goto hata
echo [Turkcord] Tamam. Degisikliklerin gecmesi icin Discord'u tamamen kapatip ac.
pause
exit /b 0
:hata
echo [Turkcord] HATA: derleme basarisiz.
pause
exit /b 1
