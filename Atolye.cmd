@echo off
setlocal
cd /d "%~dp0"
echo ATOLYE - karakter, araba ve harita inceleme. Telefon ayni Wi-Fi agindaysa ondan da acilir. Kapatmak icin bu pencereyi kapat.
echo Adres: http://127.0.0.1:8090
node tools/atolye/atolye.js 8090 --telefon --ac
if errorlevel 1 pause
