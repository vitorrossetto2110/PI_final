@echo off
title ThermoHouse - Frontend Industrial Dashboard
echo ========================================================
echo  Iniciando ThermoHouse Industrial Dashboard
echo ========================================================
echo.

:: 1. Verifica se o Node.js esta instalado no computador
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERRO] O Node.js nao foi encontrado no seu computador!
    echo Por favor, instale o Node.js LTS em https://nodejs.org/ e tente novamente.
    echo.
    pause
    exit /b
)

:: 2. Abre o navegador automaticamente
echo Abrindo o painel no seu navegador...
start http://localhost:3000

echo.
echo ========================================================
echo  Servidor em execucao em http://localhost:3000!
echo  Para encerrar, feche esta janela do terminal.
echo ========================================================
echo.

:: 3. Inicia o servidor nativo Node.js (ZERO dependencias externas!)
node server.js

pause
