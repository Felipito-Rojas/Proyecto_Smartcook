#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Ejecutable interactivo y por línea de comandos para los scrapers de recetas.
Permite ejecutar individualmente o en conjunto las 9 fuentes:

  Español:
    1. De Reyes (dereyes.py)                    -> dereyes_recetas.json + dereyes_recetas.csv
    2. Gourmet.cl (gurmet.py)                  -> gourmet_recetas.json + gourmet_recetas.csv
    3. Martita.cl (martita.py)                 -> martita_recetas.json + martita_recetas.csv
    4. Kiwilimón (kiwilimon.py)                -> kiwilimon_recetas.json + kiwilimon_recetas.csv
    5. Directo al Paladar (directoalpaladar.py) -> directoalpaladar_recetas.json + directoalpaladar_recetas.csv

  Inglés (Internacional):
    6. Serious Eats (seriouseats.py)           -> seriouseats_recetas.json + seriouseats_recetas.csv
    7. Allrecipes (allrecipes.py)              -> allrecipes_recetas.json + allrecipes_recetas.csv
    8. BBC Good Food (bbcgoodfood.py)          -> bbcgoodfood_recetas.json + bbcgoodfood_recetas.csv
    9. Tasty (tasty.py)                        -> tasty_recetas.json + tasty_recetas.csv

  Lotes y Utilidades:
    10. Ejecutar todos en Español (1 a 5)
    11. Ejecutar todos en Inglés (6 a 9)
    12. Ejecutar TODOS los scrapers (1 a 9)
    13. Conversión instantánea de JSONs existentes a CSV
"""

import argparse
import os
import subprocess
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
SCRAPY_DIR = BASE_DIR / "scrapy" / "recetas"
SPIDERS_DIR = SCRAPY_DIR / "recetas" / "spiders"

# Detectar intérprete de Python dentro del entorno virtual si existe
VENV_PYTHON = BASE_DIR / "env_ia" / "Scripts" / "python.exe"
PYTHON_EXE = str(VENV_PYTHON) if VENV_PYTHON.exists() else sys.executable

SPIDERS_INFO = {
    "1": ("dereyes.py", "De Reyes", "dereyes_recetas"),
    "2": ("gurmet.py", "Gourmet.cl", "gourmet_recetas"),
    "3": ("martita.py", "Martita.cl", "martita_recetas"),
    "4": ("kiwilimon.py", "Kiwilimón", "kiwilimon_recetas"),
    "5": ("directoalpaladar.py", "Directo al Paladar", "directoalpaladar_recetas"),
    "6": ("seriouseats.py", "Serious Eats", "seriouseats_recetas"),
    "7": ("allrecipes.py", "Allrecipes", "allrecipes_recetas"),
    "8": ("bbcgoodfood.py", "BBC Good Food", "bbcgoodfood_recetas"),
    "9": ("tasty.py", "Tasty", "tasty_recetas"),
}


def banner():
    print(r"""
 ======================================================================
         PANEL DE CONTROL - SCRAPERS DE RECETAS (JSON + CSV)
 ======================================================================
  [SECCIÓN ESPAÑOL]
    [1] De Reyes            (dereyes.cl)
    [2] Gourmet.cl          (gourmet.cl)
    [3] Martita.cl          (martita.cl)
    [4] Kiwilimón           (kiwilimon.com)
    [5] Directo al Paladar  (directoalpaladar.com)

  [SECCIÓN INTERNACIONAL - INGLÉS]
    [6] Serious Eats        (seriouseats.com)
    [7] Allrecipes          (allrecipes.com)
    [8] BBC Good Food       (bbcgoodfood.com)
    [9] Tasty               (tasty.co)
 ======================================================================
  Todos los scrapers exportan simultáneamente archivos .json y .csv
  con los 11 campos estandarizados para bases de datos:
  titulo, tiempo_de_preparacion, tiempo_de_coccion, porciones,
  dificultad, categoria, ingredientes, pasos, imagen, url, fuente.
 ======================================================================
