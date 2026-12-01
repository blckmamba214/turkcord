@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [Turkcord] Discord tamamen kapali olmali.
pause
call pnpm uninject
pause
