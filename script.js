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
// width, scaled to fit its window; a window narrower than 400px shows the
// site's own mobile layout at full size. popsupply.com gets ?internal=1, the
// site's own switch that marks the visit as internal traffic in its analytics.
document.querySelectorAll('.pop-window-view, .live-view').forEach(view => {
  const frame = view.querySelector('.pop-window-frame, .live-frame');
  if (!frame) return;
  const desktopWidth = Number(frame.dataset.width) || 1280;

  const fit = () => {
    const width = view.clientWidth;
    const height = view.clientHeight;
    if (!width || !height) return;
    const siteWidth = width < 400 ? width : desktopWidth;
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

// --- Showcase: a screenshot collage opens its card's gallery ---
document.querySelectorAll('[data-open-gallery]').forEach(trigger => {
  trigger.addEventListener('click', () => {
    trigger.closest('.project-card')?.querySelector('.btn-gallery')?.click();
  });
});

// --- Showcase spotlight and centring ---
// Desktop screens tall enough to fit a whole showcase only, and never when the
// visitor prefers reduced motion.
//
// Spotlight: the showcase nearest the middle of the screen is shown at full
// size and brightness; the others shrink a little and dim, in step with the
// scroll, so the page always focuses on one piece.
//
// Centring: when the visitor stops scrolling, the page glides on to the next
// showcase in the direction they were scrolling if its centre is within 80% of
// a screen height, so one wheel notch is enough to move to the next piece. A
// small nudge the other way (under 15% of the screen) springs back to the
// showcase that was centred. The glide is a critically damped spring that
// picks up the scroll's own speed, so it carries on from the wheel's motion
// instead of stopping and starting again. Any wheel, key, mouse or touch input
// cancels the glide straight away, and it never starts while the mouse or a
// finger is held down or while a gallery or dialog is open.
(() => {
  const projects = document.getElementById('projects');
  const showcases = [...document.querySelectorAll('#projects .project-card.showcase')];
  if (!projects || !showcases.length) return;

  const desktop = matchMedia('(min-width: 1024px) and (min-height: 700px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const lightbox = document.getElementById('lightbox');

  const AHEAD = 0.8; // reach in the scroll direction, share of the screen height
  const BEHIND = 0.15; // reach against it, share of the screen height
  const REST_MS = 120; // quiet time that counts as a scroll (keys, scrollbar) having stopped
  const WHEEL_QUIET_MS = 70; // quiet time after the last wheel event before taking over
  const STIFFNESS = 9; // spring's natural frequency, rad/s: ~0.5s to settle
  const MIN_SCALE = 0.9; // size of a showcase a full screen away from the middle
  const MAX_DIM = 0.55; // how dark a showcase a full screen away from the middle gets

  const enabled = () => desktop.matches && !reducedMotion.matches;

  // --- Spotlight ---
  const dims = showcases.map(card => {
    const dim = document.createElement('span');
    dim.className = 'showcase-dim';
    dim.setAttribute('aria-hidden', 'true');
    card.appendChild(dim);
    return dim;
  });

  let paintFrame = 0;
  let focused = null;

  const smoothstep = x => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
  };

  const paint = () => {
    paintFrame = 0;
    const on = enabled();
    projects.classList.toggle('spotlight', on);
    if (!on) {
      showcases.forEach((card, i) => {
        card.style.scale = '';
        dims[i].style.opacity = '';
        card.classList.remove('is-focused');
      });
      focused = null;
      return;
    }
    const middle = window.innerHeight / 2;
    let nearest = null;
    let nearestDistance = Infinity;
    showcases.forEach((card, i) => {
      // Undo the card's own scale, so it does not feed back into itself.
      const box = card.getBoundingClientRect();
      const scale = parseFloat(card.style.scale) || 1;
      const height = box.height / scale;
      const centre = box.top + box.height / 2;
      const distance = Math.abs(centre - middle);
      // 0 when centred, 1 once the card's centre is a card-height away.
      const away = smoothstep(distance / (height * 0.9));
      card.style.scale = (1 - (1 - MIN_SCALE) * away).toFixed(4);
      dims[i].style.opacity = (MAX_DIM * away).toFixed(3);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = card;
      }
    });
    const next = nearestDistance < window.innerHeight * 0.3 ? nearest : null;
    if (next !== focused) {
      focused?.classList.remove('is-focused');
      next?.classList.add('is-focused');
      focused = next;
    }
  };

  const requestPaint = () => {
    if (!paintFrame) paintFrame = requestAnimationFrame(paint);
  };

  // --- Centring ---
  let restTimer = 0;
  let glideFrame = 0;
  let gliding = false;
  let held = false;
  let lastY = window.scrollY;
  let direction = 0; // 1 down, -1 up, from the visitor's last scroll
  let wheelPending = false; // a wheel's quiet timer is running
  const samples = []; // recent [time, scrollY] pairs, for the scroll's speed

  const velocity = () => {
    const now = performance.now();
    while (samples.length && now - samples[0][0] > 100) samples.shift();
    if (samples.length < 2) return 0;
    const [t0, y0] = samples[0];
    const [t1, y1] = samples[samples.length - 1];
    if (now - t1 > 60 || t1 === t0) return 0;
    return ((y1 - y0) / (t1 - t0)) * 1000; // px per second
  };

  const cancelGlide = () => {
    if (glideFrame) cancelAnimationFrame(glideFrame);
    glideFrame = 0;
    gliding = false;
  };

  const glideTo = (top, v0) => {
    cancelGlide();
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const target = Math.max(0, Math.min(max, top));
    const from = window.scrollY;
    const d = from - target; // displacement from the target
    if (Math.abs(d) < 1) return;
    // Carry the scroll's speed into the glide, but only a little of it when it
    // heads away from the target, so an overshoot comes back gently.
    const away = Math.sign(v0) === Math.sign(d);
    v0 = Math.max(-1, Math.min(1, v0 / (away ? 500 : 3000))) * (away ? 500 : 3000);
    const w = STIFFNESS;
    const start = performance.now();
    let expected = from;
    gliding = true;

    const step = now => {
      // A scroll the page did not make (a scrollbar drag, a wheel over an
      // embedded site) hands control back to the visitor.
      if (Math.abs(window.scrollY - expected) > 3) {
        cancelGlide();
        return;
      }
      const t = (now - start) / 1000;
      const decay = Math.exp(-w * t);
      const x = (d + (v0 + w * d) * t) * decay;
      const v = (v0 - w * (v0 + w * d) * t) * decay;
      if (Math.abs(x) < 0.5 && Math.abs(v) < 20) {
        window.scrollTo({ top: target, behavior: 'instant' });
        cancelGlide();
        return;
      }
      expected = Math.round(target + x);
      window.scrollTo({ top: expected, behavior: 'instant' });
      expected = window.scrollY;
      glideFrame = requestAnimationFrame(step);
    };
    glideFrame = requestAnimationFrame(step);
  };

  const settle = () => {
    restTimer = 0;
    wheelPending = false;
    if (gliding || held || !enabled()) return;
    if (document.querySelector('dialog[open]')) return;
    if (lightbox && !lightbox.classList.contains('hidden')) return;

    const v = velocity();
    const heading = Math.abs(v) > 30 ? Math.sign(v) : direction;
    const middle = window.innerHeight / 2;
    let target = null;
    for (const card of showcases) {
      const box = card.getBoundingClientRect();
      const offset = box.top + box.height / 2 - middle;
      const ahead = heading === 0 || Math.sign(offset) === heading;
      const reach = window.innerHeight * (ahead ? AHEAD : BEHIND);
      if (Math.abs(offset) < reach && (target === null || Math.abs(offset) < Math.abs(target))) {
        target = offset;
      }
    }
    if (target !== null && Math.abs(target) > 2) glideTo(window.scrollY + target, v);
  };

  const scheduleSettle = ms => {
    clearTimeout(restTimer);
    restTimer = setTimeout(settle, ms);
  };

  const interrupt = () => {
    cancelGlide();
    clearTimeout(restTimer);
    restTimer = 0;
    wheelPending = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      requestPaint();
      if (gliding) return;
      const y = window.scrollY;
      if (y !== lastY) direction = Math.sign(y - lastY);
      lastY = y;
      samples.push([performance.now(), y]);
      if (samples.length > 12) samples.shift();
      // A wheel scroll is picked up by the wheel's timer, mid-motion. Other
      // scrolls wait for the page to come to rest.
      if (!wheelPending) scheduleSettle(REST_MS);
    },
    { passive: true }
  );
  window.addEventListener(
    'wheel',
    () => {
      interrupt();
      wheelPending = true;
      scheduleSettle(WHEEL_QUIET_MS);
    },
    { passive: true }
  );
  window.addEventListener('keydown', interrupt, { passive: true });
  ['mousedown', 'touchstart'].forEach(type =>
    window.addEventListener(type, () => { held = true; interrupt(); }, { passive: true })
  );
  ['mouseup', 'touchend', 'touchcancel'].forEach(type =>
    window.addEventListener(type, () => { held = false; scheduleSettle(REST_MS); }, { passive: true })
  );
  window.addEventListener('resize', requestPaint, { passive: true });
  desktop.addEventListener('change', requestPaint);
  reducedMotion.addEventListener('change', requestPaint);
  requestPaint();
})();

// --- Skills bands ---
// Each band's chips sit in one row that scrolls sideways when it is wider than
// the band. The edges fade where there is more to see, and a mouse can drag
// the row as well as scroll it.
document.querySelectorAll('.band-scroller').forEach(scroller => {
  const update = () => {
    const max = scroller.scrollWidth - scroller.clientWidth;
    scroller.classList.toggle('scrollable', max > 1);
    scroller.classList.toggle('fade-start', scroller.scrollLeft > 1);
    scroller.classList.toggle('fade-end', scroller.scrollLeft < max - 1);
  };
  scroller.addEventListener('scroll', update, { passive: true });
  const resizes = new ResizeObserver(update);
  resizes.observe(scroller);
  if (scroller.firstElementChild) resizes.observe(scroller.firstElementChild);
  update();

  let dragStart = null;
  scroller.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (!scroller.classList.contains('scrollable')) return;
    dragStart = { x: event.clientX, left: scroller.scrollLeft, moved: false };
  });
  scroller.addEventListener('pointermove', event => {
    if (!dragStart) return;
    const dx = event.clientX - dragStart.x;
    if (!dragStart.moved && Math.abs(dx) < 4) return;
    if (!dragStart.moved) {
      dragStart.moved = true;
      scroller.setPointerCapture(event.pointerId);
      scroller.classList.add('dragging');
    }
    scroller.scrollLeft = dragStart.left - dx;
  });
  const endDrag = () => {
    dragStart = null;
    scroller.classList.remove('dragging');
  };
  scroller.addEventListener('pointerup', endDrag);
  scroller.addEventListener('pointercancel', endDrag);
});
