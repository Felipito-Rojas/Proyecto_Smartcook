@echo off
chcp 65001 > nul
title Cargador DB SmartcookIA - PostgreSQL

echo ========================================================
echo   🍳 CARGADOR AUTOMÁTICO DE BASE DE DATOS SMARTCOOKIA
echo ========================================================
echo.

REM Verificar si python está instalado
where python >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ Python no fue detectado en el PATH del sistema.
    echo Por favor asegúrate de tener Python instalado.
    pause
    exit /b 1
)

REM Ejecutar el script de carga
python "%~dp0cargar_base_datos.py" %*

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ❌ El proceso finalizó con errores. Revisa los mensajes anteriores.
) else (
    echo.
    echo ✅ ¡Carga completada exitosamente!
)

echo.
pause
