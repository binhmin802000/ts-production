/* ==========================================================================
   TS PRODUCTION — Editorial Interactions & Micro-Animations
   ========================================================================== */

(function () {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     1. HEADER SCROLL STATE & HAIRLINE PROGRESS BAR
     ------------------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  const progressBar = document.getElementById('scrollProgress');

  function updateScrollProgress() {
    const scrollTop = window.scrollY || window.pageYOffset;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0;

    if (progressBar) {
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    if (header) {
      header.classList.toggle('is-scrolled', scrollTop > 24);
    }
  }

  /* ------------------------------------------------------------------------
     2. MOBILE MENU DRAWER
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');

  function setDrawerOpen(open) {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    mobileDrawer.classList.toggle('is-open', open);
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      setDrawerOpen(!mobileDrawer.classList.contains('is-open'));
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('is-open')) {
        setDrawerOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. REVEAL OBSERVER (Curtains, Hairlines, Text & Staggered Lists)
     ------------------------------------------------------------------------ */
  const revealTargets = Array.from(
    document.querySelectorAll('.reveal-up, .reveal-curtain, .reveal-line, .reveal-stagger')
  );

  function sweepVisibleReveals() {
    const triggerY = window.innerHeight * 0.96;
    revealTargets.forEach((el) => {
      if (el.classList.contains('is-visible')) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < triggerY && rect.bottom > -40) {
        el.classList.add('is-visible');
      }
    });
  }

  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px -16px 0px' }
    );

    revealTargets.forEach((el) => revealObserver.observe(el));

    // Immediately reveal visible hero & viewport items on load
    requestAnimationFrame(() => {
      document.querySelectorAll('.hero .reveal-curtain').forEach((el) => {
        el.classList.add('is-visible');
      });
      sweepVisibleReveals();
    });

    // Reliable fallback sweep on scroll for rapid jumps / lazy images
    window.addEventListener('scroll', sweepVisibleReveals, { passive: true });
    window.addEventListener('load', sweepVisibleReveals);
  }

  /* ------------------------------------------------------------------------
     4. SCROLL-SPY ACTIVE NAVIGATION LINK
     ------------------------------------------------------------------------ */
  const navLinks = Array.from(document.querySelectorAll('.primary-nav .nav-link'));
  const observedSections = navLinks
    .map((link) => document.getElementById(link.dataset.section))
    .filter(Boolean);

  if ('IntersectionObserver' in window && observedSections.length) {
    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.dataset.section === id);
            });
          }
        });
      },
      { rootMargin: '-40% 0px -48% 0px', threshold: 0 }
    );

    observedSections.forEach((section) => spyObserver.observe(section));
  }

  // Clear active state near very top (Hero)
  window.addEventListener(
    'scroll',
    () => {
      if (window.scrollY < 260) {
        navLinks.forEach((link) => link.classList.remove('is-active'));
      }
    },
    { passive: true }
  );

  /* ------------------------------------------------------------------------
     5. KEY FIGURES COUNT-UP (20, 5, 3)
     ------------------------------------------------------------------------ */
  const counters = document.querySelectorAll('.count-num[data-target]');

  function animateCounter(el) {
    const target = parseInt(el.dataset.target, 10);
    if (isNaN(target) || prefersReduced) {
      el.textContent = String(target);
      return;
    }

    const duration = 950;
    const start = performance.now();

    function step(now) {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // easeOutQuart
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = String(Math.round(eased * target));
      if (t < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = String(target);
      }
    }

    requestAnimationFrame(step);
  }

  if (counters.length && 'IntersectionObserver' in window && !prefersReduced) {
    const countObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    counters.forEach((el) => countObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     6. SUBTLE SCROLL PARALLAX ON PHOTOGRAPHY
     ------------------------------------------------------------------------ */
  const parallaxItems = Array.from(document.querySelectorAll('.parallax-img'));
  let ticking = false;

  function updateParallax() {
    updateScrollProgress();

    if (!prefersReduced && parallaxItems.length) {
      const vh = window.innerHeight;
      parallaxItems.forEach((img) => {
        const rect = img.parentElement.getBoundingClientRect();
        if (rect.bottom < -120 || rect.top > vh + 120) return;

        const speed = parseFloat(img.dataset.parallax || '0.06');
        const centerDelta = rect.top + rect.height / 2 - vh / 2;
        const offset = Math.max(-28, Math.min(28, -centerDelta * speed));
        // Maintain slight zoom bleed so edges never expose background
        img.style.transform = `scale(1.06) translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });
    }

    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateParallax);
      }
    },
    { passive: true }
  );
  window.addEventListener('resize', updateParallax, { passive: true });
  updateScrollProgress();

  /* ------------------------------------------------------------------------
     7. SUBTLE 3D TILT ON HERO & SILHOUETTE PORTRAITS (Desktop pointer)
     ------------------------------------------------------------------------ */
  if (!prefersReduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('[data-tilt="subtle"]').forEach((frame) => {
      const aperture = frame.querySelector('.media-aperture');
      if (!aperture) return;

      frame.addEventListener('mousemove', (e) => {
        const r = frame.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        aperture.style.transform = `rotateY(${(x * 4.5).toFixed(2)}deg) rotateX(${(-y * 4.5).toFixed(2)}deg)`;
        aperture.style.transition = 'transform 0.18s ease-out';
      });

      frame.addEventListener('mouseleave', () => {
        aperture.style.transform = 'rotateY(0deg) rotateX(0deg)';
        aperture.style.transition = 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)';
      });
    });
  }

  /* ------------------------------------------------------------------------
     8. SPÉCIALITÉS INTERACTIVE LOOKBOOK FOCUS
     ------------------------------------------------------------------------ */
  const specGrid = document.querySelector('.specialites-grid');
  const specItems = Array.from(document.querySelectorAll('.spec-item'));

  if (specGrid && specItems.length) {
    const clearFocus = () => {
      specGrid.classList.remove('has-active');
      specItems.forEach((it) => it.classList.remove('is-focused'));
    };

    specItems.forEach((item) => {
      const activate = () => {
        specGrid.classList.add('has-active');
        specItems.forEach((it) => it.classList.toggle('is-focused', it === item));
      };
      item.addEventListener('mouseenter', activate);
      item.addEventListener('focus', activate);
      item.addEventListener('mouseleave', clearFocus);
      item.addEventListener('blur', clearFocus);
    });
  }

  /* ------------------------------------------------------------------------
     9. INTERACTIVE ORBITAL PROCESS DIAGRAM (Page 7)
     ------------------------------------------------------------------------ */
  const orbitArcsSvg = document.getElementById('orbitArcsSvg');
  const orbitStage = document.getElementById('orbitStage');
  const orbitNodes = Array.from(document.querySelectorAll('.orbit-node'));
  const stepTabs = Array.from(document.querySelectorAll('.step-tab'));

  // Build exact clockwise SVG curved arrow arcs between adjacent node positions
  const cx = 380;
  const cy = 380;
  const arcR = 245;
  // Exact clockwise angles (degrees, standard SVG screen space):
  // 0: Création (150°), 1: Sourcing (210°), 2: Production (270°),
  // 3: Contrôle (330°), 4: Livraison (30°), 5: Qualité et conformité (90°)
  const angles = [150, 210, 270, 330, 30, 90];
  const gapDeg = 18; // spacing around each circular node disc

  function polarToXY(deg, r) {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  }

  const arcPaths = [];

  if (orbitArcsSvg) {
    const svgNS = 'http://www.w3.org/2000/svg';
    angles.forEach((startAngle, i) => {
      const a0 = startAngle + gapDeg;
      const a1 = startAngle + 60 - gapDeg;
      const [x0, y0] = polarToXY(a0, arcR);
      const [x1, y1] = polarToXY(a1, arcR);

      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute(
        'd',
        `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${arcR} ${arcR} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
      );
      path.setAttribute('class', 'orbit-arc-path');
      path.setAttribute('marker-end', 'url(#arrowHead)');
      path.dataset.arc = String(i);
      orbitArcsSvg.appendChild(path);
      arcPaths.push(path);
    });
  }

  let activeStep = 0;
  let cycleTimer = null;
  let isPaused = false;

  function setProcessStep(index) {
    activeStep = ((index % 6) + 6) % 6;

    orbitNodes.forEach((node) => {
      const isActive = Number(node.dataset.step) === activeStep;
      node.classList.toggle('is-active', isActive);
      node.setAttribute('aria-pressed', String(isActive));
    });

    stepTabs.forEach((tab) => {
      const isActive = Number(tab.dataset.step) === activeStep;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    });

    arcPaths.forEach((path, i) => {
      const isActive = i === activeStep;
      path.classList.toggle('is-active', isActive);
      path.setAttribute('marker-end', isActive ? 'url(#arrowHeadActive)' : 'url(#arrowHead)');
    });
  }

  function startCycle() {
    if (prefersReduced || cycleTimer) return;
    cycleTimer = window.setInterval(() => {
      if (!isPaused) {
        setProcessStep(activeStep + 1);
      }
    }, 3200);
  }

  function pauseCycleTemporarily() {
    isPaused = true;
  }

  function resumeCycle() {
    isPaused = false;
  }

  setProcessStep(0);
  startCycle();

  [...orbitNodes, ...stepTabs].forEach((el) => {
    const step = Number(el.dataset.step);
    el.addEventListener('click', () => {
      setProcessStep(step);
      pauseCycleTemporarily();
    });
    el.addEventListener('mouseenter', () => {
      setProcessStep(step);
      pauseCycleTemporarily();
    });
    el.addEventListener('focus', () => {
      setProcessStep(step);
      pauseCycleTemporarily();
    });
  });

  if (orbitStage) {
    orbitStage.addEventListener('mouseleave', resumeCycle);
  }

  /* ------------------------------------------------------------------------
     10. ONE-CLICK COPY FOR EMAIL & PHONE
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.copy-btn[data-copy]').forEach((btn) => {
    let timer = null;
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        // Fallback for older/non-HTTPS contexts
        const input = document.createElement('textarea');
        input.value = value;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }

      btn.classList.add('is-copied');
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        btn.classList.remove('is-copied');
      }, 1700);
    });
  });
})();
