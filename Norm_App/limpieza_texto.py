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

def preprocesar_alternativas(texto: str) -> str:
    """
    Resuelve casos como 'queso mantecoso o chanco' -> 'queso mantecoso o queso chanco'
    o 'de aceite o manteca' -> 'de aceite o de manteca'
    
    Distribuye la palabra o frase inicial hacia la segunda opción si 
    son letras, para facilitar la normalización separada.
    """
    # X Y o Z -> X Y o X Z 
    # Exigimos al menos 2 letras para evitar expandir '1 taza o 2' erróneamente
    texto = re.sub(r'\b([a-z]{2,})\s+([a-z]{2,})\s+o\s+([a-z]{2,})\b', r'\1 \2 o \1 \3', texto)
    return texto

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

def limpiar_basico(texto: str) -> str:
    """Convierte a minúsculas, quita acentos, protege compuestos y elimina paréntesis."""
    s = texto.lower()
    s = remove_accents(s)
    
    # Preprocesar alternativas antes de proteger compuestos,
    # porque "queso mantecoso o chanco" necesita los espacios.
    s = preprocesar_alternativas(s)
    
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
