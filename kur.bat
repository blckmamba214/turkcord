@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [Turkcord] Bagimliliklar kuruluyor...
call pnpm install --frozen-lockfile || goto hata
echo [Turkcord] Derleniyor...
call pnpm build || goto hata
echo.
echo [Turkcord] Discord tamamen kapali olmali (sistem tepsisinden de cik).
echo Acilan menuden kurmak istedigin Discord surumunu sec.
pause
call pnpm inject
echo.
echo [Turkcord] Bitti. Discord'u ac: Ayarlar ^> Turkcord
pause
exit /b 0
:hata
echo [Turkcord] HATA: islem basarisiz oldu, yukaridaki ciktiya bak.
pause
exit /b 1
