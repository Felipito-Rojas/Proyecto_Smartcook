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
    "carne molida"
]

CONECTORES_ELIMINAR = ["de", "en", "con", "para", "sin"]

PALABRAS_SOSPECHOSAS = [
    "en", "de", "para", "con", "o", "y", "cada", "uno", "sin", "a", "al", "las", "los", "el", "la",
    "bien", "muy"
]
