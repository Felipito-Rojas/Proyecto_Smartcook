import scrapy

class RecetaItem(scrapy.Item):
    ID_receta = scrapy.Field()
    nombre = scrapy.Field()
    descripcion = scrapy.Field()
    porciones = scrapy.Field()
    tiempo_receta = scrapy.Field()
    dificultad = scrapy.Field()
    ingredientes = scrapy.Field()
    preparacion = scrapy.Field()
    idioma = scrapy.Field()
    _url = scrapy.Field() # Campo temporal para validación y logs, no se exportará
