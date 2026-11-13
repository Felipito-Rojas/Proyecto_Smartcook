"""
pruebas_normalizacion.py
<<<<<<< Updated upstream:pruebas_normalizacion.py
Contiene las pruebas automáticas del sistema de normalización.
"""
from normalizar_recetas import procesar_lista_ingredientes
=======
Contiene las pruebas automáticas del sistema de normalización, detección de n-gramas y lematización.
"""
from normalizar_recetas import procesar_lista_ingredientes
from detector_ngramas import (
    extraer_todos_ngramas,
    validar_expresion_ngram,
    detectar_expresiones_compuestas,
    obtener_equivalencia,
    evaluar_necesidad_equivalencia
)
from lematizador import verificar_lematizacion_multilingue

def ejecutar_pruebas_lematizacion() -> bool:
    """Valida la lematización por idioma y la prevención de aplicación cruzada."""
    print("\n--- EJECUTANDO PRUEBAS DE LEMATIZACIÓN BILINGÜE (spaCy) ---")
    rep = verificar_lematizacion_multilingue()
    if rep["exito_total"]:
        print("PRUEBAS DE LEMATIZACIÓN: OK (Español, Inglés y Protección cruzada superadas)")
        return True
    else:
        print("[ERROR] Falló alguna prueba de lematización bilingüe.")
        return False

def ejecutar_pruebas_ngramas() -> bool:
    """Valida la detección de n-gramas (unigramas, bigramas, trigramas) y equivalencias."""
    print("\n--- EJECUTANDO PRUEBAS DE N-GRAMAS Y EQUIVALENCIAS ---")
    todo_ok = True

    # 1. Generación de unigramas, bigramas y trigramas en ambos idiomas
    ng_es = extraer_todos_ngramas("aceite de oliva extra virgen")
    if "aceite de oliva" not in ng_es["trigramas"]:
        print("[ERROR N-GRAMA ES] 'aceite de oliva' no encontrado en trigramas.")
        todo_ok = False
    if "extra virgen" not in ng_es["bigramas"]:
        print("[ERROR N-GRAMA ES] 'extra virgen' no encontrado en bigramas.")
        todo_ok = False
    if "aceite" not in ng_es["unigramas"]:
        print("[ERROR N-GRAMA ES] 'aceite' no encontrado en unigramas.")
        todo_ok = False

    ng_en = extraer_todos_ngramas("extra virgin olive oil")
    if "olive oil" not in ng_en["bigramas"]:
        print("[ERROR N-GRAMA EN] 'olive oil' no encontrado en bigramas.")
        todo_ok = False
    if "virgin olive oil" not in ng_en["trigramas"]:
        print("[ERROR N-GRAMA EN] 'virgin olive oil' no encontrado en trigramas.")
        todo_ok = False
    if "oil" not in ng_en["unigramas"]:
        print("[ERROR N-GRAMA EN] 'oil' no encontrado en unigramas.")
        todo_ok = False

    # 2. Comprobación de expresiones clave ("aceite de oliva" y "olive oil")
    if not validar_expresion_ngram("aceite de oliva", "es"):
        print("[ERROR] 'aceite de oliva' no fue validado como expresión en español.")
        todo_ok = False
    if not validar_expresion_ngram("olive oil", "en"):
        print("[ERROR] 'olive oil' no fue validado como expresión en inglés.")
        todo_ok = False

    # 3. Mantener expresiones originales de cada idioma
    res_es = procesar_lista_ingredientes(["2 cucharadas de aceite de oliva para freír"], idioma="es")[0]["normalizado"]
    res_en = procesar_lista_ingredientes(["2 tablespoons of olive oil for frying"], idioma="en")[0]["normalizado"]
    if res_es != ["aceite de oliva"]:
        print(f"[ERROR PRESERVACIÓN ES] Esperado ['aceite de oliva'], obtenido: {res_es}")
        todo_ok = False
    if res_en != ["olive oil"]:
        print(f"[ERROR PRESERVACIÓN EN] Esperado ['olive oil'], obtenido: {res_en}")
        todo_ok = False

    # 4. Evaluación de equivalencias interidioma
    eq_es_en = obtener_equivalencia("aceite de oliva", "es", "en")
    eq_en_es = obtener_equivalencia("olive oil", "en", "es")
    if eq_es_en != "olive oil":
        print(f"[ERROR EQUIVALENCIA] 'aceite de oliva' -> esperado 'olive oil', obtenido '{eq_es_en}'")
        todo_ok = False
    if eq_en_es != "aceite de oliva":
        print(f"[ERROR EQUIVALENCIA] 'olive oil' -> esperado 'aceite de oliva', obtenido '{eq_en_es}'")
        todo_ok = False

    eval_report = evaluar_necesidad_equivalencia()
    if not eval_report or "conclusion" not in eval_report:
        print("[ERROR EVALUACIÓN] No se pudo generar el reporte de evaluación de equivalencias.")
        todo_ok = False

    if todo_ok:
        print("PRUEBAS DE N-GRAMAS Y EQUIVALENCIAS: OK")
    else:
        print("PRUEBAS DE N-GRAMAS Y EQUIVALENCIAS: FALLARON ALGUNAS PRUEBAS")

    return todo_ok
>>>>>>> Stashed changes:Norm_App/pruebas_normalizacion.py

def ejecutar_pruebas():
    # Las pruebas originales + los nuevos casos problemáticos
    pruebas = [
        # Nuevos Casos de esta iteración
        ("1 sobre de Premezcla Galletas con Chips de Chocolate Gourmet", ["premezcla galletas con chips de chocolate"]),
        ("1 sobre de premezcla para galletas con chips de chocolate", ["premezcla para galletas con chips de chocolate"]),
        ("40g de retazos del pescado", ["retazos del pescado"]),
        ("30g de cebolla morada", ["cebolla morada"]),
        ("500ml de jugo de limón de pica", ["jugo de limon de pica"]),
        ("1 kg de sobrecostilla costado en trozos de 6cm", ["sobrecostilla costado"]),
        ("40 g", []),
        ("30 g", []),
        ("500 ml", []),
        ("6 cm", []),
        ("2 choclos en 3 rodajas cada uno", ["choclos"]),
        ("2.5 L de agua hirviendo", ["agua"]),
        ("1 cebolla picada en cubitos", ["cebolla"]),
        ("3 cdtas de ralladura de limón", ["ralladura de limon"]),
        ("2 1/2 cdtas de Ají de Color Gourmet", ["aji de color"]),
        ("2 1/2 cdtas de Orégano Entero Gourmet", ["oregano"]),
        ("1 a 2 cucharadas de agua helada", ["agua helada"]),
        ("2 a 4 cucharadas de miel de abeja, agave o maple syrup", ["miel de abeja", "agave", "maple syrup"]),
        ("7 cucharadas de mantequilla, fría", ["mantequilla"]),
        ("500 gr de espinacas, cocidas y bien escurridas", ["espinacas"]),
        ("100 gr de queso de cabra, rallado", ["queso de cabra"]),
        ("1 cucharada de cebollín picado muy fino", ["cebollin"]),
        ("260g de queso crema a temperatura ambiente", ["queso crema"]),
        ("100g de mantequilla a temperatura ambiente", ["mantequilla"]),
        ("2 tarros de leche condensada", ["leche condensada"]),
        ("2 tz de porotos verdes cortados a lo largo", ["porotos verdes"]),
        ("10 rodajas de pan de molde blanco o integral", ["pan de molde blanco", "pan de molde integral"]),
        ("1 kg de asiento o carne molida", ["asiento", "carne molida"]),
        ("1 pimentón rojo en cubitos", ["pimenton rojo"]),
        ("5 cdas de Orégano Entero Gourmet", ["oregano"]),
        ("400 g de queso mantecoso o chanco en cubos", ["queso mantecoso", "queso chanco"]),
        ("Orégano fresco o seco (opcional)", ["oregano"]),
        ("2 cucharadas de Aceite De Reyes o manteca", ["aceite", "manteca"]),
        ("60 g de mantequilla y 2 cucharadas de Aceite De Reyes para la pasta", ["mantequilla", "aceite"]),
        ("3 huevos duros en rodajas", ["huevos"]),
        ("700 g de cebolla en cuadraditos finos (3 cebollas grandes)", ["cebolla"]),
        
        # Objetivo 1: Filetes
        ("Un filete de 1,5 kilos", ["filete"]),
        ("2 filetes de pescado", ["filetes de pescado"]),
        
        # Objetivo 1: Colores
        ("1/2 naranja en rodajas", ["naranja"]),
        ("1 cebolla morada", ["cebolla morada"]),
        ("1 cebolla blanca", ["cebolla blanca"]),
        ("1 pimenton rojo", ["pimenton rojo"]),
        ("1 pimenton verde", ["pimenton verde"]),
        
        # Objetivo 1: Unidades reales (control de regresión)
        ("200 g de harina", ["harina"]),
        ("1 kg de azucar", ["azucar"]),
        ("500 ml de leche", ["leche"]),

        # Casos originales
        ("2 dientes de ajo picados", ["ajo"]),
        ("1 cebolla pequeña cortada en cubos", ["cebolla"]),
        ("500 g de carne molida", ["carne molida"]),
        ("1 taza de leche tibia", ["leche"]),
        ("3 huevos grandes", ["huevos"]),
        ("2 cucharadas de aceite de oliva para freír", ["aceite de oliva"]),
        ("3 cucharadas de harina sin polvos de hornear", ["harina"]),
        ("2 tomates maduros picados", ["tomates"]),
        ("1/2 taza de azúcar De Reyes para el caramelo", ["azucar"]),
        ("sal y pimienta a gusto", ["sal", "pimienta"]),
        ("1 cebolla entera + 1 diente de ajo entero + 1 zanahoria + 4 granos pimienta + 1 hoja de laurel", ["cebolla", "ajo", "zanahoria", "pimienta", "laurel"]),
        ("porotos verdes", ["porotos verdes"]),
        ("aceite de oliva", ["aceite de oliva"]),
<<<<<<< Updated upstream:pruebas_normalizacion.py
        ("queso parmesano", ["queso parmesano"])
=======
        ("queso parmesano", ["queso parmesano"]),

        # ==========================================================
        # Nuevas pruebas: Stopwords por idioma y excepciones
        # ==========================================================
        # Stopwords en español
        ("2 tazas de harina", ["harina"], "es"),
        ("el jugo de un limon", ["jugo de limon"], "es"),
        ("un poco de sal", ["sal"], "es"),
        ("los granos de maiz", ["maiz"], "es"),
        
        # Excepciones en español: "sin" y "no" (no eliminar el atributo esencial)
        ("1 taza de leche sin lactosa", ["leche sin lactosa"], "es"),
        ("200 g de mantequilla sin sal", ["mantequilla sin sal"], "es"),
        ("500 g de harina sin gluten", ["harina sin gluten"], "es"),
        ("1 yogurt no pasteurizado", ["yogurt no pasteurizado"], "es"),
        
        # Stopwords en inglés
        ("2 cups of flour", ["flour"], "en"),
        ("a pinch of salt", ["salt"], "en"),
        ("1 can of black beans", ["black beans"], "en"),
        ("1 package of cream cheese", ["cream cheese"], "en"),
        ("some fresh basil leaves", ["basil leaves"], "en"),
        ("2 tablespoons of olive oil", ["olive oil"], "en"),
        
        # Excepciones en inglés: "without", "not", "no"
        ("1 cup of milk without lactose", ["milk without lactose"], "en"),
        ("1/2 cup of butter without salt", ["butter without salt"], "en"),
        ("2 cups of gluten free flour", ["gluten free flour"], "en"),
        ("1 cup of flour without gluten", ["flour without gluten"], "en"),
        ("chicken breast without skin", ["chicken breast"], "en"),
        ("orange juice not from concentrate", ["orange juice not from concentrate"], "en"),
        ("2 teaspoons of vanilla extract", ["vanilla extract"], "en")
>>>>>>> Stashed changes:Norm_App/pruebas_normalizacion.py
    ]
    
    total = len(pruebas)
    exitos = 0
    all_passed = True
    
    print("\n--- EJECUTANDO PRUEBAS DE NORMALIZACIÓN ---")
<<<<<<< Updated upstream:pruebas_normalizacion.py
    for original, expected in pruebas:
        resultado = procesar_lista_ingredientes([original])[0]['normalizado']
        if set(resultado) == set(expected):
            exitos += 1
        else:
            print(f"[ERROR] Original: {original}")
=======
    for item in pruebas:
        if len(item) == 3:
            original, expected, idioma = item
        else:
            original, expected = item
            idioma = None
        resultado = procesar_lista_ingredientes([original], idioma=idioma)[0]['normalizado']
        if set(resultado) == set(expected):
            exitos += 1
        else:
            lang_label = f"[{idioma}] " if idioma else ""
            print(f"[ERROR] {lang_label}Original: {original}")
>>>>>>> Stashed changes:Norm_App/pruebas_normalizacion.py
            print(f"        Obtenido: {resultado}")
            print(f"        Esperado: {expected}")
            print("-------------------------")
            all_passed = False
            
    if all_passed:
<<<<<<< Updated upstream:pruebas_normalizacion.py
        print("PRUEBAS DE NORMALIZACIÓN: OK")
    else:
        print("PRUEBAS DE NORMALIZACIÓN: FALLARON ALGUNAS PRUEBAS")
=======
        print(f"PRUEBAS DE NORMALIZACIÓN: OK ({exitos}/{total} pruebas superadas)")
    else:
        print(f"PRUEBAS DE NORMALIZACIÓN: FALLARON ALGUNAS PRUEBAS ({exitos}/{total} superadas)")

    # Ejecutar pruebas de n-gramas
    ngramas_ok = ejecutar_pruebas_ngramas()
    if not ngramas_ok:
        all_passed = False

    # Ejecutar pruebas de lematización
    lematizacion_ok = ejecutar_pruebas_lematizacion()
    if not lematizacion_ok:
        all_passed = False
>>>>>>> Stashed changes:Norm_App/pruebas_normalizacion.py
        
    return total, exitos, all_passed

if __name__ == '__main__':
    ejecutar_pruebas()
