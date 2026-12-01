@echo off
chcp 65001 >nul
title Turkcord Kurulum
setlocal

set "DEPO=blckmamba214/Turkcord"
set "KAYNAK=https://raw.githubusercontent.com/%DEPO%/yayin"
set "HEDEF=%APPDATA%\Turkcord"

echo.
echo  Turkcord kurulumu
echo  -----------------
echo  Devam etmeden once Discord'u TAMAMEN kapat (sag alttaki simgeden de cik).
echo.
pause

if not exist "%HEDEF%\dist" mkdir "%HEDEF%\dist"

echo [1/3] Turkcord dosyalari indiriliyor...
for %%F in (patcher.js preload.js renderer.js renderer.css) do (
    curl -fsSL "%KAYNAK%/%%F" -o "%HEDEF%\dist\%%F" || goto hata
)

echo [2/3] Kurucu indiriliyor...
curl -fsSL "https://github.com/Vencord/Installer/releases/latest/download/VencordInstallerCli.exe" -o "%HEDEF%\KurucuCli.exe" || goto hata

echo [3/3] Discord'a ekleniyor. Acilan listeden Discord surumunu sec.
set "VENCORD_USER_DATA_DIR=%HEDEF%"
set "VENCORD_DEV_INSTALL=1"
"%HEDEF%\KurucuCli.exe" --install
if errorlevel 1 goto hata

echo.
echo  Tamam! Discord'u ac: Ayarlar ^> Turkcord
echo  Guncellemeler bundan sonra otomatik gelir.
echo.
pause
exit /b 0

:hata
echo.
echo  HATA: kurulum tamamlanamadi. Internet baglantini ve Discord'un kapali oldugunu kontrol et.
echo.
pause
exit /b 1
