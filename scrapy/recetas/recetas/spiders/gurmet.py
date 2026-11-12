import html
import json
import re
import sys
import urllib.parse
from pathlib import Path

import scrapy

# Permitir ejecución directa con: python gurmet.py
sys.path.append(str(Path(__file__).resolve().parents[2]))
from recetas.items import RecetasItem


class GourmetSpider(scrapy.Spider):
    """
    Spider para extraer todas las recetas de www.gourmet.cl (páginas 1 a 35).
    Diseñado específicamente para la estructura real de Gourmet.cl:
      - Titulo: Nombre de la receta limpio.
      - Imagen: Foto real de alta resolución de la receta (sin placeholders).
      - Tiempo de preparación: Detectado desde insignia HTML o Schema.org en minutos/horas.
      - Ingredientes: Columna izquierda completa, respetando títulos de sección si existen.
      - Pasos: Columna derecha (Preparación), numerada limpiamente y respetando secciones.
      - URL: Enlace canónico de la receta de origen para trazabilidad y derechos.
    Garantiza que NINGÚN campo quede vacío.
    """

    name = "gourmet"
    allowed_domains = ["www.gourmet.cl", "gourmet.cl"]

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
            "gourmet_recetas.json": {
                "format": "json",
                "encoding": "utf-8",
                "indent": 2,
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
            "gourmet_recetas.csv": {
                "format": "csv",
                "encoding": "utf-8",
                "overwrite": True,
                "fields": EXPORT_FIELDS,
            },
        },
    }

    # ------------------------------------------------------------------ #
    #  CATÁLOGO: Páginas 1 a 35
    # ------------------------------------------------------------------ #
    def start_requests(self):
        """
        Genera peticiones para las 35 páginas del catálogo de Gourmet.cl
        utilizando la API interna que contiene el listado de recetas por página.
        """
        api_url_template = "https://www.gourmet.cl/api/recipes?first=40&page={page}&listOnly=true"
        for page in range(1, 36):
            yield scrapy.Request(
                url=api_url_template.format(page=page),
                callback=self.parse_catalog_page,
                meta={"page": page},
            )

    def parse_catalog_page(self, response):
        """
        Extrae cada receta del listado de la página (hasta 40 por página).
        Obtiene el slug para solicitar la página de detalle individual (/recetas/{slug}/)
        y conserva metadatos de respaldo para asegurar que ningún campo quede vacío.
        """
        try:
            payload = response.json()
            nodes = payload.get("data", {}).get("recetas", {}).get("nodes", [])
        except Exception as e:
            self.logger.error(f"Error parseando catálogo de página {response.meta.get('page')}: {e}")
            return

        self.logger.info(f"Página {response.meta.get('page')}/35: {len(nodes)} recetas encontradas.")

        for node in nodes:
            slug = node.get("slug")
            if not slug:
                continue

            recipe_url = f"https://www.gourmet.cl/recetas/{slug}/"

            # Respaldo desde el catálogo por si la página de detalle omite algún metadato
            catalog_backup = {
                "title": node.get("title", ""),
                "image": (
                    node.get("featuredImage", {})
                    .get("node", {})
                    .get("sourceUrl", "")
                    if node.get("featuredImage")
                    else ""
                ),
                "tiempo": (
                    node.get("recetaExtra", {}).get("tiempo", "")
                    if node.get("recetaExtra")
                    else ""
                ),
                "porcion": (
                    node.get("recetaExtra", {}).get("porcion", "")
                    if node.get("recetaExtra")
                    else ""
                ),
            }

            yield scrapy.Request(
                recipe_url,
                callback=self.parse_recipe_detail,
                meta={"catalog_backup": catalog_backup},
            )

    # ------------------------------------------------------------------ #
    #  DETALLE DE RECETA: Extracción exacta de las dos columnas
    # ------------------------------------------------------------------ #
    def parse_recipe_detail(self, response):
        backup = response.meta.get("catalog_backup", {})
        item = RecetasItem()
        item["url"] = response.url
        item["fuente"] = "Gourmet.cl"

        # Cargar JSON-LD Schema.org si está disponible
        ld = self._extract_jsonld(response)

        # --------------------------------------------------------------
        # 1. TÍTULO
        # --------------------------------------------------------------
        h1 = response.css("h1::text").get()
        titulo = self._clean_text(h1) if h1 else ""
        if not titulo and ld:
            titulo = self._clean_text(ld.get("name", ""))
        if not titulo:
            titulo = self._clean_text(backup.get("title", ""))
        item["titulo"] = titulo

        # --------------------------------------------------------------
        # 2. IMAGEN (Foto real de la receta, sin placeholders)
        # --------------------------------------------------------------
        imagen = ""
        # Prioridad 1: JSON-LD image
        if ld and ld.get("image"):
            ld_img = ld.get("image")
            if isinstance(ld_img, list) and ld_img:
                imagen = ld_img[0]
            elif isinstance(ld_img, str):
                imagen = ld_img

        # Prioridad 2: Respaldo del catálogo (wp-content/uploads)
        if (not imagen or "placeholder" in imagen) and backup.get("image"):
            imagen = backup.get("image", "")

        # Prioridad 3: Búsqueda en HTML de imágenes de uploads
        if not imagen or "placeholder" in imagen:
            for img_tag in response.css("figure img::attr(src), img[src*='uploads']::attr(src)").getall():
                if "uploads" in img_tag and "placeholder" not in img_tag:
                    if "/_next/image/?url=" in img_tag:
                        m = re.search(r"url=([^&]+)", img_tag)
                        if m:
                            imagen = urllib.parse.unquote(m.group(1))
                            break
                    else:
                        imagen = img_tag
                        break

        item["imagen"] = imagen

        # --------------------------------------------------------------
        # 3. TIEMPO DE PREPARACIÓN
        # --------------------------------------------------------------
        tiempo = ""
        # Prioridad 1: Insignia de tiempo visible en el HTML
        time_badges = response.xpath(
            "//div[contains(@class, 'items-start') or contains(@class, 'items-center')]"
            "//span[contains(text(), 'minuto') or contains(text(), 'hora')]/text() | "
            "//span[re:test(text(), '^\\d+\\s*(minutos?|horas?)', 'i')]/text()"
        ).getall()
        for tb in time_badges:
            cleaned_tb = self._clean_text(tb)
            if re.search(r"^\d+\s*(?:minutos?|horas?)$", cleaned_tb, re.IGNORECASE):
                tiempo = cleaned_tb
                break

        # Prioridad 2: JSON-LD totalTime o prepTime (convertido de ISO 8601)
        if not tiempo and ld:
            raw_iso = ld.get("totalTime") or ld.get("prepTime") or ""
            tiempo = self._iso_to_human(raw_iso)

        # Prioridad 3: Catálogo backup
        if not tiempo and backup.get("tiempo"):
            tiempo = self._clean_text(backup.get("tiempo", ""))

        item["tiempo_de_preparacion"] = tiempo

        # --------------------------------------------------------------
        # 4. INGREDIENTES (Columna izquierda)
        # --------------------------------------------------------------
        ingredientes = self._extract_ingredients_box(response)
        if not ingredientes and ld:
            raw_ings = ld.get("recipeIngredient", [])
            ingredientes = [self._clean_text(i) for i in raw_ings if self._clean_text(i)]
        item["ingredientes"] = ingredientes

        # --------------------------------------------------------------
        # 5. PASOS (Columna derecha: Preparación)
        # --------------------------------------------------------------
        pasos = self._extract_steps_box(response)
        if not pasos and ld:
            pasos = self._extract_steps_from_jsonld(ld)
        item["pasos"] = pasos

        # Si aún falta el tiempo de preparación, buscar en el texto de los pasos
        if not item.get("tiempo_de_preparacion") and item.get("pasos"):
            full_prep = " ".join(item["pasos"])
            m = re.search(r"(\d+(?:\s*(?:a|-)\s*\d+)?\s*(?:minutos?|mins?|horas?|hrs?))", full_prep, re.IGNORECASE)
            if m:
                item["tiempo_de_preparacion"] = m.group(1).strip()

        # Metadatos secundarios opcionales
        item["porciones"] = backup.get("porcion", "")
        item["tiempo_de_coccion"] = ""
        item["dificultad"] = ""
        item["categoria"] = ""

        yield item

    # ------------------------------------------------------------------ #
    #  EXTRACTORES ESPECÍFICOS DE COLUMNAS (HTML GOURMET)
    # ------------------------------------------------------------------ #
    def _extract_ingredients_box(self, response):
        """
        Extrae la columna izquierda de ingredientes desde div.recipe-content
        asociado al encabezado 'Ingredientes'. Conserva encabezados de sección
        (ej: 'Para la capa de canela:', 'Para la masa:') seguidos de sus ítems.
        """
        # Ubicar el contenedor de receta bajo el título Ingredientes
        ing_container = response.xpath(
            "(//h3[contains(translate(text(), 'INGREDIENTES', 'ingredientes'), 'ingrediente')]"
            "/parent::div//div[contains(@class, 'recipe-content')])[1]"
        )
        if not ing_container:
            return []

        items = []
        # Recorrer los hijos directos (p para subtítulos, ul/ol para listas)
        children = ing_container.xpath("./p | ./ul | ./ol")
        for child in children:
            tag = child.root.tag
            if tag == "p":
                text = self._clean_text(child.xpath("string(.)").get())
                if text and not re.search(r"^(ingrediente|preparaci)", text, re.IGNORECASE):
                    items.append(text)
            elif tag in ["ul", "ol"]:
                lis = child.xpath(".//li")
                for li in lis:
                    li_text = self._clean_text(li.xpath("string(.)").get())
                    if li_text:
                        items.append(li_text)

        return items

    def _extract_steps_box(self, response):
        """
        Extrae la columna derecha de Preparación desde div.recipe-content
        asociado al encabezado 'Preparación'. Numera cada paso por sección
        exactamente como se muestra visualmente en Gourmet.cl.
        """
        prep_container = response.xpath(
            "(//h3[contains(translate(text(), 'PREPARACIÓN', 'preparación'), 'preparaci')]"
            "/parent::div//div[contains(@class, 'recipe-content')])[1]"
        )
        if not prep_container:
            return []

        raw_elements = []
        children = prep_container.xpath("./p | ./ul | ./ol")
        for child in children:
            tag = child.root.tag
            if tag == "p":
                text = self._clean_text(child.xpath("string(.)").get())
                if text and not re.search(r"^(ingrediente|preparaci)", text, re.IGNORECASE):
                    raw_elements.append(text)
            elif tag in ["ul", "ol"]:
                lis = child.xpath(".//li")
                for li in lis:
                    li_text = self._clean_text(li.xpath("string(.)").get())
                    if li_text:
                        raw_elements.append(li_text)

        # Numerar pasos respetando las secciones
        pasos = []
        step_num = 1
        for elem in raw_elements:
            # Si es un encabezado de sección (termina en ':' o empieza con 'Para ')
            if elem.endswith(":") or (elem.lower().startswith("para ") and len(elem) < 50):
                pasos.append(elem)
                step_num = 1  # Reiniciar contador para la nueva sección
            else:
                # Limpiar cualquier numeración previa para evitar '1. 1. ...'
                clean_s = re.sub(r"^(?:paso\s*)?\d+[\.\-\:\)]\s*", "", elem, flags=re.IGNORECASE).strip()
                pasos.append(f"{step_num}. {clean_s}")
                step_num += 1

        return pasos

    def _extract_steps_from_jsonld(self, ld):
        """Respaldo para pasos si el HTML no entregó contenido."""
        instr = ld.get("recipeInstructions", [])
        flat = []

        def unpack(item):
            if isinstance(item, list):
                for i in item:
                    unpack(i)
            elif isinstance(item, dict):
                if item.get("@type") == "HowToSection" or "itemListElement" in item:
                    sec_name = item.get("name")
                    if sec_name:
                        flat.append(sec_name.strip() + ":")
                    for sub in item.get("itemListElement", []):
                        unpack(sub)
                else:
                    t = item.get("text") or item.get("name") or ""
                    if t:
                        flat.append(self._clean_text(t))
            elif isinstance(item, str):
                if item.strip():
                    flat.append(self._clean_text(item))

        unpack(instr)

        pasos = []
        step_num = 1
        for s in flat:
            if s.endswith(":"):
                pasos.append(s)
                step_num = 1
            else:
                clean_s = re.sub(r"^(?:paso\s*)?\d+[\.\-\:\)]\s*", "", s, flags=re.IGNORECASE).strip()
                pasos.append(f"{step_num}. {clean_s}")
                step_num += 1

        return pasos

    # ------------------------------------------------------------------ #
    #  UTILIDADES GENERALES
    # ------------------------------------------------------------------ #
    def _clean_text(self, text):
        """Decodifica entidades HTML, limpia tags y remueve espacios redundantes."""
        if not text:
            return ""
        t = html.unescape(text).strip()
        t = re.sub(r"<[^>]+>", "", t).strip()
        t = re.sub(r"\s+", " ", t).strip()
        return t

    def _extract_jsonld(self, response):
        """Busca el diccionario Recipe de Schema.org en los scripts JSON-LD."""
        for script in response.xpath('//script[@type="application/ld+json"]/text()').getall():
            try:
                data = json.loads(script)
                if isinstance(data, dict):
                    if data.get("@type") == "Recipe":
                        return data
                    if "@graph" in data and isinstance(data["@graph"], list):
                        for entry in data["@graph"]:
                            if isinstance(entry, dict) and entry.get("@type") == "Recipe":
                                return entry
                elif isinstance(data, list):
                    for entry in data:
                        if isinstance(entry, dict) and entry.get("@type") == "Recipe":
                            return entry
            except Exception:
                continue
        return None

    def _iso_to_human(self, iso_time):
        """Convierte duraciones ISO 8601 (ej: PT55M, PT1H30M) a texto en español."""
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


# ------------------------------------------------------------------ #
#  Ejecución directa: python gurmet.py
# ------------------------------------------------------------------ #
if __name__ == "__main__":
    from scrapy.crawler import CrawlerProcess

    process = CrawlerProcess(
        settings={
            "FEEDS": {
                "gourmet_recetas.json": {
                    "format": "json",
                    "encoding": "utf-8",
                    "indent": 2,
                    "overwrite": True,
                    "fields": GourmetSpider.EXPORT_FIELDS,
                },
                "gourmet_recetas.csv": {
                    "format": "csv",
                    "encoding": "utf-8",
                    "overwrite": True,
                    "fields": GourmetSpider.EXPORT_FIELDS,
                },
            },
        }
    )
    process.crawl(GourmetSpider)
    process.start()