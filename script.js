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
