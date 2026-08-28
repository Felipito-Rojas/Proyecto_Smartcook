/**
 * SMARTCOOKIA - MÓDULO DE WEB SCRAPING Y EXTENSIÓN
 */

const ScraperModule = {
  init() {
    this.bindEvents();
  },

  bindEvents() {
    const btnScrape = document.getElementById('btn-trigger-scrape');
    const inputUrl = document.getElementById('scraper-url-input');
    const sampleLinks = document.querySelectorAll('.sample-link');

    btnScrape.addEventListener('click', () => {
      const url = inputUrl.value.trim();
      if (!url) {
        AppModule.showToast('Ingresa una URL válida de receta', 'warning');
        return;
      }
      this.scrapeUrl(url);
    });

    sampleLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const url = link.getAttribute('data-url');
        inputUrl.value = url;
        this.scrapeUrl(url);
      });
    });
  },

  async scrapeUrl(url) {
    const btnScrape = document.getElementById('btn-trigger-scrape');
    const originalText = btnScrape.innerHTML;
    btnScrape.innerHTML = '<span>⏳ Extrayendo con Exoesqueleto...</span>';
    btnScrape.disabled = true;

    try {
      const res = await fetch('/api/scraper/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        AppModule.showToast(data.error || 'Error al extraer la receta', 'error');
        return;
      }

      AppModule.showToast(`✅ Receta extraída e indexada: "${data.recipe.title}"`, 'success');
      // Refrescar optimizador con el nuevo catálogo enriquecido
      AppModule.runOptimization();

    } catch (err) {
      console.error(err);
      AppModule.showToast('Fallo en la comunicación con el motor de scraping', 'error');
    } finally {
      btnScrape.innerHTML = originalText;
      btnScrape.disabled = false;
    }
  }
};
