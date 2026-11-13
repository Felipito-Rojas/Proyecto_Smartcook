"""
config_normalizacion.py
Contiene las configuraciones reutilizables del sistema: unidades, cantidades, marcas, etc.
"""

MARCAS = [
    "de reyes", "harinisima", "gourmet", "ceylan", "griego"
]

PHRASES_CONTEXTO = [
    "al gusto", "a gusto", "al final", "se cocina aparte", "y se sirve en bol", "hirviendo",
    "opcional", "para la salsa", "para freir", "para decorar", "para el caramelo",
    "para pintar", "para la pasta", "para acompanar", "para servir",
<<<<<<< Updated upstream:config_normalizacion.py
=======
    "un poco de", "un poco", "poco de", "poco",
>>>>>>> Stashed changes:Norm_App/config_normalizacion.py
    "en cuadraditos finos", "en cuadraditos", "en cubitos", "en cubos", "en rodajas", 
    "en juliana", "en tiras", "en trozos", "en cuartos", "en mitades", "en rebanadas",
    "en dados", "en laminas", "en bastones", "en pluma", "en gajos", "en lonjas", "en pedazos",
    "en trozos pequenos", "en trozos grandes", "en trozos medianos",
    "en cubos pequenos", "en cubos grandes", "en cubos medianos",
    "en rodajas finas", "en rodajas gruesas","en tiras finas", "en tiras gruesas",
    "sin piel", "sin semillas", "sin pepas", "sin cascara", "sin tallo", "sin hojas", "sin hueso", "sin huesos", "sin polvos de hornear",
    "finamente picado", "finamente picada", "finamente cortado", "finamente cortada",
    "bien picado", "bien picada", "picado fino", "picada fina",
    "a temperatura ambiente", "cortados a lo largo", "cortadas a lo largo", "cortado a lo largo", "cortada a lo largo", "a lo largo",
    "hecho con", "hecha con", "hechos con", "hechas con"
]

PALABRAS_NUMERO = [
    "un", "una", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", 
    "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince",
    "dieciseis", "diecisiete", "dieciocho", "diecinueve", "veinte",
    "medio", "media", "medios", "medias", "cuarto", "cuartos", "mitad", "tercio", "tercios"
]

UNIDADES = [
    "g", "kg", "mg", "ml", "l", "litro", "litros", "taza", "tazas", 
    "cucharada", "cucharadas", "cucharadita", "cucharaditas", "cdita", "cditas", "cdas",
    "cda", "cdta", "cdtas", "tz", "diente", "dientes", "hoja", "hojas", "grano", "granos", "pizca", 
    "manojo", "rama", "ramita", "ramas", "presa", "presas", "rodaja", 
    "rodajas", "trozo", "trozos", "paquete", "sobre", "lata", "latas", "lonja", "lonjas",
    "botella", "tarro", "tarros", "vaso", "vasos", "atado", "atados", "gr", "grs", "lt",
    "kilo", "kilos", "kilogramo", "kilogramos", "gramo", "gramos", "mililitro", "mililitros",
    "paquetes", "sobres", "pizcas", "manojos", "ramitas", "porcion", "porciones"
]

MEDIDAS_TAMANO = ["cm", "mm", "centimetro", "centimetros", "milimetro", "milimetros"]

