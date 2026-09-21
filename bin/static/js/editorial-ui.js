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
    this.initCustomCursor();
    this.initFloatingSearch();
    this.initCategoryCards();
    this.initCardSpotlight();
  },

  /* =========================================================================
     1. HERO SLIDER CON DISIPACIÓN SUAVE (CROSSFADE)
     ========================================================================= */
  initHeroSlider() {
    const sliderContainer = document.getElementById('hero-slider-container');
    if (!sliderContainer) return;

    const slides = sliderContainer.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.slider-dot');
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
        if (i === index) {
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
     2. CURSOR PERSONALIZADO INTERACTIVO (DELEGACIÓN PASIVA = CERO LAG)
     ========================================================================= */
  initCustomCursor() {
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const dot = document.getElementById('cursor-dot');
    const follower = document.getElementById('cursor-follower');
    if (!dot || !follower) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let followerX = mouseX;
    let followerY = mouseY;
    let isVisible = false;

    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!isVisible) {
        dot.style.opacity = '1';
        follower.style.opacity = '1';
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
      followerX += (mouseX - followerX) * 0.22;
      followerY += (mouseY - followerY) * 0.22;
      follower.style.transform = `translate3d(${followerX}px, ${followerY}px, 0)`;
      requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);

    // Delegación de eventos a nivel global: CERO listeners duplicados, CERO lag
    document.addEventListener('mouseover', (e) => {
      const interactive = e.target.closest('a, button, input, select, .category-card, .recipe-compact-card, .source-chip, .pantry-card, .trending-tag-pill');
      if (interactive) {
        follower.classList.add('cursor-hover');
        dot.classList.add('dot-hover');
      }
    }, { passive: true });

    document.addEventListener('mouseout', (e) => {
      const interactive = e.target.closest('a, button, input, select, .category-card, .recipe-compact-card, .source-chip, .pantry-card, .trending-tag-pill');
      if (interactive) {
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
     5. SPOTLIGHT EN TARJETAS DE RECETAS & CATEGORÍAS
     ========================================================================= */
  initCardSpotlight() {
    document.addEventListener('mousemove', (e) => {
      const card = e.target.closest('.category-card, .recipe-compact-card, .source-chip');
      if (card) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      }
    }, { passive: true });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  EditorialUI.init();
});
