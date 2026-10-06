"""
extractor_ingrediente.py
Identifica el nombre principal del ingrediente eliminando preparación, presentación, etc.
"""
import re
from config_normalizacion import MARCAS, PHRASES_CONTEXTO, ADJETIVOS_PREPARACION, CONECTORES_ELIMINAR

def extraer_contexto(texto: str) -> str:
    """
    Elimina frases de contexto, presentación y marcas ANTES de quitar unidades.
    """
    s = texto
    for marca in MARCAS:
        s = s.replace(marca, "")
        
    # El usuario pidió no eliminar todo lo que sigue a "para" a ciegas,
    # solo mediante PHRASES_CONTEXTO, pero mantenemos "sin":
    s = re.sub(r'\bsin\s+.*', '', s)
    s = re.sub(r'\bcon\s+piel\b.*', '', s)
    
    for p in PHRASES_CONTEXTO:
        s = re.sub(r'\b' + p + r'\b', '', s)
        
    return s.strip()

def extraer_adjetivos(texto: str) -> str:
    """
    Elimina adjetivos y colores DESPUÉS de haber quitado las unidades.
    Considera el contexto para no borrar el ingrediente principal.
    """
    s = texto
    
    # Remover adjetivos
    adjetivos_ordenados = sorted(ADJETIVOS_PREPARACION, key=len, reverse=True)
    for adj in adjetivos_ordenados:
        pattern = r'\b' + adj + r'\b'
        if re.search(pattern, s):
            temp = re.sub(pattern, '', s).strip()
            temp_clean = re.sub(r'\b(?:' + '|'.join(CONECTORES_ELIMINAR) + r')\b', '', temp).strip()
            if temp_clean != "":
                s = temp
                
    return s.strip()
