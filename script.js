// Once only: a page restored from the back/forward cache keeps its listeners.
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
    let lastTrigger = null;
    const imageExtensions = /\.(png|jpe?g|gif|webp|svg)$/i;

    function updateView() {
      imgEl.src = currentImages[currentIndex];
      imgEl.alt = `${titleEl.textContent}, ${currentIndex + 1} of ${currentImages.length}`;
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
        lastTrigger = btn;
        if (closeLightBoxBtn) closeLightBoxBtn.focus();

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

    const isOpen = () => !modal.classList.contains('hidden');

    const go = delta => {
      if (!currentImages.length) return;
      currentIndex = (currentIndex + delta + currentImages.length) % currentImages.length;
      updateView();
    };

    if (nextBtn) nextBtn.addEventListener('click', () => go(1));
    if (prevBtn) prevBtn.addEventListener('click', () => go(-1));

    const closeModal = () => {
      modal.classList.add('hidden');
      if (lastTrigger && document.contains(lastTrigger)) lastTrigger.focus({ preventScroll: true });
      lastTrigger = null;
    };
    if (closeLightBoxBtn) closeLightBoxBtn.addEventListener('click', closeModal);

    // A horizontal swipe moves to the next or previous screenshot. A swipe that
    // ends on the backdrop is not a click on it, so it does not close the box.
    let swipeStart = null;
    let swiped = false;
    modal.addEventListener('pointerdown', event => {
      if (event.pointerType === 'mouse') return;
      swipeStart = { x: event.clientX, y: event.clientY };
      swiped = false;
    });
    modal.addEventListener('pointerup', event => {
      if (!swipeStart) return;
      const dx = event.clientX - swipeStart.x;
      const dy = event.clientY - swipeStart.y;
      swipeStart = null;
      // A pinched-in picture is being moved around, not paged.
      if ((window.visualViewport?.scale ?? 1) > 1.05) return;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        swiped = true;
        go(dx < 0 ? 1 : -1);
      }
    });
    modal.addEventListener('pointercancel', () => {
      swipeStart = null;
    });
    if (backdrop) {
      backdrop.addEventListener('click', () => {
        if (swiped) {
          swiped = false;
          return;
        }
        closeModal();
      });
    }

    // The page stays put behind the box: no wheel scrolling, and the arrow
    // keys move between screenshots instead of pages.
    modal.addEventListener('wheel', event => event.preventDefault(), { passive: false });
    document.addEventListener('keydown', event => {
      if (!isOpen()) return;
      if (event.key === 'ArrowRight') go(1);
      else if (event.key === 'ArrowLeft') go(-1);
      else if (event.key === 'Escape') closeModal();
      else if (!['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
    });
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
}, { once: true });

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

  // The site ignores the pointer until it is clicked, so a wheel over it turns
  // the page; it lets go again when the pointer leaves. Touch screens and
  // narrow windows show a tap-to-open link over the site instead.
  view.addEventListener('click', event => {
    if (event.target.closest('.window-tap')) return;
    view.classList.add('is-interactive');
  });
  view.addEventListener('pointerleave', () => view.classList.remove('is-interactive'));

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

// --- Pages ---
// The page snaps to the hero, each showcase and each skills category (CSS
// scroll-snap in styles.css), so a swipe, wheel notch or arrow key moves one
// page on any device. This code follows along: it numbers the page in each
// section's title bar, spotlights the showcase in view and turns the skills
// cylinder to the category in view.
const root = document.documentElement;
// Height of the section title bar that stays at the top of the screen.
const barHeight = () => parseFloat(getComputedStyle(root).getPropertyValue('--bar')) || 0;

// --- Wheel: one notch is enough to turn the page ---
// A notched mouse wheel in Chrome already goes to the next page. Wheels that
// send small, precise steps (trackpads, and mice in some browsers) can leave
// the page springing back to the page it was on. When a wheel gesture ends
// with the page back where it started, this turns it one page in the wheel's
// direction (a programmatic scroll goes to the next snap stop in its direction).
(() => {
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const lightbox = document.getElementById('lightbox');
  const QUIET_MS = 200; // no wheel events for this long ends the gesture
  let startY = null;
  let total = 0;
  let timer = 0;

  // Where the page last came to rest. The browser scrolls before a wheel
  // listener hears about the wheel, so the gesture's starting point has to be
  // remembered from before it.
  let restY = window.scrollY;
  let restTimer = 0;
  const markRest = () => {
    if (startY === null) restY = window.scrollY;
  };
  window.addEventListener('scrollend', markRest);
  window.addEventListener(
    'scroll',
    () => {
      clearTimeout(restTimer);
      restTimer = setTimeout(markRest, 150);
    },
    { passive: true }
  );

  const atRest = () =>
    new Promise(resolve => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.removeEventListener('scrollend', finish);
        resolve();
      };
      window.addEventListener('scrollend', finish, { once: true });
      setTimeout(finish, 450); // browsers without scrollend, or nothing moving
    });

  const settle = async () => {
    const from = startY;
    const direction = Math.sign(total);
    const far = Math.abs(total);
    startY = null;
    total = 0;
    await atRest();
    if (startY !== null) return; // a new gesture began meanwhile
    if (!direction || far < 8 || Math.abs(window.scrollY - from) > 2) return;
    if (lightbox && !lightbox.classList.contains('hidden')) return;
    if (document.querySelector('dialog[open]')) return;
    window.scrollBy({ top: direction * 60, behavior: 'smooth' });
  };

  window.addEventListener(
    'wheel',
    event => {
      if (!pointer.matches || event.ctrlKey || event.defaultPrevented) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      // A wheel over a live site the visitor clicked into scrolls that site.
      if (event.target.closest?.('.is-interactive')) return;
      if (startY === null) startY = restY;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      total += event.deltaY * unit;
      clearTimeout(timer);
      timer = setTimeout(settle, QUIET_MS);
    },
    { passive: true }
  );
})();

