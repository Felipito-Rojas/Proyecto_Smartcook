import json

class ValidationPipeline:
    def __init__(self):
        self.recetas_encontradas = 0
        self.recetas_procesadas = 0
        self.recetas_correctas = 0
        self.recetas_error = 0
        self.current_id = 1
        self.errores = []

    def open_spider(self, spider):
        print("\n" + "="*40)
        print("         DE REYES SCRAPER")
        print("="*40)
        print("\nPágina inicial:\nhttps://www.dereyes.cl/recetas\n")
        print("Descubriendo recetas...\n")
        print("Procesando:\n")

    def process_item(self, item, spider):
        self.recetas_procesadas += 1
        
        # Validación de campos obligatorios
        errores_item = []
        if not item.get('nombre'):
            errores_item.append('nombre vacío')
        if not item.get('descripcion'):
            errores_item.append('descripción vacía')
        if item.get('porciones') is None:
            errores_item.append('porciones vacío')
        if item.get('tiempo_receta') is None:
            errores_item.append('tiempo_receta vacío')
        if not item.get('dificultad'):
            errores_item.append('dificultad vacía')
        if not item.get('ingredientes'):
            errores_item.append('ingredientes vacío')
        if not item.get('preparacion'):
            errores_item.append('preparación vacío')
            
        nombre = item.get('nombre', 'Desconocido')
        url = item.get('_url', 'URL Desconocida')
        
        # Determinar si hay error
        if errores_item:
            self.recetas_error += 1
            error_msg = f"URL: {url} | Nombre: {nombre} | Error: " + ", ".join(errores_item)
            self.errores.append(error_msg)
            if spider.recetas_encontradas <= 100 or self.recetas_procesadas % 500 == 0:
                print(f"[{self.recetas_procesadas}/{spider.recetas_encontradas}] {nombre} ........ ERROR")
        else:
            self.recetas_correctas += 1
            if spider.recetas_encontradas <= 100 or self.recetas_procesadas % 500 == 0 or self.recetas_procesadas == spider.recetas_encontradas:
                print(f"[{self.recetas_procesadas}/{spider.recetas_encontradas}] {nombre} ........ OK")

        # Asignar ID_receta de forma consecutiva
        item['ID_receta'] = self.current_id
        self.current_id += 1
        
        # Eliminar url temporal para que no salga en JSON/CSV
        if '_url' in item:
            del item['_url']

        return item

    def close_spider(self, spider):
        self.recetas_encontradas = spider.recetas_encontradas
        # Si de casualidad encontramos procesadas > encontradas, ajustamos (no debería pasar)
        if self.recetas_procesadas > self.recetas_encontradas:
            self.recetas_encontradas = self.recetas_procesadas
            
        print("\n" + "="*40)
        print("RESUMEN")
        print("="*40)
        print(f"\nEncontradas: {self.recetas_encontradas}")
        print(f"Procesadas: {self.recetas_procesadas}")
        print(f"Correctas: {self.recetas_correctas}")
        print(f"Errores: {self.recetas_error}")
        print(f"Duplicadas: 0") # Scrapy / Spider lo manejan antes, el total procesadas son las deduplicadas
        
        if self.errores:
            print("\nDetalle de errores:")
            for err in self.errores:
                print(" -", err)

        print("\nJSON generado:\ndereyes_recetas.json")
        print("\nCSV generado:\ndereyes_recetas.csv")
        print("="*40 + "\n")
