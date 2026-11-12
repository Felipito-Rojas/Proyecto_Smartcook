import html
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlparse

import scrapy
from scrapy.exceptions import CloseSpider

# Permitir ejecución directa con: python directoalpaladar.py
sys.path.append(str(Path(__file__).resolve().parents[2]))
from recetas.items import RecetasItem


class DirectoAlPaladarSpider(scrapy.Spider):
    """
    Spider para extraer recetas de Directo al Paladar (https://www.directoalpaladar.com).
    Recorre las categorías principales de cocina y extrae los 11 campos estandarizados:
      - Titulo
      - Tiempo de preparación
      - Tiempo de cocción
      - Porciones
      - Dificultad (Fácil, Media, Difícil)
      - Categoría
      - Ingredientes
      - Pasos (enumerados)
      - Imagen
      - URL canónica
      - Fuente: "Directo al Paladar"
    """

    name = "directoalpaladar"
    allowed_domains = ["www.directoalpaladar.com", "directoalpaladar.com"]
    start_urls = [
        "https://www.directoalpaladar.com/categoria/recetas-de-carnes-y-aves",
        "https://www.directoalpaladar.com/categoria/recetas-de-pescados-y-mariscos",
        "https://www.directoalpaladar.com/categoria/recetas-de-pasta",
        "https://www.directoalpaladar.com/categoria/recetas-de-arroz",
        "https://www.directoalpaladar.com/categoria/recetas-de-legumbres-y-verduras",
        "https://www.directoalpaladar.com/categoria/postres",
        "https://www.directoalpaladar.com/categoria/recetas-de-aperitivos",
        "https://www.directoalpaladar.com/categoria/recetas-vegetarianas",
        "https://www.directoalpaladar.com/categoria/recetas-de-sopas-y-cremas",
        "https://www.directoalpaladar.com/categoria/recetas-de-panes-y-masas",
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
        "CONCURRENT_REQUESTS": 8,
        "FEED_EXPORT_ENCODING": "utf-8",
        "LOG_LEVEL": "INFO",
        "FEEDS": {
            "directoalpaladar_recetas.json": {
                "format": "json",
                "encoding": "utf-8",
                "indent": 2,
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
            "directoalpaladar_recetas.csv": {
                "format": "csv",
                "encoding": "utf-8",
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
        },
    }

    def __init__(self, max_recipes=None, *args, **kwargs):
        super(DirectoAlPaladarSpider, self).__init__(*args, **kwargs)
        self.max_recipes = int(max_recipes) if max_recipes else None
        self.scraped_count = 0
        self.scraped_urls = set()

    def parse(self, response):
        # 1. Si es receta válida, extraerla
        if self._is_recipe(response):
            canonical = response.css('link[rel="canonical"]::attr(href)').get() or response.url
            if canonical not in self.scraped_urls:
                self.scraped_urls.add(canonical)
                item = self._extract_recipe_item(response, canonical)
                if item and item.get("titulo") and item.get("ingredientes"):
                    self.scraped_count += 1
                    self.logger.info(
                        f"[{self.scraped_count}] Directo al Paladar: {item['titulo']} | Prep: {item['tiempo_de_preparacion']}"
                    )
                    yield item

                    if self.max_recipes and self.scraped_count >= self.max_recipes:
                        self.logger.info(f"Límite alcanzado ({self.max_recipes}). Finalizando.")
                        raise CloseSpider("max_recipes_reached")

        if self.max_recipes and self.scraped_count >= self.max_recipes:
            return

        # 2. Navegar a páginas de recetas, categorías y paginación
        links = response.css(
            "article.recent-abstract h2 a::attr(href), "
            "div.article-content a::attr(href), "
            "nav.pagination a::attr(href), "
            "a.pagination-next::attr(href), "
            "a[href*='/recetas-']::attr(href)"
        ).getall()

        for href in links:
            if not href or href.startswith("#"):
                continue
            parsed = urlparse(href)
            if parsed.netloc and not ("directoalpaladar.com" in parsed.netloc):
                continue
            # Filtrar páginas institucionales
            if any(k in href.lower() for k in ["/aviso-legal", "/contacto", "/privacidad", "/newsletter", "/tag/"]):
                continue
            yield response.follow(href, callback=self.parse)

    def _is_recipe(self, response):
        """Verifica si la página contiene la ficha estructurada de receta."""
        if response.css(".article-asset-recipe-nwd"):
            return True
        ld = self._extract_jsonld(response)
        if ld and ld.get("@type") == "Recipe":
            return True
        return False

    def _extract_recipe_item(self, response, canonical_url):
        item = RecetasItem()
        item["url"] = canonical_url
        item["fuente"] = "Directo al Paladar"

        ld = self._extract_jsonld(response)
        box = response.css(".article-asset-recipe-nwd")

        # 1. TÍTULO
        titulo = ""
        h1 = response.css("h1::text").get()
        if h1:
            titulo = self._clean_text(h1)
        if not titulo and ld and ld.get("name"):
            titulo = self._clean_text(ld["name"])
        item["titulo"] = titulo

        # 2. IMAGEN
        imagen = ""
        if ld and ld.get("image"):
            img = ld["image"]
            imagen = img if isinstance(img, str) else (img[0] if isinstance(img, list) and img else "")
        if not imagen:
            og_img = response.css('meta[property="og:image"]::attr(content)').get()
            imagen = og_img.strip() if og_img else ""
        item["imagen"] = imagen or "https://www.directoalpaladar.com/placeholder.jpg"

        # 3. METADATOS: TIEMPO PREPARACIÓN, COCCIÓN, DIFICULTAD, PORCIONES
        prep_time = ""
        cook_time = ""
        if box:
            for li in box.css("ul li, div li"):
                txt = self._clean_text(" ".join(li.css("*::text").getall()))
                if "elaboración" in txt.lower() or "elaboracion" in txt.lower():
                    prep_time = re.sub(r"^(?:elaboraci[oó]n|prep)\s*", "", txt, flags=re.IGNORECASE).strip()
                elif "cocción" in txt.lower() or "coccion" in txt.lower():
                    cook_time = re.sub(r"^(?:cocci[oó]n|cook)\s*", "", txt, flags=re.IGNORECASE).strip()
                elif "tiempo total" in txt.lower() and not prep_time:
                    prep_time = re.sub(r"^tiempo total\s*", "", txt, flags=re.IGNORECASE).strip()

        if not prep_time and ld:
            prep_time = self._iso_to_human(ld.get("prepTime") or ld.get("totalTime"))
        if not cook_time and ld:
            cook_time = self._iso_to_human(ld.get("cookTime"))

        item["tiempo_de_preparacion"] = prep_time or "No especificado"
        item["tiempo_de_coccion"] = cook_time

        # Porciones
        servings = ""
        if ld and ld.get("recipeYield"):
            servings = str(ld.get("recipeYield")).strip()
        item["porciones"] = servings

        # Dificultad
        dificultad = ""
        if box:
            for span in box.css("span::text").getall():
                s_clean = self._clean_text(span)
                if s_clean.lower() in ["fácil", "facil", "media", "intermedio", "difícil", "dificil"]:
                    dificultad = s_clean.capitalize()
                    break
        item["dificultad"] = dificultad

        # Categoría
        categoria = ""
        if ld and ld.get("recipeCategory"):
            cat = ld.get("recipeCategory")
            categoria = ", ".join(cat) if isinstance(cat, list) else str(cat)
        if not categoria:
            bread = response.css(".article-topics a::text, .c-breadcrumb a::text").getall()
            categoria = ", ".join([self._clean_text(b) for b in bread if self._clean_text(b)][:3])
        item["categoria"] = categoria

        # 4. INGREDIENTES
        ingredientes = []
        if box:
            for li in box.css("h2:contains('Ingredientes') + ul li, ul li"):
                txt = self._clean_text(" ".join(li.css("*::text").getall()))
                # Filtrar si no es un ingrediente
                if txt and not any(k in txt.lower() for k in ["tiempo", "elaboración", "dificultad"]):
                    ingredientes.append(txt)

        if not ingredientes and ld and ld.get("recipeIngredient"):
            ingredientes = [self._clean_text(i) for i in ld["recipeIngredient"] if self._clean_text(i)]
        item["ingredientes"] = ingredientes

        # 5. PASOS
        pasos = []
        # Buscar encabezado "Cómo hacer..." y extraer los párrafos siguientes
        step_ps = response.xpath(
            "//h2[contains(translate(text(), 'CÓMOHACER', 'cómohacer'), 'hacer')]"
            "/following-sibling::p[not(contains(@class, 'caption'))]"
        )
        for idx, p in enumerate(step_ps, start=1):
            p_text = self._clean_text(p.xpath("string(.)").get())
            # Limpiar '1.', 'Paso 1' inicial
            p_text = re.sub(r"^\s*(?:paso\s*)?\d+[\.\:\-]?\s*", "", p_text, flags=re.IGNORECASE).strip()
            # Descartar párrafos de cierre o enlaces promocionales
            if p_text and len(p_text) > 15 and not p_text.lower().startswith("en directo al paladar"):
                pasos.append(f"{idx}. {p_text}")

        if not pasos and ld and ld.get("recipeInstructions"):
            raw_inst = ld.get("recipeInstructions")
            if isinstance(raw_inst, str):
                lines = [l.strip() for l in raw_inst.split("\n") if len(l.strip()) > 15]
                for idx, line in enumerate(lines, start=1):
                    c_line = re.sub(r"^\s*(?:paso\s*)?\d+[\.\:\-]?\s*", "", line, flags=re.IGNORECASE).strip()
                    pasos.append(f"{idx}. {c_line}")
            elif isinstance(raw_inst, list):
                for idx, s in enumerate(raw_inst, start=1):
                    t = s.get("text") if isinstance(s, dict) else str(s)
                    t = self._clean_text(t)
                    t = re.sub(r"^\s*(?:paso\s*)?\d+[\.\:\-]?\s*", "", t, flags=re.IGNORECASE).strip()
                    if t:
                        pasos.append(f"{idx}. {t}")

        item["pasos"] = pasos
        return item

    def _extract_jsonld(self, response):
        for script in response.xpath('//script[@type="application/ld+json"]/text()').getall():
            try:
                data = json.loads(script)
                items = data if isinstance(data, list) else [data]
                for it in items:
                    if isinstance(it, dict) and it.get("@type") == "Recipe":
                        return it
            except Exception:
                continue
        return None

    def _iso_to_human(self, iso_time):
        if not iso_time:
            return ""
        s = str(iso_time).strip()
        # Maneja tanto PT1H30M como P0DT1H45M
        m = re.search(r"(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$", s)
        if not m or not (m.group(1) or m.group(2)):
            return s
        hours = int(m.group(1)) if m.group(1) else 0
        minutes = int(m.group(2)) if m.group(2) else 0
        parts = []
        if hours == 1:
            parts.append("1 hora")
        elif hours > 1:
            parts.append(f"{hours} horas")
        if minutes == 1:
            parts.append("1 minuto")
        elif minutes > 1:
            parts.append(f"{minutes} minutos")
        return " ".join(parts) if parts else s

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
                "directoalpaladar_recetas.json": {
                    "format": "json",
                    "encoding": "utf-8",
                    "indent": 2,
                    "overwrite": True,
                    "fields": DirectoAlPaladarSpider.EXPORT_FIELDS,
                },
                "directoalpaladar_recetas.csv": {
                    "format": "csv",
                    "encoding": "utf-8",
                    "overwrite": True,
                    "fields": DirectoAlPaladarSpider.EXPORT_FIELDS,
                },
            },
        }
    )
    process.crawl(DirectoAlPaladarSpider)
    process.start()
