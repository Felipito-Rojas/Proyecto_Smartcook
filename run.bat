@echo off
chcp 65001 > nul
echo ========================================================
echo   🍳 INICIANDO SMARTCOOKIA (MOTOR CULINARIO)
echo ========================================================

REM Detectar Java
set JAVAC_CMD=javac
set JAVA_CMD=java

if exist "C:\Users\benja\.jdks\openjdk-25\bin\javac.exe" (
    set JAVAC_CMD="C:\Users\benja\.jdks\openjdk-25\bin\javac.exe"
    set JAVA_CMD="C:\Users\benja\.jdks\openjdk-25\bin\java.exe"
)

echo [1/2] Compilando clases Java...
if not exist "bin" mkdir bin

REM Compilar todas las clases del proyecto
%JAVAC_CMD% -encoding UTF-8 -cp ".;lib/*" -d bin src\main\java\com\smartcookia\model\*.java src\main\java\com\smartcookia\auth\*.java src\main\java\com\smartcookia\repository\*.java src\main\java\com\smartcookia\optimizer\*.java src\main\java\com\smartcookia\service\*.java src\main\java\com\smartcookia\server\*.java src\main\java\com\smartcookia\Main.java

if %ERRORLEVEL% NEQ 0 (
    echo ❌ Error durante la compilacion.
    pause
    exit /b %ERRORLEVEL%
)

echo [2/2] Iniciando Servidor Web SmartcookIA en http://localhost:8080 ...
%JAVA_CMD% -Xmx2G -cp "bin;lib/*" com.smartcookia.Main 8080
pause
