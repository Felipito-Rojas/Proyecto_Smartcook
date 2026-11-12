import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

import requests
import scrapy
from scrapy.exceptions import CloseSpider
from scrapy.http import HtmlResponse
from twisted.internet import threads

# Permitir ejecución directa con: python allrecipes.py
sys.path.append(str(Path(__file__).resolve().parents[2]))
from recetas.items import RecetasItem


class RequestsDownloadHandler:
    """
    Handler de descargas basado en requests.Session para evitar bloqueos
    por fingerprint TLS de Cloudflare en la red Dotdash Meredith (Allrecipes).
    """

    @classmethod
    def from_crawler(cls, crawler):
        return cls(crawler.settings, crawler)

    def __init__(self, settings=None, crawler=None):
        self.session = requests.Session()
        ua = (settings.get("USER_AGENT") if settings else None) or (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
        )
        self.session.headers.update({
            "User-Agent": ua,
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.9",
        })

    def download_request(self, request, spider):
        return threads.deferToThread(self._download, request)

    def _download(self, request):
        resp = self.session.request(
            method=request.method,
            url=request.url,
            data=request.body,
            timeout=30,
        )
        headers = dict(resp.headers)
        headers.pop("content-encoding", None)
        headers.pop("Content-Encoding", None)

        return HtmlResponse(
            url=resp.url,
            status=resp.status_code,
            headers=headers,
            body=resp.content,
            request=request,
            encoding=resp.encoding or "utf-8",
        )

    def close(self):
        self.session.close()


