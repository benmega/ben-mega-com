window.addEventListener('pageshow', () => {
  // --- Floating Classroom Chat Owl Scroll Follow (First 1/10th of Page) ---
  const owl = document.querySelector('.floating-owl');

  if (owl) {
    let ticking = false;

    const updateOwlPosition = () => {
      const scrollY = window.scrollY || window.pageYOffset;
      const threshold = window.innerHeight * 0.1;
      const baseTop =
        window.innerWidth <= 480 ? 12 : window.innerWidth <= 768 ? 16 : 24;

      if (scrollY > threshold) {
        owl.style.position = 'absolute';
        owl.style.top = `${threshold + baseTop}px`;
      } else {
        owl.style.position = 'fixed';
        owl.style.top = '';
      }
      ticking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          window.requestAnimationFrame(updateOwlPosition);
          ticking = true;
        }
      },
      { passive: true }
    );

    window.addEventListener('resize', updateOwlPosition);
    updateOwlPosition();
  }

  // --- Mobile Menu Toggle ---
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const menuIcon = document.getElementById('menuIcon');
  const closeIcon = document.getElementById('closeIcon');

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', () => {
      if (mobileMenu) mobileMenu.classList.toggle('active');
      if (menuIcon) menuIcon.classList.toggle('hidden');
      if (closeIcon) closeIcon.classList.toggle('hidden');
    });

    // Close mobile menu when clicking a link
    document.querySelectorAll('.mobile-link').forEach(link => {
      link.addEventListener('click', () => {
        if (mobileMenu) mobileMenu.classList.remove('active');
        if (menuIcon) menuIcon.classList.remove('hidden');
        if (closeIcon) closeIcon.classList.add('hidden');
      });
    });
  }

  // --- Smooth Scroll for Internal Anchor Links ---
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId && targetId !== '#') {
        const target = document.querySelector(targetId);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });

  // --- Scroll Animations ---
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  let animationQueue = [];
  let isProcessingQueue = false;

  const processQueue = () => {
    if (animationQueue.length === 0) {
      isProcessingQueue = false;
      return;
    }
    isProcessingQueue = true;
    
    // Sort items by vertical position for consistent top-to-bottom staggering
    animationQueue.sort((a, b) => {
      return a.getBoundingClientRect().top - b.getBoundingClientRect().top;
    });

    animationQueue.forEach((target, index) => {
      const delay = index * 150; // 150ms stagger
      setTimeout(() => {
        target.classList.add('animate-visible');
      }, delay);
    });

    animationQueue = [];
    setTimeout(() => {
      isProcessingQueue = false;
    }, 50);
  };

  const observer = new IntersectionObserver((entries, obs) => {
    let newEntries = false;
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animationQueue.push(entry.target);
        obs.unobserve(entry.target);
        newEntries = true;
      }
    });

    if (newEntries && !isProcessingQueue) {
      // Wait briefly to collect multiple elements appearing simultaneously (e.g. grid items)
      setTimeout(processQueue, 50);
    }
  }, observerOptions);

  // Target any element with the .animate-hidden class
  document.querySelectorAll('.animate-hidden').forEach(el => {
    observer.observe(el);
  });


  // --- GitHub Screenshots Lightbox Gallery ---
  const modal = document.getElementById('lightbox');
  const imgEl = document.getElementById('lightboxImg');
  const titleEl = document.getElementById('lightboxTitle');
  const counterEl = document.getElementById('lightboxCounter');
  const nextBtn = document.getElementById('lightboxNext');
  const prevBtn = document.getElementById('lightboxPrev');
  const closeLightBoxBtn = document.getElementById('lightboxClose');
  const backdrop = document.getElementById('lightboxBackdrop');

  if (modal && imgEl && titleEl && counterEl) {
    let currentImages = [];
    let currentIndex = 0;
    const imageExtensions = /\.(png|jpe?g|gif|webp|svg)$/i;

    function updateView() {
      imgEl.src = currentImages[currentIndex];
      counterEl.textContent = `${currentIndex + 1} of ${currentImages.length}`;
    }

    document.querySelectorAll('.btn-gallery').forEach(btn => {
      btn.addEventListener('click', async () => {
        const repo = btn.getAttribute('data-repo');
        const folder = btn.getAttribute('data-folder') || 'screenshots';
        const title = btn.getAttribute('data-title') || 'Screenshots';
        const localImages = btn.getAttribute('data-images');

        titleEl.textContent = 'Loading...';
        counterEl.textContent = '';
        imgEl.src = '';
        modal.classList.remove('hidden');

        try {
          if (localImages) {
            currentImages = localImages.split(',').map(img => img.trim());
          } else if (btn.hasAttribute('data-gallery-dir')) {
            // Local gallery whose folder has no images yet: nothing to fetch.
            currentImages = [];
          } else {
            const response = await fetch(`https://api.github.com/repos/${repo}/contents/${folder}`);
            if (!response.ok) throw new Error('Folder not found or repository is private');

            const files = await response.json();
            currentImages = files
              .filter(file => file.type === 'file' && imageExtensions.test(file.name))
              .map(file => file.download_url);
          }

          if (currentImages.length === 0) {
            titleEl.textContent = 'No screenshots found';
            return;
          }

          currentIndex = 0;
          titleEl.textContent = title;
          updateView();
        } catch (err) {
          console.error(err);
          currentImages = [];
          titleEl.textContent = 'Failed to load images';
        }
      });
    });

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (!currentImages.length) return;
        currentIndex = (currentIndex + 1) % currentImages.length;
        updateView();
      });
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (!currentImages.length) return;
        currentIndex = (currentIndex - 1 + currentImages.length) % currentImages.length;
        updateView();
      });
    }

    const closeModal = () => modal.classList.add('hidden');
    if (closeLightBoxBtn) closeLightBoxBtn.addEventListener('click', closeModal);
    if (backdrop) backdrop.addEventListener('click', closeModal);
  }

  // --- Skill Tags Elliptical Layout ---
  function arrangeSkills() {
    document.querySelectorAll('.skill-card').forEach(card => {
      const tags = Array.from(card.querySelectorAll('.tag-icon'));
      if (!tags.length) return;
      
      const cardWidth = card.offsetWidth || 600;
      const cardHeight = card.offsetHeight || 140;
      // Calculate radii for the ellipse ensuring a strict 40px clearance 
      // (24px for icon half-size + 16px breathing room for hover scale)
      const rx = Math.max(10, (cardWidth / 2) - 40); 
      const ry = Math.max(10, (cardHeight / 2) - 40); 

      tags.forEach((tag, i) => {
        const angle = (i / tags.length) * 2 * Math.PI - Math.PI / 2; // start from top
        const x = Math.cos(angle) * rx;
        const y = Math.sin(angle) * ry;
        
        tag.style.position = 'absolute';
        // Center the tag and then offset by x, y
        // We use left/top and a 50% offset, then subtract half the icon size (24px)
        tag.style.left = `calc(50% + ${x}px - 24px)`;
        tag.style.top = `calc(50% + ${y}px - 24px)`;
      });
    });
  }

  // Run on load and resize
  arrangeSkills();
  window.addEventListener('resize', arrangeSkills);
});
// --- Live windows: popsupply.com and blossom.benmega.com ---
// Each site loads when its showcase nears the viewport and is drawn at desktop
// width, scaled to fit its window. A narrow window shows the site's own mobile
// layout at full size instead: under 400px wide, or under 600px on phones and
// touch screens, where a scaled-down desktop page is too small to read.
// popsupply.com gets ?internal=1, the site's own switch that marks the visit as
// internal traffic in its analytics.
const smallDevice = matchMedia('(max-width: 767px), (pointer: coarse)');
document.querySelectorAll('.pop-window-view, .live-view').forEach(view => {
  const frame = view.querySelector('.pop-window-frame, .live-frame');
  if (!frame) return;
  const desktopWidth = Number(frame.dataset.width) || 1280;

  const fit = () => {
    const width = view.clientWidth;
    const height = view.clientHeight;
    if (!width || !height) return;
    const siteWidth = width < (smallDevice.matches ? 600 : 400) ? width : desktopWidth;
    const scale = width / siteWidth;
    frame.style.width = `${siteWidth}px`;
    frame.style.height = `${height / scale}px`;
    frame.style.transform = `scale(${scale})`;
  };
  new ResizeObserver(fit).observe(view);
  fit();

  frame.addEventListener('load', () => view.classList.add('is-loaded'));
  new IntersectionObserver(
    (entries, obs) => {
      if (entries.some(entry => entry.isIntersecting)) {
        if (!frame.getAttribute('src')) frame.src = frame.dataset.src;
        obs.disconnect();
      }
    },
    { rootMargin: '300px' }
  ).observe(view);
});

