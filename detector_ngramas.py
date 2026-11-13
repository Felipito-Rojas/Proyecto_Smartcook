"""
detector_ngramas.py
Módulo para la detección, extracción y validación de n-gramas (unigramas, bigramas, trigramas)
en ingredientes en español e inglés, y evaluación de equivalencias interidioma.
"""
import re
from typing import List, Dict, Set, Tuple, Optional

# Catálogo de expresiones culinarias reconocidas por n-gramas en español
EXPRESIONES_ES = {
    # Trigramas comunes
    "aceite de oliva", "aceite de maravilla", "aceite de girasol", "aceite de canola",
    "aceite de maiz", "aceite de coco", "aceite de sesamo", "pan de molde",
    "jugo de limon", "jugo de naranja", "salsa de tomate", "salsa de soya",
    "pure de papas", "pure de patatas", "dulce de leche", "crema de leche",
    "leche de almendras", "leche de coco", "leche de soya", "harina de trigo",
    "harina de maiz", "harina de avena", "harina de arroz", "diente de ajo",
    "dientes de ajo", "caldo de pollo", "caldo de verduras", "caldo de carne",
    "pasta de tomate", "pechuga de pollo", "hoja de laurel", "hojas de laurel",
    "queso de cabra", "porotos verdes", "aji de color", "polvos de hornear",
    "leche sin lactosa", "harina sin gluten", "mantequilla sin sal",
    # Bigramas comunes
    "carne molida", "queso crema", "queso parmesano", "queso mantecoso",
    "queso chanco", "queso rallado", "pimienta negra", "pimienta blanca",
    "azucar morena", "azucar flor", "azucar rubia", "arroz blanco",
    "arroz integral", "cebolla morada", "cebolla blanca", "pimenton rojo",
    "pimenton verde", "tomate picado", "vino blanco", "vino tinto",
    "crema agria", "leche condensada", "leche evaporada", "miga fresca",
    # Unigramas clave
    "harina", "sal", "azucar", "leche", "huevo", "huevos", "cebolla", "ajo",
    "aceite", "mantequilla", "pimienta", "agua", "arroz", "carne", "pollo",
    "pescado", "tomate", "papa", "patata", "zanahoria", "perejil", "cilantro",
    "oregano", "comino", "canela", "limon", "naranja", "manzana", "queso"
}

# Catálogo de expresiones culinarias reconocidas por n-gramas en inglés
EXPRESIONES_EN = {
    # Trigramas comunes
    "all purpose flour", "all-purpose flour", "extra virgin olive oil",
    "black bean soup", "peanut butter cookies", "chocolate chip cookies",
    "red pepper flakes", "baking powder biscuits", "whole wheat flour",
    "milk without lactose", "flour without gluten", "butter without salt",
    "orange juice concentrate", "boneless skinless chicken",
    # Bigramas comunes
    "olive oil", "black pepper", "white pepper", "cream cheese", "sour cream",
    "brown sugar", "powdered sugar", "granulated sugar", "baking powder",
    "baking soda", "ground beef", "ground pork", "ground turkey", "ground chicken",
    "chicken breast", "chicken broth", "chicken stock", "vegetable broth",
    "beef broth", "soy sauce", "tomato paste", "tomato sauce", "crushed tomatoes",
    "diced tomatoes", "lemon juice", "lime juice", "cheddar cheese", "parmesan cheese",
    "garlic powder", "onion powder", "chili powder", "vanilla extract", "almond milk",
    "coconut milk", "whole milk", "heavy cream", "unsalted butter", "salted butter",
    "kosher salt", "sea salt", "bay leaf", "bay leaves", "bread crumbs",
    "green beans", "red onion", "yellow onion", "white onion", "bell pepper",
    "green pepper", "red pepper", "yukon gold", "panko breadcrumbs", "gluten free",
    # Unigramas clave
    "flour", "salt", "sugar", "milk", "egg", "eggs", "onion", "garlic", "oil",
    "butter", "pepper", "water", "rice", "beef", "chicken", "fish", "tomato",
    "potato", "carrot", "parsley", "cilantro", "oregano", "cumin", "cinnamon",
    "lemon", "orange", "apple", "cheese"
}

