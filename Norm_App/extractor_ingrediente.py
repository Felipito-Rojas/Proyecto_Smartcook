"""
extractor_ingrediente.py
Identifica el nombre principal del ingrediente eliminando preparación, presentación, etc.
"""
import re
from config_normalizacion import MARCAS, PHRASES_CONTEXTO, ADJETIVOS_PREPARACION, COLORES

def extraer_nombre_principal(texto: str) -> str:
    """
    Extrae el núcleo del ingrediente eliminando contexto, estado, presentación
    y frases que indican preparación.
    """
    s = texto
    
    # Descartar marcas
    for marca in MARCAS:
        s = s.replace(marca, "")
        
    # Descartar frases a partir de conectores específicos
    s = re.sub(r'\bsin\s+.*', '', s)
    s = re.sub(r'\bcon\s+piel\b.*', '', s)
    
    # Descartar frases contextuales/presentación
    for p in PHRASES_CONTEXTO:
        s = re.sub(r'\b' + p + r'\b', '', s)
        
    # Descartar colores
    s = re.sub(r'\b(?:' + '|'.join(COLORES) + r')\b', '', s)

    # Descartar adjetivos y palabras de preparación
    s = re.sub(r'\b(?:' + '|'.join(ADJETIVOS_PREPARACION) + r')\b', '', s)
    
    return s.strip()
