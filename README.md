# SmartCook AI — Módulo de Extracción Web (Rama `Web-scrapping`)

## Descripción

Esta rama contiene la infraestructura de extracción automatizada (*Web Scraping*) utilizada para recolectar el corpus de recetas de **SmartCook AI** desde portales gastronómicos en español e inglés.

La aplicación web integrada (Java 25 + PostgreSQL 18) se encuentra en la rama `Smartcook`, y el módulo de normalización léxica en la rama `Normalizacion`.

## Alcance técnico

- **Proyecto Scrapy (`scrapy/recetas/`):** definición de 9 spiders independientes (`allrecipes.py`, `bbcgoodfood.py`, `dereyes.py`, `directoalpaladar.py`, `gurmet.py`, `kiwilimon.py`, `martita.py`, `seriouseats.py`, `tasty.py`), esquema `RecetaItem` (`items.py`), validación y saneamiento (`pipelines.py`) y configuración de rastreo (`settings.py`).
- **Orquestación y conversión:** scripts `ejecutar_scrapers.py`, `ejecutar_scrapers.bat`, `ejecutar_scrapers.ps1` y `convertir_json_a_csv.py` para ejecución por lotes y exportación tabular.
- **Notebooks exploratorios:** pruebas previas de extracción con BeautifulSoup (`beautifulsoup/`) y Selenium (`selenium/`).
- **Salidas extraídas:** datasets `.json` y `.csv` generados por portal.

## Requisitos y ejecución

- Python 3.10 o superior
- Dependencias listadas en `requirements.txt`

```bash
pip install -r requirements.txt
python ejecutar_scrapers.py
```