# Diccionario de equivalencias interidioma (Español <-> Inglés)
EQUIVALENCIAS_ES_EN = {
    "aceite de oliva": "olive oil",
    "aceite de maravilla": "sunflower oil",
    "aceite de girasol": "sunflower oil",
    "aceite de canola": "canola oil",
    "aceite de coco": "coconut oil",
    "aceite de sesamo": "sesame oil",
    "pan de molde": "sandwich bread",
    "jugo de limon": "lemon juice",
    "jugo de naranja": "orange juice",
    "salsa de tomate": "tomato sauce",
    "salsa de soya": "soy sauce",
    "pure de papas": "mashed potatoes",
    "pure de patatas": "mashed potatoes",
    "dulce de leche": "caramel",
    "crema de leche": "heavy cream",
    "leche de almendras": "almond milk",
    "leche de coco": "coconut milk",
    "leche de soya": "soy milk",
    "harina de trigo": "wheat flour",
    "diente de ajo": "garlic clove",
    "dientes de ajo": "garlic cloves",
    "caldo de pollo": "chicken broth",
    "caldo de verduras": "vegetable broth",
    "caldo de carne": "beef broth",
    "pasta de tomate": "tomato paste",
    "pechuga de pollo": "chicken breast",
    "hoja de laurel": "bay leaf",
    "hojas de laurel": "bay leaves",
    "queso de cabra": "goat cheese",
    "porotos verdes": "green beans",
    "aji de color": "paprika",
    "polvos de hornear": "baking powder",
    "leche sin lactosa": "lactose-free milk",
    "harina sin gluten": "gluten-free flour",
    "mantequilla sin sal": "unsalted butter",
    "carne molida": "ground beef",
    "queso crema": "cream cheese",
    "queso parmesano": "parmesan cheese",
    "pimienta negra": "black pepper",
    "azucar morena": "brown sugar",
    "cebolla morada": "red onion",
    "cebolla blanca": "white onion",
    "pimenton rojo": "red bell pepper",
    "pimenton verde": "green bell pepper",
    "leche condensada": "condensed milk",
    "harina": "flour",
    "sal": "salt",
    "azucar": "sugar",
    "leche": "milk",
    "huevo": "egg",
    "huevos": "eggs",
    "cebolla": "onion",
    "ajo": "garlic",
    "aceite": "oil",
    "mantequilla": "butter",
    "pimienta": "pepper",
    "agua": "water",
    "arroz": "rice",
    "carne": "meat",
    "pollo": "chicken",
    "pescado": "fish",
    "tomate": "tomato",
    "tomates": "tomatoes",
    "papa": "potato",
    "papas": "potatoes",
    "zanahoria": "carrot",
    "perejil": "parsley",
    "cilantro": "cilantro",
    "oregano": "oregano",
    "canela": "cinnamon",
    "limon": "lemon",
    "queso": "cheese"
}

# Invertir para mapeo Inglés -> Español
EQUIVALENCIAS_EN_ES = {v.lower(): k.lower() for k, v in EQUIVALENCIAS_ES_EN.items()}

