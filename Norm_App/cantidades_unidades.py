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
    
    # Patrón robusto para números: enteros, decimales y fracciones (ej. "2", "2.5", "1/2", "2 1/2")
    # Nota: sin \b al final para soportar "40g" sin espacio.
    NUM = r'(?:\b\d+(?:[\.,]\d+)?(?:\s+\d+/\d+)?|\b\d+/\d+)'
    # Rango puede ser "1 a 2", "1-2", "1 – 2", "1 al 2" o un número solo
    RANGO = rf'(?:{NUM}\s*(?:a|-|–|al?)\s*{NUM}|{NUM})'
    
    unidades_ordenadas = sorted(UNIDADES, key=len, reverse=True)
    medidas_ordenadas = sorted(MEDIDAS_TAMANO, key=len, reverse=True)
    
    # Tamaños como 6cm, 10 mm (pegados o separados, o en rangos)
    s = re.sub(rf'{RANGO}\s*(?:' + '|'.join(medidas_ordenadas) + r')\b', '', s)

    # Cantidades y unidades (ej. 40g, 40 g, 1 kg, 1 a 2 tazas)
    s = re.sub(rf'{RANGO}\s*(?:' + '|'.join(unidades_ordenadas) + r')\b', '', s)
    
    # Números solos y rangos solos (ej. "1 a 2", "3")
    s = re.sub(rf'{RANGO}', '', s)
    
    # Palabras número
    s = re.sub(r'\b(?:' + '|'.join(PALABRAS_NUMERO) + r')\b', '', s)
    
    # Unidades aisladas (cuando quedaron sin número)
    s = re.sub(r'\b(?:' + '|'.join(unidades_ordenadas) + r')\b', '', s)
    
    return s.strip()
