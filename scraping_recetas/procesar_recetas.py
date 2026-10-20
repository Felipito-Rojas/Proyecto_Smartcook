import json
import os
import glob
import re
from pathlib import Path
from recetas_scraper.items import RecetaItem
from recetas_scraper.pipelines import ValidationPipeline
import sys

sys.stdout.reconfigure(encoding='utf-8')

class DummySpider:
    def __init__(self, encontradas):
        self.recetas_encontradas = encontradas

def extract_minutes(text):
    if not text:
        return 0
    text = str(text).lower()
    match_hora = re.search(r'(\d+)\s*(hora|h|hr|hours)\b', text)
    horas = int(match_hora.group(1)) if match_hora else 0
    
    match_min = re.search(r'(\d+)\s*(min|minutos|m|mins)\b', text)
    mins = int(match_min.group(1)) if match_min else 0
    
    if not match_hora and not match_min:
        match_num = re.search(r'(\d+)', text)
        if match_num:
            mins = int(match_num.group(1))
    return (horas * 60) + mins

def map_to_item(entry):
    item = RecetaItem()
    item['_url'] = entry.get('url', '')
    item['nombre'] = entry.get('titulo', '')
    
    item['descripcion'] = entry.get('descripcion', '') or 'Sin descripción'
    
    porciones_str = str(entry.get('porciones', ''))
    match_porc = re.search(r'(\d+)', porciones_str)
    item['porciones'] = int(match_porc.group(1)) if match_porc else None
    
    t_prep = entry.get('tiempo_de_preparacion', '')
    t_coc = entry.get('tiempo_de_coccion', '')
    prep_min = extract_minutes(t_prep)
    coc_min = extract_minutes(t_coc)
    
    if prep_min > 0 or coc_min > 0:
        item['tiempo_receta'] = prep_min + coc_min
    else:
        item['tiempo_receta'] = None
        
    item['dificultad'] = entry.get('dificultad', 'Media')
    if not item['dificultad']:
        item['dificultad'] = 'Media' # fallback
        
    item['ingredientes'] = entry.get('ingredientes', [])
    
    pasos = entry.get('pasos', [])
    if not pasos and 'preparacion' in entry:
        pasos = entry.get('preparacion', [])
    item['preparacion'] = pasos
    
    return item

def process_all():
    script_dir = Path(__file__).parent.resolve()
    data_dir = script_dir.parent / 'data'
    
    json_files = glob.glob(str(data_dir / '*.json'))
    
    if not json_files:
        print(f"No se encontraron archivos JSON en {data_dir}")
        return

    for file_path in json_files:
        filename = os.path.basename(file_path)
        out_path = script_dir / filename
        if out_path.exists():
            print(f"\n--- Omitiendo {filename} (ya existe en scraping_recetas) ---")
            continue

        print(f"\n--- Procesando {filename} ---")
        
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            
        pipeline = ValidationPipeline()
        dummy_spider = DummySpider(len(data))
        pipeline.open_spider(dummy_spider)
        
        processed_items = []
        for entry in data:
            item = map_to_item(entry)
            item = pipeline.process_item(item, dummy_spider)
            processed_items.append(dict(item))
            
        pipeline.close_spider(dummy_spider)
        
        out_path = script_dir / filename
        with open(out_path, 'w', encoding='utf-8') as f:
            json.dump(processed_items, f, ensure_ascii=False, indent=4)
        print(f"Guardado {filename} en {script_dir}")

if __name__ == '__main__':
    process_all()
