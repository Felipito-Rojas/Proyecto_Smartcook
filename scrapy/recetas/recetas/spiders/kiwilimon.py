import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

import scrapy
from scrapy.exceptions import CloseSpider

# Permitir ejecución directa con: python kiwilimon.py
sys.path.append(str(Path(__file__).resolve().parents[2]))
from recetas.items import RecetasItem


class KiwilimonSpider(scrapy.Spider):
    """
    Spider para extraer recetas de Kiwilimón (https://www.kiwilimon.com/recetas).
    Extrae los 11 campos estandarizados para base de datos:
      - Titulo
      - Tiempo de preparación
      - Tiempo de cocción
      - Porciones
      - Dificultad (Fácil, Intermedio, Avanzado)
      - Categoría
      - Ingredientes
      - Pasos (enumerados)
      - Imagen
      - URL canónica
      - Fuente: "Kiwilimón"
    """

    name = "kiwilimon"
    allowed_domains = ["www.kiwilimon.com", "kiwilimon.com"]
    start_urls = [
        "https://www.kiwilimon.com/recetas",
        "https://www.kiwilimon.com/recetas/pastas",
        "https://www.kiwilimon.com/recetas/carnes",
        "https://www.kiwilimon.com/recetas/pollo",
        "https://www.kiwilimon.com/recetas/pescados-y-mariscos",
        "https://www.kiwilimon.com/recetas/postres",
        "https://www.kiwilimon.com/recetas/sopas",
        "https://www.kiwilimon.com/recetas/ensaladas",
        "https://www.kiwilimon.com/recetas/desayunos",
        "https://www.kiwilimon.com/recetas/comida-mexicana",
    ]

    EXPORT_FIELDS = [
        "titulo",
        "tiempo_de_preparacion",
        "tiempo_de_coccion",
        "porciones",
        "dificultad",
        "categoria",
        "ingredientes",
        "pasos",
        "imagen",
        "url",
        "fuente",
    ]

    custom_settings = {
        "USER_AGENT": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
        ),
        "ROBOTSTXT_OBEY": False,
        "DOWNLOAD_DELAY": 0.4,
        "CONCURRENT_REQUESTS": 6,
        "FEED_EXPORT_ENCODING": "utf-8",
        "LOG_LEVEL": "INFO",
        "FEEDS": {
            "kiwilimon_recetas.json": {
                "format": "json",
                "encoding": "utf-8",
                "indent": 2,
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
            "kiwilimon_recetas.csv": {
                "format": "csv",
                "encoding": "utf-8",
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
        },
    }

    DIFICULTAD_MAP = {
        "1": "Fácil",
        "2": "Intermedio",
        "3": "Avanzado",
        1: "Fácil",
        2: "Intermedio",
        3: "Avanzado",
    }

    def __init__(self, max_recipes=None, *args, **kwargs):
        super(KiwilimonSpider, self).__init__(*args, **kwargs)
        self.max_recipes = int(max_recipes) if max_recipes else None
        self.scraped_count = 0
        self.scraped_urls = set()

    def parse(self, response):
        # 1. Si es página de receta, extraer
        if self._is_recipe(response):
            canonical = response.css('link[rel="canonical"]::attr(href)').get() or response.url
            if canonical not in self.scraped_urls:
                self.scraped_urls.add(canonical)
                item = self._extract_recipe_item(response, canonical)
                if item and item.get("titulo") and item.get("ingredientes"):
                    self.scraped_count += 1
                    self.logger.info(
                        f"[{self.scraped_count}] Kiwilimón extraída: {item['titulo']} | Dificultad: {item['dificultad']}"
                    )
                    yield item

                    if self.max_recipes and self.scraped_count >= self.max_recipes:
                        self.logger.info(f"Límite alcanzado ({self.max_recipes}). Finalizando.")
                        raise CloseSpider("max_recipes_reached")

        if self.max_recipes and self.scraped_count >= self.max_recipes:
            return

        # 2. Rastrear enlaces a recetas y subcategorías
        links = response.css('a[href*="/receta/"]::attr(href), a[href*="/recetas/"]::attr(href)').getall()
        for href in links:
            if not href or href.startswith("#"):
                continue
            parsed = urlparse(href)
            if parsed.netloc and not ("kiwilimon.com" in parsed.netloc):
                continue
            # Filtrar enlaces de administración o login
            if any(k in href.lower() for k in ["/login", "/registro", "/usuario", "/cuenta", "/privacidad"]):
                continue
            yield response.follow(href, callback=self.parse)

    def _is_recipe(self, response):
        """Identifica si la página corresponde a una receta individual."""
        if "/receta/" in response.url and "/recetas/" not in response.url:
            return True
        if "KL.currentcode" in response.text and '"recipe"' in response.text:
            return True
        return False

    def _extract_recipe_item(self, response, canonical_url):
        item = RecetasItem()
        item["url"] = canonical_url
        item["fuente"] = "Kiwilimón"

        recipe_data = self._extract_kl_currentcode(response.text)

        # 1. TÍTULO
        titulo = ""
        if recipe_data and recipe_data.get("name"):
            titulo = self._clean_text(recipe_data["name"])
        if not titulo:
            h1 = response.css("h1::text").get()
            titulo = self._clean_text(h1) if h1 else ""
        if not titulo:
            og_title = response.css('meta[property="og:title"]::attr(content)').get()
            titulo = self._clean_text(og_title) if og_title else ""
        item["titulo"] = titulo

        # 2. IMAGEN
        imagen = ""
        if recipe_data and recipe_data.get("picture"):
            pic = recipe_data["picture"]
            if pic.startswith("http"):
                imagen = pic
            else:
                imagen = f"https://cdn2.cocinadelirante.com/media/files/{pic}"
        if not imagen:
            og_img = response.css('meta[property="og:image"]::attr(content)').get()
            imagen = og_img.strip() if og_img else ""
        item["imagen"] = imagen or "https://www.kiwilimon.com/brand/placeholder.jpg"

        # 3. METADATOS: TIEMPOS, DIFICULTAD, PORCIONES, CATEGORÍA
        prep_min = 0
        cook_min = 0
        if recipe_data:
            cook_raw = recipe_data.get("cooktime")
            total_raw = recipe_data.get("totaltime")
            try:
                cook_min = int(cook_raw) if cook_raw else 0
            except Exception:
                cook_min = 0
            try:
                total_min = int(total_raw) if total_raw else 0
            except Exception:
                total_min = 0
            prep_min = max(0, total_min - cook_min) if total_min > cook_min else total_min

        item["tiempo_de_preparacion"] = f"{prep_min} minutos" if prep_min > 0 else (f"{cook_min} minutos" if cook_min > 0 else "No especificado")
        item["tiempo_de_coccion"] = f"{cook_min} minutos" if cook_min > 0 else ""

        # Porciones
        servings = ""
        if recipe_data and recipe_data.get("portions"):
            servings = str(recipe_data.get("portions")).strip()
        item["porciones"] = servings

        # Dificultad
        dif_val = ""
        if recipe_data:
            raw_dif = recipe_data.get("difficulty")
            dif_val = self.DIFICULTAD_MAP.get(str(raw_dif), "")
        item["dificultad"] = dif_val

        # Categoría
        categoria = ""
        if recipe_data:
            cat = recipe_data.get("categoryname") or recipe_data.get("classificationname") or ""
            categoria = self._clean_text(cat)
        item["categoria"] = categoria

        # 4. INGREDIENTES
        ingredientes = []
        if recipe_data and recipe_data.get("ingredients"):
            for ing in recipe_data["ingredients"]:
                txt = ing.get("text") or ing.get("name") or ""
                txt = self._clean_text(txt)
                if txt:
                    ingredientes.append(txt)

        if not ingredientes:
            for li in response.css(".ingrediente, .ingredient, li.ingrediente-item"):
                txt = self._clean_text(" ".join(li.css("*::text").getall()))
                if txt:
                    ingredientes.append(txt)
        item["ingredientes"] = ingredientes

        # 5. PASOS (enumerados correlativamente)
        pasos = []
        if recipe_data and recipe_data.get("steps"):
            for idx, st in enumerate(recipe_data["steps"], start=1):
                txt = st.get("text") or ""
                txt = self._clean_text(txt)
                txt = re.sub(r"^\s*(?:paso\s*)?\d+[\.\:\-]?\s*", "", txt, flags=re.IGNORECASE).strip()
                if txt:
                    pasos.append(f"{idx}. {txt}")

        if not pasos:
            raw_steps = response.css(".paso, .step, .instruction-step").getall()
            for idx, s in enumerate(raw_steps, start=1):
                clean_s = self._clean_text(s)
                clean_s = re.sub(r"^\s*(?:paso\s*)?\d+[\.\:\-]?\s*", "", clean_s, flags=re.IGNORECASE).strip()
                if clean_s:
                    pasos.append(f"{idx}. {clean_s}")
        item["pasos"] = pasos

        return item

    def _extract_kl_currentcode(self, html_text):
        """Extrae el objeto JSON incrustado en KL.currentcode."""
        for m in re.finditer(r"KL\.currentcode\s*=\s*", html_text):
            start = m.end()
            end = html_text.find("};", start)
            if end != -1:
                raw = html_text[start : end + 1]
                try:
                    data = json.loads(raw)
                    if isinstance(data, dict) and data.get("recipe"):
                        return data["recipe"]
                except Exception:
                    continue
        return None

    def _clean_text(self, text):
        if not text:
            return ""
        t = html.unescape(text).replace("\xa0", " ").strip()
        t = re.sub(r"<[^>]+>", "", t).strip()
        t = re.sub(r"\s+", " ", t).strip()
        return t


if __name__ == "__main__":
    from scrapy.crawler import CrawlerProcess

    process = CrawlerProcess(
        settings={
            "FEEDS": {
                "kiwilimon_recetas.json": {
                    "format": "json",
                    "encoding": "utf-8",
                    "indent": 2,
                    "overwrite": True,
                    "fields": KiwilimonSpider.EXPORT_FIELDS,
                },
                "kiwilimon_recetas.csv": {
                    "format": "csv",
                    "encoding": "utf-8",
                    "overwrite": True,
                    "fields": KiwilimonSpider.EXPORT_FIELDS,
                },
            },
        }
    )
    process.crawl(KiwilimonSpider)
    process.start()
