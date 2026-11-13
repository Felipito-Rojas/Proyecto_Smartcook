"""
separador_ingredientes.py
<<<<<<< Updated upstream:separador_ingredientes.py
Detecta cuando una línea contiene varios ingredientes y los separa.
"""
import re

def separar_ingredientes(texto: str) -> list:
    """
    Separa un texto en fragmentos candidatos a ser ingredientes
    utilizando conectores comunes como '+', ',', ' y ', ' o '.
    """
    # Primero separamos por comas, +, e 'y'
    parts = re.split(r'\s*\+\s*|\s*,\s*|\s+y\s+', texto)
    
    resultados_finales = []
    
    for part in parts:
        part = part.strip()
        if not part:
            continue
            
        # Para cada parte, analizamos si hay un "o" que indique alternativas
        subparts = re.split(r'\s+o\s+', part)
        
        if len(subparts) == 1:
            resultados_finales.append(subparts[0])
            continue
            
        # Si hay alternativas, intentamos distribuir el contexto nominal
        # Ej: "pan de molde blanco" o "integral"
        # subparts = ["pan de molde blanco", "integral"]
        resultados_finales.append(subparts[0])
        
        for i in range(1, len(subparts)):
            # Expandimos guiones bajos para contar las palabras reales
            prev_words = resultados_finales[-1].replace('_', ' ').split()
            curr_words = subparts[i].replace('_', ' ').split()
            
            # Heurística: Si la parte actual es corta (1 o 2 palabras) y la parte anterior 
            # tiene más palabras, le prestamos el prefijo de la parte anterior.
            if len(curr_words) <= 2 and len(prev_words) > len(curr_words):
                prefix_len = len(prev_words) - len(curr_words)
                prefix = prev_words[:prefix_len]
                # Reconstruimos curr_str con espacios
                curr_str = " ".join(prefix + curr_words)
                resultados_finales.append(curr_str)
            else:
                resultados_finales.append(subparts[i])
                
    return [p for p in resultados_finales if p.strip()]