// --- Showcases: page number and spotlight ---
// Spotlight (desktop screens tall enough to fit a whole showcase, and never
// when the visitor prefers reduced motion): the showcase nearest the middle of
// the screen is shown at full size and brightness; the others shrink a little
// and dim, in step with the scroll, so the page always focuses on one piece.
(() => {
  const projects = document.getElementById('projects');
  const showcases = [...document.querySelectorAll('#projects .project-card.showcase')];
  if (!projects || !showcases.length) return;
  const counter = projects.querySelector('.page-count-current');

  const desktop = matchMedia('(min-width: 1024px) and (min-height: 700px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const MIN_SCALE = 0.9; // size of a showcase a full screen away from the middle
  const MAX_DIM = 0.55; // how dark a showcase a full screen away from the middle gets

  const dims = showcases.map(card => {
    const dim = document.createElement('span');
    dim.className = 'showcase-dim';
    dim.setAttribute('aria-hidden', 'true');
    card.appendChild(dim);
    return dim;
  });

  let frame = 0;
  let focused = null;

  const smoothstep = x => {
    const t = Math.min(1, Math.max(0, x));
    return t * t * (3 - 2 * t);
  };

  const paint = () => {
    frame = 0;
    const on = desktop.matches && !reducedMotion.matches;
    projects.classList.toggle('spotlight', on);
    // The middle of the screen below the title bar, where a showcase rests.
    const middle = (barHeight() + window.innerHeight) / 2;
    let nearest = 0;
    let nearestDistance = Infinity;
    showcases.forEach((card, i) => {
      // Undo the card's own scale, so it does not feed back into itself.
      const box = card.getBoundingClientRect();
      const scale = parseFloat(card.style.scale) || 1;
      const height = box.height / scale;
      const distance = Math.abs(box.top + box.height / 2 - middle);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = i;
      }
      if (on) {
        // 0 when centred, 1 once the card's centre is a card-height away.
        const away = smoothstep(distance / (height * 0.9));
        card.style.scale = (1 - (1 - MIN_SCALE) * away).toFixed(4);
        dims[i].style.opacity = (MAX_DIM * away).toFixed(3);
      } else {
        card.style.scale = '';
        dims[i].style.opacity = '';
      }
    });
    if (counter) counter.textContent = nearest + 1;
    const next = on && nearestDistance < window.innerHeight * 0.3 ? showcases[nearest] : null;
    if (next !== focused) {
      focused?.classList.remove('is-focused');
      next?.classList.add('is-focused');
      focused = next;
    }
  };

  const request = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  desktop.addEventListener('change', request);
  reducedMotion.addEventListener('change', request);
  request();
})();

// --- Skills: one category per page ---
// The cylinder's stage holds still while the page scrolls through the track
// behind it, one snap stop per category. The scroll's progress through the
// track picks the category: it lights up (the others fade with distance) and,
// when the cylinder is taller than the screen, the cylinder moves to keep it
// in the middle, never past its own ends. The stops are one band height apart
// (--skill-step), so on a phone the cylinder moves with the finger.
(() => {
  const track = document.querySelector('.skills-track');
  const win = document.querySelector('.skills-window');
  const cylinder = document.querySelector('.skills-cylinder');
  const bands = [...document.querySelectorAll('.skill-band')];
  if (!track || !win || !cylinder || !bands.length) return;
  const counter = document.querySelector('#skills .page-count-current');

  let step = 160;
  let centres = [];
  let frame = 0;

  const paint = () => {
    frame = 0;
    const last = bands.length - 1;
    const progress = Math.min(last, Math.max(0, -track.getBoundingClientRect().top / step));
    bands.forEach((band, i) => {
      band.style.setProperty('--focus', Math.max(0, 1 - Math.abs(i - progress)).toFixed(3));
    });

    const room = win.clientHeight;
    const height = cylinder.offsetHeight;
    let y;
    if (height <= room) {
      y = (room - height) / 2;
    } else {
      const i = Math.floor(progress);
      const centre = centres[i] + ((centres[Math.min(last, i + 1)] ?? centres[i]) - centres[i]) * (progress - i);
      y = Math.min(0, Math.max(room - height, room / 2 - centre));
    }
    cylinder.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    win.classList.toggle('fade-top', y < -1);
    win.classList.toggle('fade-bottom', y + height > room + 1);
    if (counter) counter.textContent = Math.round(progress) + 1;
  };

  const request = () => {
    if (!frame) frame = requestAnimationFrame(paint);
  };

  const measure = () => {
    const heights = bands.map(band => band.offsetHeight);
    const average = heights.reduce((sum, h) => sum + h, 0) / heights.length;
    step = Math.round(Math.min(240, Math.max(120, average)));
    track.style.setProperty('--skill-step', `${step}px`);
    centres = bands.map(band => band.offsetTop + band.offsetHeight / 2);
    request();
  };

  cylinder.classList.add('is-paged');
  const resizes = new ResizeObserver(measure);
  resizes.observe(cylinder);
  resizes.observe(win);
  window.addEventListener('scroll', request, { passive: true });
  measure();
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

// --- Tech icons: named for screen readers ---
// A project's stack icons carry their name in a tooltip only, which screen
// readers and touch screens never show. A skills chip already says the name
// next to its icon, so there the icon is left out instead.
document.querySelectorAll('i.tag-icon[title]').forEach(icon => {
  if (icon.closest('.chip')) {
    icon.setAttribute('aria-hidden', 'true');
  } else {
    icon.setAttribute('role', 'img');
    icon.setAttribute('aria-label', icon.title);
  }
});
