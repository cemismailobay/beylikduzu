@echo off
setlocal
cd /d "%~dp0"
echo Beykent - sadece bu bilgisayarda. Kapatmak icin Ctrl+C.
echo PC      http://127.0.0.1:18785/?beykent=1^&fps=1^&kalite=orta
echo Mobil   http://127.0.0.1:18785/telefon.html?beykent=1^&fps=1^&kalite=orta
node --preserve-symlinks-main tools/yerel.js 18785 --beykent
if errorlevel 1 pause
