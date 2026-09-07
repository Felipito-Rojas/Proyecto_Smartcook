import json
import re
import unicodedata

def remove_accents(input_str):
    nfkd_form = unicodedata.normalize('NFKD', input_str)
    return u"".join([c for c in nfkd_form if not unicodedata.combining(c)])

def clean_ingredient(ing_str):
    s = ing_str.lower()
    s = remove_accents(s)
    
    # Paréntesis
    s = re.sub(r'\(.*?\)', '', s)
    
    # Marcas
    s = s.replace("de reyes", "")
    s = s.replace("harinisima", "")
    
    return s

def process_part(s):
    # Descartar información contextual que suele estar al final
    s = re.sub(r'\bpara\s+.*', '', s)
    s = re.sub(r'\bsin\s+.*', '', s)
    s = re.sub(r'\bcon\s+piel\b.*', '', s)
    
    phrases = [
        "al gusto", "a gusto", "al final", "en cuadraditos finos", "en cuadraditos",
        "en cubos", "en rodajas", "en juliana", "en tiras", "en trozos", "en cuartos",
        "en mitades", "se cocina aparte", "y se sirve en bol"
    ]
    for p in phrases:
        s = s.replace(p, "")
        
    # Números
    s = re.sub(r'\b\d+(?:[\.,/]\d+)?\b', '', s)
    words_num = ["un", "una", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "medio", "media", "cuarto", "cuartos", "mitad"]
    s = re.sub(r'\b(?:' + '|'.join(words_num) + r')\b', '', s)
    
    # Unidades
    units = ["g", "kg", "mg", "ml", "l", "litro", "litros", "taza", "tazas", "cucharada", "cucharadas", "cucharadita", "cucharaditas", "cdita", "diente", "dientes", "hoja", "hojas", "grano", "granos", "pizca", "manojo", "rama", "ramita", "ramas", "presa", "presas", "rodaja", "rodajas", "trozo", "trozos", "paquete", "sobre", "lata", "latas", "botella", "tarro", "vaso", "vasos", "atado", "atados"]
    s = re.sub(r'\b(?:' + '|'.join(units) + r')\b', '', s)
    
    # Adjetivos y preparación
    adjs = [
        "picado", "picada", "picados", "picadas", "cortado", "cortada", "cortados", "cortadas",
        "molido", "molida", "molidos", "molidas", "pelado", "pelada", "pelados", "peladas",
        "entero", "entera", "enteros", "enteras", "fresco", "fresca", "frescos", "frescas",
        "tibio", "tibia", "tibios", "tibias", "caliente", "calientes", "frio", "fria", "frios", "frias",
        "duro", "dura", "duros", "duras", "cocido", "cocida", "cocidos", "cocidas",
        "crudo", "cruda", "crudos", "crudas", "grande", "grandes", "mediano", "mediana", "medianos", "medianas",
        "pequeno", "pequena", "pequenos", "pequenas", "fino", "fina", "finos", "finas",
        "grueso", "gruesa", "gruesos", "gruesas", "maduro", "madura", "maduros", "maduras",
        "abundante", "rallado", "rallada", "rallados", "ralladas", "hervido", "hervida", "hervidos", "hervidas"
    ]
    s = re.sub(r'\b(?:' + '|'.join(adjs) + r')\b', '', s)
    
    # Limpieza de puntuación (excepto espacios)
    s = re.sub(r'[^\w\s]', '', s)
    
    # Limpieza de conectores al inicio/fin y excesos de espacio
    s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'^de\s+', '', s)
    s = re.sub(r'\s+de$', '', s)
    s = re.sub(r'^en\s+', '', s)
    s = re.sub(r'\s+en$', '', s)
    s = re.sub(r'^con\s+', '', s)
    
    return s.strip()

def process_ingredients(ingredients_list):
    processed = []
    for ing in ingredients_list:
        if isinstance(ing, dict):
            original = ing.get('original', '')
        else:
            original = ing
            
        s = clean_ingredient(original)
        
        # Split por +, comas, y conjunción "y"
        # Usamos regex para atrapar " y "
        parts = re.split(r'\s*\+\s*|\s*,\s*|\s+y\s+', s)
        norms = []
        for p in parts:
            clean = process_part(p)
            if clean and clean not in norms:
                norms.append(clean)
        processed.append({
            "original": original,
            "normalizado": norms
        })
    return processed

def test_normalization():
    tests = [
        ("60 g de mantequilla y 2 cucharadas de Aceite De Reyes para la pasta", ["mantequilla", "aceite"]),
        ("3 huevos duros en rodajas", ["huevos"]),
        ("700 g de cebolla en cuadraditos finos (3 cebollas grandes)", ["cebolla"]),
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
    
    all_passed = True
    for original, expected in tests:
        result = process_ingredients([original])[0]['normalizado']
        if result != expected:
            print("ERROR DE NORMALIZACIÓN")
            print(f"Original: {original}")
            print(f"Obtenido: {result}")
            print(f"Esperado: {expected}")
            print("---")
            all_passed = False
            
    if all_passed:
        print("PRUEBAS DE NORMALIZACIÓN: OK")
        
    return all_passed

def main():
    if not test_normalization():
        return
        
    try:
        with open('scraping_recetas/dereyes_recetas.json', 'r', encoding='utf-8') as f:
            data = json.load(f)
            
        print("\n========================================")
        print("NORMALIZACIÓN DE RECETAS")
        print("========================================")
        
        out_data = []
        total_ing_original = 0
        total_ing_norm = 0
        
        for item in data:
            recipe = item.copy()
            total_ing_original += len(recipe.get('ingredientes', []))
            
            recipe['ingredientes'] = process_ingredients(recipe.get('ingredientes', []))
            
            for ing_obj in recipe['ingredientes']:
                total_ing_norm += len(ing_obj['normalizado'])
                
            out_data.append(recipe)
            
        with open('scraping_recetas/dereyes_recetas_normalizadas.json', 'w', encoding='utf-8') as f:
            json.dump(out_data, f, ensure_ascii=False, indent=4)
            
        print(f"\nRecetas procesadas: {len(data)}")
        print(f"Ingredientes procesados: {total_ing_original}")
        print(f"Términos normalizados generados: {total_ing_norm}")
        print("\nPRUEBAS DE NORMALIZACIÓN: OK")
        print("\n========================================")
        
    except Exception as e:
        print(f"Error: {e}")

if __name__ == '__main__':
    main()
