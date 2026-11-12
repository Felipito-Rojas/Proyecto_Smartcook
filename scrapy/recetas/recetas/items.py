# Define here the models for your scraped items
#
# See documentation in:
# https://docs.scrapy.org/en/latest/topics/items.html

import scrapy


class RecetasItem(scrapy.Item):
    titulo = scrapy.Field()
    tiempo_de_preparacion = scrapy.Field()
    tiempo_de_coccion = scrapy.Field()
    porciones = scrapy.Field()
    dificultad = scrapy.Field()
    categoria = scrapy.Field()
    ingredientes = scrapy.Field()
    pasos = scrapy.Field()
    imagen = scrapy.Field()
    url = scrapy.Field()
    fuente = scrapy.Field()
