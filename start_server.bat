@echo off
echo Iniciando servidor en el puerto 8000...
start http://localhost:8000
python -m http.server 8000