=======
Segmentación inteligente de ingredientes con heurística de verbos/adjetivos.
Detecta si una coma, 'y'/'and' u 'o'/'or' corresponde a otro ingrediente,
una alternativa o un descriptor/preparación/estado.
"""
import re
from typing import List
from config_normalizacion import (
    obtener_adjetivos,
    obtener_phrases_contexto
)

def es_descriptor_o_preparacion(segmento: str, idioma: str = 'es') -> bool:
    """
    Determina si un fragmento corresponde a un descriptor, estado, preparación
    o adjetivo del ingrediente (ej. 'cocidas y bien escurridas', 'rallado', 'fria', 'opcional')
    y por tanto NO debe ser considerado un ingrediente independiente.
    """
    s = segmento.strip().lower()
    if not s:
        return True
        
    # Si comienza con dígitos o fracciones claras (ej. "2 tazas", "1/2 cebolla"), es ingrediente
    if re.match(r'^(?:\d+[\.,]?\d*|\d+/\d+)\b', s):
        return False

    # Palabras auxiliares descartables para la evaluación
    palabras_aux = {
        'y', 'and', 'de', 'del', 'en', 'al', 'a', 'para', 'for', 'with', 'con', 
        'bien', 'muy', 'well', 'very', 'o', 'or', 'el', 'la', 'los', 'las', 'the',
        'mas', 'more', 'extra', 'un', 'una', 'poco', 'greasing', 'engrasar', 'decorar'
    }
    
    tokens = [t.strip('.,;()_') for t in s.split() if t.strip('.,;()_')]
    tokens_significativos = [t for t in tokens if t not in palabras_aux]
    
    if not tokens_significativos:
        return True
        
    adjetivos = set(obtener_adjetivos(idioma))
    frases_contexto = obtener_phrases_contexto(idioma)
    
    # Comprobar si coincide con una frase de contexto completa
    if any(s == fc or s.startswith(fc) for fc in frases_contexto):
        return True
        
    # Comprobar si todos los tokens significativos son adjetivos de preparación o parte de frases de contexto
    todos_descriptores = all(
        (t in adjetivos or any(t in fc.split() for fc in frases_contexto))
        for t in tokens_significativos
    )
    return todos_descriptores

def segmentar_ingredientes_inteligente(texto: str, idioma: str = 'es') -> List[str]:
    """
    Paso 4 del flujo de trabajo:
    Segmentación inteligente de la cadena de ingredientes.
    Aplica heurísticas sobre comas, conjunciones ('y'/'and') y disyunciones ('o'/'or')
    para evitar la fragmentación prematura o la creación de falsos ingredientes.
    """
    if not texto or not texto.strip():
        return []
        
    es_en = (idioma or '').lower() == 'en'
    pattern_or = r'\s+or\s+' if es_en else r'\s+o\s+'
    conjuncion_copulativa = r'\s+and\s+' if es_en else r'\s+y\s+'

    # 1. Separar primero por el conector de adición explícito '+'
    bloques_plus = re.split(r'\s*\+\s*', texto)
    
    candidatos = []
    
    for bloque in bloques_plus:
        bloque = bloque.strip()
        if not bloque:
            continue
            
        # 2. Análisis inteligente de comas:
        subpartes_coma = [c.strip() for c in bloque.split(',') if c.strip()]
        if not subpartes_coma:
            continue
            
        # Reensamblar si lo que sigue a la coma es un descriptor / preparación / adjetivo
        bloques_reensamblados = [subpartes_coma[0]]
        for sub in subpartes_coma[1:]:
            if es_descriptor_o_preparacion(sub, idioma=idioma):
                # Es un descriptor del ingrediente anterior; mantenerlo unido
                bloques_reensamblados[-1] = f"{bloques_reensamblados[-1]} {sub}"
            else:
                # Es un nuevo ingrediente o alternativa
                bloques_reensamblados.append(sub)
                
        # 3. Análisis de conjunciones copulativas ('y'/'and')
        for b in bloques_reensamblados:
            if re.search(conjuncion_copulativa, b, re.IGNORECASE):
                partes_y = re.split(conjuncion_copulativa, b, flags=re.IGNORECASE)
                # Si una de las partes es solo adjetivo (ej. "cocidas y bien escurridas"), no separar
                if len(partes_y) == 2 and (es_descriptor_o_preparacion(partes_y[0], idioma) or es_descriptor_o_preparacion(partes_y[1], idioma)):
                    candidatos.append(b)
                else:
                    for py in partes_y:
                        if py.strip():
                            candidatos.append(py.strip())
            else:
                candidatos.append(b)

    return [c for c in candidatos if c.strip()]

def resolver_alternativas(texto: str, idioma: str = 'es') -> List[str]:
    """
    Paso 6 del flujo de trabajo (Reglas de negocio: alternativas):
    Resuelve alternativas ('o' / 'or') distribuyendo el prefijo nominal compartido
    (ej. 'queso mantecoso o chanco' -> 'queso mantecoso', 'queso chanco';
    'pan de molde blanco o integral' -> 'pan de molde blanco', 'pan de molde integral').
    Evita dividir si se trata de una disyunción de adjetivos del mismo ingrediente ('fresco o seco').
    """
    if not texto or not texto.strip():
        return []
        
    es_en = (idioma or '').lower() == 'en'
    pattern_or = r'\s+or\s+' if es_en else r'\s+o\s+'
    
    subparts = re.split(pattern_or, texto, flags=re.IGNORECASE)
    if len(subparts) == 1:
        return [texto]
        
    adjetivos = set(obtener_adjetivos(idioma))
    curr_words = subparts[1].replace('_', ' ').split()
    prev_words = subparts[0].replace('_', ' ').split()
    
    # Si ambas partes son solo adjetivos alternativos para el mismo ingrediente
    if curr_words and prev_words and curr_words[0] in adjetivos and prev_words[-1] in adjetivos:
        return [texto]
        
    resultados = [subparts[0]]
    for i in range(1, len(subparts)):
        prev_w = resultados[-1].replace('_', ' ').split()
        curr_w = subparts[i].replace('_', ' ').split()
        
        # Si la opción alternativa es corta y la anterior tiene palabras que representan el nombre base
        if len(curr_w) <= 2 and len(prev_w) > len(curr_w):
            prefix_len = len(prev_w) - len(curr_w)
            prefix = prev_w[:prefix_len]
            resultados.append(" ".join(prefix + curr_w))
        else:
            resultados.append(subparts[i])
            
    return [r for r in resultados if r.strip()]

def filtrar_participios_residuos_c3b(candidatos: List[str], original: str, idioma: str = 'es') -> List[str]:
    """
    Estrategia C3-B: Heurística de contexto cruzado para eliminar descriptores y participios residuales
    que quedaron separados como si fueran un ingrediente independiente.
    
    Reglas:
    1. Si un candidato encaja con terminación de participio/descriptor de preparación:
       - Si el original es corto (<= 2 palabras sin cantidades) y coincide con el término -> es ingrediente legítimo (ej. 'dorada', 'helado', 'sobrasada').
       - Si hay múltiples candidatos generados y uno de ellos es un participio/descriptor huérfano:
         se descarta sólo si NO fue precedido por una disyunción de ingredientes sustantivos legítimos ('o', 'or').
       - Si el original contiene otros sustantivos y el término coincide con un adjetivo de preparación en el original -> descartar residuo.
    """
    if not candidatos:
        return []
        
    is_en = (idioma or '').lower() == 'en'
    
    # Patrón de participios en español
    RE_PARTICIPIO_ES = re.compile(
        r'^(?:\w+(?:ado|ada|ados|adas|ido|ida|idos|idas))$',
        re.IGNORECASE
    )
    # Patrón de participios comunes en inglés
    RE_PARTICIPIO_EN = re.compile(
        r'^(?:\w+ed)$',
        re.IGNORECASE
    )
    
    re_part = RE_PARTICIPIO_EN if is_en else RE_PARTICIPIO_ES
    
    # Ingredientes legítimos que terminan en forma de participio y nunca deben descartarse
    INGREDIENTES_LEGITIMOS = {
        "dorada", "rosada", "sobrasada", "granada", "helado", "escalivada", "tostadas", "glaseado",
        "lenguado", "salmado", "marinado", "germinados"
    }
    
    # Extraer núcleo del original sin cantidades iniciales
    orig_clean = re.sub(r'^\d[\d/.,]*\s*\w*\s*', '', original.strip().lower())
    palabras_orig = orig_clean.split()
    
    filtrados = []
    for cand in candidatos:
        cand_str = cand.strip().lower()
        
        # Si no parece participio de una sola palabra, mantenerlo
        if not re_part.match(cand_str):
            filtrados.append(cand)
            continue
            
        # Si es un ingrediente legítimo conocido, mantenerlo
        if cand_str in INGREDIENTES_LEGITIMOS:
            filtrados.append(cand)
            continue
            
        # Si el texto original era muy corto y se refería solo a eso, mantenerlo
        if len(palabras_orig) <= 2 and cand_str in orig_clean:
            filtrados.append(cand)
            continue
            
        # Si hay más de un candidato y este término es un participio derivado del mismo ingrediente:
        # Por ejemplo: 'pechuga de pollo, cortada en cubos' generó ['pechuga de pollo', 'cortada'] -> descartar 'cortada'
        if len(candidatos) > 1:
            # Descartar residuo
            continue
            
        # Si el original es largo y solo quedó este participio solo (huérfano sin sustantivo):
        if len(palabras_orig) > 3:
            continue
            
        filtrados.append(cand)
        
    return filtrados

def separar_ingredientes(texto: str, idioma: str = 'es') -> list:
    """Wrapper para compatibilidad con código existente."""
    candidatos = segmentar_ingredientes_inteligente(texto, idioma=idioma)
    salida = []
    for c in candidatos:
        salida.extend(resolver_alternativas(c, idioma=idioma))
    return salida
>>>>>>> Stashed changes:Norm_App/separador_ingredientes.py
