import json
import re
import sys
from pathlib import Path

import scrapy

# Permitir ejecucion directa con python martita.py
sys.path.append(str(Path(__file__).resolve().parents[2]))
from recetas.items import RecetasItem


class MartitaSpider(scrapy.Spider):
    """
    Spider para extraer recetas de www.martita.cl
    Total aproximado: ~6000 recetas.
    La pagina de listado (/recetas) carga TODAS las recetas en __NEXT_DATA__,
    cada una con su slug. El spider visita cada receta individual para
    extraer titulo, ingredientes, pasos (enumerados), tiempo de preparacion,
    imagen y url.
    """

    name = "martita"
    allowed_domains = ["www.martita.cl", "martita.cl"]
    start_urls = ["https://www.martita.cl/recetas"]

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
        "USER_AGENT": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                      "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "ROBOTSTXT_OBEY": False,
        "DOWNLOAD_DELAY": 0.3,
        "CONCURRENT_REQUESTS": 8,
        "FEED_EXPORT_ENCODING": "utf-8",
        "LOG_LEVEL": "INFO",
        "FEEDS": {
            "martita_recetas.json": {
                "format": "json",
                "encoding": "utf-8",
                "indent": 2,
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
            "martita_recetas.csv": {
                "format": "csv",
                "encoding": "utf-8",
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
        },
    }

    # ------------------------------------------------------------------ #
    #  PASO 1: Obtener todos los slugs desde la pagina de listado
    # ------------------------------------------------------------------ #
    def parse(self, response):
        slugs = []

        # Extraer slugs desde __NEXT_DATA__
        next_data = response.xpath('//script[@id="__NEXT_DATA__"]/text()').get()
        if next_data:
            try:
                data = json.loads(next_data)
                recipes = data.get("props", {}).get("pageProps", {}).get("recipes", [])
                for r in recipes:
                    slug = r.get("slug")
                    if slug and slug not in slugs:
                        slugs.append(slug)
            except Exception as e:
                self.logger.warning(f"Error parseando __NEXT_DATA__: {e}")

        # Respaldo: links HTML
        if not slugs:
            links = response.css('a[href*="/recetas/"]::attr(href)').getall()
            for href in links:
                slug = href.strip("/").split("/")[-1]
                if slug and slug != "recetas" and slug not in slugs:
                    slugs.append(slug)

        self.logger.info(f"Se encontraron {len(slugs)} recetas en Martita.cl")

        for slug in slugs:
            url = f"https://www.martita.cl/recetas/{slug}"
            yield scrapy.Request(url, callback=self.parse_recipe)

    # ------------------------------------------------------------------ #
    #  PASO 2: Extraer datos de cada receta individual
    # ------------------------------------------------------------------ #
    def parse_recipe(self, response):
        item = RecetasItem()
        item["url"] = response.url

        # --- Intentar JSON-LD (Schema.org Recipe) ---
        recipe_ld = self._extract_jsonld(response)

        if recipe_ld:
            item["titulo"] = recipe_ld.get("name", "").strip()
            item["imagen"] = recipe_ld.get("image", "")
            item["ingredientes"] = recipe_ld.get("recipeIngredient", [])

            # Tiempo de preparacion (prepTime en formato ISO 8601: PT20M, PT1H30M, etc.)
            prep_time = recipe_ld.get("prepTime", "")
            item["tiempo_de_preparacion"] = self._iso_to_human(prep_time)

            # Pasos enumerados
            instructions = recipe_ld.get("recipeInstructions", [])
            item["pasos"] = self._enumerate_steps(instructions)

        # --- Respaldo: __NEXT_DATA__ de la pagina individual ---
        if not item.get("ingredientes") or not item.get("pasos"):
            self._fallback_next_data(response, item)

        # --- Respaldo: selectores CSS ---
        if not item.get("titulo"):
            titulo = response.css("h1.display-5::text, h1::text").get()
            if titulo:
                item["titulo"] = titulo.strip()

        if not item.get("ingredientes"):
            ings = response.css("ul.list-ingredients li span::text").getall()
            item["ingredientes"] = [i.strip() for i in ings if i.strip()]

        if not item.get("pasos"):
            # Los pasos estan despues del h3 "Preparación" como <p> tags
            pasos_raw = response.xpath(
                "//h3[contains(text(),'Preparaci')]/following-sibling::p/text()"
            ).getall()
            pasos_clean = [p.strip() for p in pasos_raw if p.strip()]
            item["pasos"] = self._enumerate_steps(pasos_clean)

        if not item.get("imagen"):
            img = response.css('figure img::attr(src), meta[property="og:image"]::attr(content)').get()
            item["imagen"] = img or ""

        # Si no hay tiempo en JSON-LD, buscar en el texto de la seccion de preparacion
        if not item.get("tiempo_de_preparacion"):
            item["tiempo_de_preparacion"] = self._search_time_in_steps(item.get("pasos", []))

        item["fuente"] = "Martita.cl"
        item.setdefault("tiempo_de_coccion", "")
        item.setdefault("porciones", "")
        item.setdefault("dificultad", "")
        item.setdefault("categoria", "")

        yield item

    # ------------------------------------------------------------------ #
    #  Utilidades
    # ------------------------------------------------------------------ #
    def _search_time_in_steps(self, pasos):
        """
        Busca menciones de tiempo (minutos, horas) dentro de los pasos
        de preparacion como alternativa si no vino especificado en metadatos.
        """
        if not pasos:
            return ""

        full_text = " ".join(pasos)
        # Patrones comunes como: '20 minutos', '1 hora', '15 a 20 minutos'
        match = re.search(
            r"(\d+(?:\s*(?:a|-)\s*\d+)?\s*(?:minutos?|mins?|horas?|hrs?))",
            full_text,
            re.IGNORECASE,
        )
        if match:
            return match.group(1).strip()
        return ""

    def _extract_jsonld(self, response):
        """Buscar JSON-LD de tipo Recipe en la pagina."""
        for script in response.xpath('//script[@type="application/ld+json"]/text()').getall():
            try:
                data = json.loads(script)
                if isinstance(data, dict) and data.get("@type") == "Recipe":
                    return data
                if isinstance(data, list):
                    for entry in data:
                        if isinstance(entry, dict) and entry.get("@type") == "Recipe":
                            return entry
            except Exception:
                continue
        return None

    def _iso_to_human(self, iso_time):
        """
        Convierte un string ISO 8601 de duracion (ej: PT20M, PT1H30M, PT2H)
        a un formato legible en español (ej: '20 minutos', '1 hora 30 minutos').
        """
        if not iso_time:
            return ""

        match = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso_time)
        if not match:
            return iso_time

        hours = int(match.group(1)) if match.group(1) else 0
        minutes = int(match.group(2)) if match.group(2) else 0
        seconds = int(match.group(3)) if match.group(3) else 0

        parts = []
        if hours == 1:
            parts.append("1 hora")
        elif hours > 1:
            parts.append(f"{hours} horas")

        if minutes == 1:
            parts.append("1 minuto")
        elif minutes > 1:
            parts.append(f"{minutes} minutos")

        if seconds and not parts:
            parts.append(f"{seconds} segundos")

        return " ".join(parts) if parts else ""

    def _enumerate_steps(self, instructions):
        """
        Toma los pasos de preparacion y los enumera ordenadamente (1., 2., 3., etc.).
        Desglosa saltos de linea y descarta puntos vacios o residuales (ej: '.').
        """
        raw_list = []
        if isinstance(instructions, list):
            for step in instructions:
                if isinstance(step, dict):
                    raw_list.append(step.get("text", ""))
                elif isinstance(step, str):
                    raw_list.append(step)
        elif isinstance(instructions, str):
            raw_list = [instructions]

        # Limpiar y filtrar
        cleaned_steps = []
        for text in raw_list:
            if not text:
                continue
            for line in text.split("\n"):
                line = line.strip()
                # Filtrar si solo contiene signos de puntuacion o es demasiado corto
                if line and len(re.sub(r"[\s\.\,\;\:\-\_]", "", line)) > 1:
                    cleaned_steps.append(line)

        # Enumerar cada paso por separado
        pasos = [f"{i + 1}. {step}" for i, step in enumerate(cleaned_steps)]
        return pasos

    def _fallback_next_data(self, response, item):
        """Respaldo: extraer datos desde __NEXT_DATA__ de la pagina individual."""
        next_data = response.xpath('//script[@id="__NEXT_DATA__"]/text()').get()
        if not next_data:
            return

        try:
            data = json.loads(next_data)
            recipe = data.get("props", {}).get("pageProps", {}).get("recipe", {})
            if not recipe:
                return

            if not item.get("titulo"):
                item["titulo"] = recipe.get("title", "").strip()

            if not item.get("imagen"):
                img = recipe.get("image")
                if isinstance(img, dict):
                    item["imagen"] = img.get("publicUrl", "")
                elif isinstance(img, str):
                    item["imagen"] = img

            if not item.get("ingredientes"):
                ings = recipe.get("ingredients", [])
                item["ingredientes"] = [
                    i.get("content", "").strip()
                    for i in ings
                    if isinstance(i, dict) and i.get("content")
                ]

            if not item.get("pasos"):
                preps = recipe.get("preparations", [])
                pasos_raw = [
                    p.get("content", "").strip()
                    for p in preps
                    if isinstance(p, dict) and p.get("content")
                ]
                item["pasos"] = self._enumerate_steps(pasos_raw)

        except Exception:
            pass


# ------------------------------------------------------------------ #
#  Ejecucion directa: python martita.py
# ------------------------------------------------------------------ #
if __name__ == "__main__":
    from scrapy.crawler import CrawlerProcess

    process = CrawlerProcess(
        settings={
            "FEEDS": {
                "martita_recetas.json": {
                    "format": "json",
                    "encoding": "utf-8",
                    "indent": 2,
                    "overwrite": True,
                    "fields": MartitaSpider.EXPORT_FIELDS,
                },
                "martita_recetas.csv": {
                    "format": "csv",
                    "encoding": "utf-8",
                    "overwrite": True,
                    "fields": MartitaSpider.EXPORT_FIELDS,
                },
            },
        }
    )
    process.crawl(MartitaSpider)
    process.start()
