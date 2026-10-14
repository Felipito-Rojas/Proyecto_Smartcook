"""
normalizar_recetas.py
Punto de entrada principal. Coordina el proceso de normalización de recetas.
"""
import json
import os
import glob
from limpieza_texto import limpiar_basico
from cantidades_unidades import remover_cantidades_unidades
from separador_ingredientes import separar_ingredientes
from extractor_ingrediente import extraer_contexto, extraer_adjetivos
from reglas_normalizacion import aplicar_reglas_generales
from validacion_normalizacion import validar_resultados

def procesar_texto_individual(original: str) -> list:
    """Procesa un único string de ingrediente y devuelve una lista de términos normalizados."""
    s = limpiar_basico(original)
    
    # 1. Eliminar cantidades y unidades (ej. "40g")
    s_sin_cant = remover_cantidades_unidades(s)
    
    # 2. Eliminar contexto y presentación (ej. "en cubitos")
    s_contexto = extraer_contexto(s_sin_cant)
    
    # 3. Eliminar adjetivos y colores ("fresco", "rojo")
    s_adjetivos = extraer_adjetivos(s_contexto)
    
    # 4. Separar ingredientes (",", "y", "o")
    fragmentos = separar_ingredientes(s_adjetivos)
    
    resultados = []
    for frag in fragmentos:
        # 5. Limpieza final de puntuación y conectores expuestos
        frag_final = aplicar_reglas_generales(frag)
        
        if frag_final and frag_final not in resultados:
            resultados.append(frag_final)
            
    return resultados

def procesar_lista_ingredientes(ingredientes_lista: list) -> list:
    """Recibe la lista de ingredientes (textos o diccionarios) y devuelve el formato normalizado."""
    procesados = []
    for ing in ingredientes_lista:
        if isinstance(ing, dict):
            original = ing.get('original', '')
        else:
            original = ing
            
        norms = procesar_texto_individual(original)
        
        procesados.append({
            "original": original,
            "normalizado": norms
        })
    return procesados

def main():
    # Importar y ejecutar pruebas
    from pruebas_normalizacion import ejecutar_pruebas
    total, exitos, all_passed = ejecutar_pruebas()
    
    if not all_passed:
        print("Corrige las pruebas antes de continuar.")
        return

    try:
        script_dir = os.path.dirname(os.path.abspath(__file__))
        input_dir = os.path.join(script_dir, '..', 'scraping_recetas')
        output_dir = os.path.join(script_dir, 'recetas_normalizadas')
        
        print("\n========================================")
        print("NORMALIZACIÓN DE RECETAS")
        print("========================================")
        
        if not os.path.exists(output_dir):
            os.makedirs(output_dir)
            
        json_files = glob.glob(os.path.join(input_dir, '*.json'))
        files_to_process = [f for f in json_files if not f.endswith('_Normalizada.json')]
        
        if not files_to_process:
            print("\nNo se encontraron archivos para procesar.")
            return

        total_json_procesados = len(files_to_process)
        total_recetas = 0
        total_ing_original = 0
        total_ing_norm = 0
        
        todos_resultados = []
        
        for filepath in files_to_process:
            filename = os.path.basename(filepath)
            print(f"\nProcesando:\n{filename}")
            
            with open(filepath, 'r', encoding='utf-8') as f:
                data = json.load(f)
                
            if not isinstance(data, list):
                print(f"Advertencia: El archivo {filename} no tiene la estructura de lista esperada.")
                continue

            name_without_ext = os.path.splitext(filename)[0]
            new_filename = f"{name_without_ext}_Normalizada.json"
            out_filepath = os.path.join(output_dir, new_filename)
            
            if os.path.exists(out_filepath):
                print(f"Omitiendo {new_filename} (ya existe)")
                continue

            out_data = []
            for idx, item in enumerate(data, 1):
                if idx % 1000 == 0 or idx == len(data):
                    print(f"  Progreso en {filename}: {idx}/{len(data)} recetas normalizadas...")
                recipe = item.copy()
                total_recetas += 1
                
                ingredientes_raw = recipe.get('ingredientes', [])
                total_ing_original += len(ingredientes_raw)
                
                ing_procesados = procesar_lista_ingredientes(ingredientes_raw)
                recipe['ingredientes'] = ing_procesados
                
                receta_nombre = recipe.get('nombre', 'Desconocida')
                for ing_obj in ing_procesados:
                    total_ing_norm += len(ing_obj['normalizado'])
                    todos_resultados.append({
                        "receta": receta_nombre,
                        "original": ing_obj['original'],
                        "normalizado": ing_obj['normalizado']
                    })
                    
                out_data.append(recipe)
            
            with open(out_filepath, 'w', encoding='utf-8') as f:
                json.dump(out_data, f, ensure_ascii=False, indent=4)
                
            print(f"Archivo generado:\nNorm_App/recetas_normalizadas/{new_filename}")
            
        sospechosos = validar_resultados(todos_resultados)
        if sospechosos:
            print("\n========================================")
            print("RESULTADOS SOSPECHOSOS")
            print("========================================")
            for s in sospechosos[:15]: 
                print(f"Receta: {s['receta']}")
                print(f"Original: {s['original']}")
                print(f"Resultado: {s['normalizado']}")
                print("---")
            print(f"Total resultados sospechosos detectados: {len(sospechosos)}")

        print("\n========================================")
        print("PROCESO FINALIZADO")
        print("========================================")
        print(f"Archivos JSON procesados: {total_json_procesados}")
        print(f"Recetas procesadas: {total_recetas}")
        print(f"Ingredientes procesados: {total_ing_original}")
        print(f"Términos normalizados generados: {total_ing_norm}")
        
    except Exception as e:
        print(f"Error: {e}")

if __name__ == '__main__':
    main()
