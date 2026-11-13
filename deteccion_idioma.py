"""
deteccion_idioma.py
Módulo para identificar y asignar el idioma ('es' o 'en') de recetas culinarias.
Diseñado para alto rendimiento y precisión sin dependencias externas obligatorias.
"""
import re
import json
import os
import sys
import glob
from pathlib import Path
from typing import Dict, Any, Tuple, Optional

if sys.platform.startswith('win'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

# Palabras funcionales y de uso frecuente en español
PALABRAS_ES = {
    # Artículos, preposiciones y conjunciones
    'de', 'la', 'el', 'en', 'y', 'a', 'los', 'del', 'se', 'las', 'por', 'un', 'para', 'con', 
    'no', 'una', 'su', 'al', 'lo', 'como', 'mas', 'pero', 'sus', 'le', 'ya', 'o', 'fue', 'este', 
    'ha', 'si', 'porque', 'esta', 'son', 'entre', 'cuando', 'muy', 'sin', 'sobre', 'tambien', 
    'me', 'hasta', 'hay', 'donde', 'quien', 'desde', 'todo', 'nos', 'durante', 'todos', 'uno', 'les', 
    'ni', 'contra', 'otros', 'ese', 'eso', 'ante', 'ellos', 'e', 'esto', 'antes', 'algunos', 'unos', 
    'yo', 'otro', 'otras', 'otra', 'tanto', 'esa', 'estos', 'mucho', 'nada', 'cada',
    # Vocabulario culinario común en español
    'cucharada', 'cucharadas', 'cucharadita', 'cucharaditas', 'cdta', 'cdtas', 'cda', 'cdas', 
    'taza', 'tazas', 'gramos', 'gramo', 'kilos', 'kilo', 'litro', 'litros', 'pizca', 'diente', 
    'dientes', 'cebolla', 'cebollas', 'ajo', 'ajos', 'pimienta', 'aceite', 'oliva', 'harina', 'leche', 
    'huevos', 'huevo', 'mantequilla', 'azucar', 'sal', 'agua', 'limon', 'tomate', 'tomates', 
    'zanahoria', 'zanahorias', 'carne', 'pollo', 'pescado', 'patatas', 'papas', 'queso', 'arroz', 
    'horno', 'sarten', 'minutos', 'fuego', 'cocinar', 'cocina', 'cocer', 'cocinando', 'hervir', 
    'hirviendo', 'freir', 'picar', 'picado', 'picada', 'cortar', 'cortado', 'cortada', 'mezclar', 
    'mezclando', 'anadir', 'agregar', 'remover', 'servir', 'preparacion', 'ingredientes', 'receta', 
    'elaboracion', 'pasos', 'trozos', 'rodajas', 'fresco', 'frescos', 'maduro', 'maduros'
}

# Palabras funcionales y de uso frecuente en inglés
PALABRAS_EN = {
    # Function words and stopwords
    'the', 'of', 'and', 'to', 'a', 'in', 'is', 'you', 'that', 'it', 'he', 'was', 'for', 'on', 
    'are', 'as', 'with', 'his', 'they', 'i', 'at', 'be', 'this', 'have', 'from', 'or', 'one', 
    'had', 'by', 'word', 'but', 'not', 'what', 'all', 'were', 'we', 'when', 'your', 'can', 
    'said', 'there', 'use', 'an', 'each', 'which', 'she', 'do', 'how', 'their', 'if', 'will', 
    'up', 'other', 'about', 'out', 'many', 'then', 'them', 'these', 'so', 'some', 'her', 'would', 
    'make', 'like', 'him', 'into', 'time', 'has', 'look', 'two', 'more', 'go', 'see', 
    'no', 'way', 'could', 'my', 'than', 'first', 'water', 'been', 'who', 'oil', 'its', 
    'now', 'find', 'down', 'did', 'get', 'come', 'made', 'may', 'part',
    # Common English culinary terms
    'cup', 'cups', 'tablespoon', 'tablespoons', 'tbsp', 'teaspoon', 'teaspoons', 'tsp', 
    'ounce', 'ounces', 'oz', 'pound', 'pounds', 'lb', 'lbs', 'pinch', 'clove', 'cloves', 
    'onion', 'onions', 'garlic', 'pepper', 'olive', 'flour', 'milk', 'eggs', 'egg', 'butter', 
    'sugar', 'salt', 'lemon', 'tomato', 'tomatoes', 'carrot', 'carrots', 'chicken', 'beef', 'fish', 
    'potatoes', 'cheese', 'rice', 'oven', 'skillet', 'pan', 'minutes', 'heat', 'cook', 'cooking', 
    'boil', 'boiling', 'fry', 'chop', 'chopped', 'chopping', 'slice', 'sliced', 'dice', 'diced', 
    'mince', 'minced', 'mix', 'mixing', 'add', 'stir', 'serve', 'directions', 'ingredients', 
    'recipe', 'instructions', 'whisk', 'bake', 'medium', 'bowl', 'preheat', 'degrees', 
    'roasted', 'chilled', 'crushed', 'fresh'
}

REGEX_TOKENS = re.compile(r'\b[a-záéíóúüñ]+\b', re.IGNORECASE)
REGEX_ACENTOS_ES = re.compile(r'[áéíóúñ¿¡]', re.IGNORECASE)

def normalizar_token(token: str) -> str:
    """Convierte a minúsculas y normaliza caracteres acentuados comunes para comparación."""
    s = token.lower()
    tabla = str.maketrans('áéíóúü', 'aeiouu')
    return s.translate(tabla)

def detectar_idioma_texto(texto: str) -> str:
    """
    Detecta si una cadena de texto está en español ('es') o inglés ('en').
    Devuelve 'es' o 'en'.
    """
    if not texto or not texto.strip():
        return 'es'  # Por defecto en caso de texto vacío

    tokens_raw = REGEX_TOKENS.findall(texto)
    if not tokens_raw:
        return 'es'

    tokens_normalizados = {normalizar_token(t) for t in tokens_raw}
    
    coincidencias_es = len(tokens_normalizados & PALABRAS_ES)
    coincidencias_en = len(tokens_normalizados & PALABRAS_EN)
    
    if coincidencias_es > coincidencias_en:
        return 'es'
    elif coincidencias_en > coincidencias_es:
        return 'en'
    else:
        # En caso de empate, la presencia de caracteres distintivos españoles define el idioma
        tiene_acentos = bool(REGEX_ACENTOS_ES.search(texto))
        if tiene_acentos:
            return 'es'
        # Si contiene marcadores o terminaciones características en inglés
        if re.search(r'\b(the|and|with|for|to|in|of|tsp|tbsp)\b|\w+ing\b|\w+tion\b', texto, re.I):
            return 'en'
        return 'es'

def detectar_idioma_receta(receta: Dict[str, Any]) -> str:
    """
    Evalúa una receta completa (nombre, descripción, ingredientes, preparación)
    para determinar con máxima precisión si su idioma es español ('es') o inglés ('en').
    """
    partes = []
    
    nombre = receta.get('nombre') or receta.get('titulo') or ''
    if nombre:
        partes.append(str(nombre))
        
    descripcion = receta.get('descripcion') or ''
    # Si la descripción es un placeholder tipo 'Sin descripción', no sesgar
    if descripcion and 'sin descripción' not in descripcion.lower():
        partes.append(str(descripcion))
        
    ingredientes = receta.get('ingredientes') or []
    if isinstance(ingredientes, list):
        for ing in ingredientes[:15]:
            if isinstance(ing, dict):
                partes.append(str(ing.get('original', '')))
            elif isinstance(ing, str):
                partes.append(ing)
                
    preparacion = receta.get('preparacion') or receta.get('pasos') or []
    if isinstance(preparacion, list):
        for paso in preparacion[:10]:
            if isinstance(paso, str):
                partes.append(paso)
            elif isinstance(paso, dict):
                partes.append(str(paso.get('descripcion', '') or paso.get('texto', '')))

    texto_combinado = ' '.join(partes)
    return detectar_idioma_texto(texto_combinado)

def procesar_archivo_recetas(ruta_archivo: str, guardar: bool = True) -> Dict[str, Any]:
    """
    Carga un archivo JSON de recetas, detecta y asigna el campo 'idioma'
    a cada receta, y opcionalmente sobreescribe el archivo con la información persistida.
    """
    with open(ruta_archivo, 'r', encoding='utf-8') as f:
        recetas = json.load(f)

    if not isinstance(recetas, list):
        return {'archivo': ruta_archivo, 'total': 0, 'es': 0, 'en': 0}

    conteo_es = 0
    conteo_en = 0

    for r in recetas:
        idioma = detectar_idioma_receta(r)
        r['idioma'] = idioma
        if idioma == 'es':
            conteo_es += 1
        else:
            conteo_en += 1

    if guardar:
        with open(ruta_archivo, 'w', encoding='utf-8') as f:
            json.dump(recetas, f, ensure_ascii=False, indent=4)

    return {
        'archivo': os.path.basename(ruta_archivo),
        'total': len(recetas),
        'es': conteo_es,
        'en': conteo_en
    }

def procesar_todos_en_directorio(directorio: str = 'scraping_recetas') -> None:
    """
    Procesa todos los archivos JSON del directorio indicado, actualizando
    cada receta con su idioma detectado.
    """
    archivos = sorted(glob.glob(os.path.join(directorio, '*.json')))
    # Excluir archivos normalizados si se encuentran en la misma carpeta
    archivos = [a for a in archivos if not a.endswith('_Normalizada.json')]
    
    print("\n" + "="*60)
    print(" DETECCIÓN Y ASIGNACIÓN DE IDIOMA EN RECETAS")
    print(f" Directorio: {directorio}")
    print("="*60)

    total_general = 0
    total_es = 0
    total_en = 0

    for ruta in archivos:
        res = procesar_archivo_recetas(ruta, guardar=True)
        print(f"-> {res['archivo']}: {res['total']} recetas -> ES: {res['es']}, EN: {res['en']}")
        total_general += res['total']
        total_es += res['es']
        total_en += res['en']

    print("="*60)
    print(f"TOTAL RECETAS ANALIZADAS: {total_general}")
    print(f"Total Español (es): {total_es}")
    print(f"Total Inglés (en):  {total_en}")
    print("="*60 + "\n")

if __name__ == '__main__':
    base_dir = Path(__file__).parent.resolve()
    # Si se ejecuta dentro de scraping_recetas o desde la raíz
    if (base_dir / 'allrecipes_recetas.json').exists():
        procesar_todos_en_directorio(str(base_dir))
    else:
        target = base_dir / 'scraping_recetas'
        if target.exists():
            procesar_todos_en_directorio(str(target))
        else:
            procesar_todos_en_directorio('.')
