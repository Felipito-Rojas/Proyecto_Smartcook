"""
cantidades_unidades.py
Se encarga de identificar y eliminar cantidades, números, fracciones y unidades.
"""
import re
from config_normalizacion import PALABRAS_NUMERO, UNIDADES, MEDIDAS_TAMANO

def remover_cantidades_unidades(texto: str) -> str:
    """Elimina números, palabras que representan números y unidades de medida."""
    s = texto
    
    # Expresiones como "cada uno" deben ir ANTES que los números escritos
    s = re.sub(r'\bcada uno\b', '', s)
    
    # Tamaños como 6cm, 10 mm (pegados o separados)
    s = re.sub(r'\b\d+(?:[\.,/]\d+)?\s*(?:' + '|'.join(MEDIDAS_TAMANO) + r')\b', '', s)

    # Cantidades y unidades (ej. 40g, 40 g, 1 kg) pegados o separados
    s = re.sub(r'\b\d+(?:[\.,/]\d+)?\s*(?:' + '|'.join(UNIDADES) + r')\b', '', s)
    
    # Números enteros o decimales/fracciones solos
    s = re.sub(r'\b\d+(?:[\.,/]\d+)?\b', '', s)
    
    # Palabras número
    s = re.sub(r'\b(?:' + '|'.join(PALABRAS_NUMERO) + r')\b', '', s)
    
    # Unidades aisladas (cuando quedaron sin número)
    s = re.sub(r'\b(?:' + '|'.join(UNIDADES) + r')\b', '', s)
    
    return s.strip()
