# -*- coding: utf-8 -*-
"""
cargar_base_datos.py
Script automatizado para insertar datos desde data/, scraping_recetas/ y Norm_App/
hacia la base de datos PostgreSQL DB_SMARTCOOKIA.
"""

import os
import sys
import json
import glob
import re
import argparse
import configparser
import getpass
from pathlib import Path

# Configurar salida estándar a UTF-8 en Windows
if sys.platform.startswith('win'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

import psycopg2
from psycopg2 import extras

# Cargar términos de referencia si existen en Norm_App
MARCAS_REF = ["de reyes", "harinisima", "gourmet", "ceylan", "griego"]
UNIDADES_REF = [
    "g", "kg", "mg", "ml", "l", "litro", "litros", "taza", "tazas", 
    "cucharada", "cucharadas", "cucharadita", "cucharaditas", "cdita", "cditas", "cdas",
    "cda", "cdta", "cdtas", "tz", "diente", "dientes", "hoja", "hojas", "grano", "granos", "pizca", 
    "manojo", "rama", "ramita", "ramas", "presa", "presas", "rodaja", "rodajas", "trozo", "trozos"
]
ADJETIVOS_REF = [
    "picado", "picada", "picados", "picadas", "cortado", "cortada", "cortados", "cortadas",
    "molido", "molida", "molidos", "molidas", "pelado", "pelada", "pelados", "peladas",
    "fresco", "fresca", "cocido", "cocida", "crudo", "cruda", "rallado", "rallada"
]

try:
    sys.path.append(str(Path(__file__).parent / 'Norm_App'))
    from config_normalizacion import MARCAS, UNIDADES, ADJETIVOS_PREPARACION
    MARCAS_REF = MARCAS
    UNIDADES_REF = UNIDADES
    ADJETIVOS_REF = ADJETIVOS_PREPARACION
except Exception:
    pass

def leer_configuracion():
    """Lee parámetros de conexión desde db_config.ini, variables de entorno o argumentos."""
    config_file = Path(__file__).parent / 'db_config.ini'
    db_config = {
        'host': 'localhost',
        'port': '5432',
        'dbname': 'DB_SMARTCOOKIA',
        'user': 'postgres',
        'password': ''
    }
    
    if config_file.exists():
        parser = configparser.ConfigParser()
        parser.read(config_file, encoding='utf-8')
        if 'postgresql' in parser:
            for key in db_config:
                val = parser['postgresql'].get(key, '').strip()
                if val:
                    db_config[key] = val

    # Sobrescribir con variables de entorno si existen
    db_config['host'] = os.getenv('PGHOST', db_config['host'])
    db_config['port'] = os.getenv('PGPORT', db_config['port'])
    db_config['dbname'] = os.getenv('PGDATABASE', db_config['dbname'])
    db_config['user'] = os.getenv('PGUSER', db_config['user'])
    db_config['password'] = os.getenv('PGPASSWORD', db_config['password'])

    return db_config

def parse_args():
    parser = argparse.ArgumentParser(description="Carga recetas hacia PostgreSQL DB_SMARTCOOKIA")
    parser.add_argument('--host', help="Host de PostgreSQL (default: localhost)")
    parser.add_argument('--port', help="Puerto de PostgreSQL (default: 5432)")
    parser.add_argument('--dbname', help="Nombre de base de datos (default: DB_SMARTCOOKIA)")
    parser.add_argument('--user', help="Usuario de PostgreSQL (default: postgres)")
    parser.add_argument('--password', help="Contraseña de PostgreSQL")
    parser.add_argument('--file', help="Procesar solo un archivo específico (ej. dereyes_recetas.json)")
    return parser.parse_args()

def conectar(config):
    """Establece conexión a PostgreSQL con manejo de errores y reintentos."""
    host = config['host']
    port = config['port']
    dbname = config['dbname']
    user = config['user']
    password = config['password']

    if not password:
        # Intentar conectar sin contraseña por si está configurado trust/peer
        try:
            return psycopg2.connect(host=host, port=port, dbname=dbname, user=user, password='')
        except Exception:
            print("\n🔑 Ingrese la contraseña de PostgreSQL:")
            password = getpass.getpass(prompt=f"Contraseña para el usuario '{user}': ")

    try:
        conn = psycopg2.connect(host=host, port=port, dbname=dbname, user=user, password=password)
        conn.autocommit = False
        return conn
    except UnicodeDecodeError:
        print(f"\n❌ Error de autenticación en PostgreSQL para el usuario '{user}'.")
        print("   La contraseña ingresada es incorrecta o el usuario no tiene permisos.")
        raise psycopg2.OperationalError("Autenticación fallida (contraseña incorrecta)")
    except psycopg2.OperationalError as e:
        err_msg = str(e)
        if f'database "{dbname}" does not exist' in err_msg or 'no existe la base de datos' in err_msg:
            alt_db = 'SMARTCOOKIA' if dbname == 'DB_SMARTCOOKIA' else 'DB_SMARTCOOKIA'
            print(f"⚠️  Base de datos '{dbname}' no encontrada. Intentando con '{alt_db}'...")
            try:
                conn = psycopg2.connect(host=host, port=port, dbname=alt_db, user=user, password=password)
                conn.autocommit = False
                print(f"✅ Conectado exitosamente a '{alt_db}'!")
                return conn
            except Exception:
                pass
        raise e

def extraer_terminos(texto_lista):
    """Extrae términos relevantes (marcas, unidades, adjetivos) para la tabla term."""
    texto_unido = " ".join(texto_lista).lower()
    terminos = set()
    
    for m in MARCAS_REF:
        if re.search(r'\b' + re.escape(m.lower()) + r'\b', texto_unido):
            terminos.add((m, 'MARCA'))
            
    for u in UNIDADES_REF:
        if re.search(r'\b' + re.escape(u.lower()) + r'\b', texto_unido):
            terminos.add((u, 'UNIDAD'))
            
    for a in ADJETIVOS_REF:
        if re.search(r'\b' + re.escape(a.lower()) + r'\b', texto_unido):
            terminos.add((a, 'ADJETIVO_PREPARACION'))
            
    return list(terminos)

def procesar_archivos(conn, archivo_especifico=None):
    root_dir = Path(__file__).parent.resolve()
    data_dir = root_dir / 'data'
    scraping_dir = root_dir / 'scraping_recetas'
    norm_dir = root_dir / 'Norm_App' / 'recetas_normalizadas'

    ARCHIVOS_ES = [
        'dereyes_recetas.json',
        'gourmet_recetas.json',
        'martita_recetas.json',
        'directoalpaladar_recetas.json'
    ]
    ARCHIVOS_EN = [
        'tasty_recetas.json',
        'seriouseats_recetas.json',
        'bbcgoodfood_recetas.json',
        'allrecipes_recetas.json'
    ]

    # Identificar archivos JSON disponibles en data/
    if archivo_especifico:
        archivos = [data_dir / archivo_especifico]
    else:
        # Procesar primero los 4 de español y luego los 4 de inglés
        archivos = [data_dir / f for f in (ARCHIVOS_ES + ARCHIVOS_EN) if (data_dir / f).exists()]

    print("\n========================================================")
    print(" 🚀 INICIANDO INSERCIÓN AUTOMÁTICA EN BASE DE DATOS")
    print(f"    - Archivos en Español: {[f.name for f in archivos if f.name in ARCHIVOS_ES]}")
    print(f"    - Archivos en Inglés:  {[f.name for f in archivos if f.name in ARCHIVOS_EN]}")
    print("========================================================")

    cursor = conn.cursor()

    # Caches en memoria para IDs
    fuentes_cache = {}    # (name, url) -> id
    categorias_cache = {} # name -> id

    # Detectar nombre de tabla para fuentes (source o sour)
    cursor.execute("SELECT table_name FROM information_schema.tables WHERE table_name IN ('source', 'sour')")
    found_tbl = cursor.fetchone()
    source_table = found_tbl[0] if found_tbl else 'sour'

    # Precargar fuentes existentes
    cursor.execute(f"SELECT id, name, url FROM {source_table}")
    for r in cursor.fetchall():
        fuentes_cache[(r[1], r[2])] = r[0]

    # Precargar categorías existentes
    cursor.execute("SELECT id, name FROM category")
    for r in cursor.fetchall():
        categorias_cache[r[1]] = r[0]

    totales = {
        'recetas': 0,
        'ing_crudos': 0,
        'pasos': 0,
        'ing_norm': 0,
        'terminos': 0
    }

    for raw_path in archivos:
        filename = raw_path.name
        scraping_path = scraping_dir / filename
        norm_name = raw_path.stem + '_Normalizada.json'
        norm_path = norm_dir / norm_name

        print(f"\n📁 Analizando: {filename}")

        if not raw_path.exists():
            print(f"   ⚠️  No existe archivo en data/: {raw_path}")
            continue

        with open(raw_path, 'r', encoding='utf-8') as f:
            raw_data = json.load(f)

        scraped_data = []
        if scraping_path.exists():
            with open(scraping_path, 'r', encoding='utf-8') as f:
                scraped_data = json.load(f)

        norm_data = []
        if norm_path.exists():
            with open(norm_path, 'r', encoding='utf-8') as f:
                norm_data = json.load(f)

        count = len(raw_data)
        has_scraped = (len(scraped_data) == count)
        has_norm = (len(norm_data) == count)

        print(f"   - Registros crudos (data): {count}")
        print(f"   - Registros scrapeados: {len(scraped_data)} {'(100% OK)' if has_scraped else '(parcial/no encontrado)'}")
        print(f"   - Registros normalizados: {len(norm_data)} {'(100% OK)' if has_norm else '(parcial/no encontrado)'}")

        recetas_insertadas_archivo = 0

        # Procesar por lotes de 200 recetas
        BATCH_SIZE = 200
        for i in range(0, count, BATCH_SIZE):
            batch_raw = raw_data[i:i + BATCH_SIZE]
            batch_scraped = scraped_data[i:i + BATCH_SIZE] if has_scraped else []
            batch_norm = norm_data[i:i + BATCH_SIZE] if has_norm else []

            idioma = 'es' if filename in ARCHIVOS_ES else 'en'

            for idx_in_batch, r_item in enumerate(batch_raw):
                s_item = batch_scraped[idx_in_batch] if batch_scraped else {}
                n_item = batch_norm[idx_in_batch] if batch_norm else {}

                # 1. FUENTE (source)
                fuente_nombre = r_item.get('fuente', '') or 'Desconocida'
                url_receta = r_item.get('url', '') or s_item.get('_url', '') or ''
                # Obtener dominio base para url de la fuente si es posible
                base_url = url_receta
                match_domain = re.match(r'^(https?://[^/]+)', url_receta)
                if match_domain:
                    base_url = match_domain.group(1)

                fuente_key = (fuente_nombre[:100], (base_url or 'http://localhost')[:255])
                if fuente_key not in fuentes_cache:
                    cursor.execute(
                        f"""
                        INSERT INTO {source_table} (name, url, language) 
                        VALUES (%s, %s, %s)
                        ON CONFLICT (name, url) DO UPDATE SET 
                            name = EXCLUDED.name,
                            language = EXCLUDED.language
                        RETURNING id
                        """,
                        (fuente_key[0], fuente_key[1], idioma)
                    )
                    fuente_id = cursor.fetchone()[0]
                    fuentes_cache[fuente_key] = fuente_id
                else:
                    fuente_id = fuentes_cache[fuente_key]

                # 2. CATEGORÍA (category)
                categoria_nombre = (r_item.get('categoria', '') or '').strip()
                cat_id = None
                if categoria_nombre:
                    cat_key = categoria_nombre[:100]
                    if cat_key not in categorias_cache:
                        cursor.execute(
                            """
                            INSERT INTO category (name)
                            VALUES (%s)
                            ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
                            RETURNING id
                            """,
                            (cat_key,)
                        )
                        cat_id = cursor.fetchone()[0]
                        categorias_cache[cat_key] = cat_id
                    else:
                        cat_id = categorias_cache[cat_key]

                # 3. RECETA (recipe)
                titulo = (s_item.get('nombre') or r_item.get('titulo') or 'Sin título').strip()
                descripcion = s_item.get('descripcion') or r_item.get('descripcion') or 'Sin descripción'
                imagen_url = r_item.get('imagen') or ''
                
                # Porciones
                porciones = s_item.get('porciones')
                if porciones is None:
                    p_str = str(r_item.get('porciones', ''))
                    m_p = re.search(r'(\d+)', p_str)
                    porciones = int(m_p.group(1)) if m_p else None

                # Tiempo total (minutos)
                total_minutos = s_item.get('tiempo_receta')
                dificultad = s_item.get('dificultad') or r_item.get('dificultad') or 'Media'

                cursor.execute(
                    """
                    INSERT INTO recipe (
                        source_id, title, description, image_url, servings, 
                        total_minutes, difficulty, category_id, raw_json_path, language
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (source_id, title) DO UPDATE SET
                        description = EXCLUDED.description,
                        image_url = EXCLUDED.image_url,
                        servings = EXCLUDED.servings,
                        total_minutes = EXCLUDED.total_minutes,
                        difficulty = EXCLUDED.difficulty,
                        category_id = EXCLUDED.category_id,
                        raw_json_path = EXCLUDED.raw_json_path,
                        language = EXCLUDED.language
                    RETURNING id
                    """,
                    (
                        fuente_id,
                        titulo[:255],
                        descripcion,
                        (imagen_url or None),
                        porciones,
                        total_minutos,
                        (dificultad or 'Media')[:50],
                        cat_id,
                        str(raw_path.relative_to(root_dir))[:255],
                        idioma
                    )
                )
                recipe_id = cursor.fetchone()[0]
                recetas_insertadas_archivo += 1
                totales['recetas'] += 1

                # Limpiar dependientes anteriores en caso de reejecución/actualización
                cursor.execute("DELETE FROM ingredient_raw WHERE recipe_id = %s", (recipe_id,))
                cursor.execute("DELETE FROM step WHERE recipe_id = %s", (recipe_id,))
                cursor.execute("DELETE FROM ingredient_normalized WHERE recipe_id = %s", (recipe_id,))
                cursor.execute("DELETE FROM term WHERE recipe_id = %s", (recipe_id,))

                # 4. INGREDIENTES CRUDOS (ingredient_raw)
                ingredientes_crudos = r_item.get('ingredientes', []) or s_item.get('ingredientes', [])
                if ingredientes_crudos and isinstance(ingredientes_crudos, list):
                    rows_raw_ing = []
                    for pos, ing_text in enumerate(ingredientes_crudos, start=1):
                        txt = ing_text if isinstance(ing_text, str) else ing_text.get('original', str(ing_text))
                        if txt and txt.strip():
                            rows_raw_ing.append((recipe_id, pos, txt.strip()))
                    if rows_raw_ing:
                        extras.execute_values(
                            cursor,
                            "INSERT INTO ingredient_raw (recipe_id, position, text) VALUES %s",
                            rows_raw_ing
                        )
                        totales['ing_crudos'] += len(rows_raw_ing)

                # 5. PASOS DE PREPARACIÓN (step)
                pasos = r_item.get('pasos', []) or s_item.get('preparacion', []) or r_item.get('preparacion', [])
                if pasos and isinstance(pasos, list):
                    rows_step = []
                    for pos, step_text in enumerate(pasos, start=1):
                        if step_text and str(step_text).strip():
                            rows_step.append((recipe_id, pos, str(step_text).strip()))
                    if rows_step:
                        extras.execute_values(
                            cursor,
                            "INSERT INTO step (recipe_id, position, text) VALUES %s",
                            rows_step
                        )
                        totales['pasos'] += len(rows_step)

                # 6. INGREDIENTES NORMALIZADOS (ingredient_normalized)
                ing_normalizados = n_item.get('ingredientes', [])
                if ing_normalizados and isinstance(ing_normalizados, list):
                    rows_norm_ing = []
                    ing_unicos = set()
                    for ing_obj in ing_normalizados:
                        if isinstance(ing_obj, dict):
                            lista_norm = ing_obj.get('normalizado', [])
                        elif isinstance(ing_obj, list):
                            lista_norm = ing_obj
                        else:
                            lista_norm = [str(ing_obj)]

                        for item_norm in lista_norm:
                            nombre_ing = str(item_norm).strip()
                            if nombre_ing and nombre_ing not in ing_unicos:
                                ing_unicos.add(nombre_ing)
                                rows_norm_ing.append((recipe_id, nombre_ing[:150], None, None, None, None))

                    if rows_norm_ing:
                        extras.execute_values(
                            cursor,
                            """
                            INSERT INTO ingredient_normalized (recipe_id, name, quantity, unit, brand, notes) 
                            VALUES %s
                            ON CONFLICT (recipe_id, name, quantity, unit, brand) DO NOTHING
                            """,
                            rows_norm_ing
                        )
                        totales['ing_norm'] += len(rows_norm_ing)

                # 7. TÉRMINOS CULINARIOS (term)
                textos_para_terminos = []
                if isinstance(ingredientes_crudos, list):
                    textos_para_terminos.extend([str(x) for x in ingredientes_crudos])
                terminos_encontrados = extraer_terminos(textos_para_terminos)
                if terminos_encontrados:
                    rows_terms = [(recipe_id, t[0][:100], t[1][:50]) for t in terminos_encontrados]
                    extras.execute_values(
                        cursor,
                        """
                        INSERT INTO term (recipe_id, token, token_type)
                        VALUES %s
                        ON CONFLICT (recipe_id, token, token_type) DO NOTHING
                        """,
                        rows_terms
                    )
                    totales['terminos'] += len(rows_terms)

            # Confirmar transacción por bloque para eficiencia y seguridad
            conn.commit()
            print(f"   Progreso en {filename}: {min(i + BATCH_SIZE, count)} / {count} recetas guardadas...")

        print(f"   ✨ {filename} completado con éxito ({recetas_insertadas_archivo} recetas).")

    cursor.close()

    print("\n========================================================")
    print(" 🎉 PROCESO DE CARGA A POSTGRESQL COMPLETADO")
    print("========================================================")
    print(f" Total recetas procesadas/guardadas:       {totales['recetas']}")
    print(f" Total ingredientes crudos guardados:      {totales['ing_crudos']}")
    print(f" Total pasos de preparación guardados:     {totales['pasos']}")
    print(f" Total ingredientes normalizados:          {totales['ing_norm']}")
    print(f" Total términos culinarios registrados:    {totales['terminos']}")
    print("========================================================\n")

def main():
    args = parse_args()
    config = leer_configuracion()

    # Sobrescribir con flags explícitos si fueron provistos
    if args.host: config['host'] = args.host
    if args.port: config['port'] = args.port
    if args.dbname: config['dbname'] = args.dbname
    if args.user: config['user'] = args.user
    if args.password: config['password'] = args.password

    print("\n--------------------------------------------------------")
    print(f" Conectando a PostgreSQL: {config['user']}@{config['host']}:{config['port']}/{config['dbname']}")
    print("--------------------------------------------------------")

    try:
        conn = conectar(config)
        print("✅ Conexión establecida con la base de datos.")
    except Exception as e:
        print(f"\n❌ Error al conectar a PostgreSQL: {e}")
        print("\n💡 Sugerencia:")
        print("   1. Abre el archivo 'db_config.ini' y escribe tu contraseña en 'password = tu_clave'.")
        print("   2. Asegúrate de que el servicio PostgreSQL esté iniciado.")
        print("   3. Verifica que la base de datos (DB_SMARTCOOKIA o SMARTCOOKIA) exista.")
        sys.exit(1)

    try:
        procesar_archivos(conn, archivo_especifico=args.file)
    except Exception as e:
        conn.rollback()
        print(f"\n❌ Ocurrió un error durante la carga: {e}")
        sys.exit(1)
    finally:
        conn.close()

if __name__ == '__main__':
    main()