class AllrecipesSpider(scrapy.Spider):
    """
    Spider para extraer recetas de Allrecipes (https://www.allrecipes.com).
    Extrae los 11 campos estandarizados para base de datos y análisis:
      - Titulo
      - Tiempo de preparación
      - Tiempo de cocción
      - Porciones
      - Dificultad
      - Categoría
      - Ingredientes
      - Pasos (enumerados)
      - Imagen
      - URL canónica
      - Fuente: 'Allrecipes'
    Exporta simultáneamente en formato JSON y CSV.
    """

    name = "allrecipes"
    allowed_domains = ["www.allrecipes.com", "allrecipes.com"]
    start_urls = [
        "https://www.allrecipes.com/recipes-a-z-6735880",
        "https://www.allrecipes.com/recipes/80/main-dish/",
        "https://www.allrecipes.com/recipes/76/appetizers-and-snacks/",
        "https://www.allrecipes.com/recipes/79/desserts/",
        "https://www.allrecipes.com/recipes/78/breakfast-and-brunch/",
        "https://www.allrecipes.com/recipes/84/healthy-recipes/",
        "https://www.allrecipes.com/recipes/17562/dinner/",
        "https://www.allrecipes.com/recipes/94/soups-stews-and-chili/",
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
        "DOWNLOAD_HANDLERS": {
            "https": RequestsDownloadHandler,
            "http": RequestsDownloadHandler,
        },
        "USER_AGENT": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
        ),
        "ROBOTSTXT_OBEY": False,
        "DOWNLOAD_DELAY": 0.4,
        "CONCURRENT_REQUESTS": 4,
        "FEED_EXPORT_ENCODING": "utf-8",
        "LOG_LEVEL": "INFO",
        "FEEDS": {
            "allrecipes_recetas.json": {
                "format": "json",
                "encoding": "utf-8",
                "indent": 2,
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
            "allrecipes_recetas.csv": {
                "format": "csv",
                "encoding": "utf-8",
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
        },
    }

    EXCLUDED_PATTERNS = [
        r"/about-us",
        r"/terms-of-use",
        r"/privacy-policy",
        r"/editorial-guidelines",
        r"/contact",
        r"/newsletter",
        r"/account",
        r"/user/",
        r"/commerce",
        r"/affiliate",
        r"/sponsored",
        r"/adchoices",
        r"\.(?:jpg|jpeg|png|gif|svg|webp|pdf|zip)$",
    ]

    def __init__(self, max_recipes=None, *args, **kwargs):
        super(AllrecipesSpider, self).__init__(*args, **kwargs)
        self.max_recipes = int(max_recipes) if max_recipes else None
        self.scraped_count = 0
        self.scraped_urls = set()

    def parse(self, response):
        """Descubre enlaces a recetas y navega categorías / colecciones."""
        for link in response.css("a::attr(href)").getall():
            full_url = response.urljoin(link.strip())
            parsed = urlparse(full_url)

            if parsed.netloc not in ("www.allrecipes.com", "allrecipes.com"):
                continue

            clean_url = full_url.split("?")[0].split("#")[0].rstrip("/")

            if any(re.search(pat, clean_url, re.IGNORECASE) for pat in self.EXCLUDED_PATTERNS):
                continue

            # Detectar receta individual: /recipe/<id>/<slug>
            if re.search(r"/recipe/\d+/", clean_url):
                if clean_url not in self.scraped_urls:
                    yield scrapy.Request(
                        clean_url,
                        callback=self.parse_recipe,
                        meta={"clean_url": clean_url},
                    )
            # Detectar categoría / índice / colección
            elif re.search(r"/(?:recipes|recipes-a-z)(?:/|$)", clean_url):
                yield scrapy.Request(clean_url, callback=self.parse)

    def parse_recipe(self, response):
        """Extrae los 11 campos estandarizados desde Schema.org y DOM."""
        clean_url = response.meta.get("clean_url", response.url.split("?")[0])

        if clean_url in self.scraped_urls:
            return
        if self.max_recipes and self.scraped_count >= self.max_recipes:
            raise CloseSpider(f"Límite alcanzado: {self.max_recipes} recetas.")

        recipe_data = self._extract_jsonld_recipe(response)

        # 1. Titulo
        titulo = ""
        if recipe_data and recipe_data.get("name"):
            titulo = html.unescape(recipe_data["name"]).strip()
        if not titulo:
            raw_title = response.css("h1.article-heading::text, h1#article-heading_1-0::text, h1::text").get()
            if raw_title:
                titulo = self._clean_text(raw_title)

        if not titulo:
            return

        # 2. Tiempos
        prep_time = ""
        cook_time = ""
        if recipe_data:
            if recipe_data.get("prepTime"):
                prep_time = self._parse_iso_duration(recipe_data["prepTime"])
            if recipe_data.get("cookTime"):
                cook_time = self._parse_iso_duration(recipe_data["cookTime"])

        if not prep_time:
            prep_val = response.xpath(
                "//div[contains(@class, 'mm-recipes-details__item')][.//div[contains(@class, 'label') and contains(text(), 'Prep')]]//div[contains(@class, 'value')]/text()"
            ).get()
            if prep_val:
                prep_time = self._clean_text(prep_val)

        if not cook_time:
            cook_val = response.xpath(
                "//div[contains(@class, 'mm-recipes-details__item')][.//div[contains(@class, 'label') and contains(text(), 'Cook')]]//div[contains(@class, 'value')]/text()"
            ).get()
            if cook_val:
                cook_time = self._clean_text(cook_val)

        # 3. Porciones
        porciones = ""
        if recipe_data and recipe_data.get("recipeYield"):
            y = recipe_data["recipeYield"]
            if isinstance(y, list) and y:
                porciones = str(y[0]).strip()
            elif isinstance(y, str):
                porciones = y.strip()
        if not porciones:
            serv_val = response.xpath(
                "//div[contains(@class, 'mm-recipes-details__item')][.//div[contains(@class, 'label') and contains(text(), 'Servings')]]//div[contains(@class, 'value')]/text()"
            ).get()
            if serv_val:
                porciones = self._clean_text(serv_val)

        # 4. Dificultad
        dificultad = "Fácil"

        # 5. Categoría
        categoria = ""
        if recipe_data and recipe_data.get("recipeCategory"):
            cats = recipe_data["recipeCategory"]
            if isinstance(cats, list) and cats:
                categoria = str(cats[0]).strip()
            elif isinstance(cats, str):
                categoria = cats.strip()
        if not categoria:
            bread = response.css(".breadcrumbs__link::text, .breadcrumbs a::text").getall()
            if bread:
                valid_bread = [self._clean_text(b) for b in bread if self._clean_text(b) and "home" not in b.lower()]
                if valid_bread:
                    categoria = valid_bread[-1]

        # 6. Ingredientes
        ingredientes = []
        if recipe_data and recipe_data.get("recipeIngredient"):
            for ing in recipe_data["recipeIngredient"]:
                cleaned_ing = self._clean_text(ing)
                if cleaned_ing and cleaned_ing not in ingredientes:
                    ingredientes.append(cleaned_ing)

        if not ingredientes:
            for el in response.css(".mm-recipes-structured-ingredients__list-item, ul.structured-ingredients__list li"):
                txt = self._clean_text(el.xpath("string()").get())
                if txt and txt not in ingredientes:
                    ingredientes.append(txt)

        if not ingredientes:
            return

        # 7. Pasos (enumerados)
        pasos = []
        if recipe_data and recipe_data.get("recipeInstructions"):
            instr = recipe_data["recipeInstructions"]
            if isinstance(instr, list):
                idx = 1
                for step in instr:
                    step_txt = ""
                    if isinstance(step, dict):
                        step_txt = step.get("text", "") or step.get("name", "")
                    elif isinstance(step, str):
                        step_txt = step
                    cleaned_step = self._clean_text(step_txt)
                    if cleaned_step:
                        cleaned_step = re.sub(r"^\d+[\.\)]\s*", "", cleaned_step)
                        pasos.append(f"{idx}. {cleaned_step}")
                        idx += 1

        if not pasos:
            raw_steps = response.css(".mm-recipes-steps__content ol li, ol.ordered-list li, .recipe__steps ol li")
            idx = 1
            for li in raw_steps:
                txt = self._clean_text(li.xpath("string()").get())
                if txt:
                    txt = re.sub(r"^\d+[\.\)]\s*", "", txt)
                    pasos.append(f"{idx}. {txt}")
                    idx += 1

        if not pasos:
            return

        # 8. Imagen
        imagen = ""
        if recipe_data and recipe_data.get("image"):
            img_val = recipe_data["image"]
            if isinstance(img_val, dict) and img_val.get("url"):
                imagen = img_val["url"]
            elif isinstance(img_val, list) and img_val:
                first = img_val[0]
                imagen = first.get("url") if isinstance(first, dict) else str(first)
            elif isinstance(img_val, str):
                imagen = img_val

        if not imagen:
            for sel in [
                ".primary-image img::attr(src)",
                ".primary-image img::attr(data-src)",
                ".image-container img::attr(src)",
                "meta[property='og:image']::attr(content)",
            ]:
                candidate = response.css(sel).get()
                if candidate and candidate.startswith("http"):
                    imagen = candidate
                    break

        # Marcar visitada
        self.scraped_urls.add(clean_url)
        self.scraped_count += 1

        item = RecetasItem()
        item["titulo"] = titulo
        item["tiempo_de_preparacion"] = prep_time
        item["tiempo_de_coccion"] = cook_time
        item["porciones"] = porciones
        item["dificultad"] = dificultad
        item["categoria"] = categoria
        item["ingredientes"] = ingredientes
        item["pasos"] = pasos
        item["imagen"] = imagen
        item["url"] = clean_url
        item["fuente"] = "Allrecipes"

        self.logger.info(
            f"[{self.scraped_count}] Allrecipes: {titulo} | "
            f"Ing: {len(ingredientes)} | Pasos: {len(pasos)} | Prep: {prep_time} | Coc: {cook_time}"
        )
        return item

    def _extract_jsonld_recipe(self, response):
        """Busca y parsea el objeto Schema.org/Recipe en application/ld+json."""
        for script in response.xpath("//script[@type='application/ld+json']/text()").getall():
            try:
                data = json.loads(script.strip())
                if isinstance(data, list):
                    for item in data:
                        types = item.get("@type", [])
                        if isinstance(types, str):
                            types = [types]
                        if "Recipe" in types:
                            return item
                elif isinstance(data, dict):
                    types = data.get("@type", [])
                    if isinstance(types, str):
                        types = [types]
                    if "Recipe" in types:
                        return data
                    if "@graph" in data and isinstance(data["@graph"], list):
                        for item in data["@graph"]:
                            types = item.get("@type", [])
                            if isinstance(types, str):
                                types = [types]
                            if "Recipe" in types:
                                return item
            except Exception:
                continue
        return None

    def _parse_iso_duration(self, val):
        """Convierte duraciones ISO 8601 (PT15M, PT1H, PT1H40M) a texto legible."""
        if not val or not isinstance(val, str):
            return ""
        m = re.match(r"^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$", val.strip())
        if not m:
            return val
        days, hours, minutes, seconds = m.groups()
        parts = []
        if days and int(days) > 0:
            parts.append(f"{days} d")
        if hours and int(hours) > 0:
            parts.append(f"{hours} hr" + ("s" if int(hours) > 1 else ""))
        if minutes and int(minutes) > 0:
            parts.append(f"{minutes} mins")
        return " ".join(parts) if parts else val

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
                "allrecipes_recetas.json": {
                    "format": "json",
                    "encoding": "utf-8",
                    "indent": 2,
                    "overwrite": True,
                    "fields": AllrecipesSpider.EXPORT_FIELDS,
                },
                "allrecipes_recetas.csv": {
                    "format": "csv",
                    "encoding": "utf-8",
                    "overwrite": True,
                    "fields": AllrecipesSpider.EXPORT_FIELDS,
                },
            },
        }
    )
    process.crawl(AllrecipesSpider)
    process.start()