# Adiciones manuales o sinónimos en inglés
EQUIVALENCIAS_EN_ES.update({
    "olive oil": "aceite de oliva",
    "extra virgin olive oil": "aceite de oliva extra virgen",
    "all purpose flour": "harina de trigo leudante / comun",
    "all-purpose flour": "harina de trigo leudante / comun",
    "whole wheat flour": "harina integral",
    "baking soda": "bicarbonato de sodio",
    "baking powder": "polvos de hornear",
    "unsalted butter": "mantequilla sin sal",
    "salted butter": "mantequilla con sal",
    "sour cream": "crema agria",
    "heavy cream": "crema de leche",
    "ground beef": "carne molida",
    "black pepper": "pimienta negra",
    "kosher salt": "sal gruesa",
    "sea salt": "sal marina",
    "chicken broth": "caldo de pollo",
    "chicken breast": "pechuga de pollo",
    "garlic": "ajo",
    "onion": "cebolla",
    "bell pepper": "pimenton",
    "milk without lactose": "leche sin lactosa",
    "butter without salt": "mantequilla sin sal",
    "flour without gluten": "harina sin gluten"
})

def tokenizar(texto: str) -> List[str]:
    """Tokeniza un texto extrayendo palabras en minúsculas sin puntuación."""
    if not texto:
        return []
    texto_limpio = re.sub(r'[^\w\s-]', ' ', texto.lower())
    # Preservar palabras y posibles guiones internos (ej. all-purpose)
    tokens = [t.strip('-') for t in texto_limpio.split() if t.strip('-')]
    return tokens

def generar_ngramas(texto_o_tokens, n: int = 1) -> List[str]:
    """
    Genera n-gramas continuos a partir de un texto o lista de tokens.
    n=1: unigramas
    n=2: bigramas
    n=3: trigramas
    """
    if isinstance(texto_o_tokens, str):
        tokens = tokenizar(texto_o_tokens)
    else:
        tokens = list(texto_o_tokens)
        
    if n < 1 or len(tokens) < n:
        return []
        
    ngramas = []
    for i in range(len(tokens) - n + 1):
        ngram = " ".join(tokens[i:i + n])
        ngramas.append(ngram)
        
    return ngramas

def extraer_todos_ngramas(texto_o_tokens) -> Dict[str, List[str]]:
    """
    Genera unigramas, bigramas y trigramas para un texto o secuencia de tokens.
    Retorna un diccionario con las tres listas.
    """
    if isinstance(texto_o_tokens, str):
        tokens = tokenizar(texto_o_tokens)
    else:
        tokens = list(texto_o_tokens)
        
    return {
        "unigramas": generar_ngramas(tokens, 1),
        "bigramas": generar_ngramas(tokens, 2),
        "trigramas": generar_ngramas(tokens, 3)
    }

def validar_expresion_ngram(expresion: str, idioma: str = 'es') -> bool:
    """
    Comprueba si una expresión corresponde a un n-grama culinario reconocido
    en el idioma correspondiente (ej. 'aceite de oliva' en 'es', 'olive oil' en 'en').
    """
    exp_limpia = " ".join(tokenizar(expresion))
    if not exp_limpia:
        return False
        
    catalogo = EXPRESIONES_EN if (idioma or '').lower() == 'en' else EXPRESIONES_ES
    
    # Comprobar directa o variaciones de guión
    if exp_limpia in catalogo or exp_limpia.replace('-', ' ') in catalogo:
        return True
        
    # Verificar si el n-grama completo coincide
    return False

def detectar_expresiones_compuestas(texto: str, idioma: str = 'es') -> List[Dict[str, any]]:
    """
    Analiza un texto buscando trigramas, bigramas y unigramas culinarios conocidos.
    Prioriza trigramas sobre bigramas y bigramas sobre unigramas.
    Retorna la lista de expresiones reconocidas con su tipo de n-grama.
    """
    ng = extraer_todos_ngramas(texto)
    catalogo = EXPRESIONES_EN if (idioma or '').lower() == 'en' else EXPRESIONES_ES
    
    encontrados = []
    cubiertos_tokens = set()
    
    # 1. Trigramas (máxima especificidad, ej. 'aceite de oliva', 'all purpose flour')
    for trigrama in ng["trigramas"]:
        if trigrama in catalogo:
            encontrados.append({
                "expresion": trigrama,
                "tipo": "trigrama",
                "idioma": idioma
            })
            for t in trigrama.split():
                cubiertos_tokens.add(t)
                
    # 2. Bigramas (ej. 'olive oil', 'carne molida', 'queso crema')
    for bigrama in ng["bigramas"]:
        if bigrama in catalogo and not any(bigrama in e["expresion"] for e in encontrados):
            encontrados.append({
                "expresion": bigrama,
                "tipo": "bigrama",
                "idioma": idioma
            })
            for t in bigrama.split():
                cubiertos_tokens.add(t)
                
    # 3. Unigramas (ej. 'harina', 'salt')
    for unigrama in ng["unigramas"]:
        if unigrama in catalogo and unigrama not in cubiertos_tokens:
            encontrados.append({
                "expresion": unigrama,
                "tipo": "unigrama",
                "idioma": idioma
            })
            
    return encontrados

