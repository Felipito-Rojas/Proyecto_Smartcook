import html
import json
import re
import sys
from pathlib import Path

import scrapy

# Permitir ejecución directa con: python dereyes.py
sys.path.append(str(Path(__file__).resolve().parents[2]))
from recetas.items import RecetasItem


class DeReyesSpider(scrapy.Spider):
    """
    Spider para extraer todas las recetas de www.dereyes.cl/recetas.
    Extrae los campos requeridos con fidelidad a las dos columnas del sitio:
      - Titulo: Nombre limpio de la receta.
      - Imagen: URL de la imagen de la receta (nunca vacía).
      - Tiempo de preparación: En minutos (ej: '20 minutos', '60 minutos').
      - Dificultad: Extraída de los metadatos de la receta ('Fácil', 'Intermedio', 'Avanzado').
      - Ingredientes: Columna izquierda de la receta.
      - Pasos: Columna derecha (Preparación), numerados correlativamente.
      - URL: Enlace canónico de origen para trazabilidad y derechos.
    """

    name = "dereyes"
    allowed_domains = ["www.dereyes.cl", "dereyes.cl"]
    start_urls = ["https://www.dereyes.cl/recetas"]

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
        "DOWNLOAD_DELAY": 0.3,
        "CONCURRENT_REQUESTS": 8,
        "FEED_EXPORT_ENCODING": "utf-8",
        "LOG_LEVEL": "INFO",
        "FEEDS": {
            "dereyes_recetas.json": {
                "format": "json",
                "encoding": "utf-8",
                "indent": 2,
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
            "dereyes_recetas.csv": {
                "format": "csv",
                "encoding": "utf-8",
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
        },
    }

    def __init__(self, max_recipes=None, *args, **kwargs):
        super(DeReyesSpider, self).__init__(*args, **kwargs)
        self.max_recipes = int(max_recipes) if max_recipes else None
        self.scraped_count = 0

    # ------------------------------------------------------------------ #
    #  CATÁLOGO: Obtener todos los enlaces a recetas
    # ------------------------------------------------------------------ #
    def parse(self, response):
        recipe_links = response.css('a[href^="/recetas/"]::attr(href)').getall()
        unique_links = []
        for href in recipe_links:
            if href and href != "/recetas" and href not in unique_links:
                unique_links.append(href)

        self.logger.info(f"Se encontraron {len(unique_links)} recetas en De Reyes.")

        for href in unique_links:
            if self.max_recipes and self.scraped_count >= self.max_recipes:
                break
            self.scraped_count += 1
            yield response.follow(href, callback=self.parse_recipe)

    # ------------------------------------------------------------------ #
    #  DETALLE DE RECETA: Extracción de columnas y metadatos
    # ------------------------------------------------------------------ #
    def parse_recipe(self, response):
        item = RecetasItem()
        item["url"] = response.url
        item["fuente"] = "De Reyes"

        # Cargar Schema.org JSON-LD si está disponible
        ld = self._extract_jsonld(response)

        # --------------------------------------------------------------
        # 1. TÍTULO
        # --------------------------------------------------------------
        titulo = ""
        if ld and ld.get("name"):
            titulo = self._clean_text(ld["name"])
        if not titulo:
            raw_h1 = response.css("h1::text").get()
            if raw_h1:
                # Quitar punto final o espacios decorativos (ej: 'Cazuela de Pollo .')
                titulo = re.sub(r"[\.\s]+$", "", self._clean_text(raw_h1)).strip()
        item["titulo"] = titulo

        # --------------------------------------------------------------
        # 2. IMAGEN (Nunca vacía)
        # --------------------------------------------------------------
        imagen = ""
        if ld and ld.get("image"):
            ld_img = ld["image"]
            if isinstance(ld_img, list) and ld_img:
                imagen = ld_img[0]
            elif isinstance(ld_img, str):
                imagen = ld_img

        if not imagen:
            og_img = response.css('meta[property="og:image"]::attr(content)').get()
            if og_img:
                imagen = og_img.strip()

        if not imagen:
            # Fallback por defecto si no viniera definida
            imagen = "https://www.dereyes.cl/brand/recipe-placeholder.jpg"

        item["imagen"] = imagen

        # --------------------------------------------------------------
        # 3. METADATOS DL: DIFICULTAD Y TIEMPO DE PREPARACIÓN
        # --------------------------------------------------------------
        dl_dict = {}
        for dt_sel in response.xpath("//dt"):
            dt_name = self._clean_text(" ".join(dt_sel.xpath(".//text()").getall())).lower()
            dd_val = self._clean_text(" ".join(dt_sel.xpath("following-sibling::dd[1]//text()").getall()))
            if dt_name and dd_val:
                dl_dict[dt_name] = dd_val

        # Dificultad (ej: 'Fácil', 'Intermedio', 'Avanzado')
        dificultad = dl_dict.get("dificultad", "")
        item["dificultad"] = dificultad

        # Tiempo de preparación en minutos
        raw_prep = dl_dict.get("preparación") or dl_dict.get("preparacion") or ""
        tiempo = self._parse_to_minutes(raw_prep)
        if not tiempo and ld and ld.get("prepTime"):
            tiempo = self._iso_to_minutes(ld["prepTime"])
        item["tiempo_de_preparacion"] = tiempo

        # Metadatos complementarios
        item["porciones"] = dl_dict.get("porciones", "") or (ld.get("recipeYield", "") if ld else "")
        item["tiempo_de_coccion"] = dl_dict.get("cocción", "") or dl_dict.get("coccion", "")
        item["categoria"] = ld.get("recipeCategory", "") if ld else ""

        # --------------------------------------------------------------
        # 4. INGREDIENTES (Columna izquierda)
        # --------------------------------------------------------------
        ingredientes = []
        ing_ul = response.xpath(
            "//h3[contains(translate(text(), 'INGREDIENTES', 'ingredientes'), 'ingrediente')]"
            "/following-sibling::ul[1]/li"
        )
        for li in ing_ul:
            txt = self._clean_text(" ".join(li.xpath(".//text()").getall()))
            # Limpiar viñetas residuales si existen
            txt = re.sub(r"^[\•\-\*]\s*", "", txt).strip()
            if txt:
                ingredientes.append(txt)

        if not ingredientes and ld and ld.get("recipeIngredient"):
            ingredientes = [self._clean_text(i) for i in ld["recipeIngredient"] if self._clean_text(i)]

        item["ingredientes"] = ingredientes

        # --------------------------------------------------------------
        # 5. PASOS (Columna derecha: Preparación)
        # --------------------------------------------------------------
        pasos = []
        prep_lis = response.xpath(
            "//h3[contains(translate(text(), 'PREPARACIÓN', 'preparación'), 'preparaci')]"
            "/following-sibling::ol[1]/li"
        )
        for idx, li in enumerate(prep_lis, start=1):
            # Preferir el párrafo <p> interno para evitar concatenar el número del <span>
            p_text = li.xpath(".//p//text()").getall()
            if p_text:
                step_text = self._clean_text(" ".join(p_text))
            else:
                step_text = self._clean_text(" ".join(li.xpath(".//text()").getall()))

            # Limpiar cualquier número que preceda al texto
            step_text = re.sub(r"^\d+[\.\-\:\)]\s*", "", step_text).strip()
            if step_text:
                pasos.append(f"{idx}. {step_text}")

        if not pasos and ld and ld.get("recipeInstructions"):
            instr = ld["recipeInstructions"]
            for idx, step in enumerate(instr, start=1):
                if isinstance(step, dict):
                    t = step.get("text") or step.get("name") or ""
                else:
                    t = str(step)
                t = re.sub(r"^\d+[\.\-\:\)]\s*", "", self._clean_text(t)).strip()
                if t:
                    pasos.append(f"{idx}. {t}")

        item["pasos"] = pasos

        yield item

    # ------------------------------------------------------------------ #
    #  MÉTODOS AUXILIARES DE LIMPIEZA Y FORMATEO
    # ------------------------------------------------------------------ #
    def _clean_text(self, text):
        """Decodifica entidades HTML y limpia espacios redundantes."""
        if not text:
            return ""
        t = html.unescape(text).strip()
        t = re.sub(r"<[^>]+>", "", t).strip()
        t = re.sub(r"\s+", " ", t).strip()
        return t

    def _extract_jsonld(self, response):
        """Busca el diccionario Recipe en los bloques application/ld+json."""
        for script in response.xpath('//script[@type="application/ld+json"]/text()').getall():
            try:
                data = json.loads(script)
                if isinstance(data, dict) and data.get("@type") == "Recipe":
                    return data
                elif isinstance(data, list):
                    for entry in data:
                        if isinstance(entry, dict) and entry.get("@type") == "Recipe":
                            return entry
            except Exception:
                continue
        return None

    def _parse_to_minutes(self, text):
        """
        Convierte expresiones de texto de preparación en minutos:
          '20 min' -> '20 minutos'
          '1 hora' -> '60 minutos'
          '1 hora 30 min' -> '90 minutos'
          '40 min (+ reposo...)' -> '40 minutos'
        """
        if not text:
            return ""
        t = html.unescape(text).strip()

        # Horas + Minutos (ej: '1 hora 30 min' o '1 hora + 20 min')
        m_hm = re.search(
            r"(\d+)\s*(?:hora|horas|h|hr|hrs)\s*(?:(?:con|y|\+)?\s*(\d+)\s*(?:min|mins|minuto|minutos))?",
            t,
            re.IGNORECASE,
        )
        if m_hm:
            hours = int(m_hm.group(1))
            mins = int(m_hm.group(2)) if m_hm.group(2) else 0
            total = hours * 60 + mins
            return f"{total} minutos"

        # Solo minutos (ej: '20 min', '40 min')
        m_m = re.search(r"(\d+)\s*(?:min|mins|minuto|minutos)", t, re.IGNORECASE)
        if m_m:
            return f"{int(m_m.group(1))} minutos"

        return t

    def _iso_to_minutes(self, iso_time):
        """Convierte duraciones ISO 8601 (PT20M, PT1H, etc.) a minutos."""
        if not iso_time:
            return ""
        m = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso_time)
        if not m:
            return iso_time

        hours = int(m.group(1)) if m.group(1) else 0
        minutes = int(m.group(2)) if m.group(2) else 0
        total_mins = hours * 60 + minutes
        return f"{total_mins} minutos" if total_mins > 0 else ""


# ------------------------------------------------------------------ #
#  Ejecución directa: python dereyes.py
# ------------------------------------------------------------------ #
if __name__ == "__main__":
    from scrapy.crawler import CrawlerProcess

    process = CrawlerProcess(
        settings={
            "FEEDS": {
                "dereyes_recetas.json": {
                    "format": "json",
                    "encoding": "utf-8",
                    "indent": 2,
                    "overwrite": True,
                    "fields": DeReyesSpider.EXPORT_FIELDS,
                },
                "dereyes_recetas.csv": {
                    "format": "csv",
                    "encoding": "utf-8",
                    "overwrite": True,
                    "fields": DeReyesSpider.EXPORT_FIELDS,
                },
            },
        }
    )
    process.crawl(DeReyesSpider)
    process.start()
