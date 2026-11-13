"""
extractor_ingrediente.py
Identifica el nombre principal del ingrediente eliminando preparación, presentación, etc.
"""
import re
<<<<<<< Updated upstream:extractor_ingrediente.py
from config_normalizacion import MARCAS, PHRASES_CONTEXTO, ADJETIVOS_PREPARACION, CONECTORES_ELIMINAR

def extraer_contexto(texto: str) -> str:
    """
    Elimina frases de contexto, presentación y marcas ANTES de quitar unidades.
=======
from config_normalizacion import (
    MARCAS,
    obtener_phrases_contexto,
    obtener_adjetivos,
    obtener_conectores,
    obtener_excepciones_stopwords
)

def aplicar_corte_instrucciones_a_e(texto: str, idioma: str = 'es') -> str:
    """
    Estrategias A1 + A2 y E2:
    - A1/A2: Corta instrucciones de uso/propósito ('para cocinar', 'para el molde', 'y mas para engrasar', 'for frying', etc.)
    - E2: Corta cláusulas con verbos conjugados de tercera persona o explicaciones editoriales
          ('puede ser...', 'es preferible...', 'se puede reemplazar...', etc.)
    Preserva compuestos culinarios reconocidos que usen 'para' o 'for'.
    """
    s = texto.strip()
    if not s:
        return ""
        
    is_en = (idioma or '').lower() == 'en'
    
    if not is_en:
        # Regex E2: verbo conjugado o frase explicativa posterior al nombre
        # Solo corta si está precedido por al menos una palabra de ingrediente
        re_e2 = re.compile(
            r'(?<=\w)\s+(?:es|son|est[aá]|est[aá]n|hay|tienen?|pueden?|deben?|se\s+puede|se\s+compra|se\s+deben?|si\s+no\s+se\s+tiene|si\s+es\s+necesario|los?\s+que\s+desee)\b.*$',
            re.IGNORECASE
        )
        s_e2 = re_e2.sub('', s).strip()
        if s_e2:
            s = s_e2

        # Regex A1 + A2: 'para' o 'y mas para' seguido de propósito, verbo o cláusula
        # Excepciones que no deben cortarse: 'premezcla para galletas' u otros n-gramas protegidos con guion bajo
        # Corta ' para ...' o ' y mas para ...'
        re_para = re.compile(
            r'(?<=\w)\s+(?:y\s+m[aá]s\s+para|para)\s+(?:el|la|los|las|un|una|mi|tu|su|este|esta|ajustar|dorar|engrasar|pincelar|atar|tostar|remojar|enjuagar|cocinar|montar|untar|cubrir|gratinar|servir|decorar|rellenar|freir|hornear|dar|hacer|\w+(?:ar|er|ir|ando|iendo))\b.*$',
            re.IGNORECASE
        )
        s_para = re_para.sub('', s).strip()
        if s_para:
            s = s_para
            
    else:
        # Versión en inglés
        re_e2_en = re.compile(
            r'(?<=\w)\s+(?:is|are|can\s+be|could\s+be|if\s+needed|if\s+necessary|to\s+taste)\b.*$',
            re.IGNORECASE
        )
        s_e2 = re_e2_en.sub('', s).strip()
        if s_e2:
            s = s_e2
            
        re_for = re.compile(
            r'(?<=\w)\s+(?:and\s+more\s+for|for)\s+(?:the|a|an|frying|cooking|baking|serving|garnishing|greasing|brushing|dusting|\w+ing)\b.*$',
            re.IGNORECASE
        )
        s_for = re_for.sub('', s).strip()
        if s_for:
            s = s_for

    return s.strip()

def extraer_contexto(texto: str, idioma: str = 'es') -> str:
    """
    Elimina frases de contexto, presentación y marcas según el idioma.
    Aplica también las estrategias A1+A2 y E2 para cortar instrucciones y explicaciones editoriales.
    Evita eliminar indiscriminadamente expresiones que contengan 'sin' o 'without',
    protegiendo atributos clave del ingrediente (ej. 'sin gluten', 'sin lactosa', 'without salt').
>>>>>>> Stashed changes:Norm_App/extractor_ingrediente.py
    """
    s = texto
    for marca in MARCAS:
        s = s.replace(marca, "")
        
<<<<<<< Updated upstream:extractor_ingrediente.py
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
=======
    phrases = obtener_phrases_contexto(idioma)
    for p in sorted(phrases, key=len, reverse=True):
        from limpieza_texto import proteger_compuestos
        p_prot = proteger_compuestos(p)
        pattern = r'\b(?:' + re.escape(p) + r'|' + re.escape(p_prot) + r')\b'
        s = re.sub(pattern, '', s)
        
    # Aplicar corte de instrucciones (A1/A2) y cláusulas de notas/verbos (E2)
    s = aplicar_corte_instrucciones_a_e(s, idioma=idioma)
        
    return s.strip()

def extraer_adjetivos(texto: str, idioma: str = 'es') -> str:
    """
    Elimina adjetivos de preparación según el idioma DESPUÉS de haber quitado las unidades.
    Considera el contexto para no borrar el ingrediente principal ni las excepciones protegidas.
    """
    s = texto
    adjetivos = obtener_adjetivos(idioma)
    conectores = obtener_conectores(idioma)
    excepciones = obtener_excepciones_stopwords(idioma)
    
    adjetivos_ordenados = sorted(adjetivos, key=len, reverse=True)
    conectores_filtrados = [c for c in conectores if c not in excepciones]
    
>>>>>>> Stashed changes:Norm_App/extractor_ingrediente.py
    for adj in adjetivos_ordenados:
        pattern = r'\b' + adj + r'\b'
        if re.search(pattern, s):
            temp = re.sub(pattern, '', s).strip()
<<<<<<< Updated upstream:extractor_ingrediente.py
            temp_clean = re.sub(r'\b(?:' + '|'.join(CONECTORES_ELIMINAR) + r')\b', '', temp).strip()
=======
            temp_clean = re.sub(r'\b(?:' + '|'.join(conectores_filtrados) + r')\b', '', temp).strip()
>>>>>>> Stashed changes:Norm_App/extractor_ingrediente.py
            if temp_clean != "":
                s = temp
                
    return s.strip()