def obtener_equivalencia(termino: str, idioma_origen: str = 'es', idioma_destino: str = 'en') -> Optional[str]:
    """
    Retorna la expresión equivalente entre idiomas distintos si existe.
    Si el idioma_origen es 'es' y el destino es 'en', busca en EQUIVALENCIAS_ES_EN.
    Si el idioma_origen es 'en' y el destino es 'es', busca en EQUIVALENCIAS_EN_ES.
    """
    if not termino:
        return None
        
    term_key = " ".join(tokenizar(termino))
    origen = (idioma_origen or 'es').lower()
    destino = (idioma_destino or 'en').lower()
    
    if origen == destino:
        return term_key
        
    if origen == 'es' and destino == 'en':
        return EQUIVALENCIAS_ES_EN.get(term_key)
    elif origen == 'en' and destino == 'es':
        return EQUIVALENCIAS_EN_ES.get(term_key)
        
    return None

def evaluar_necesidad_equivalencia() -> Dict[str, any]:
    """
    Evaluación arquitectónica sobre la necesidad de equivalencia entre idiomas:
    Determina cómo y cuándo debe utilizarse sin romper la regla de mantener
    las expresiones originales de cada idioma.
    """
    return {
        "conclusion": "SE REQUIERE EQUIVALENCIA CONCEPTUAL SIN SOBREESCRIBIR LA EXPRESIÓN ORIGINAL",
        "principios": [
            {
                "principio": "Preservación del idioma fuente",
                "descripcion": (
                    "El campo 'normalizado' debe mantener siempre la expresión original del idioma "
                    "de la receta ('aceite de oliva' para recetas en español, 'olive oil' para inglés). "
                    "Traducir el campo directamente causaría inconsistencias en interfaces locales, "
                    "preparaciones y pasos redactados en el idioma fuente."
                )
            },
            {
                "principio": "Búsqueda y filtrado cruzado (Cross-lingual search)",
                "descripcion": (
                    "Un usuario hispanohablante que busque 'aceite de oliva' debe poder encontrar recetas "
                    "tanto en español como en inglés que utilicen 'olive oil'. La equivalencia permite "
                    "índices invertidos multilingües en la base de datos o buscador."
                )
            },
            {
                "principio": "Agrupación en Base de Datos (Clustering / Deduplicación)",
                "descripcion": (
                    "En la tabla 'ingredient_normalized' de PostgreSQL, la equivalencia permite asociar "
                    "un identificador canónico o concepto semántico común (ej. concept_id: INGREDIENT_OLIVE_OIL) "
                    "sin perder el nombre textual exacto."
                )
            }
        ],
        "casos_verificados": [
            {"es": "aceite de oliva", "en": "olive oil", "trigrama_es": True, "bigrama_en": True},
            {"es": "carne molida", "en": "ground beef", "bigrama_es": True, "bigrama_en": True},
            {"es": "queso crema", "en": "cream cheese", "bigrama_es": True, "bigrama_en": True},
            {"es": "harina", "en": "flour", "unigrama_es": True, "unigrama_en": True}
        ]
    }
