"""
validacion_normalizacion.py
Se encarga de revisar que los resultados producidos tengan sentido.
"""
from config_normalizacion import PALABRAS_SOSPECHOSAS, ADJETIVOS_PREPARACION, PHRASES_CONTEXTO
import re

def es_resultado_sospechoso(resultado: str) -> bool:
    """
    Detecta si un término normalizado es sospechoso (probablemente erróneo).
    Retorna True si el término es sólo una palabra sospechosa, tiene tamaños,
    unidades, o si es demasiado largo.
    """
    s = resultado.strip()
    
    if not s:
        return True
        
    # Verificar si es una única palabra que está en la lista de sospechosas
    if s in PALABRAS_SOSPECHOSAS:
        return True
        
    # Verificar si contiene números
    if re.search(r'\d', s):
        return True
        
    # Verificar si contiene tamaños (cm, mm aislados o pegados)
    if re.search(r'\b(?:cm|mm|centimetro|centimetros|milimetro|milimetros)\b', s):
        return True
        
    # Verificar si contiene palabras de preparación que debieron eliminarse.
    # Como los adjetivos y contexto pueden ser parte de un compuesto legítimo, 
    # solo alertamos si es exactamente un adjetivo de preparación o contexto solo.
    if s in ADJETIVOS_PREPARACION or s in PHRASES_CONTEXTO:
        return True
        
    # Verificar si es excesivamente largo (más de 6 palabras)
    palabras = s.split()
    if len(palabras) > 6:
        return True
        
    return False

def validar_resultados(resultados_generados: list) -> list:
    """
    Recibe una lista de diccionarios con (receta, original, normalizado)
    y retorna la lista de resultados sospechosos.
    """
    sospechosos = []
    
    for item in resultados_generados:
        receta_nombre = item.get('receta', 'Desconocida')
        original = item.get('original', '')
        normalizado = item.get('normalizado', [])
        
        for n in normalizado:
            if es_resultado_sospechoso(n):
                sospechosos.append({
                    "receta": receta_nombre,
                    "original": original,
                    "normalizado": n
                })
                
<<<<<<< Updated upstream:validacion_normalizacion.py
    return sospechosos
=======
    return sospechosos

CAMPOS_OBLIGATORIOS = [
    "ID_receta", "nombre", "descripcion", "porciones", "tiempo_receta", 
    "dificultad", "ingredientes", "preparacion"
]

def validar_estructura_receta(receta: dict) -> tuple:
    """
    Paso 10 del flujo de trabajo:
    Valida la estructura formal de una receta para garantizar que cumple
    estrictamente con el contrato JSON esperado.
    Retorna (es_valida: bool, errores: list).
    """
    errores = []
    if not isinstance(receta, dict):
        return False, ["La receta no es un diccionario."]
        
    for campo in CAMPOS_OBLIGATORIOS:
        if campo not in receta:
            errores.append(f"Falta campo obligatorio '{campo}'.")
            
    # Validar estructura de ingredientes
    ingredientes = receta.get("ingredientes")
    if not isinstance(ingredientes, list):
        errores.append("El campo 'ingredientes' debe ser una lista.")
    else:
        for idx, ing in enumerate(ingredientes):
            if not isinstance(ing, dict):
                errores.append(f"Ingrediente #{idx} no es un diccionario.")
                continue
            if "original" not in ing or not isinstance(ing["original"], str):
                errores.append(f"Ingrediente #{idx} no tiene campo 'original' de tipo string.")
            if "normalizado" not in ing or not isinstance(ing["normalizado"], list):
                errores.append(f"Ingrediente #{idx} no tiene campo 'normalizado' de tipo lista.")
                
    # Validar preparación
    preparacion = receta.get("preparacion")
    if preparacion is not None and not isinstance(preparacion, list):
        errores.append("El campo 'preparacion' debe ser una lista.")
        
    return len(errores) == 0, errores
>>>>>>> Stashed changes:Norm_App/validacion_normalizacion.py
