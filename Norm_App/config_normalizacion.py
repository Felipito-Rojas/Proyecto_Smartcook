"""
config_normalizacion.py
Contiene las configuraciones reutilizables del sistema: unidades, cantidades, marcas, etc.
"""

MARCAS = [
    "de reyes", "harinisima", "gourmet","ceylan","griego"
]

PHRASES_CONTEXTO = [
    "al gusto", "a gusto", "al final", "se cocina aparte", "y se sirve en bol", "hirviendo",
    "opcional", "para la salsa", "para freir", "para decorar", "para el caramelo",
    "para pintar", "para la pasta", "para acompanar", "para servir",
    "en cuadraditos finos", "en cuadraditos", "en cubitos", "en cubos", "en rodajas", 
    "en juliana", "en tiras", "en trozos", "en cuartos", "en mitades", "en rebanadas"
]

PALABRAS_NUMERO = [
    "un", "una", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", 
    "ocho", "nueve", "diez", "medio", "media", "cuarto", "cuartos", "mitad"
]

UNIDADES = [
    "g", "kg", "mg", "ml", "l", "litro", "litros", "taza", "tazas", 
    "cucharada", "cucharadas", "cucharadita", "cucharaditas", "cdita", "cdas",
    "cda","cdta","tz","diente", "dientes", "hoja", "hojas", "grano", "granos", "pizca", 
    "manojo", "rama", "ramita", "ramas", "presa", "presas", "rodaja", 
    "rodajas", "trozo", "trozos", "paquete", "sobre", "lata", "latas", 
    "botella", "tarro", "vaso", "vasos", "atado", "atados", "gr", "grs", "lt"
]

MEDIDAS_TAMANO = ["cm", "mm"]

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
    "seco","grado","finamente"
]

COLORES = [
    "rojo", "roja", "rojos", "rojas", "verde", "verdes", "amarillo", "amarilla", 
    "amarillos", "amarillas", "blanco", "blanca", "blancos", "blancas", "negro", 
    "negra", "negros", "negras", "morado", "morada", "morados", "moradas"
]

# Nombres compuestos que no deben ser divididos ni modificados por las reglas generales
NOMBRES_COMPUESTOS = [
    "porotos verdes",
    "aceite de oliva",
    "queso parmesano",
    "queso mantecoso",
    "queso chanco",
    "queso de cabra",
    "polvos de hornear",
    "jugo de limon de pica",
    "premezcla para galletas con chips de chocolate",
    "premezcla galletas con chips de chocolate",
    "sobrecostilla costado"
]

CONECTORES_ELIMINAR = ["de", "en", "con", "para", "sin"]

PALABRAS_SOSPECHOSAS = [
    "en", "de", "para", "con", "o", "y", "cada", "uno", "sin", "a", "al", "las", "los", "el", "la",
    "bien","muy"
]