ADJETIVOS_PREPARACION = [
    "picado", "picada", "picados", "picadas", "cortado", "cortada", "cortados", "cortadas",
    "molido", "molida", "molidos", "molidas", "pelado", "pelada", "pelados", "peladas",
    "entero", "entera", "enteros", "enteras", "fresco", "fresca", "frescos", "frescas",
    "tibio", "tibia", "tibios", "tibias", "caliente", "calientes", "frio", "fria", "frios", "frias",
    "duro", "dura", "duros", "duras", "cocido", "cocida", "cocidos", "cocidas",
    "crudo", "cruda", "crudos", "crudas", "grande", "grandes", "mediano", "mediana", "medianos", "medianas",
    "pequeno", "pequena", "pequenos", "pequenas", "fino", "fina", "finos", "finas",
    "grueso", "gruesa", "gruesos", "gruesas", "maduro", "madura", "maduros", "maduras",
    "abundante", "rallado", "rallada", "rallados", "ralladas", "hervido", "hervida", "hervidos", "hervidas",
    "seco", "seca", "secos", "secas", "grado",
    "picadito", "picadita", "picaditos", "picaditas",
    "trozado", "trozada", "trozados", "trozadas",
    "triturado", "triturada", "triturados", "trituradas",
    "desmenuzado", "desmenuzada", "desmenuzados", "desmenuzadas",
    "machacado", "machacada", "machacados", "machacadas",
    "laminado", "laminada", "laminados", "laminadas",
    "batido", "batida", "batidos", "batidas",
    "mezclado", "mezclada", "mezclados", "mezcladas",
    "colado", "colada", "colados", "coladas",
    "escurrido", "escurrida", "escurridos", "escurridas",
    "asado", "asada", "asados", "asadas",
    "deshuesado", "deshuesada",
    "muy", "bien"
]

COLORES = [
    "rojo", "roja", "rojos", "rojas", "verde", "verdes", "amarillo", "amarilla", 
    "amarillos", "amarillas", "blanco", "blanca", "blancos", "blancas", "negro", 
    "negra", "negros", "negras", "morado", "morada", "morados", "moradas",
    "cafe", "cafes", "rosado", "rosada", "rosados", "rosadas", "naranjo", "naranjos", 
    "naranja", "naranjas", "violeta", "violetas", "purpura", "purpuras"
]

# Nombres compuestos que no deben ser divididos ni modificados por las reglas generales
NOMBRES_COMPUESTOS = [
    "porotos verdes",
    "aceite de oliva",
    "queso parmesano",
    "queso mantecoso",
    "queso chanco",
    "queso de cabra",
    "queso crema",
    "polvos de hornear",
    "jugo de limon de pica",
    "premezcla para galletas con chips de chocolate",
    "premezcla galletas con chips de chocolate",
    "sobrecostilla costado",
    "pan de molde blanco",
    "pan de molde integral",
    "pan de molde",
<<<<<<< Updated upstream:config_normalizacion.py
    "carne molida"
]

CONECTORES_ELIMINAR = ["de", "en", "con", "para", "sin"]

PALABRAS_SOSPECHOSAS = [
    "en", "de", "para", "con", "o", "y", "cada", "uno", "sin", "a", "al", "las", "los", "el", "la",
    "bien", "muy"
]
=======
    "carne molida",
    # Compuestos protegidos con excepciones (sin / no / without)
    "sin lactosa",
    "sin gluten",
    "sin sal",
    "sin azucar",
    "without salt",
    "without gluten",
    "without sugar",
    "gluten free",
    "all-purpose flour",
    "baking powder",
    "baking soda",
    "olive oil",
    "black pepper",
    "brown sugar",
    "sour cream",
    "cream cheese"
]

# =====================================================================
# STOPWORDS Y CONECTORES POR IDIOMA
# =====================================================================

# Stopwords en español (artículos, preposiciones y conectores gramaticales de unión)
STOPWORDS_ES = [
    "el", "la", "los", "las", "un", "una", "unos", "unas",
    "de", "del", "al", "a", "para", "en", "con", "por"
]

# Stopwords en inglés (articles, prepositions, connecting words)
STOPWORDS_EN = [
    "the", "a", "an", "some",
    "of", "for", "in", "with", "by", "to", "at"
]

# Conectores residuales que suelen quedar expuestos en los extremos
CONECTORES_ES = ["de", "del", "al", "a", "en", "con", "para", "por", "y", "e", "o", "u"]
CONECTORES_EN = ["of", "in", "with", "for", "by", "to", "at", "and", "or"]

# Conectores a eliminar genéricos (para compatibilidad)
CONECTORES_ELIMINAR = ["de", "en", "con", "para"]

