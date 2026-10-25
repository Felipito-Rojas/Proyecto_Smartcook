# -*- coding: utf-8 -*-
"""
normalizar_ingredientes.py
Script de procesamiento por lotes (Batch NLP) para normalizar ingredientes crudos
de recetas en español (Gourmet.cl, Desconocida, De Reyes) y guardarlos en la
tabla ingredient_normalized de PostgreSQL (SMARTCOOKIA).

Uso:
    python normalizar_ingredientes.py --dry-run          (Prueba 50 ingredientes en consola sin escribir en BD)
    python normalizar_ingredientes.py --limit 100        (Procesa solo 100 recetas para validar)
    python normalizar_ingredientes.py                    (Procesa todas las recetas pendientes)
"""

import sys
import os
import re
import argparse
import configparser
import unicodedata
from pathlib import Path

# UTF-8 en Windows
if sys.platform.startswith('win'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

import psycopg2
from psycopg2 import extras

# Fracciones unicode a número aproximado
FRACCIONES = {
    '½': ' 1/2 ', '¼': ' 1/4 ', '¾': ' 3/4 ', '⅓': ' 1/3 ',
    '⅔': ' 2/3 ', '⅛': ' 1/8 ', '⅜': ' 3/8 ', '⅝': ' 5/8 ', '⅞': ' 7/8 '
}

# Unidades culinarias en español para remoción
UNIDADES = [
    r'cucharadas?', r'cucharaditas?', r'cucharas?', r'cdas?', r'cdtas?', r'cditas?',
    r'tazas?', r'tz', r'vasos?', r'copas?', r'pocillos?',
    r'kilos?', r'kilogramos?', r'kg', r'gramos?', r'gr?', r'g', r'mg',
    r'litros?', r'lts?', r'lt', r'l', r'ml', r'cc',
    r'pizcas?', r'chorritos?', r'gotas?', r'gotitas?',
    r'unidades?', r'dientes?', r'cabezas?', r'hojas?', r'ramitas?', r'ramas?',
    r'tajadas?', r'rebanadas?', r'lonchas?', r'trozos?', r'pedazos?',
    r'latas?', r'paquetes?', r'sobres?', r'envases?', r'frascos?', r'botes?', r'tarros?',
    r'presas?', r'filetes?', r'pechugas?', r'muslos?', r'gajos?',
    r'puñados?', r'pizca', r'bolsas?', r'libras?'
]

# Modificadores de preparación, cortes, ruidos y estados
RUIDOS_PREPARACION = [
    r'al\s+gusto', r'a\s+gusto', r'opcional', r'necesari[ao]s?',
    r'para\s+(servir|decorar|espolvorear|fre[ií]r|untar|acompañar|el\s+relleno|la\s+salsa|gratinar|pincelar|la\s+masa|batir)',
    r'en\s+(rodajas?|cubos?|cubitos?|tiras?|juliana|trozos?|pedazos?|plumas?|cuadraditos?)',
    r'picad[ao]s?\s+(fin[ao]s?|grues[ao]s?)', r'finamente\s+picad[ao]s?', r'picad[ao]s?',
    r'molid[ao]s?\s+grues[ao]s?', r'molid[ao]s?', r'rallad[ao]s?',
    r'pelad[ao]s?', r'cortad[ao]s?', r'cocid[ao]s?', r'deshilachad[ao]s?',
    r'fresc[ao]s?', r'congelad[ao]s?', r'descongelad[ao]s?',
    r'limpi[ao]s?', r'desinfectad[ao]s?', r'descarozad[ao]s?', r'sin\s+carozo',
    r'sin\s+(las\s+)?pepas?', r'sin\s+(las\s+)?semillas?', r'sin\s+piel', r'con\s+piel',
    r'deshuesad[ao]s?', r'sin\s+grasa',
    r'tibi[ao]s?', r'fr[ií][ao]s?', r'calientes?', r'a\s+temperatura\s+ambiente',
    r'madur[ao]s?', r'enter[ao]s?', r'desmenuzad[ao]s?', r'blanquead[ao]s?',
    r'bien\s+(lavad[ao]s?|fr[ií][ao]s?|calientes?|madur[ao]s?)',
    r'escurrid[ao]s?', r'filtrada', r'disuelt[ao]s?',
    r'remojad[ao]s?', r'batid[ao]s?', r'tamizad[ao]s?', r'derretid[ao]s?',
    r'sin\s+dorar', r'fnita', r'finit[ao]s?', r'frit[ao]s?', r'en\s+conserva', r'colmada\(s\)'
]

# Marcas comerciales reconocidas en los sitios chilenos
MARCAS_COMERCIALES = [
    r'gourmet', r'de\s+reyes', r'harin[ií]sima\s*(000)?', r'soprole',
    r'colun', r'nestl[eé]', r'maggi', r'hellmann\'?s', r'knorr', r'jb'
]

# Compilado de expresiones regulares
RE_FRACCIONES = re.compile('|'.join(re.escape(k) for k in FRACCIONES.keys()))
RE_UNIDADES = re.compile(r'\b(' + '|'.join(UNIDADES) + r')\b', re.IGNORECASE)
RE_RUIDOS = re.compile(r'\b(' + '|'.join(RUIDOS_PREPARACION) + r')\b', re.IGNORECASE)
RE_MARCAS = re.compile(r'\b(' + '|'.join(MARCAS_COMERCIALES) + r')\b', re.IGNORECASE)
RE_PARENTHESIS = re.compile(r'\(.*?\)')
# Captura números pegados a unidades como 10gr, 80g, 100ml, 5cc
RE_NUMEROS_UNIDADES = re.compile(r'\b\d+([.,]\d+)?\s*(gr?|g|kg|ml|lt|l|cc|tz)\b', re.IGNORECASE)
RE_NUMEROS = re.compile(r'\b\d+([.,]\d+)?(\s*/\s*\d+)?\b')
RE_SUFIJO_S = re.compile(r'\(s\)', re.IGNORECASE)

def singularizar_es(palabra: str) -> str:
    """Convierte plural común en español a singular conservando raíces gastronómicas."""
    invariables = {
        'arroz', 'maiz', 'anís', 'nuez', 'pebre', 'queso', 'aceite', 
        'consomé', 'laurel', 'curry', 'ketchup', 'merquén', 'oregano',
        'tomate', 'chocolate', 'verde', 'grande', 'dulce', 'suave', 'picante',
        'chile', 'limon', 'jamon', 'atun', 'salmon', 'perejil'
    }
    p = palabra.lower().strip()
    if p in invariables:
        return p

    # Palabras que terminan en -ces -> -z (ej: nueces -> nuez)
    if p.endswith('ces') and len(p) > 4:
        return p[:-3] + 'z'

    # Palabras que terminan en -des, -tes, -res, -les donde la singular termina en -e
    # ej: grandes -> grande, verdes -> verde, tomates -> tomate, carnes -> carne, chocolates -> chocolate
    if p.endswith(('ndes', 'rdes', 'ntes', 'rtes', 'ates', 'etes', 'otes', 'rnes', 'ches')):
        return p[:-1]

    # Palabras que terminan en -ones, -anes, -ines donde la singular termina en -on, -an, -in
    # ej: limones -> limon, champiñones -> champiñon, panes -> pan
    if p.endswith(('ones', 'anes', 'ines', 'eles', 'iles', 'ores', 'ares')):
        return p[:-2]

    # Palabras estándar que terminan en vocal + s (ej: papas -> papa, huevos -> huevo, cebollas -> cebolla)
    if p.endswith('s') and len(p) > 3 and not p.endswith('ss'):
        if p[-2] in 'aeiou':
            return p[:-1]

    return p

def limpiar_ingrediente_crudo(texto_crudo: str) -> list:
    """
    Pipeline de extracción y limpieza para aislar el nombre del ingrediente núcleo.
    Devuelve una lista de ingredientes encontrados (útil si vienen combinados como 'sal y pimienta').
    """
    if not texto_crudo or not str(texto_crudo).strip():
        return []

    s = str(texto_crudo)

    # 1. Reemplazar fracciones unicode por espacio
    s = RE_FRACCIONES.sub(' ', s)

    # 2. Manejar patrón de sufijo "(s)" como en "huevo(s)" o "tajada(s)"
    s = RE_SUFIJO_S.sub(' ', s)

    # 3. Eliminar texto explicativo entre paréntesis
    s = RE_PARENTHESIS.sub(' ', s)

    # 4. Eliminar números pegados a unidades (ej: 80gr -> espacio)
    s = RE_NUMEROS_UNIDADES.sub(' ', s)

    # 5. Eliminar marcas comerciales ruidosas (Gourmet, De Reyes, etc.)
    s = RE_MARCAS.sub(' ', s)

    # 6. Eliminar unidades de medida
    s = RE_UNIDADES.sub(' ', s)

    # 7. Eliminar frases de preparación y corte
    s = RE_RUIDOS.sub(' ', s)

    # 8. Eliminar números y medidas decimales residuales (ej: 2.00, 10, 1/2)
    s = RE_NUMEROS.sub(' ', s)

    # Si hay combinaciones con ' y ' o ' + ' como 'sal y pimienta' o 'cebolla + ajo', dividirlas
    sub_fragmentos = re.split(r'\s+(?:y|\+)\s+', s, flags=re.IGNORECASE)
    ingredientes_extraidos = []

    for frag in sub_fragmentos:
        # Limpiar signos no alfabéticos
        f = re.sub(r'[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]', ' ', frag)
        # Eliminar preposiciones y conectores al inicio o sueltos
        f = re.sub(r'\b(de|del|con|para|en|al|a|un|una|unos|unas|el|la|los|las|sin)\b', ' ', f, flags=re.IGNORECASE)
        # Compactar espacios
        f = re.sub(r'\s+', ' ', f).strip().lower()

        if not f:
            continue

        palabras = f.split()
        palabras_singulares = [singularizar_es(w) for w in palabras if len(w) > 1]
        resultado = " ".join(palabras_singulares).strip()

        # Descartar ruido residual
        if len(resultado) >= 2 and resultado not in ['gr', 'lt', 'ml', 'cc', 'kg', 'cada uno', 'poco mas']:
            ingredientes_extraidos.append(resultado)

    return ingredientes_extraidos

def leer_configuracion():
    """Lee parámetros de conexión desde db_config.ini."""
    config_file = Path(__file__).parent / 'db_config.ini'
    db_config = {
        'host': 'localhost',
        'port': '5432',
        'dbname': 'SMARTCOOKIA',
        'user': 'postgres',
        'password': ''
    }

    if config_file.exists():
        cp = configparser.ConfigParser()
        cp.read(config_file, encoding='utf-8')
        sec = 'postgresql' if 'postgresql' in cp else cp.sections()[0] if cp.sections() else None
        if sec:
            for k in ['host', 'port', 'dbname', 'user', 'password']:
                if cp.has_option(sec, k):
                    db_config[k] = cp.get(sec, k)

    return db_config

def main():
    parser = argparse.ArgumentParser(description="Normalizador NLP de ingredientes para PostgreSQL SMARTCOOKIA")
    parser.add_argument('--dry-run', action='store_true', help="Muestra una muestra de prueba en consola sin insertar en BD")
    parser.add_argument('--limit', type=int, default=0, help="Límite de recetas a procesar (0 = todas)")
    parser.add_argument('--source', type=str, default="", help="Filtrar por portal específico (ej: Gourmet.cl, Desconocida)")
    args = parser.parse_args()

    cfg = leer_configuracion()
    print("===============================================================")
    print(" 🌿 SMARTCOOKIA - PIPELINE DE NORMALIZACIÓN NLP DE INGREDIENTES")
    print("===============================================================")
    print(f"  - Base de Datos: {cfg['dbname']} en {cfg['host']}:{cfg['port']}")
    print(f"  - Modo Dry Run: {'ACTIVADO (sin escritura)' if args.dry_run else 'DESACTIVADO (escribirá en BD)'}")
    if args.limit > 0:
        print(f"  - Límite de recetas: {args.limit}")
    if args.source:
        print(f"  - Filtro por fuente: {args.source}")
    print("===============================================================")

    try:
        conn = psycopg2.connect(**cfg)
        conn.autocommit = False
        cursor = conn.cursor()
    except Exception as e:
        print(f"❌ Error al conectar a PostgreSQL: {e}")
        sys.exit(1)

    # 1. Obtener recetas que no tienen ingredientes normalizados
    sql_recetas = """
        SELECT r.id, r.title, s.name as source_name
        FROM recipe r
        JOIN source s ON r.source_id = s.id
        WHERE r.language = 'es'
          AND s.name IN ('Gourmet.cl', 'Desconocida', 'De Reyes')
          AND NOT EXISTS (
              SELECT 1 FROM ingredient_normalized n WHERE n.recipe_id = r.id
          )
    """
    if args.source:
        sql_recetas += " AND LOWER(s.name) = LOWER(%s)"
        params_recetas = (args.source,)
    else:
        params_recetas = ()

    sql_recetas += " ORDER BY r.id ASC"
    if args.limit > 0:
        sql_recetas += f" LIMIT {args.limit}"

    cursor.execute(sql_recetas, params_recetas)
    recetas_pendientes = cursor.fetchall()

    print(f"📊 Recetas encontradas pendientes de normalización: {len(recetas_pendientes)}")

    if not recetas_pendientes:
        print("✅ No hay recetas pendientes de normalización en español.")
        cursor.close()
        conn.close()
        return

    # Si es dry-run, tomamos una muestra representativa de 35 ingredientes
    if args.dry_run:
        print("\n🔍 --- MUESTRA DE NORMALIZACIÓN (DRY-RUN) ---")
        sample_ids = [r[0] for r in recetas_pendientes[:15]]
        cursor.execute(
            "SELECT ir.recipe_id, s.name, ir.text FROM ingredient_raw ir JOIN recipe r ON ir.recipe_id = r.id JOIN source s ON r.source_id = s.id WHERE ir.recipe_id = ANY(%s) ORDER BY ir.id LIMIT 40;",
            (sample_ids,)
        )
        sample_rows = cursor.fetchall()
        print(f"{'TEXTO CRUDO (ingredient_raw)':<48} | {'NORMALIZADO (ingredient_normalized)':<30} | FUENTE")
        print("-" * 95)
        for r_id, src, raw_text in sample_rows:
            norm_list = limpiar_ingrediente_crudo(raw_text)
            norm_str = ", ".join(norm_list) if norm_list else "(sin extraer)"
            print(f"{raw_text[:46]:<48} | {norm_str:<30} | {src}")
        print("-" * 95)
        print("💡 El resultado anterior es una vista previa. Para ejecutar la inserción completa en BD:")
        print("   python normalizar_ingredientes.py")
        cursor.close()
        conn.close()
        return

    # 2. Procesamiento y guardado en lotes (Batch Insert)
    BATCH_SIZE = 500
    total_insertados = 0
    recetas_procesadas = 0

    print("\n🚀 Iniciando procesamiento e inserción por lotes en PostgreSQL...")

    for i in range(0, len(recetas_pendientes), BATCH_SIZE):
        batch_recetas = recetas_pendientes[i:i + BATCH_SIZE]
        batch_ids = [r[0] for r in batch_recetas]

        cursor.execute(
            """
            SELECT recipe_id, text, position 
            FROM ingredient_raw 
            WHERE recipe_id = ANY(%s) 
            ORDER BY recipe_id, position ASC
            """,
            (batch_ids,)
        )
        raw_rows = cursor.fetchall()

        # Agrupar y normalizar ingredientes por receta
        rows_to_insert = []
        ing_por_receta = {}

        for r_id, text, pos in raw_rows:
            norm_list = limpiar_ingrediente_crudo(text)
            if not norm_list:
                continue

            if r_id not in ing_por_receta:
                ing_por_receta[r_id] = set()

            for norm_name in norm_list:
                if norm_name and norm_name not in ing_por_receta[r_id]:
                    ing_por_receta[r_id].add(norm_name)
                    # Formato: (recipe_id, name, quantity, unit, brand, notes)
                    rows_to_insert.append((r_id, norm_name[:150], None, None, None, None))

        if rows_to_insert:
            extras.execute_values(
                cursor,
                """
                INSERT INTO ingredient_normalized (recipe_id, name, quantity, unit, brand, notes)
                VALUES %s
                ON CONFLICT (recipe_id, name, quantity, unit, brand) DO NOTHING
                """,
                rows_to_insert
            )
            total_insertados += len(rows_to_insert)

        conn.commit()
        recetas_procesadas += len(batch_recetas)
        print(f"  Progreso: {recetas_procesadas}/{len(recetas_pendientes)} recetas normalizadas ({total_insertados} ingredientes guardados)...")

    cursor.close()
    conn.close()

    print("\n===============================================================")
    print(" 🎉 PROCESO DE NORMALIZACIÓN FINALIZADO CON ÉXITO")
    print(f"  - Total Recetas Procesadas: {recetas_procesadas}")
    print(f"  - Total Ingredientes Normalizados Insertados: {total_insertados}")
    print("===============================================================")

if __name__ == '__main__':
    main()
