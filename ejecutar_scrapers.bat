@echo off
chcp 65001 >nul
title Scrapers de Recetas - JSON y CSV
cd /d "%~dp0"

:: Detectar entorno virtual de Python
if exist "env_ia\Scripts\python.exe" (
    set "PYTHON_CMD=env_ia\Scripts\python.exe"
) else (
    set "PYTHON_CMD=python"
)

:: Si se pasaron argumentos por línea de comandos, transferirlos directamente
if not "%~1"=="" (
    "%PYTHON_CMD%" ejecutar_scrapers.py %*
    goto :fin
)

:: Modo interactivo
"%PYTHON_CMD%" ejecutar_scrapers.py

:fin
pause
