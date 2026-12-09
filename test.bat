@echo off
chcp 65001 > nul
echo ========================================================
echo   TESTING SMARTCOOKIA (QA)
echo ========================================================

set JAVAC_CMD=javac
set JAVA_CMD=java

if exist "C:\Users\benja\.jdks\openjdk-25\bin\javac.exe" (
    set JAVAC_CMD="C:\Users\benja\.jdks\openjdk-25\bin\javac.exe"
    set JAVA_CMD="C:\Users\benja\.jdks\openjdk-25\bin\java.exe"
)

echo [1/2] Compilando clases y pruebas...
if not exist "bin" mkdir bin

%JAVAC_CMD% -encoding UTF-8 -cp ".;lib/*;bin" -d bin src\main\java\com\smartcookia\model\*.java src\main\java\com\smartcookia\auth\*.java src\main\java\com\smartcookia\repository\*.java src\main\java\com\smartcookia\optimizer\*.java src\main\java\com\smartcookia\service\*.java src\main\java\com\smartcookia\server\*.java src\main\java\com\smartcookia\Main.java src\test\java\com\smartcookia\test\*.java

if %ERRORLEVEL% NEQ 0 (
    echo Error durante la compilacion de pruebas.
    exit /b %ERRORLEVEL%
)

echo [2/2] Ejecutando Runner de Pruebas...
%JAVA_CMD% -cp "bin;lib/*" com.smartcookia.test.TestRunner
