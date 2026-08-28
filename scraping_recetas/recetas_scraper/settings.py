BOT_NAME = 'recetas_scraper'

SPIDER_MODULES = ['recetas_scraper.spiders']
NEWSPIDER_MODULE = 'recetas_scraper.spiders'

ROBOTSTXT_OBEY = True

# Para tener una velocidad de solicitudes moderada
DOWNLOAD_DELAY = 1.0

# Exportación a JSON y CSV
FEEDS = {
    'dereyes_recetas.json': {
        'format': 'json',
        'encoding': 'utf8',
        'indent': 4,
        'overwrite': True,
    },
    'dereyes_recetas.csv': {
        'format': 'csv',
        'encoding': 'utf8',
        'overwrite': True,
    }
}

ITEM_PIPELINES = {
   'recetas_scraper.pipelines.ValidationPipeline': 300,
}

REQUEST_FINGERPRINTER_IMPLEMENTATION = "2.7"
TWISTED_REACTOR = "twisted.internet.asyncioreactor.AsyncioSelectorReactor"
FEED_EXPORT_ENCODING = "utf-8"
