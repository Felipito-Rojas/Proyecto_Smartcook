"""
limpieza_texto.py
Se encarga de operaciones generales sobre texto: minúsculas, acentos, espacios, paréntesis.
También protege nombres compuestos para evitar que sean destruidos por otras reglas.
"""
import re
import unicodedata
from config_normalizacion import NOMBRES_COMPUESTOS

def remove_accents(input_str: str) -> str:
    """Elimina acentos y caracteres diacríticos."""
    nfkd_form = unicodedata.normalize('NFKD', input_str)
    return u"".join([c for c in nfkd_form if not unicodedata.combining(c)])

def proteger_compuestos(texto: str) -> str:
    """Sustituye espacios en nombres compuestos por guiones bajos."""
    s = texto
    for comp in NOMBRES_COMPUESTOS:
        if comp in s:
            s = s.replace(comp, comp.replace(' ', '_'))
    return s

def restaurar_compuestos(texto: str) -> str:
    """Restaura los espacios en nombres compuestos protegidos."""
    return texto.replace('_', ' ')

def limpieza_fracciones(texto: str) -> str:
    s = texto
    s = s.replace('½', '1/2')
    s = s.replace('¼', '1/4')
    s = s.replace('¾', '3/4')
    return s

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
