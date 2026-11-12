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

# Permitir ejecución directa con: python bbcgoodfood.py
sys.path.append(str(Path(__file__).resolve().parents[2]))
from recetas.items import RecetasItem


class RequestsDownloadHandler:
    """
    Handler de descargas basado en requests.Session para mantener cabeceras y
    sesión consistentes con el CDN de BBC Good Food.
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


class BBCGoodFoodSpider(scrapy.Spider):
    """
    Spider para extraer recetas de BBC Good Food (https://www.bbcgoodfood.com/recipes).
    Extrae los 11 campos estandarizados para base de datos y análisis:
      - Titulo
      - Tiempo de preparación
      - Tiempo de cocción
      - Porciones
      - Dificultad (Skill level: Easy, More effort, A challenge)
      - Categoría
      - Ingredientes
      - Pasos (enumerados)
      - Imagen
      - URL canónica
      - Fuente: 'BBC Good Food'
    Exporta simultáneamente en formato JSON y CSV.
    """

    name = "bbcgoodfood"
    allowed_domains = ["www.bbcgoodfood.com", "bbcgoodfood.com"]
    start_urls = [
        "https://www.bbcgoodfood.com/recipes",
        "https://www.bbcgoodfood.com/recipes/category/quick-dinner-recipes",
        "https://www.bbcgoodfood.com/recipes/category/healthy-recipes",
        "https://www.bbcgoodfood.com/recipes/category/vegetarian-recipes",
        "https://www.bbcgoodfood.com/recipes/category/baking-recipes",
        "https://www.bbcgoodfood.com/recipes/category/easy-recipes",
        "https://www.bbcgoodfood.com/recipes/category/dessert-recipes",
        "https://www.bbcgoodfood.com/recipes/collection/easy-recipes",
        "https://www.bbcgoodfood.com/recipes/collection/quick-dinner-recipes",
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
            "bbcgoodfood_recetas.json": {
                "format": "json",
                "encoding": "utf-8",
                "indent": 2,
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
            "bbcgoodfood_recetas.csv": {
                "format": "csv",
                "encoding": "utf-8",
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
        },
    }

    EXCLUDED_PATTERNS = [
        r"/user/",
        r"/terms-and-conditions",
        r"/privacy-policy",
        r"/contact",
        r"/newsletter",
        r"/review/",
        r"/videos/",
        r"/podcasts/",
        r"/travel/",
        r"/author/",
        r"\.(?:jpg|jpeg|png|gif|svg|webp|pdf|zip)$",
    ]

    def __init__(self, max_recipes=None, *args, **kwargs):
        super(BBCGoodFoodSpider, self).__init__(*args, **kwargs)
        self.max_recipes = int(max_recipes) if max_recipes else None
        self.scraped_count = 0
        self.scraped_urls = set()

    def parse(self, response):
        """Descubre enlaces a recetas individuales y navega colecciones y paginación."""
        for link in response.css("a::attr(href)").getall():
            full_url = response.urljoin(link.strip())
            parsed = urlparse(full_url)

            if parsed.netloc not in ("www.bbcgoodfood.com", "bbcgoodfood.com"):
                continue

            clean_url = full_url.split("?")[0].split("#")[0].rstrip("/")

            if any(re.search(pat, clean_url, re.IGNORECASE) for pat in self.EXCLUDED_PATTERNS):
                continue

            # Detectar recetas: /recipes/<slug> (excluyendo /category/ y /collection/)
            if re.search(r"/recipes/[^/]+$", clean_url):
                if not any(sub in clean_url for sub in ["/category", "/collection", "/category/", "/collection/"]):
                    if clean_url not in self.scraped_urls:
                        yield scrapy.Request(
                            clean_url,
                            callback=self.parse_recipe,
                            meta={"clean_url": clean_url},
                        )
            # Detectar categorías / colecciones / paginación
            elif "/recipes/category/" in clean_url or "/recipes/collection/" in clean_url or "/recipes" in clean_url:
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
            raw_title = response.css("h1.heading-1::text, h1::text").get()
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
                "//div[contains(@class, 'recipe-cook-and-prep-details__item')][.//span[contains(text(), 'Prep')]]//span[contains(@class, 'recipe-cook-and-prep-details__value')]/text()"
            ).get()
            if not prep_val:
                prep_match = response.xpath(
                    "//div[contains(@class, 'recipe-cook-and-prep-details__item')][contains(., 'Prep:')]/text()"
                ).getall()
                prep_val = " ".join(prep_match).replace("Prep:", "").strip() if prep_match else ""
            if prep_val:
                prep_time = self._clean_text(prep_val)

        if not cook_time:
            cook_val = response.xpath(
                "//div[contains(@class, 'recipe-cook-and-prep-details__item')][.//span[contains(text(), 'Cook')]]//span[contains(@class, 'recipe-cook-and-prep-details__value')]/text()"
            ).get()
            if not cook_val:
                cook_match = response.xpath(
                    "//div[contains(@class, 'recipe-cook-and-prep-details__item')][contains(., 'Cook:')]/text()"
                ).getall()
                cook_val = " ".join(cook_match).replace("Cook:", "").strip() if cook_match else ""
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
                "//div[contains(@class, 'recipe-cook-and-prep-details__item')][contains(., 'Serves') or contains(., 'Makes')]/text()"
            ).get()
            if serv_val:
                porciones = self._clean_text(serv_val)

        # 4. Dificultad (Skill level: Easy, More effort, A challenge)
        dificultad = ""
        skill_candidates = response.xpath(
            "//div[contains(@class, 'recipe-cook-and-prep-details__item')][contains(., 'Easy') or contains(., 'More effort') or contains(., 'A challenge')]/text()"
        ).getall()
        for cand in skill_candidates:
            cand_clean = self._clean_text(cand)
            if cand_clean in ["Easy", "More effort", "A challenge"]:
                dificultad = cand_clean
                break
        if not dificultad:
            # Fallback en texto completo de items de detalles
            items_text = response.css(".recipe-cook-and-prep-details__item::text").getall()
            for t in items_text:
                tc = self._clean_text(t)
                if tc in ["Easy", "More effort", "A challenge"]:
                    dificultad = tc
                    break
        if not dificultad:
            dificultad = "Easy"

        # 5. Categoría
        categoria = ""
        if recipe_data and recipe_data.get("recipeCategory"):
            cats = recipe_data["recipeCategory"]
            if isinstance(cats, list) and cats:
                categoria = str(cats[0]).strip()
            elif isinstance(cats, str):
                categoria = cats.strip()
        if not categoria:
            bread = response.css(".breadcrumb__list-item a::text, .breadcrumbs a::text").getall()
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
            for el in response.css(".recipe__ingredients ul li, ul.recipe__ingredients-list li"):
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
            raw_steps = response.css(".recipe__method-steps ul li, .recipe-method-steps__list li")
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
                ".post-header__image-container img::attr(src)",
                ".recipe-media img::attr(src)",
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
        item["fuente"] = "BBC Good Food"

        self.logger.info(
            f"[{self.scraped_count}] BBC Good Food: {titulo} | "
            f"Ing: {len(ingredientes)} | Pasos: {len(pasos)} | Dif: {dificultad} | Prep: {prep_time} | Coc: {cook_time}"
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
        """Convierte duraciones ISO 8601 (PT1H, PT40M, PT1H40M) a texto legible."""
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
                "bbcgoodfood_recetas.json": {
                    "format": "json",
                    "encoding": "utf-8",
                    "indent": 2,
                    "overwrite": True,
                    "fields": BBCGoodFoodSpider.EXPORT_FIELDS,
                },
                "bbcgoodfood_recetas.csv": {
                    "format": "csv",
                    "encoding": "utf-8",
                    "overwrite": True,
                    "fields": BBCGoodFoodSpider.EXPORT_FIELDS,
                },
            },
        }
    )
    process.crawl(BBCGoodFoodSpider)
    process.start()