""")


def run_spider(spider_file: str, name: str):
    script_path = SPIDERS_DIR / spider_file
    if not script_path.exists():
        print(f"[ERROR] No se encontró el archivo: {script_path}")
        return False

    print(f"\n>>> INICIANDO SCRAPER: {name} ({spider_file})")
    print(f">>> Directorio de trabajo: {BASE_DIR}")
    print(f">>> Intérprete Python: {PYTHON_EXE}")
    print(">>> Presione Ctrl+C en cualquier momento para cancelar.\n")

    cmd = [PYTHON_EXE, str(script_path)]
    try:
        res = subprocess.run(cmd, cwd=str(BASE_DIR))
        if res.returncode == 0:
            print(f"\n[OK] Scraper {name} finalizó correctamente.")
            return True
        else:
            print(f"\n[ERROR] El scraper {name} terminó con código {res.returncode}.")
            return False
    except KeyboardInterrupt:
        print(f"\n[!] Ejecución interrumpida por el usuario.")
        return False
    except Exception as e:
        print(f"\n[ERROR] Falló la ejecución de {name}: {e}")
        return False


def run_converter():
    converter_path = BASE_DIR / "convertir_json_a_csv.py"
    if not converter_path.exists():
        print(f"[ERROR] No se encontró {converter_path.name}")
        return False

    print("\n>>> CONVIRTIENDO ARCHIVOS JSON EXISTENTES A CSV...")
    cmd = [PYTHON_EXE, str(converter_path)]
    res = subprocess.run(cmd, cwd=str(BASE_DIR))
    return res.returncode == 0


def menu():
    while True:
        banner()
        print(" Opciones de ejecución:")
        print("   --- Español ---")
        print("   1. De Reyes            -> dereyes_recetas.json/.csv")
        print("   2. Gourmet.cl          -> gourmet_recetas.json/.csv")
        print("   3. Martita.cl          -> martita_recetas.json/.csv")
        print("   4. Kiwilimón           -> kiwilimon_recetas.json/.csv")
        print("   5. Directo al Paladar  -> directoalpaladar_recetas.json/.csv")
        print("   --- Inglés (Internacional) ---")
        print("   6. Serious Eats        -> seriouseats_recetas.json/.csv")
        print("   7. Allrecipes          -> allrecipes_recetas.json/.csv")
        print("   8. BBC Good Food       -> bbcgoodfood_recetas.json/.csv")
        print("   9. Tasty               -> tasty_recetas.json/.csv")
        print("   --- Ejecuciones en lote y utilidades ---")
        print("   10. Ejecutar todos los scrapers en ESPAÑOL (1 al 5)")
        print("   11. Ejecutar todos los scrapers en INGLÉS (6 al 9)")
        print("   12. Ejecutar TODOS los 9 scrapers en secuencia")
        print("   13. Generar CSVs a partir de JSONs existentes (instantáneo)")
        print("   0. Salir")
        print(" ----------------------------------------------------------------------")

        try:
            choice = input(" Seleccione una opción [0-13]: ").strip()
        except (KeyboardInterrupt, EOFError):
            print("\nSaliendo...")
            break

        if choice in SPIDERS_INFO:
            filename, label, _ = SPIDERS_INFO[choice]
            run_spider(filename, label)
        elif choice == "10":
            print("\n>>> INICIANDO SCRAPERS EN ESPAÑOL (1 AL 5)...")
            for k in ["1", "2", "3", "4", "5"]:
                filename, label, _ = SPIDERS_INFO[k]
                run_spider(filename, label)
            print("\n[OK] Scrapers en español finalizados.")
        elif choice == "11":
            print("\n>>> INICIANDO SCRAPERS EN INGLÉS (6 AL 9)...")
            for k in ["6", "7", "8", "9"]:
                filename, label, _ = SPIDERS_INFO[k]
                run_spider(filename, label)
            print("\n[OK] Scrapers en inglés finalizados.")
        elif choice == "12":
            print("\n>>> INICIANDO EJECUCIÓN COMPLETA DE LOS 9 SCRAPERS...")
            for k in ["1", "2", "3", "4", "5", "6", "7", "8", "9"]:
                filename, label, _ = SPIDERS_INFO[k]
                run_spider(filename, label)
            print("\n[OK] Los 9 scrapers han finalizado.")
        elif choice == "13":
            run_converter()
        elif choice in ("0", "q", "exit"):
            print("\nHasta luego.")
            break
        else:
            print("\n[!] Opción no válida. Intente nuevamente.")

        input("\nPresione ENTER para continuar...")


def parse_args():
    parser = argparse.ArgumentParser(description="Ejecutor de scrapers de recetas (JSON y CSV)")
    parser.add_argument("--dereyes", action="store_true", help="Ejecutar De Reyes")
    parser.add_argument("--gourmet", action="store_true", help="Ejecutar Gourmet.cl")
    parser.add_argument("--martita", action="store_true", help="Ejecutar Martita.cl")
    parser.add_argument("--kiwilimon", action="store_true", help="Ejecutar Kiwilimón")
    parser.add_argument("--directoalpaladar", action="store_true", help="Ejecutar Directo al Paladar")
    parser.add_argument("--seriouseats", action="store_true", help="Ejecutar Serious Eats")
    parser.add_argument("--allrecipes", action="store_true", help="Ejecutar Allrecipes")
    parser.add_argument("--bbcgoodfood", action="store_true", help="Ejecutar BBC Good Food")
    parser.add_argument("--tasty", action="store_true", help="Ejecutar Tasty")
    parser.add_argument("--espanol", action="store_true", help="Ejecutar todos en español (1 al 5)")
    parser.add_argument("--ingles", action="store_true", help="Ejecutar todos en inglés (6 al 9)")
    parser.add_argument("--all", action="store_true", help="Ejecutar los 9 scrapers")
    parser.add_argument("--convertir-csv", action="store_true", help="Convertir JSONs existentes a CSV")
    return parser.parse_args()


if __name__ == "__main__":
    args = parse_args()
    if args.dereyes:
        run_spider("dereyes.py", "De Reyes")
    elif args.gourmet:
        run_spider("gurmet.py", "Gourmet.cl")
    elif args.martita:
        run_spider("martita.py", "Martita.cl")
    elif args.kiwilimon:
        run_spider("kiwilimon.py", "Kiwilimón")
    elif args.directoalpaladar:
        run_spider("directoalpaladar.py", "Directo al Paladar")
    elif args.seriouseats:
        run_spider("seriouseats.py", "Serious Eats")
    elif args.allrecipes:
        run_spider("allrecipes.py", "Allrecipes")
    elif args.bbcgoodfood:
        run_spider("bbcgoodfood.py", "BBC Good Food")
    elif args.tasty:
        run_spider("tasty.py", "Tasty")
    elif args.espanol:
        for k in ["1", "2", "3", "4", "5"]:
            filename, label, _ = SPIDERS_INFO[k]
            run_spider(filename, label)
    elif args.ingles:
        for k in ["6", "7", "8", "9"]:
            filename, label, _ = SPIDERS_INFO[k]
            run_spider(filename, label)
    elif args.all:
        for k in ["1", "2", "3", "4", "5", "6", "7", "8", "9"]:
            filename, label, _ = SPIDERS_INFO[k]
            run_spider(filename, label)
    elif args.convertir_csv:
        run_converter()
    else:
        menu()
