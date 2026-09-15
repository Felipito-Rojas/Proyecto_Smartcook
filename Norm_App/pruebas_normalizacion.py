"""
pruebas_normalizacion.py
Contiene las pruebas automáticas del sistema de normalización.
"""
from normalizar_recetas import procesar_lista_ingredientes

def ejecutar_pruebas():
    # Las pruebas originales + los nuevos casos problemáticos
    pruebas = [
        # Nuevos Casos de esta iteración
        ("1 sobre de Premezcla Galletas con Chips de Chocolate Gourmet", ["premezcla galletas con chips de chocolate"]),
        ("1 sobre de premezcla para galletas con chips de chocolate", ["premezcla para galletas con chips de chocolate"]),
        ("40g de retazos del pescado", ["retazos del pescado"]),
        ("30g de cebolla morada", ["cebolla"]),
        ("500ml de jugo de limón de pica", ["jugo de limon de pica"]),
        ("1 kg de sobrecostilla costado en trozos de 6cm", ["sobrecostilla costado"]),
        ("40 g", []), # Probando variantes con espacio
        ("30 g", []), 
        ("500 ml", []), 
        ("6 cm", []), 

        # Casos de iteración anterior
        ("2 choclos en 3 rodajas cada uno", ["choclos"]),
        ("2.5 L de agua hirviendo", ["agua"]),
        ("1 cebolla picada en cubitos", ["cebolla"]),
        ("1 pimentón rojo en cubitos", ["pimenton"]),
        ("5 cdas de Orégano Entero Gourmet", ["oregano"]),
        ("400 g de queso mantecoso o chanco en cubos", ["queso mantecoso", "queso chanco"]),
        ("Orégano fresco o seco (opcional)", ["oregano"]),
        ("2 cucharadas de Aceite De Reyes o manteca", ["aceite", "manteca"]),
        ("60 g de mantequilla y 2 cucharadas de Aceite De Reyes para la pasta", ["mantequilla", "aceite"]),
        ("3 huevos duros en rodajas", ["huevos"]),
        ("700 g de cebolla en cuadraditos finos (3 cebollas grandes)", ["cebolla"]),

        # Casos originales
        ("2 dientes de ajo picados", ["ajo"]),
        ("1 cebolla pequeña cortada en cubos", ["cebolla"]),
        ("500 g de carne molida", ["carne"]),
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
        ("queso parmesano", ["queso parmesano"])
    ]
    
    total = len(pruebas)
    exitos = 0
    all_passed = True
    
    print("\n--- EJECUTANDO PRUEBAS DE NORMALIZACIÓN ---")
    for original, expected in pruebas:
        resultado = procesar_lista_ingredientes([original])[0]['normalizado']
        if set(resultado) == set(expected):
            exitos += 1
        else:
            print(f"[ERROR] Original: {original}")
            print(f"        Obtenido: {resultado}")
            print(f"        Esperado: {expected}")
            print("-------------------------")
            all_passed = False
            
    if all_passed:
        print("PRUEBAS DE NORMALIZACIÓN: OK")
    else:
        print("PRUEBAS DE NORMALIZACIÓN: FALLARON ALGUNAS PRUEBAS")
        
    return total, exitos, all_passed

if __name__ == '__main__':
    ejecutar_pruebas()
