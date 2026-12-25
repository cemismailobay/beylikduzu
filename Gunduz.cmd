@echo off
setlocal
cd /d "%~dp0"
echo gunduz - sadece bu bilgisayarda. Kapatmak icin Ctrl+C.
echo PC      http://127.0.0.1:18786/?gunduz=1^&fps=1^&kalite=orta
echo Mobil   http://127.0.0.1:18786/telefon.html?gunduz=1^&fps=1^&kalite=orta
node --preserve-symlinks-main tools/yerel.js 18786 --gunduz
if errorlevel 1 pause
