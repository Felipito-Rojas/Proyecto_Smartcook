<<<<<<< Updated upstream:reglas_normalizacion.py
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
=======
import re
from config_normalizacion import (
    obtener_conectores,
    obtener_stopwords,
    obtener_excepciones_stopwords
)
from limpieza_texto import limpiar_puntuacion, normalizar_espacios, restaurar_compuestos

def aplicar_reglas_generales(texto: str, idioma: str = 'es') -> str:
    """
    Aplica reglas generales de limpieza, eliminando puntuación, conectores y stopwords residuales 
    al inicio o final según el idioma, respetando las excepciones que no deben eliminarse
    ('sin', 'no' en español, 'without', 'not', 'no' en inglés).
>>>>>>> Stashed changes:Norm_App/reglas_normalizacion.py
    """
    s = texto
    
    s = limpiar_puntuacion(s)
    s = normalizar_espacios(s)
    
<<<<<<< Updated upstream:reglas_normalizacion.py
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
=======
    conectores = obtener_conectores(idioma)
    stopwords = obtener_stopwords(idioma)
    excepciones = obtener_excepciones_stopwords(idioma)
    
    # Combinar términos a limpiar en extremos excluyendo estrictamente las excepciones
    terminos_limpieza = [t for t in (conectores + stopwords) if t not in excepciones]
    terminos_limpieza = sorted(set(terminos_limpieza), key=len, reverse=True)
    
    # Limpieza de conectores y stopwords al inicio
    for termino in terminos_limpieza:
        s = re.sub(rf'^{termino}\b\s*', '', s)
        
    # Limpieza de conectores y stopwords al final
    for termino in terminos_limpieza:
        s = re.sub(rf'\s*\b{termino}$', '', s)
        
    # Repetir proceso por si al eliminar quedaron más conectores expuestos 
    for termino in terminos_limpieza:
        s = re.sub(rf'^{termino}\b\s*', '', s)
        s = re.sub(rf'\s*\b{termino}$', '', s)
>>>>>>> Stashed changes:Norm_App/reglas_normalizacion.py

    s = normalizar_espacios(s)
    s = restaurar_compuestos(s)
    
<<<<<<< Updated upstream:reglas_normalizacion.py
=======
    # Si quedó únicamente una palabra de excepción aislada (ej. 'sin' o 'without' sin ingrediente), descartar
    if s.lower() in excepciones:
        return ""
        
    # Corrección E2: Descartar si solo quedó un residuo irrelevante (<=2 caracteres o palabras residuales sueltas como 'se', 'tip', 'si', etc.)
    palabras_residuales = {"se", "si", "ya", "mas", "tip", "nota", "estas", "este", "esta", "estos", "estas"}
    s_clean = s.strip().lower()
    if len(s_clean) <= 2 or s_clean in palabras_residuales:
        return ""
        
>>>>>>> Stashed changes:Norm_App/reglas_normalizacion.py
    return s.strip()
