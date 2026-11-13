"""
limpieza_texto.py
Se encarga de operaciones generales sobre texto: minúsculas, acentos, espacios, paréntesis.
<<<<<<< Updated upstream:limpieza_texto.py
También protege nombres compuestos para evitar que sean destruidos por otras reglas.
"""
import re
import unicodedata
from config_normalizacion import NOMBRES_COMPUESTOS
=======
También protege nombres compuestos y n-gramas para evitar que sean destruidos por otras reglas.
"""
import re
import unicodedata
from config_normalizacion import (
    NOMBRES_COMPUESTOS,
    obtener_stopwords,
    obtener_excepciones_stopwords
)
>>>>>>> Stashed changes:Norm_App/limpieza_texto.py

def remove_accents(input_str: str) -> str:
    """Elimina acentos y caracteres diacríticos."""
    nfkd_form = unicodedata.normalize('NFKD', input_str)
    return u"".join([c for c in nfkd_form if not unicodedata.combining(c)])

def proteger_compuestos(texto: str) -> str:
    """Sustituye espacios en nombres compuestos por guiones bajos."""
    s = texto
<<<<<<< Updated upstream:limpieza_texto.py
    for comp in NOMBRES_COMPUESTOS:
=======
    for comp in sorted(NOMBRES_COMPUESTOS, key=len, reverse=True):
>>>>>>> Stashed changes:Norm_App/limpieza_texto.py
        if comp in s:
            s = s.replace(comp, comp.replace(' ', '_'))
    return s

<<<<<<< Updated upstream:limpieza_texto.py
=======
def proteger_ngramas_y_compuestos(texto: str, idioma: str = 'es') -> str:
    """
    Paso 3 del flujo de trabajo:
    Protege n-gramas culinarios y expresiones compuestas sustituyendo espacios
    por guiones bajos para preservarlos de segmentaciones o limpiezas destructivas.
    """
    s = texto
    try:
        from detector_ngramas import EXPRESIONES_ES, EXPRESIONES_EN
        expresiones = EXPRESIONES_EN if (idioma or '').lower() == 'en' else EXPRESIONES_ES
    except Exception:
        expresiones = set()

    todas = set(NOMBRES_COMPUESTOS) | set(expresiones)
    # Ordenar por longitud descendente para proteger primero trigramas y luego bigramas
    for comp in sorted(todas, key=len, reverse=True):
        if ' ' in comp and comp in s:
            s = s.replace(comp, comp.replace(' ', '_'))
    return s

>>>>>>> Stashed changes:Norm_App/limpieza_texto.py
def restaurar_compuestos(texto: str) -> str:
    """Restaura los espacios en nombres compuestos protegidos."""
    return texto.replace('_', ' ')

def limpieza_fracciones(texto: str) -> str:
    s = texto
    s = s.replace('½', '1/2')
    s = s.replace('¼', '1/4')
    s = s.replace('¾', '3/4')
    return s

<<<<<<< Updated upstream:limpieza_texto.py
=======
def eliminar_stopwords_superfluas(texto: str, idioma: str = 'es') -> str:
    """
    Paso 2 del flujo de trabajo:
    Elimina stopwords superfluas (artículos al inicio como 'el', 'la', 'un', 'the', 'a'),
    respetando rigurosamente las excepciones esenciales ('sin', 'no', 'without', 'not').
    """
    s = texto
    stopwords = obtener_stopwords(idioma)
    excepciones = obtener_excepciones_stopwords(idioma)
    
    # Artículos y stopwords iniciales no esenciales
    for sw in sorted(stopwords, key=len, reverse=True):
        if sw not in excepciones:
            s = re.sub(rf'^{sw}\b\s*', '', s)
    return s.strip()

>>>>>>> Stashed changes:Norm_App/limpieza_texto.py
def limpiar_basico(texto: str) -> str:
    """Convierte a minúsculas, quita acentos, protege compuestos y elimina paréntesis."""
    s = limpieza_fracciones(texto)
    s = s.lower()
    s = remove_accents(s)
    
    # Proteger compuestos antes de eliminar paréntesis o otras cosas
    s = proteger_compuestos(s)
    
    # Eliminar contenido entre paréntesis
    s = re.sub(r'\(.*?\)', '', s)
    return s.strip()

def limpiar_puntuacion(texto: str) -> str:
    """Limpia puntuación excepto espacios y guiones bajos."""
    # Mantenemos letras, números, espacios y guiones bajos (\w ya incluye _)
    s = re.sub(r'[^\w\s]', '', texto)
    return s

def normalizar_espacios(texto: str) -> str:
    """Elimina excesos de espacio."""
    return re.sub(r'\s+', ' ', texto).strip()