# EXCEPCIONES: Palabras que NUNCA deben tratarse como stopwords ni eliminarse
# porque alteran radicalmente el significado o la restricción de la receta
EXCEPCIONES_STOPWORDS_ES = {"sin", "no"}
EXCEPCIONES_STOPWORDS_EN = {"without", "not", "no"}

# Configuración en inglés para soporte multilingüe
PHRASES_CONTEXTO_EN = [
    "to taste", "for garnish", "for frying", "for cooking", "for baking", "for serving",
    "for decoration", "for dipping", "for dressing", "optional", "divided", "at room temperature", 
    "chilled", "melted", "softened", "drained", "rinsed",
    "without skin", "without seeds", "without bones", "without baking powder",
    "skinless", "boneless", "seedless"
]

PALABRAS_NUMERO_EN = [
    "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
    "half", "quarter", "third"
]

UNIDADES_EN = [
    "cup", "cups", "tbsp", "tablespoon", "tablespoons", "tsp", "teaspoon", "teaspoons", 
    "oz", "ounce", "ounces", "lb", "lbs", "pound", "pounds", "clove", "cloves", 
    "pinch", "pinches", "can", "cans", "package", "packages", "pkg", "pkgs", 
    "slice", "slices", "bunch", "bunches", "head", "heads", "stalk", "stalks", 
    "bottle", "bottles", "jar", "jars", "bag", "bags", "dash", "dashes"
]

ADJETIVOS_PREPARACION_EN = [
    "thinly sliced", "finely chopped", "coarsely chopped", "thinly cut",
    "chopped", "minced", "sliced", "diced", "peeled", "seeded", "pitted", 
    "halved", "quartered", "crushed", "grated", "shredded", "cooked", "raw", 
    "fresh", "frozen", "dry", "dried", "large", "medium", "small", "thin", 
    "thick", "warm", "cold", "hot", "finely", "coarsely", "thinly"
]

PALABRAS_SOSPECHOSAS = [
    "en", "de", "para", "con", "o", "y", "cada", "uno", "a", "al", "las", "los", "el", "la",
    "bien", "muy"
]

PALABRAS_SOSPECHOSAS_EN = [
    "in", "of", "for", "with", "or", "and", "each", "one", "a", "the", "an", "at", "by", "to",
    "well", "very"
]

def obtener_stopwords(idioma: str = 'es') -> list:
    """Devuelve la lista de stopwords según el idioma ('es' o 'en')."""
    return STOPWORDS_EN if (idioma or '').lower() == 'en' else STOPWORDS_ES

def obtener_conectores(idioma: str = 'es') -> list:
    """Devuelve la lista de conectores según el idioma ('es' o 'en')."""
    return CONECTORES_EN if (idioma or '').lower() == 'en' else CONECTORES_ES

def obtener_excepciones_stopwords(idioma: str = 'es') -> set:
    """Devuelve el conjunto de palabras protegidas que no deben eliminarse como stopwords."""
    return EXCEPCIONES_STOPWORDS_EN if (idioma or '').lower() == 'en' else EXCEPCIONES_STOPWORDS_ES

def obtener_phrases_contexto(idioma: str = 'es') -> list:
    """Devuelve frases de contexto según el idioma."""
    if (idioma or '').lower() == 'en':
        return PHRASES_CONTEXTO_EN
    return PHRASES_CONTEXTO

def obtener_adjetivos(idioma: str = 'es') -> list:
    """Devuelve adjetivos de preparación según el idioma."""
    if (idioma or '').lower() == 'en':
        return ADJETIVOS_PREPARACION_EN
    return ADJETIVOS_PREPARACION

def obtener_unidades(idioma: str = 'es') -> list:
    """Devuelve unidades de medida según el idioma."""
    if (idioma or '').lower() == 'en':
        return UNIDADES + UNIDADES_EN
    return UNIDADES
>>>>>>> Stashed changes:Norm_App/config_normalizacion.py