// --- Gallery: swipe to change screenshots ---
// Outside the pageshow handler so that it is bound once only.
(() => {
  const area = document.querySelector('#lightbox .lightbox-img-container');
  if (!area) return;
  let start = null;

  area.addEventListener(
    'touchstart',
    event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    },
    { passive: true }
  );

  area.addEventListener(
    'touchend',
    event => {
      if (!start || event.touches.length) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      start = null;
      // A pinched-in picture is being moved around, not paged.
      if ((window.visualViewport?.scale ?? 1) > 1.05) return;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      document.getElementById(dx < 0 ? 'lightboxNext' : 'lightboxPrev')?.click();
    },
    { passive: true }
  );
})();

// --- Showcase: a screenshot collage opens its card's gallery ---
document.querySelectorAll('[data-open-gallery]').forEach(trigger => {
  trigger.addEventListener('click', () => {
    trigger.closest('.project-card')?.querySelector('.btn-gallery')?.click();
  });
});

// --- Showcase centring ---
// When a scroll comes to rest, the page glides the next showcase in the
// direction the visitor was scrolling to the centre of the screen, if that
// showcase's centre is within half a screen height. Against the scroll
// direction it only corrects an overshoot of up to 80px, so slow,
// notch-by-notch reading is never pulled back. Desktop screens tall enough to
// fit a whole showcase only. Any wheel, key, mouse or touch input cancels the
// glide straight away, and it never starts while the visitor is holding the
// mouse or a finger down, while a gallery or dialog is open, or when the
// visitor prefers reduced motion.
(() => {
  const showcases = [...document.querySelectorAll('#projects .project-card.showcase')];
  if (!showcases.length) return;

  const desktop = matchMedia('(min-width: 1024px) and (min-height: 700px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const lightbox = document.getElementById('lightbox');
  const AHEAD = 0.5; // reach in the scroll direction, share of the screen height
  const BEHIND_PX = 80; // reach against it: corrects a small overshoot only
  const REST_MS = 150; // quiet time that counts as the scroll having stopped

  let restTimer = 0;
  let frame = 0;
  let gliding = false;
  let held = false;
  let lastY = window.scrollY;
  let direction = 0; // 1 down, -1 up, from the visitor's last scroll

  const easeInOutCubic = t =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const cancelGlide = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    gliding = false;
  };

  const glideTo = top => {
    const from = window.scrollY;
    const distance = top - from;
    // Short hops are quick, longer ones take a little more time.
    const duration = Math.min(750, 400 + Math.abs(distance) * 0.9);
    const start = performance.now();
    gliding = true;
    const step = now => {
      const t = Math.min(1, (now - start) / duration);
      window.scrollTo(0, from + distance * easeInOutCubic(t));
      if (t < 1) frame = requestAnimationFrame(step);
      else cancelGlide();
    };
    frame = requestAnimationFrame(step);
  };

  const settle = () => {
    if (gliding || held || !desktop.matches || reducedMotion.matches) return;
    if (document.querySelector('dialog[open]')) return;
    if (lightbox && !lightbox.classList.contains('hidden')) return;

    const middle = window.innerHeight / 2;
    let target = null;
    for (const card of showcases) {
      const box = card.getBoundingClientRect();
      const offset = box.top + box.height / 2 - middle;
      const ahead = direction === 0 || Math.sign(offset) === direction;
      const reach = ahead ? window.innerHeight * AHEAD : BEHIND_PX;
      if (Math.abs(offset) < reach && (target === null || Math.abs(offset) < Math.abs(target))) {
        target = offset;
      }
    }
    if (target !== null && Math.abs(target) > 2) glideTo(window.scrollY + target);
  };

  const scheduleSettle = () => {
    if (gliding) return;
    clearTimeout(restTimer);
    restTimer = setTimeout(settle, REST_MS);
  };

  const interrupt = () => {
    cancelGlide();
    clearTimeout(restTimer);
  };

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      if (!gliding && y !== lastY) direction = Math.sign(y - lastY);
      lastY = y;
      scheduleSettle();
    },
    { passive: true }
  );
  ['wheel', 'keydown'].forEach(type =>
    window.addEventListener(type, interrupt, { passive: true })
  );
  ['mousedown', 'touchstart'].forEach(type =>
    window.addEventListener(type, () => { held = true; interrupt(); }, { passive: true })
  );
  ['mouseup', 'touchend', 'touchcancel'].forEach(type =>
    window.addEventListener(type, () => { held = false; scheduleSettle(); }, { passive: true })
  );
})();
