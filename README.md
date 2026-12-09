# SmartCook AI — Módulo de Normalización Léxica NLP (Rama `Normalizacion`)

## Descripción

Esta rama contiene el motor modular de Procesamiento de Lenguaje Natural (`Norm_App`) diseñado para depurar líneas crudas de ingredientes extraídas por *Web Scraping* y generar términos canónicos indexables en PostgreSQL, conservando intactas las descripciones originales para su lectura culinaria.

La aplicación web integrada (Java 25 + PostgreSQL 18) se encuentra en la rama `Smartcook`, y el módulo de extracción web en la rama `Web-scrapping`.

## Módulos principales

- `ejecutar_normalizacion.py` / `normalizar_recetas.py`: orquestación del procesamiento por lotes sobre archivos JSON.
- `limpieza_texto.py`: normalización tipográfica, minúsculas y depuración de caracteres.
- `cantidades_unidades.py`: remoción de magnitudes numéricas y unidades métricas o imperiales.
- `extractor_ingrediente.py`: eliminación de modificadores de corte, estado y adjetivos no nucleares.
- `separador_ingredientes.py`: segmentación de líneas compuestas por conectores y puntuación.
- `deteccion_idioma.py`, `detector_ngramas.py` y `lematizador.py`: identificación de idioma, reconocimiento de términos compuestos y reducción léxica.
- `reglas_normalizacion.py`, `config_normalizacion.py` y `validacion_normalizacion.py`: reglas de cierre, diccionarios y control de anomalías.
- `pruebas_normalizacion.py`: batería de pruebas unitarias sobre casos de normalización.

## Requisitos y ejecución

- Python 3.10 o superior

```bash
python pruebas_normalizacion.py
python ejecutar_normalizacion.py
```
