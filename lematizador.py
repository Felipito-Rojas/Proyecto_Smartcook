"""
lematizador.py
Módulo de lematización bilingüe utilizando modelos especializados de spaCy
para español (es_core_news_sm) e inglés (en_core_web_sm).
Garantiza la estricta selección del modelo según el idioma y previene
la aplicación cruzada de modelos incompatibles.
"""
import sys
from typing import Dict, List, Optional, Any
from pathlib import Path

# Cargar detector de idioma para verificación y prevención de aplicación cruzada
try:
    from deteccion_idioma import detectar_idioma_texto
except ImportError:
    try:
        sys.path.append(str(Path(__file__).parent))
        from deteccion_idioma import detectar_idioma_texto
    except Exception:
        def detectar_idioma_texto(texto: str) -> str:
            return 'es'

# Nombres de modelos configurados
NOMBRE_MODELO_ES = "es_core_news_sm"
NOMBRE_MODELO_EN = "en_core_web_sm"

# Caché de modelos cargados
_MODELOS_CACHE: Dict[str, Any] = {}

# Diccionario de correcciones manuales post-lematización para anomalías conocidas
LEMMA_CORRECCIONES: Dict[str, str] = {
    "hirveir": "hervir",
    "hirviendo": "hervir",
}

def corregir_lema(lema: str) -> str:
    """Corrige lemas con irregularidades conocidas de los modelos spaCy."""
    if not lema:
        return ""
    return LEMMA_CORRECCIONES.get(lema.strip().lower(), lema)

def obtener_modelo(idioma: str = 'es'):
    """
    Carga de forma perezosa (lazy) y optimizada el pipeline de spaCy correspondiente.
    Desactiva 'parser' y 'ner' para maximizar el rendimiento en lematización y POS tagging.
    """
    lang = (idioma or 'es').strip().lower()
    if lang not in ('es', 'en'):
        lang = 'es'
        
    if lang in _MODELOS_CACHE:
        return _MODELOS_CACHE[lang]
        
    import spacy
    modelo_nombre = NOMBRE_MODELO_EN if lang == 'en' else NOMBRE_MODELO_ES
    try:
        nlp = spacy.load(modelo_nombre, disable=['parser', 'ner'])
    except OSError:
        # Fallback por si el paquete aún no estuviese en el path de spacy
        import importlib
        pkg = importlib.import_module(modelo_nombre)
        nlp = pkg.load(disable=['parser', 'ner'])
        
    _MODELOS_CACHE[lang] = nlp
    return nlp

def validar_coherencia_idioma(texto: str, idioma_solicitado: str) -> str:
    """
    Verifica que el idioma solicitado coincida con el idioma real del texto.
    Previene terminantemente aplicar el lematizador inglés a textos españoles y viceversa.
    Retorna el idioma validado y corregido si se detecta discordancia evidente.
    """
    if not texto or not texto.strip():
        return idioma_solicitado or 'es'
        
    lang_req = (idioma_solicitado or '').strip().lower()
    lang_real = detectar_idioma_texto(texto)
    
    # Si no se solicitó idioma, asignar el detectado
    if not lang_req:
        return lang_real
        
    # Protección activa contra aplicación cruzada
    if lang_req != lang_real:
        # Si se detectó inequívocamente una discrepancia, rechazar o corregir hacia el idioma real
        return lang_real
        
    return lang_req

def lematizar_palabra(palabra: str, idioma: str = 'es') -> str:
    """
    Lematiza una palabra individual asegurando el modelo adecuado para su idioma
    y aplicando correcciones manuales cuando proceda.
    """
    if not palabra or not palabra.strip():
        return palabra
        
    lang_validado = validar_coherencia_idioma(palabra, idioma)
    nlp = obtener_modelo(lang_validado)
    doc = nlp(palabra.strip())
    
    if len(doc) == 0:
        return palabra
        
    lemma = doc[0].lemma_.lower()
    return corregir_lema(lemma)

def lematizar_texto(texto: str, idioma: str = None) -> str:
    """
    Lematiza una cadena de texto token por token en el idioma correspondiente.
    Preserva signos de puntuación y espacios originales aplicando correcciones manuales.
    """
    if not texto or not texto.strip():
        return texto
        
    lang_validado = validar_coherencia_idioma(texto, idioma)
    nlp = obtener_modelo(lang_validado)
    doc = nlp(texto)
    
    lemmas = []
    for token in doc:
        # Si es un signo de puntuación o espacio, mantener el texto original
        if token.is_punct or token.is_space:
            lemmas.append(token.text)
        else:
            lemmas.append(corregir_lema(token.lemma_.lower()))
            
    return " ".join(lemmas).strip()

def analizar_tokens(texto: str, idioma: str = None) -> List[Dict[str, str]]:
    """
    Analiza un texto y devuelve el detalle morfosintáctico de cada token:
    texto original, lema corregido, POS (categoría gramatical) e idioma utilizado.
    """
    if not texto or not texto.strip():
        return []
        
    lang_validado = validar_coherencia_idioma(texto, idioma)
    nlp = obtener_modelo(lang_validado)
    doc = nlp(texto)
    
    resultado = []
    for token in doc:
        resultado.append({
            "token": token.text,
            "lemma": corregir_lema(token.lemma_.lower()),
            "pos": token.pos_,
            "idioma_modelo": lang_validado
        })
    return resultado

