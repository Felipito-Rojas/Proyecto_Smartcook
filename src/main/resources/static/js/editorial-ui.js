/**
 * =========================================================================
 * SMARTCOOKIA - MÓDULO EDITORIAL DE INTERFAZ, SLIDER Y CURSOR (OPTIMIZADO)
 * =========================================================================
 * Rendimiento ultra alto: cero latencia, delegación de eventos O(1)
 * y transiciones suaves aceleradas por hardware.
 */

const EditorialUI = {
  currentSlide: 0,
  totalSlides: 3,
  slideInterval: null,
  isPaused: false,

  init() {
    this.initHeroSlider();
    // Cursor personalizado desactivado para preservar cursor nativo minimalista
    this.initFloatingSearch();
    this.initCategoryCards();
    this.initCardSpotlight();
    this.initAccordionGuide();
  },

  /* =========================================================================
     1. HERO SLIDER CON DISIPACIÓN SUAVE (CROSSFADE)
     ========================================================================= */
  initHeroSlider() {
    const sliderContainer = document.getElementById('hero-slider-container');
    if (!sliderContainer) return;

    const slides = sliderContainer.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.slider-dot, .slider-nav-tab');
    const btnPrev = document.getElementById('slider-prev-btn');
    const btnNext = document.getElementById('slider-next-btn');

    this.totalSlides = slides.length;
    if (this.totalSlides === 0) return;

    const showSlide = (index) => {
      if (index < 0) index = this.totalSlides - 1;
      if (index >= this.totalSlides) index = 0;
      this.currentSlide = index;

      for (let i = 0; i < slides.length; i++) {
        if (i === index) {
          slides[i].classList.add('active');
        } else {
          slides[i].classList.remove('active');
        }
      }

      for (let i = 0; i < dots.length; i++) {
        const dotIndex = parseInt(dots[i].getAttribute('data-slide'), 10);
        if (dotIndex === index) {
          dots[i].classList.add('active');
        } else {
          dots[i].classList.remove('active');
        }
      }
    };

    const nextSlide = () => showSlide(this.currentSlide + 1);
    const prevSlide = () => showSlide(this.currentSlide - 1);

    if (btnNext) btnNext.addEventListener('click', () => { nextSlide(); this.resetAutoplay(); });
    if (btnPrev) btnPrev.addEventListener('click', () => { prevSlide(); this.resetAutoplay(); });

    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        const slideIndex = parseInt(dot.getAttribute('data-slide'), 10);
        if (!isNaN(slideIndex)) {
          showSlide(slideIndex);
          this.resetAutoplay();
        }
      });
    });

    this.startAutoplay = () => {
      clearInterval(this.slideInterval);
      this.slideInterval = setInterval(() => {
        if (!this.isPaused) {
          nextSlide();
        }
      }, 5800);
    };

    this.resetAutoplay = () => {
      this.startAutoplay();
    };

    sliderContainer.addEventListener('mouseenter', () => { this.isPaused = true; }, { passive: true });
    sliderContainer.addEventListener('mouseleave', () => { this.isPaused = false; }, { passive: true });

    this.startAutoplay();
  },

  /* =========================================================================
     2. CURSOR PERSONALIZADO INTERACTIVO (CERO LATENCIA & CERO RUIDO VISUAL)
     ========================================================================= */
  initCustomCursor() {
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const dot = document.getElementById('cursor-dot');
    const follower = document.getElementById('cursor-follower');
    if (!dot || !follower) return;

    let mouseX = -100;
    let mouseY = -100;
    let followerX = -100;
    let followerY = -100;
    let isVisible = false;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!isVisible) {
        dot.style.opacity = '1';
        follower.style.opacity = '1';
        followerX = mouseX;
        followerY = mouseY;
        isVisible = true;
      }
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
    }, { passive: true });

    window.addEventListener('mouseleave', () => {
      dot.style.opacity = '0';
      follower.style.opacity = '0';
      isVisible = false;
    }, { passive: true });

    // Animación suave de seguimiento con rAF
    const renderCursor = () => {
      if (isVisible) {
        followerX += (mouseX - followerX) * 0.25;
        followerY += (mouseY - followerY) * 0.25;
        follower.style.transform = `translate3d(${followerX}px, ${followerY}px, 0)`;
      }
      requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);

    // Delegación limpia sin flicker entre subelementos dentro de tarjetas de recetas
    let activeInteractive = null;
    document.addEventListener('mouseover', (e) => {
      const interactive = e.target.closest('a, button, input, select, .category-card, .recipe-card-compact, .source-chip, .pantry-card, .trending-tag-pill, .btn-close-window, .btn-pill, .meta-card, .btn-source-link, .btn-close-modal-footer');
      if (interactive !== activeInteractive) {
        activeInteractive = interactive;
        if (interactive) {
          follower.classList.add('cursor-hover');
          dot.classList.add('dot-hover');
        } else {
          follower.classList.remove('cursor-hover');
          dot.classList.remove('dot-hover');
        }
      }
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
      if (e.relatedTarget === null || !document.contains(e.relatedTarget)) {
        activeInteractive = null;
        follower.classList.remove('cursor-hover');
        dot.classList.remove('dot-hover');
      }
    }, { passive: true });
  },

  /* =========================================================================
     3. BARRA FLOTANTE DE BÚSQUEDA & TAGS POPULARES
     ========================================================================= */
  initFloatingSearch() {
    const searchInput = document.getElementById('recipe-search-input');
    const searchBtn = document.getElementById('btn-hero-search-action');
    const trendingTags = document.querySelectorAll('.trending-tag-pill');

    const executeSearch = (term) => {
      const isFilterPage = window.location.pathname.includes('filtros.html');
      if (!isFilterPage) {
        // Redirigir a filtros.html con el parámetro de búsqueda
        window.location.href = `filtros.html?q=${encodeURIComponent(term)}`;
      } else {
        if (searchInput) {
          searchInput.value = term;
          searchInput.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    };

    if (searchBtn && searchInput) {
      searchBtn.addEventListener('click', () => {
        const val = searchInput.value.trim();
        executeSearch(val);
      });

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          executeSearch(searchInput.value.trim());
        }
      });
    }

    trendingTags.forEach(tag => {
      tag.addEventListener('click', () => {
        const query = tag.getAttribute('data-query') || tag.textContent.trim();
        executeSearch(query);
      });
    });
  },

  /* =========================================================================
     4. EXPLORA POR CATEGORÍA INTERACTIVA
     ========================================================================= */
  initCategoryCards() {
    const cards = document.querySelectorAll('.category-card');
    cards.forEach(card => {
      card.addEventListener('click', () => {
        const catQuery = card.getAttribute('data-category-query') || '';
        const isFilterPage = window.location.pathname.includes('filtros.html');
        if (!isFilterPage) {
          window.location.href = `filtros.html?q=${encodeURIComponent(catQuery)}`;
        } else {
          const searchInput = document.getElementById('recipe-search-input');
          if (searchInput) {
            searchInput.value = catQuery;
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }
      });
    });
  },

  /* =========================================================================
     5. SPOTLIGHT EN TARJETAS DE RECETAS & CATEGORÍAS (OPTIMIZADO VÍA CSS PURO)
     ========================================================================= */
  initCardSpotlight() {
    // Optimizado: Las tarjetas usan transiciones CSS puras aceleradas por GPU,
    // eliminando layout reflows innecesarios en mousemove.
  },

  /* =========================================================================
     6. MENÚS DESCENDENTES DESPLEGABLES A LA DERECHA (ACORDEÓN GUÍA INDEX.HTML)
     ========================================================================= */
  initAccordionGuide() {
    const accordionItems = document.querySelectorAll('.accordion-guide-item');
    if (accordionItems.length === 0) return;

    accordionItems.forEach((item, index) => {
      const header = item.querySelector('.accordion-guide-header');
      if (!header) return;

      header.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');

        // Cerrar los otros paneles para comportamiento elegante de acordeón
        accordionItems.forEach(other => {
          if (other !== item) {
            other.classList.remove('open');
          }
        });

        // Alternar estado del clickeado
        item.classList.toggle('open', !isOpen);
      });

      // El primer desplegable (Filtros y Recetas) inicia abierto para ilustrar la interacción
      if (index === 0) {
        item.classList.add('open');
      }
    });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  EditorialUI.init();
});
