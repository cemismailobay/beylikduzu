@echo off
setlocal
cd /d "%~dp0"
echo ATOLYE - karakter, araba ve harita inceleme. Sadece bu bilgisayarda calisir. Kapatmak icin bu pencereyi kapat.
echo Adres: http://127.0.0.1:8090
node tools/atolye/atolye.js 8090 --ac
if errorlevel 1 pause
