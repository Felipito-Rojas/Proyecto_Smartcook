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

# Permitir ejecución directa con: python seriouseats.py
sys.path.append(str(Path(__file__).resolve().parents[2]))
from recetas.items import RecetasItem


class RequestsDownloadHandler:
    """
    Handler de descargas basado en requests.Session para evitar bloqueos
    por fingerprint TLS de Cloudflare en Serious Eats.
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
        # Quitar header de compresión ya que requests descomprime automáticamente el contenido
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


class SeriousEatsSpider(scrapy.Spider):
    """
    Spider para extraer todas las recetas de Serious Eats (https://www.seriouseats.com/all-recipes-5117985).
    Navega jerárquicamente a través de:
      1. Secciones y categorías (taxonomías).
      2. Subsecciones y subcategorías temáticas.
      3. Tarjetas de recetas y colecciones / roundups.
    Extrae los campos requeridos con máxima fidelidad sin traducir (inglés original):
      - Prep Time -> tiempo_de_preparacion (nunca vacío)
      - Ingredients -> ingredientes (lista limpia de ingredientes)
      - Directions -> pasos (pasos numerados '1. ...', '2. ...')
      - Titulo -> titulo (nombre de la receta)
      - Imagen -> imagen (URL canónica de la imagen, nunca vacía)
      - URL -> url (enlace canónico de origen para derechos de autor)
      - Fuente -> fuente ('Serious Eats')
      - Metadatos complementarios: tiempo_de_coccion, porciones, categoria.
    """

    name = "seriouseats"
    allowed_domains = ["www.seriouseats.com", "seriouseats.com"]
    start_urls = ["https://www.seriouseats.com/all-recipes-5117985"]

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
            "seriouseats_recetas.json": {
                "format": "json",
                "encoding": "utf-8",
                "indent": 2,
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
            "seriouseats_recetas.csv": {
                "format": "csv",
                "encoding": "utf-8",
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
        },
    }

    # Rutas excluidas de navegación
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
        r"/press-",
        r"/adchoices",
        r"\.(?:jpg|jpeg|png|gif|svg|webp|pdf|zip)$",
    ]

    def __init__(self, max_recipes=None, *args, **kwargs):
        super(SeriousEatsSpider, self).__init__(*args, **kwargs)
        self.max_recipes = int(max_recipes) if max_recipes else None
        self.scraped_count = 0
        self.scraped_urls = set()

    # ------------------------------------------------------------------ #
    #  ROUTER Y NAVEGACIÓN JERÁRQUICA MULTINIVEL
    # ------------------------------------------------------------------ #
    def parse(self, response):
        # 1. Si la página actual contiene una receta estructurada, extraerla
        if self._is_recipe(response):
            canonical_url = response.css('link[rel="canonical"]::attr(href)').get() or response.url
            if canonical_url not in self.scraped_urls:
                self.scraped_urls.add(canonical_url)
                item = self._extract_recipe_item(response, canonical_url)
                if item and item.get("titulo") and item.get("ingredientes"):
                    self.scraped_count += 1
                    self.logger.info(
                        f"[{self.scraped_count}] Receta extraída: {item['titulo']} | Prep: {item['tiempo_de_preparacion']}"
                    )
                    yield item

                    if self.max_recipes and self.scraped_count >= self.max_recipes:
                        self.logger.info(
                            f"Se alcanzó el límite máximo de recetas ({self.max_recipes}). Finalizando spider."
                        )
                        raise CloseSpider("max_recipes_reached")

        # 2. Si ya alcanzamos el límite, no seguir programando requests
        if self.max_recipes and self.scraped_count >= self.max_recipes:
            return

        # 3. Extraer enlaces para continuar la navegación en profundidad:
        # a) Enlaces de taxonomía / secciones / categorías
        taxonomy_links = response.css("a.mntl-taxonomy-nodes__link::attr(href)").getall()

        # b) Tarjetas de recetas y colecciones (cards)
        card_links = response.css(
            "a.mntl-card-list-items::attr(href), a.mntl-card::attr(href), a.mntl-universal-card::attr(href)"
        ).getall()

        # c) Enlaces dentro de artículos recopilatorios (roundups)
        article_links = response.css(
            "div.article__content a::attr(href), div.mntl-sc-page a::attr(href)"
        ).getall()

        all_links = taxonomy_links + card_links + article_links
        for href in all_links:
            if self._is_valid_url(href):
                yield response.follow(href, callback=self.parse)

    # ------------------------------------------------------------------ #
    #  DETECCIÓN Y EXTRACCIÓN DE RECETAS
    # ------------------------------------------------------------------ #
    def _is_recipe(self, response):
        """Determina si la página actual contiene una receta estructurada."""
        ld = self._extract_recipe_jsonld(response)
        if ld:
            return True
        if response.css("div.mm-recipes-steps__content") or response.css(
            "ul.mm-recipes-structured-ingredients__list"
        ):
            return True
        return False

    def _extract_recipe_item(self, response, canonical_url=None):
        """Extrae todos los campos requeridos de la receta."""
        ld = self._extract_recipe_jsonld(response)
        item = RecetasItem()
        item["url"] = canonical_url or response.url
        item["fuente"] = "Serious Eats"

        # --------------------------------------------------------------
        # 1. TÍTULO
        # --------------------------------------------------------------
        titulo = ""
        raw_h1 = response.css("h1.article-heading::text, h1::text").get()
        if raw_h1:
            titulo = self._clean_text(raw_h1)
        if not titulo and ld and ld.get("name"):
            titulo = self._clean_text(ld["name"])
        item["titulo"] = titulo

        # --------------------------------------------------------------
        # 2. IMAGEN (Nunca vacía)
        # --------------------------------------------------------------
        imagen = ""
        if ld and ld.get("image"):
            ld_img = ld["image"]
            if isinstance(ld_img, dict) and ld_img.get("url"):
                imagen = ld_img["url"]
            elif isinstance(ld_img, list) and ld_img:
                first = ld_img[0]
                imagen = first.get("url", "") if isinstance(first, dict) else str(first)
            elif isinstance(ld_img, str):
                imagen = ld_img

        if not imagen:
            og_img = response.css('meta[property="og:image"]::attr(content)').get()
            if og_img:
                imagen = og_img.strip()

        if not imagen:
            tw_img = response.css('meta[name="twitter:image"]::attr(content)').get()
            if tw_img:
                imagen = tw_img.strip()

        if not imagen:
            imagen = "https://www.seriouseats.com/thmb/default-placeholder.jpg"

        item["imagen"] = imagen

        # --------------------------------------------------------------
        # 3. METADATOS: PREP TIME, COOK TIME, PORCIONES
        # --------------------------------------------------------------
        details = {}
        for item_div in response.css("div.mm-recipes-details__item"):
            lbl = item_div.css("div.mm-recipes-details__label::text").get()
            val = item_div.css("div.mm-recipes-details__value::text").get()
            if lbl and val:
                k = self._clean_text(lbl).lower().replace(":", "").strip()
                v = self._clean_text(val)
                if k and v:
                    details[k] = v

        # Prep Time (Tiempo de preparación - nunca vacío)
        prep_time = details.get("prep time") or details.get("active time") or ""
        if not prep_time and ld and ld.get("prepTime"):
            prep_time = self._iso_to_time_str(ld["prepTime"])
        if not prep_time:
            prep_time = details.get("total time") or (
                self._iso_to_time_str(ld.get("totalTime")) if ld else ""
            )
        if not prep_time:
            prep_time = "No especificado"
        item["tiempo_de_preparacion"] = prep_time

        # Cook Time (Tiempo de cocción)
        cook_time = details.get("cook time") or (
            self._iso_to_time_str(ld.get("cookTime")) if ld else ""
        )
        item["tiempo_de_coccion"] = cook_time

        # Porciones
        servings = (
            details.get("servings")
            or details.get("yield")
            or (self._clean_text(str(ld.get("recipeYield", ""))) if ld else "")
        )
        item["porciones"] = servings

        # Categoría
        categoria = ""
        if ld:
            cat = ld.get("recipeCategory") or ld.get("recipeCuisine")
            if isinstance(cat, list):
                categoria = ", ".join([self._clean_text(c) for c in cat if self._clean_text(c)])
            elif isinstance(cat, str):
                categoria = self._clean_text(cat)
        item["categoria"] = categoria
        item["dificultad"] = ""

        # --------------------------------------------------------------
        # 4. INGREDIENTES
        # --------------------------------------------------------------
        ingredientes = []
        for li in response.css(
            "ul.mm-recipes-structured-ingredients__list li, "
            "li.mm-recipes-structured-ingredients__list-item"
        ):
            t = self._clean_text(" ".join(li.css("*::text").getall()))
            t = re.sub(r"^[\•\-\*]\s*", "", t).strip()
            # Normalizar puntuación y paréntesis
            t = re.sub(r"\(\s+", "(", t)
            t = re.sub(r"\s+\)", ")", t)
            t = re.sub(r"\s+([,;:?.!])", r"\1", t)
            if t:
                ingredientes.append(t)

        if not ingredientes and ld and ld.get("recipeIngredient"):
            for i in ld["recipeIngredient"]:
                t = self._clean_text(i)
                t = re.sub(r"\(\s+", "(", t)
                t = re.sub(r"\s+\)", ")", t)
                t = re.sub(r"\s+([,;:?.!])", r"\1", t)
                if t:
                    ingredientes.append(t)

        item["ingredientes"] = ingredientes

        # --------------------------------------------------------------
        # 5. PASOS (DIRECTIONS, numerados correlativamente)
        # --------------------------------------------------------------
        pasos = []
        step_lis = response.css(
            "div.mm-recipes-steps__content > ol > li, "
            "div.mm-recipes-steps__content ol:first-of-type > li, "
            "div.mm-recipes-steps__content > ul > li"
        )
        if not step_lis:
            step_lis = response.css("div.mm-recipes-steps__content li")

        for idx, li in enumerate(step_lis, start=1):
            # Extraer párrafos excluyendo figuras y figcaptions (que contienen créditos de autor/fotógrafo)
            p_texts = li.xpath(".//p[not(ancestor::figcaption) and not(ancestor::figure)]//text()").getall()
            if p_texts:
                step_text = " ".join([self._clean_text(p) for p in p_texts if self._clean_text(p)])
            else:
                raw_texts = li.xpath(
                    ".//text()[not(ancestor::figcaption) and not(ancestor::figure) and not(ancestor::script) and not(ancestor::style)]"
                ).getall()
                step_text = self._clean_text(" ".join(raw_texts))

            # Limpiar créditos residuales de fotos al final del paso
            step_text = re.sub(r"\s*(?:Serious Eats\s*/|Photo\s*:|Credit\s*:).*$", "", step_text, flags=re.IGNORECASE).strip()

            # Limpiar cualquier 'Step 1' o '1.' inicial para enumerar limpiamente
            step_text = re.sub(r"^\s*(?:Step\s*)?\d+[\.\:\-]?\s*", "", step_text, flags=re.IGNORECASE).strip()
            if step_text:
                pasos.append(f"{idx}. {step_text}")

        # Fallback a JSON-LD si HTML no produjo pasos
        if not pasos and ld and ld.get("recipeInstructions"):
            flat_instr = self._flatten_instructions(ld["recipeInstructions"])
            for idx, s in enumerate(flat_instr, start=1):
                st = self._clean_text(s)
                st = re.sub(r"\s*(?:Serious Eats\s*/|Photo\s*:|Credit\s*:).*$", "", st, flags=re.IGNORECASE).strip()
                st = re.sub(r"^\s*(?:Step\s*)?\d+[\.\:\-]?\s*", "", st, flags=re.IGNORECASE).strip()
                if st:
                    pasos.append(f"{idx}. {st}")

        item["pasos"] = pasos
        return item

    # ------------------------------------------------------------------ #
    #  MÉTODOS AUXILIARES DE LIMPIEZA Y SOPORTE
    # ------------------------------------------------------------------ #
    def _clean_text(self, text):
        """Decodifica entidades HTML y limpia espacios redundantes."""
        if not text:
            return ""
        t = html.unescape(text).replace("\xa0", " ").strip()
        t = re.sub(r"<[^>]+>", "", t).strip()
        t = re.sub(r"\s+", " ", t).strip()
        return t

    def _extract_recipe_jsonld(self, response):
        """Busca y extrae el objeto Recipe desde application/ld+json."""
        for script in response.xpath('//script[@type="application/ld+json"]/text()').getall():
            try:
                data = json.loads(script)
                items = data if isinstance(data, list) else [data]
                for item in items:
                    if isinstance(item, dict):
                        t = item.get("@type")
                        if t == "Recipe" or (isinstance(t, list) and "Recipe" in t):
                            return item
                        if "@graph" in item and isinstance(item["@graph"], list):
                            for g_item in item["@graph"]:
                                if isinstance(g_item, dict):
                                    gt = g_item.get("@type")
                                    if gt == "Recipe" or (isinstance(gt, list) and "Recipe" in gt):
                                        return g_item
            except Exception:
                continue
        return None

    def _flatten_instructions(self, instructions):
        """Aplana listas de instrucciones que puedan contener HowToStep o HowToSection."""
        flat = []
        if isinstance(instructions, str):
            return [instructions]
        if not isinstance(instructions, list):
            return flat
        for item in instructions:
            if isinstance(item, str):
                flat.append(item)
            elif isinstance(item, dict):
                if item.get("@type") == "HowToSection" and "itemListElement" in item:
                    flat.extend(self._flatten_instructions(item["itemListElement"]))
                else:
                    text = item.get("text") or item.get("name") or ""
                    if text:
                        flat.append(text)
        return flat

    def _iso_to_time_str(self, iso_time):
        """Convierte duraciones ISO 8601 (PT20M, PT1H30M, etc.) a texto legible en inglés."""
        if not iso_time:
            return ""
        s = str(iso_time).strip()
        m = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", s)
        if not m or not (m.group(1) or m.group(2) or m.group(3)):
            return s
        hours = int(m.group(1)) if m.group(1) else 0
        minutes = int(m.group(2)) if m.group(2) else 0
        parts = []
        if hours > 0:
            parts.append(f"{hours} hr" if hours == 1 else f"{hours} hrs")
        if minutes > 0:
            parts.append(f"{minutes} mins")
        return " ".join(parts) if parts else ""

    def _is_valid_url(self, href):
        """Filtra enlaces para evitar páginas no relevantes, anclas o recursos estáticos."""
        if not href or href == "#" or href.startswith("#"):
            return False
        parsed = urlparse(href)
        if parsed.netloc and not ("seriouseats.com" in parsed.netloc):
            return False
        for pattern in self.EXCLUDED_PATTERNS:
            if re.search(pattern, href, re.IGNORECASE):
                return False
        return True


# ------------------------------------------------------------------ #
#  Ejecución directa: python seriouseats.py
# ------------------------------------------------------------------ #
if __name__ == "__main__":
    from scrapy.crawler import CrawlerProcess

    process = CrawlerProcess(
        settings={
            "FEEDS": {
                "seriouseats_recetas.json": {
                    "format": "json",
                    "encoding": "utf-8",
                    "indent": 2,
                    "overwrite": True,
                    "fields": SeriousEatsSpider.EXPORT_FIELDS,
                },
                "seriouseats_recetas.csv": {
                    "format": "csv",
                    "encoding": "utf-8",
                    "overwrite": True,
                    "fields": SeriousEatsSpider.EXPORT_FIELDS,
                },
            },
        }
    )
    process.crawl(SeriousEatsSpider)
    process.start()
