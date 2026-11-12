"""
reglas_normalizacion.py
Reglas generales de normalización (conectores, puntuación residual, etc.).
"""
import re
from config_normalizacion import CONECTORES_ELIMINAR
from limpieza_texto import limpiar_puntuacion, normalizar_espacios, restaurar_compuestos

def aplicar_reglas_generales(texto: str) -> str:
    """
    Aplica reglas generales de limpieza, eliminando puntuación, conectores residuales 
    al inicio o final, y corrigiendo los espacios.
    """
    s = texto
    
    s = limpiar_puntuacion(s)
    s = normalizar_espacios(s)
    
    conectores = CONECTORES_ELIMINAR + ["y", "o"]
    
    # Limpieza de conectores al inicio
    for conector in conectores:
        s = re.sub(rf'^{conector}\b\s*', '', s)
        
    # Limpieza de conectores al final
    for conector in conectores:
        s = re.sub(rf'\s*\b{conector}$', '', s)
        
    # Repetir proceso por si al eliminar conectores quedaron más conectores expuestos 
    for conector in conectores:
        s = re.sub(rf'^{conector}\b\s*', '', s)
        s = re.sub(rf'\s*\b{conector}$', '', s)

    s = normalizar_espacios(s)
    s = restaurar_compuestos(s)
    
    return s.strip()