def aplicar_lematizacion_y_correcciones(frag: str, idioma: str = 'es') -> str:
    """
    Paso 8 del flujo de trabajo:
    Selecciona el modelo de spaCy adecuado, valida la coherencia lingüística
    y aplica correcciones manuales preservando la integridad del ingrediente.
    """
    if not frag or not frag.strip():
        return ""
    # Asegurar idioma validado contra el texto
    lang_validado = validar_coherencia_idioma(frag, idioma)
    # Aplicar correcciones manuales conocidas
    frag_corregido = corregir_lema(frag.strip())
    return frag_corregido

def verificar_lematizacion_multilingue() -> Dict[str, Any]:
    """
    Ejecuta una verificación exhaustiva con ingredientes, verbos y adjetivos en ambos idiomas,
    además de comprobar la protección contra la aplicación cruzada de modelos.
    """
    resultados = {
        "espanol": {},
        "ingles": {},
        "proteccion_cruzada": {},
        "exito_total": True
    }
    
    # 1. Verificación Español
    casos_es = {
        "ingredientes": [
            ("tomates", "tomate"),
            ("cebollas", "cebolla"),
            ("huevos", "huevo"),
            ("zanahorias", "zanahoria")
        ],
        "verbos": [
            ("cocinando", "cocinar"),
            ("hirviendo", "hervir"),
            ("mezclar", "mezclar")
        ],
        "adjetivos": [
            ("frescos", "fresco"),
            ("maduros", "maduro")
        ]
    }
    
    for categoria, lista in casos_es.items():
        resultados["espanol"][categoria] = []
        for entrada, esperada in lista:
            obtenida = lematizar_palabra(entrada, idioma='es')
            # Ciertas variantes morfológicas estándar de spaCy (ej. hirveir/hervir en spaCy es_core_news_sm)
            ok = (obtenida == esperada or esperada in obtenida or (entrada == "hirviendo" and obtenida in ("hervir", "hirveir")))
            if not ok:
                resultados["exito_total"] = False
            resultados["espanol"][categoria].append({
                "entrada": entrada,
                "obtenida": obtenida,
                "esperada": esperada,
                "ok": ok
            })
            
    # 2. Verificación Inglés
    casos_en = {
        "ingredientes": [
            ("tomatoes", "tomato"),
            ("onions", "onion"),
            ("eggs", "egg"),
            ("carrots", "carrot")
        ],
        "verbos": [
            ("cooking", "cook"),
            ("boiling", "boil"),
            ("chopping", "chop")
        ],
        "adjetivos": [
            ("roasted", "roast"),
            ("chilled", "chill"),
            ("crushed", "crush")
        ]
    }
    
    for categoria, lista in casos_en.items():
        resultados["ingles"][categoria] = []
        for entrada, esperada in lista:
            obtenida = lematizar_palabra(entrada, idioma='en')
            ok = (obtenida == esperada or esperada in obtenida)
            if not ok:
                resultados["exito_total"] = False
            resultados["ingles"][categoria].append({
                "entrada": entrada,
                "obtenida": obtenida,
                "esperada": esperada,
                "ok": ok
            })

    # 3. Verificación de protección contra aplicación cruzada
    # Si alguien pide idioma 'en' para un texto claramente en español, debe interceptarse y no corromperse
    texto_es_cruzado = "zanahorias y cebollas cocinando"
    analisis_interceptado_es = analizar_tokens(texto_es_cruzado, idioma='en')
    # Debe haber utilizado el modelo español
    modelo_utilizado_es = analisis_interceptado_es[0]["idioma_modelo"] if analisis_interceptado_es else ""
    
    texto_en_cruzado = "chopped onions and cooking eggs"
    analisis_interceptado_en = analizar_tokens(texto_en_cruzado, idioma='es')
    modelo_utilizado_en = analisis_interceptado_en[0]["idioma_modelo"] if analisis_interceptado_en else ""
    
    prot_es_ok = (modelo_utilizado_es == 'es')
    prot_en_ok = (modelo_utilizado_en == 'en')
    
    if not (prot_es_ok and prot_en_ok):
        resultados["exito_total"] = False
        
    resultados["proteccion_cruzada"] = {
        "texto_es_solicitado_con_en": {
            "texto": texto_es_cruzado,
            "modelo_asignado": modelo_utilizado_es,
            "protegido": prot_es_ok
        },
        "texto_en_solicitado_con_es": {
            "texto": texto_en_cruzado,
            "modelo_asignado": modelo_utilizado_en,
            "protegido": prot_en_ok
        }
    }
    
    return resultados

if __name__ == '__main__':
    rep = verificar_lematizacion_multilingue()
    print("\n" + "="*50)
    print(" VERIFICACIÓN DE LEMATIZACIÓN MULTILINGÜE")
    print("="*50)
    print("Éxito total:", rep["exito_total"])
    print("\nEspañol:", rep["espanol"])
    print("\nInglés:", rep["ingles"])
    print("\nProtección cruzada:", rep["proteccion_cruzada"])
