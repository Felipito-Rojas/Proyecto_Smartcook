import scrapy
from bs4 import BeautifulSoup
from recetas_scraper.items import RecetaItem
import re

class DereyesSpider(scrapy.Spider):
    name = 'dereyes'
    allowed_domains = ['dereyes.cl']
    start_urls = ['https://www.dereyes.cl/recetas']
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.recetas_encontradas = 0
        self.urls_procesadas = set()

    def parse(self, response):
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Encontrar enlaces a recetas individuales
        for a in soup.find_all('a', href=True):
            href = a['href']
            url = response.urljoin(href)
            
            # Verificar si es una URL de receta individual válida
            if "/recetas/" in url and url.split("/recetas/")[-1].strip("/"):
                clean_url = url.split("?")[0].split("#")[0]
                
                # Evitar duplicados descubiertos en la misma ejecución
                if clean_url not in self.urls_procesadas:
                    self.urls_procesadas.add(clean_url)
                    self.recetas_encontradas += 1
                    yield scrapy.Request(url=clean_url, callback=self.parse_recipe)
                    
    def parse_recipe(self, response):
        # En caso de error en la petición o que la URL no sea un html válido
        if response.status != 200:
            return
            
        soup = BeautifulSoup(response.text, 'html.parser')
        
        # Verificamos si realmente es una receta buscando elementos clave como el <h1>
        h1 = soup.find('h1')
        if not h1:
            return # No es una receta válida

        item = RecetaItem()
        item['_url'] = response.url
        
        # 2. Nombre
        nombre_texto = h1.get_text(" ", strip=True)
        if nombre_texto.endswith('.'):
            nombre_texto = nombre_texto[:-1]
        item['nombre'] = nombre_texto.strip()
            
        # 3. Descripción
        desc_p = h1.find_next_sibling('p')
        if desc_p:
            item['descripcion'] = desc_p.get_text(" ", strip=True)
        else:
            item['descripcion'] = None
                
        def extract_minutes(text):
            if not text:
                return 0
            text = text.lower()
            match_hora = re.search(r'(\d+)\s*(hora|h)\b', text)
            horas = int(match_hora.group(1)) if match_hora else 0
            
            match_min = re.search(r'(\d+)\s*(min|minutos|m)\b', text)
            mins = int(match_min.group(1)) if match_min else 0
            
            if not match_hora and not match_min:
                match_num = re.search(r'(\d+)', text)
                if match_num:
                    mins = int(match_num.group(1))
            return (horas * 60) + mins

        # Metadatos
        item['porciones'] = None
        t_preparacion = 0
        t_coccion = 0
        item['dificultad'] = None
        
        for dt in soup.find_all('dt'):
            dt_text = dt.get_text(" ", strip=True).lower()
            dd = dt.find_next_sibling('dd')
            if not dd:
                continue
            
            dd_text = dd.get_text(" ", strip=True)
            
            if "porciones" in dt_text:
                match = re.search(r'(\d+)', dd_text)
                if match:
                    item['porciones'] = int(match.group(1))
            elif "preparación" in dt_text or "preparacion" in dt_text:
                t_preparacion = extract_minutes(dd_text)
            elif "cocción" in dt_text or "coccion" in dt_text:
                t_coccion = extract_minutes(dd_text)
            elif "dificultad" in dt_text:
                item['dificultad'] = dd_text
                
        # 4. Tiempo receta (suma)
        # Manejo de casos donde puede faltar pero calculamos si hay alguno de los dos
        if t_preparacion > 0 or t_coccion > 0:
            item['tiempo_receta'] = t_preparacion + t_coccion
        else:
            item['tiempo_receta'] = None # Explicitamos que falta si no logramos extraer tiempo
        
        # 5. Ingredientes
        ingredientes_list = []
        h3_ing = soup.find('h3', string=lambda text: text and "ingredientes" in text.lower())
        if h3_ing:
            ul = h3_ing.find_next_sibling('ul')
            if ul:
                for li in ul.find_all('li', recursive=False):
                    ingredientes_list.append(li.get_text(" ", strip=True))
        item['ingredientes'] = ingredientes_list
        
        # 6. Preparación
        preparacion_list = []
        h3_prep = soup.find('h3', string=lambda text: text and ("preparación" in text.lower() or "preparacion" in text.lower()))
        if h3_prep:
            ol = h3_prep.find_next_sibling('ol')
            if ol:
                for li in ol.find_all('li', recursive=False):
                    p = li.find('p')
                    if p:
                        preparacion_list.append(p.get_text(" ", strip=True))
                    else:
                        span = li.find('span')
                        if span:
                            span.extract()
                        preparacion_list.append(li.get_text(" ", strip=True))
        item['preparacion'] = preparacion_list
        
        yield item
