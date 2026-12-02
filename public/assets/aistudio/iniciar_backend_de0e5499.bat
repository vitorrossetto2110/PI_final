@echo off
title ThermoHouse - Backend Bridge ESP32
echo ========================================================
echo  Iniciando Backend Python (Ponte ESP32 - ThermoHouse 3D)
echo ========================================================
cd /d "%~dp0..\Frontend\projeto-integrador\backend"
python server.py
pause
