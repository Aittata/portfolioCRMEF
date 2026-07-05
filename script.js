/* ═══════════════════════════════════════════════════════
   PORTFOLIO CRMEF — Interactions & Animations
   ═══════════════════════════════════════════════════════ */

(function () {
  'use strict';

  // ─── UTILITIES ───

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  const isTouchDevice = () => 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ─── RAF-THROTTLED UPDATES ───

  function rafThrottle(fn) {
    let ticking = false;
    return function () {
      if (!ticking) {
        requestAnimationFrame(() => {
          fn.apply(this, arguments);
          ticking = false;
        });
        ticking = true;
      }
    };
  }

  // ─── HEADER SCROLL SHADOW ───

  function initHeaderScroll() {
    const header = $('header');
    if (!header) return;

    const check = rafThrottle(() => {
      header.classList.toggle('scrolled', window.scrollY > 5);
    });

    window.addEventListener('scroll', check, { passive: true });
    check();
  }

  // ─── MOBILE MENU ───

  function initMobileMenu() {
    const toggle = $('.menu-toggle');
    const menu = $('.mobile-menu');
    if (!toggle || !menu) return;

    const open = () => {
      toggle.classList.add('open');
      toggle.setAttribute('aria-expanded', 'true');
      menu.classList.add('open');
      menu.setAttribute('aria-hidden', 'false');
      // Lock scroll on mobile (including iOS Safari)
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.width = '100%';
      document.body.style.top = '-' + window.scrollY + 'px';
    };

    const close = () => {
      const scrollY = parseInt(document.body.style.top || '0') * -1;
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      menu.classList.remove('open');
      menu.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      document.body.style.position = '';
      document.body.style.width = '';
      document.body.style.top = '';
      window.scrollTo(0, scrollY);
    };

    toggle.addEventListener('click', () => {
      menu.classList.contains('open') ? close() : open();
    });

    // Close on link click
    menu.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', close);
    });

    // Close on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) close();
    });

    // Close on resize to desktop
    let mql = window.matchMedia('(min-width: 1024px)');
    mql.addEventListener('change', function (e) {
      if (e.matches) close();
    });
  }

  // ─── ACCORDION ───

  function initAccordions() {
    const triggers = $$('.module-trigger');
    if (!triggers.length) return;

    // Remove initial `hidden` class so scrollHeight can be computed
    $$('.module-content').forEach(function (c) { c.classList.remove('hidden'); });

    triggers.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const contentId = this.getAttribute('data-content');
        const content = document.getElementById(contentId);
        const icon = this.querySelector('.module-icon');
        if (!content) return;

        const isOpen = content.classList.contains('open');

        // Close all others
        triggers.forEach(function (t) {
          const cId = t.getAttribute('data-content');
          const c = document.getElementById(cId);
          const ic = t.querySelector('.module-icon');
          if (c && c !== content) {
            c.classList.remove('open');
            c.style.maxHeight = '0';
          }
          if (ic) ic.classList.remove('open');
        });

        // Toggle current
        if (isOpen) {
          content.classList.remove('open');
          content.style.maxHeight = '0';
          if (icon) icon.classList.remove('open');
        } else {
          content.classList.add('open');
          requestAnimationFrame(function () {
            content.style.maxHeight = (content.scrollHeight + 48) + 'px';
          });
          if (icon) icon.classList.add('open');
        }
      });
    });
  }

  // ─── SCROLL REVEAL (IntersectionObserver) ───

  function initScrollReveal() {
    const selectors = ['.reveal', '.reveal-up', '.reveal-left', '.reveal-right',
                       '.reveal-scale', '.stagger-children'];

    const elements = $$(selectors.join(','));
    if (!elements.length) return;

    // If reduced motion, just show everything
    if (isReducedMotion()) {
      elements.forEach(function (el) {
        el.classList.add('active');
        if (el.classList.contains('stagger-children')) {
          el.classList.add('active');
        }
      });
      return;
    }

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          // Small stagger so elements don't all pop in at once
          setTimeout(function () {
            entry.target.classList.add('active');
          }, 50);
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.08,
      rootMargin: '0px 0px -48px 0px'
    });

    elements.forEach(function (el) {
      observer.observe(el);
    });
  }

  // ─── MODAL ───

  function initModal() {
    const overlay = $('#modal-overlay');
    if (!overlay) return;

    const box = $('#modal-box');
    const modalObject = $('#modal-object');
    const modalTitle = $('#modal-title');
    const modalDownload = $('#modal-download');
    const modalNewTab = $('#modal-new-tab');
    const modalFallback = $('#modal-fallback-link');
    const closeBtn = $('#modal-close');

    // Open
    window.openModal = function (pdfPath, title) {
      if (!overlay) return;

      const obj = $('#modal-object');
      if (!obj) return;

      const filename = pdfPath.split('/').pop() || 'document.pdf';

      if (modalTitle) modalTitle.textContent = title || 'Document';
      if (modalFallback) modalFallback.href = pdfPath;

      // Reload object
      const parent = obj.parentNode;
      const clone = obj.cloneNode(true);
      clone.setAttribute('data', pdfPath);
      parent.replaceChild(clone, obj);

      overlay.classList.add('active');
      document.body.style.overflow = 'hidden';
    };

    // Close
    const close = function () {
      overlay.classList.remove('active');
      document.body.style.overflow = '';

      // Clear object after transition (wait for both CSS transitions to finish)
      setTimeout(function () {
        const obj = $('#modal-object');
        if (obj) {
          const p = obj.parentNode;
          const c = obj.cloneNode(true);
          c.removeAttribute('data');
          p.replaceChild(c, obj);
        }
      }, 400);
    };

    if (closeBtn) closeBtn.addEventListener('click', close);

    // Click overlay to close
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) close();
    });

    // Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('active')) close();
    });
  }

  // ─── SMOOTH ANCHOR SCROLL ───

  function initSmoothAnchors() {
    document.addEventListener('click', function (e) {
      const link = e.target.closest('a[href^="#"]');
      if (!link) return;

      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;

      e.preventDefault();
      const offset = 90;
      const top = target.getBoundingClientRect().top + window.pageYOffset - offset;

      window.scrollTo({
        top: top,
        behavior: isReducedMotion() ? 'auto' : 'smooth'
      });
    });
  }

  // ─── PARALLAX IMAGE ON SCROLL (subtle) ───

  function initParallax() {
    const els = $$('.parallax');
    if (!els.length || isReducedMotion()) return;

    const update = rafThrottle(function () {
      const sy = window.scrollY;
      els.forEach(function (el) {
        const speed = parseFloat(el.getAttribute('data-speed')) || 0.15;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          const offset = (rect.top - window.innerHeight / 2) * speed;
          el.style.transform = 'translateY(' + offset.toFixed(1) + 'px)';
        }
      });
    });

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  // ─── COUNT UP (statistics) ───

  function initCountUp() {
    const els = $$('.count-up');
    if (!els.length) return;

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = parseInt(el.getAttribute('data-target'), 10) || 0;
        const duration = Math.min(2000, target * 30);
        const start = performance.now();

        function animate(now) {
          const elapsed = now - start;
          const progress = Math.min(elapsed / duration, 1);
          // easeOutQuad
          const eased = progress * (2 - progress);
          el.textContent = Math.round(eased * target);
          if (progress < 1) requestAnimationFrame(animate);
        }

        requestAnimationFrame(animate);
        observer.unobserve(el);
      });
    }, { threshold: 0.5 });

    els.forEach(function (el) {
      observer.observe(el);
    });
  }

  // ─── PAGE ENTER ANIMATION ───

  function initPageEnter() {
    // Subtle fade-in for the main content on page load
    requestAnimationFrame(function () {
      document.body.classList.add('page-loaded');
    });
  }

  // ─── INIT ALL ───

  function initDiaporamas() {
    document.querySelectorAll('[id^="diaporama-"]').forEach(function (container) {
      var slides = container.querySelectorAll('.diaporama-slide');
      var dotsContainer = container.querySelector('.diaporama-dots');
      if (slides.length < 2) return;

      var current = 0;
      var interval;

      slides.forEach(function (s) { if (s.style.display === 'none') s.remove(); });
      slides = container.querySelectorAll('.diaporama-slide');
      if (slides.length < 2) return;

      slides.forEach(function (s, i) {
        s.classList.toggle('active', i === 0);
      });

      dotsContainer.innerHTML = '';
      for (var i = 0; i < slides.length; i++) {
        var dot = document.createElement('button');
        dot.className = 'diaporama-dot' + (i === 0 ? ' active' : '');
        dot.setAttribute('aria-label', 'Image ' + (i + 1));
        dot.addEventListener('click', function (idx) {
          return function () { goTo(idx); };
        }(i));
        dotsContainer.appendChild(dot);
      }

      function goTo(index) {
        slides.forEach(function (s, i) {
          s.classList.toggle('active', i === index);
        });
        dotsContainer.querySelectorAll('.diaporama-dot').forEach(function (d, i) {
          d.classList.toggle('active', i === index);
        });
        current = index;
        resetInterval();
      }

      function next() {
        goTo((current + 1) % slides.length);
      }

      function resetInterval() {
        clearInterval(interval);
        interval = setInterval(next, 3000);
      }

      resetInterval();
    });
  }

  function init() {
    // Add touch class to body
    if (isTouchDevice()) document.body.classList.add('is-touch');

    initHeaderScroll();
    initMobileMenu();
    initAccordions();
    initScrollReveal();
    initModal();
    initSmoothAnchors();
    initParallax();
    initCountUp();
    initPageEnter();
    initDiaporamas();
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
