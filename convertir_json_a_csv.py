#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Conversor utilitario de archivos JSON de recetas a CSV para bases de datos.
Exporta con los 11 campos estandarizados del proyecto:
  1. titulo
  2. tiempo_de_preparacion
  3. tiempo_de_coccion
  4. porciones
  5. dificultad
  6. categoria
  7. ingredientes
  8. pasos
  9. imagen
  10. url
  11. fuente
"""

import csv
import json
import sys
from pathlib import Path

EXPORT_FIELDS = [
    "titulo",
    "tiempo_de_preparacion",
    "tiempo_de_coccion",
    "porciones",
    "dificultad",
    "categoria",
    "ingredientes",
    "pasos",
    "imagen",
    "url",
    "fuente",
]

DEFAULT_FUENTES = {
    "dereyes_recetas.json": "De Reyes",
    "gourmet_recetas.json": "Gourmet.cl",
    "martita_recetas.json": "Martita.cl",
    "seriouseats_recetas.json": "Serious Eats",
    "kiwilimon_recetas.json": "Kiwilimón",
    "directoalpaladar_recetas.json": "Directo al Paladar",
    "allrecipes_recetas.json": "Allrecipes",
    "bbcgoodfood_recetas.json": "BBC Good Food",
    "tasty_recetas.json": "Tasty",
}


def serialize_value(val):
    """Serializa listas al estándar CSV de Scrapy (elementos unidos por coma)."""
    if val is None:
        return ""
    if isinstance(val, list):
        return ",".join(str(x) for x in val)
    return str(val)


def convert_json_to_csv(json_path: Path, csv_path: Path = None, default_fuente: str = ""):
    if not json_path.exists():
        print(f"[AVISO] El archivo {json_path.name} no existe, omitiendo.")
        return False

    if csv_path is None:
        csv_path = json_path.with_suffix(".csv")

    print(f"[*] Leyendo {json_path.name}...")
    try:
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"[ERROR] No se pudo leer {json_path.name}: {e}")
        return False

    if not isinstance(data, list):
        print(f"[ERROR] Formato inesperado en {json_path.name} (se esperaba una lista).")
        return False

    fuente_fallback = default_fuente or DEFAULT_FUENTES.get(json_path.name, "")

    print(f"[*] Exportando {len(data)} recetas a {csv_path.name}...")
    with open(csv_path, "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f, quoting=csv.QUOTE_MINIMAL)
        # Escribir encabezado
        writer.writerow(EXPORT_FIELDS)

        for item in data:
            if not isinstance(item, dict):
                continue
            row = []
            for field in EXPORT_FIELDS:
                val = item.get(field, "")
                if field == "fuente" and not val:
                    val = fuente_fallback
                row.append(serialize_value(val))
            writer.writerow(row)

    print(f"[OK] Archivo generado exitosamente: {csv_path.name} ({len(data)} filas)\n")
    return True


def convert_all(base_dir: Path = None):
    if base_dir is None:
        base_dir = Path(__file__).resolve().parent

    targets = [
        ("dereyes_recetas.json", "De Reyes"),
        ("gourmet_recetas.json", "Gourmet.cl"),
        ("martita_recetas.json", "Martita.cl"),
        ("seriouseats_recetas.json", "Serious Eats"),
        ("kiwilimon_recetas.json", "Kiwilimón"),
        ("directoalpaladar_recetas.json", "Directo al Paladar"),
        ("allrecipes_recetas.json", "Allrecipes"),
        ("bbcgoodfood_recetas.json", "BBC Good Food"),
        ("tasty_recetas.json", "Tasty"),
    ]

    total_converted = 0
    for filename, fuente in targets:
        json_file = base_dir / filename
        if json_file.exists():
            if convert_json_to_csv(json_file, default_fuente=fuente):
                total_converted += 1

    # También revisar dentro de scraping_recetas/ si existen allí
    scraping_dir = base_dir / "scraping_recetas"
    if scraping_dir.exists():
        for filename, fuente in targets:
            json_file = scraping_dir / filename
            if json_file.exists():
                if convert_json_to_csv(json_file, default_fuente=fuente):
                    total_converted += 1

    print(f"==================================================")
    print(f" Proceso finalizado. Total convertidos: {total_converted}")
    print(f"==================================================")


if __name__ == "__main__":
    if len(sys.argv) > 1:
        # Convertir archivo específico pasado por argumento
        target = Path(sys.argv[1])
        convert_json_to_csv(target)
    else:
        # Convertir todos los disponibles en la raíz
        convert_all()
