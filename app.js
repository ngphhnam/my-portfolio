// ==========================================
// 1. THREE.JS BRUTALIST 3D BACKGROUND ENGINE
// ==========================================
(function initThreeScene() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 1.5, 11);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Colors
  let wireColor = 0x0d0d0d;
  let accentColor = 0xd2ff00;

  // Main Group
  const group = new THREE.Group();
  scene.add(group);

  // Geometries to cycle through
  const geometries = {
    ICOSAHEDRON: new THREE.IcosahedronGeometry(3.2, 1),
    TORUSKNOT: new THREE.TorusKnotGeometry(2.2, 0.65, 96, 14),
    OCTAHEDRON: new THREE.OctahedronGeometry(3.3, 0)
  };
  const shapeOrder = ['ICOSAHEDRON', 'TORUSKNOT', 'OCTAHEDRON'];
  let shapeIndex = 0;

  // Outer Wireframe Mesh
  const wireMaterial = new THREE.MeshBasicMaterial({
    color: wireColor,
    wireframe: true,
    transparent: true,
    opacity: 0.22
  });
  const mainMesh = new THREE.Mesh(geometries.ICOSAHEDRON, wireMaterial);
  mainMesh.position.set(3.4, 0.2, -1);
  group.add(mainMesh);

  // Inner Accent Core
  const coreMaterial = new THREE.MeshBasicMaterial({
    color: accentColor,
    wireframe: true,
    transparent: true,
    opacity: 0.55
  });
  const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 0), coreMaterial);
  coreMesh.position.copy(mainMesh.position);
  group.add(coreMesh);

  // Architectural Brutalist Wave Grid (deforms on mouse move)
  const waveGeo = new THREE.PlaneGeometry(46, 28, 36, 24);
  const waveMat = new THREE.MeshBasicMaterial({
    color: 0x0d0d0d,
    wireframe: true,
    transparent: true,
    opacity: 0.13
  });
  const waveMesh = new THREE.Mesh(waveGeo, waveMat);
  waveMesh.rotation.x = -Math.PI / 2.3;
  waveMesh.position.set(0, -4.4, -2);
  scene.add(waveMesh);
  const waveBaseZ = Float32Array.from(waveGeo.attributes.position.array);

  // Floating 3D Particles
  const particleCount = 180;
  const particleGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount * 3; i += 3) {
    positions[i] = (Math.random() - 0.5) * 28;
    positions[i + 1] = (Math.random() - 0.5) * 18;
    positions[i + 2] = (Math.random() - 0.5) * 18;
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xff3b00,
    size: 0.11,
    transparent: true,
    opacity: 0.65
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // Interaction State
  const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  let scrollRatio = 0;
  let spinBoost = 0;

  window.addEventListener('mousemove', (e) => {
    mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.targetY = -(e.clientY / window.innerHeight) * 2 + 1;
  });

  window.addEventListener('scroll', () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    scrollRatio = maxScroll > 0 ? window.scrollY / maxScroll : 0;
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // HUD Controls
  const shapeBtn = document.getElementById('shapeBtn');
  if (shapeBtn) {
    shapeBtn.addEventListener('click', () => {
      shapeIndex = (shapeIndex + 1) % shapeOrder.length;
      const key = shapeOrder[shapeIndex];
      mainMesh.geometry = geometries[key];
      shapeBtn.textContent = `SHAPE: ${key}`;
      spinBoost = 0.08;
    });
  }

  const spinBtn = document.getElementById('spinBtn');
  if (spinBtn) {
    spinBtn.addEventListener('click', () => {
      spinBoost = 0.14;
    });
  }

  // Expose theme sync for Three.js colors
  window.syncThreeTheme = (mode) => {
    if (mode === 'dark') {
      wireMaterial.color.setHex(0xf4f3ee);
      wireMaterial.opacity = 0.25;
      coreMaterial.color.setHex(0xd2ff00);
      waveMat.color.setHex(0xf4f3ee);
      waveMat.opacity = 0.18;
    } else if (mode === 'orange') {
      wireMaterial.color.setHex(0x0d0d0d);
      coreMaterial.color.setHex(0xff3b00);
      waveMat.color.setHex(0x0d0d0d);
    } else {
      wireMaterial.color.setHex(0x0d0d0d);
      wireMaterial.opacity = 0.22;
      coreMaterial.color.setHex(0xd2ff00);
      waveMat.color.setHex(0x0d0d0d);
      waveMat.opacity = 0.13;
    }
  };

  // FPS Counter
  const fpsEl = document.getElementById('fpsCounter');
  let frames = 0;
  let lastTime = performance.now();

  function animate() {
    requestAnimationFrame(animate);

    // Smooth mouse parallax
    mouse.x += (mouse.targetX - mouse.x) * 0.05;
    mouse.y += (mouse.targetY - mouse.y) * 0.05;

    // Decay spin boost
    spinBoost *= 0.95;

    mainMesh.rotation.x += 0.003 + spinBoost;
    mainMesh.rotation.y += 0.005 + spinBoost;

    coreMesh.rotation.x -= 0.006 + spinBoost * 0.8;
    coreMesh.rotation.y -= 0.004 + spinBoost * 0.8;

    particles.rotation.y += 0.0008;

    // Interactive Wave Deformation reacting to mouse
    const posAttr = waveGeo.attributes.position;
    const t = performance.now() * 0.0015;
    for (let i = 0; i < posAttr.count; i++) {
      const ix = i * 3;
      const vx = waveBaseZ[ix];
      const vy = waveBaseZ[ix + 1];
      const dx = vx - mouse.x * 10;
      const dy = vy - mouse.y * 6;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const ripple = Math.sin(dist * 0.7 - t * 2.4) * Math.max(0, 1.8 - dist * 0.12);
      const ambient = Math.sin(vx * 0.35 + t) * 0.35 + Math.cos(vy * 0.35 + t) * 0.35;
      posAttr.setZ(i, ambient + ripple);
    }
    posAttr.needsUpdate = true;

    // Camera parallax + scroll shift
    camera.position.x = mouse.x * 0.9;
    camera.position.y = 1.5 + mouse.y * 0.6 - scrollRatio * 2.5;
    camera.lookAt(0, -scrollRatio * 1.2, 0);

    renderer.render(scene, camera);

    // Update FPS display every 500ms
    frames++;
    const now = performance.now();
    if (now - lastTime >= 500 && fpsEl) {
      const fps = Math.round((frames * 1000) / (now - lastTime));
      fpsEl.textContent = `${fps} FPS`;
      frames = 0;
      lastTime = now;
    }
  }

  animate();
})();

// ==========================================
// 2. UI INTERACTIONS, CLOCK, COPY & FILTERS
// ==========================================
(function initUI() {
  // Live HCMC Clock
  const clockEl = document.getElementById('liveClock');
  function updateClock() {
    if (!clockEl) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-GB', {
      hour12: false,
      timeZone: 'Asia/Ho_Chi_Minh'
    });
    clockEl.textContent = `HCM ${timeStr}`;
  }
  updateClock();
  setInterval(updateClock, 1000);

  // Scroll Progress Bar
  const progressBar = document.getElementById('scrollProgress');
  window.addEventListener('scroll', () => {
    if (!progressBar) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
    progressBar.style.width = `${pct}%`;
  });

  // Theme Mode Toggle (LIME -> ORANGE -> DARK)
  const themeBtn = document.getElementById('themeToggle');
  const modes = ['lime', 'orange', 'dark'];
  let currentMode = 0;

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      currentMode = (currentMode + 1) % modes.length;
      const mode = modes[currentMode];
      document.body.classList.remove('mode-orange', 'mode-dark');
      if (mode === 'orange') document.body.classList.add('mode-orange');
      if (mode === 'dark') document.body.classList.add('mode-dark');
      themeBtn.textContent = `MODE: ${mode.toUpperCase()}`;
      if (window.syncThreeTheme) window.syncThreeTheme(mode);
    });
  }

  // Copy to Clipboard + Toast
  const toastEl = document.getElementById('brutalToast');
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.getAttribute('data-copy');
      try {
        await navigator.clipboard.writeText(value);
        showToast(`COPIED: ${value}`);
      } catch {
        showToast(`VALUE: ${value}`);
      }
    });
  });

  // Expand / Collapse Experience Details
  document.querySelectorAll('.toggle-exp').forEach((btn) => {
    btn.addEventListener('click', () => {
      const card = btn.closest('.exp-card');
      const details = card.querySelector('.exp-details');
      const isCollapsed = details.classList.toggle('collapsed');
      btn.setAttribute('aria-expanded', String(!isCollapsed));
      btn.textContent = isCollapsed ? 'SHOW DETAILS +' : 'HIDE DETAILS −';
    });
  });

  // Project Filter
  const filterBtns = document.querySelectorAll('[data-filter]');
  const projectCards = document.querySelectorAll('.project-card');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.getAttribute('data-filter');

      projectCards.forEach((card) => {
        const categories = card.getAttribute('data-category') || '';
        if (filter === 'all' || categories.includes(filter)) {
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
        }
      });
    });
  });

  // ==========================================
  // 3. 3D TILT + SPOTLIGHT + MAGNETIC HOVER
  // ==========================================
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (!isTouch) {
    // Custom Cursor
    const cursor = document.createElement('div');
    cursor.className = 'custom-cursor';
    document.body.appendChild(cursor);

    window.addEventListener('mousemove', (e) => {
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
    });

    document.querySelectorAll('a, button, .wipe-name, .skill-tags span').forEach((el) => {
      el.addEventListener('mouseenter', () => cursor.classList.add('active'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('active'));
    });

    // 3D Card Tilt & Spotlight Tracking
    document.querySelectorAll('.brutal-box').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const rx = ((y / rect.height) - 0.5) * -6;
        const ry = ((x / rect.width) - 0.5) * 6;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translate(-3px, -3px)`;
      });

      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });

    // Magnetic Pull on Primary Buttons
    document.querySelectorAll('.brutal-btn').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
        btn.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  // ==========================================
  // 4. PROJECT DETAIL MODAL & IMAGE GALLERY
  // ==========================================
  const PROJECT_DATA = {
    kientrucviet: {
      code: 'P_01 // KIEN TRUC VIET',
      period: 'WORDPRESS',
      category: 'CORPORATE / ARCHITECTURE',
      title: 'Kiến Trúc Việt — Corporate Website',
      desc: 'Corporate showcase and portfolio website for Kiến Trúc Việt, highlighting architectural design, interior projects, construction capabilities, and direct client consultation.',
      features: [
        'Custom WordPress templates tailored for architectural & interior design showcases.',
        'Structured project portfolio with categorized galleries and detail pages.',
        'Integrated consultation & quotation request forms for prospective clients.',
        'SEO-optimized markup and responsive layout across desktop, tablet, and mobile.'
      ],
      tech: ['WordPress', 'Custom Theme', 'ACF', 'SEO', 'Responsive UI'],
      live: 'https://kientrucviet.vn/',
      github: '',
      images: [
        './images/kientrucviet-1.jpg',
        './images/kientrucviet-2.jpg',
        './images/kientrucviet-3.jpg'
      ]
    },
    ruousi: {
      code: 'P_02 // RUOUSI.VN',
      period: 'WORDPRESS',
      category: 'WHOLESALE E-COMMERCE',
      title: 'Rượu Sỉ — Wholesale E-Commerce',
      desc: 'WordPress & WooCommerce corporate e-commerce platform for Rượu Sỉ, enabling customers and B2B partners to browse imported wines and spirits, compare wholesale/retail options, and place inquiries.',
      features: [
        'WooCommerce product catalog with category, origin, and price-range filtering.',
        'Optimized wholesale/retail ordering and quick consultation workflows.',
        'SEO product schema, fast image loading, and page caching optimization.',
        'Mobile-first storefront design for seamless browsing.'
      ],
      tech: ['WordPress', 'WooCommerce', 'Elementor', 'SEO', 'Caching'],
      live: 'https://ruousi.vn/',
      github: '',
      images: [
        './images/ruousi-1.jpg',
        './images/ruousi-2.jpg',
        './images/ruousi-3.jpg'
      ]
    },
    africa: {
      code: 'P_03 // AFRICA & AFRICA WEB',
      period: '04/2026 – NOW',
      category: 'ERP & WEB PORTAL',
      title: 'Africa Sales, Debt & Web Platform',
      desc: 'Enterprise management portal and modern web storefront built for tracking customer debt reconciliation (CongNo), payment schedules, order fulfillment, and financial reporting.',
      features: [
        'Detailed customer debt tracking and multi-stage payment reconciliation.',
        'Automated Excel financial report generation for accounting and auditing teams.',
        'High-speed public web storefront built with Astro integrated with backend APIs.',
        'Optimized SQL Server stored procedures for large-scale transaction queries.'
      ],
      tech: ['ASP.NET', 'Astro', 'SQL Server', 'JavaScript', 'REST API'],
      live: 'https://vandamafrica.netlify.app/',
      github: '',
      images: [
        './images/africa-1.png'
      ]
    },
    dieunha: {
      code: 'P_04 // DIEUNHA CASHEW',
      period: '2026',
      category: 'FULLSTACK & MOBILE E-COMMERCE',
      title: 'DieuNha Cashew E-Commerce (dieunha.store)',
      desc: 'End-to-end specialty cashew e-commerce ecosystem comprising a Next.js storefront, a TypeScript Express + Prisma/PostgreSQL REST API, and a React Native Admin mobile app with instant Firebase push notifications.',
      features: [
        'Modern responsive storefront built with Next.js 16, React 19, and Tailwind CSS v4.',
        'RESTful API backend using Express, TypeScript, Prisma ORM, and PostgreSQL with JWT & Helmet security.',
        'React Native Admin app (iOS & Android) integrated with Firebase Cloud Messaging for real-time order alerts.',
        'Complete product catalog, cart, checkout, and admin order-fulfillment workflows.'
      ],
      tech: ['Next.js', 'React', 'TypeScript', 'Node.js (Express)', 'Prisma', 'PostgreSQL', 'React Native', 'Firebase'],
      live: 'https://dieunha.store',
      github: '',
      images: [
        './images/dieunha-1.png',
        './images/dieunha-2.png'
      ]
    },
    bewaco: {
      code: 'P_05 // BEWACO & NAWARUCO',
      period: '04/2026 – NOW',
      category: 'WATER UTILITY ERP',
      title: 'BEWACO & NAWARUCO Utility Systems',
      desc: 'Enterprise water-utility management platforms serving regional water supply companies. Handles customer contracts, periodic water meter indexing, billing cycles, and payment tracking.',
      features: [
        'Water meter reading management, consumption calculation, and automated monthly billing.',
        'Customer contract lifecycle, tariff configuration, and overdue payment tracking.',
        'Containerized deployment pipeline using Docker & Docker Compose.',
        'Automated asset bundling and configuration management.'
      ],
      tech: ['ASP.NET Core', 'SQL Server', 'Docker', 'Gulp', 'JavaScript'],
      live: '',
      github: '',
      images: [
        './images/bewaco-1.png',
        './images/bewaco-2.png'
      ]
    },
    phuhoafresh: {
      code: 'P_06 // PHUHOAFRESH ERP',
      period: '06/2025 – 03/2026',
      category: 'ENTERPRISE / ERP',
      title: 'PhuHoaFresh ERP System',
      desc: 'Developed a comprehensive ERP system at HIAI Company (team of 15) for business management, featuring modules for inventory, sales, and accounting designed with a modern, scalable architecture.',
      features: [
        'Designed and implemented the accounting module for financial transactions, reporting, and reconciliation.',
        'Built full-stack inventory and sales workflows using Next.js, Shadcn UI, and Node.js (Express) with PostgreSQL.',
        'Set up and managed Jenkins CI/CD pipelines to automate build, test, and deployment processes.',
        'Configured and deployed the application on a self-hosted server, optimizing for performance and scalability.',
        'Managed task assignments and conducted code reviews to maintain code quality.'
      ],
      tech: ['Next.js', 'Shadcn UI', 'Node.js (Express)', 'PostgreSQL', 'Jenkins (CI/CD)'],
      live: '',
      github: '',
      images: [
        './images/phf-1.jpg',
        './images/phf-2.jpg',
        './images/phf-3.jpg',
        './images/phf-4.jpg',
        './images/phf-5.jpg',
        './images/phf-6.jpg',
        './images/phf-7.jpg'
      ]
    },
    speaking: {
      code: 'P_07 // AI IELTS SPEAKING',
      period: '10/2025 – 01/2026',
      category: 'AI & SPEECH',
      title: 'AI IELTS Speaking Practice Website',
      desc: 'Built an AI-powered IELTS Speaking practice website that helps learners improve their speaking skills through real-time speech recognition, automated scoring, and personalized feedback.',
      features: [
        'Real-time speech-to-text processing using modern Speech Recognition APIs.',
        'Automated scoring engine based on official IELTS band descriptors (Pronunciation, Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy).',
        'AI-generated model answers and personalized improvement tips for every practice session.',
        'Realistic IELTS-style speaking simulations with accurate timing (Part 1, Part 2 cue cards, Part 3 discussion).',
        'Progress tracking dashboard with visual charts to show score improvement over time.'
      ],
      tech: ['Next.js', 'React.js', 'Node.js (Express)', 'PostgreSQL', 'Speech Recognition APIs', 'AI/LLM APIs', 'Tailwind CSS', 'Docker'],
      live: 'https://speaking-practice.ddns.net',
      github: 'https://github.com/ngphhnam/speaking-ui',
      images: [
        './images/speaking-1.png',
        './images/speaking-2.png'
      ]
    },
    quizlearn: {
      code: 'P_08 // QUIZLEARN FLASHCARDS',
      period: '12/2024 – 04/2025',
      category: 'EDTECH / FULLSTACK',
      title: 'QuizLearn Flashcards Platform',
      desc: 'Developed QuizLearn, a modern web app that helps users create, organize, and study flashcards efficiently. Supports multiple study modes and progress tracking to keep learners motivated.',
      features: [
        'Create and manage folders, flashcard sets, and customize study materials.',
        'Multiple interactive study modes: multiple-choice, write-in (type the answer), and yes/no (true/false).',
        'Secure user authentication, session management, and role-based access control (RBAC).',
        'Learning progress tracking system that saves unfinished sessions for instant resume.',
        'Streak tracking & calendar visualization for consecutive learning days.',
        'Optimized backend APIs and PostgreSQL queries for fast response times.'
      ],
      tech: ['Next.js', 'React.js', 'Node.js (Express)', 'PostgreSQL', 'Tailwind CSS', 'Shadcn UI', 'Docker'],
      live: 'https://quizlearn-i6jk.vercel.app/',
      github: 'https://github.com/nphnamm/FE-QuizLearn',
      images: [
        './images/quizlearn-1.png',
        './images/quizlearn-2.png',
        './images/quizlearn-3.png'
      ]
    },
    ecommerce: {
      code: 'P_09 // MULTI-VENDOR E-COMMERCE',
      period: '06/2024 – 09/2024',
      category: 'E-COMMERCE',
      title: 'Multi-Vendor E-Commerce Website',
      desc: 'Developed a multi-vendor e-commerce platform enabling users to register as buyers or sellers, with product management, order tracking, payment gateways, and real-time chat.',
      features: [
        'Buyer & seller registration with full product management and order tracking.',
        'Integrated Stripe & PayPal payment gateways for seamless transactions.',
        'Real-time buyer-seller chat system built with Socket.IO.',
        'Optimized MongoDB database queries for scalability and faster load times.'
      ],
      tech: ['React.js', 'Node.js (Express)', 'MongoDB', 'Socket.IO', 'Stripe & PayPal', 'Tailwind CSS'],
      live: 'https://e-commerce-vendors.vercel.app',
      github: 'https://github.com/nphnamm/E-commerce-UI',
      images: [
        './images/ecommerce-1.png',
        './images/ecommerce-2.png'
      ]
    }
  };

  const modal = document.getElementById('projectModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const modalMainWrap = document.getElementById('modalMainWrap');
  const modalMainImg = document.getElementById('modalMainImg');
  const modalImgPath = document.getElementById('modalImgPath');
  const modalThumbs = document.getElementById('modalThumbs');
  const prevBtn = document.getElementById('galleryPrev');
  const nextBtn = document.getElementById('galleryNext');
  const galleryCounter = document.getElementById('galleryCounter');
  const galleryZoomBtn = document.getElementById('galleryZoomBtn');

  const lightbox = document.getElementById('imageLightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCounter = document.getElementById('lightboxCounter');
  const closeLightboxBtn = document.getElementById('closeLightboxBtn');
  const lightboxPrev = document.getElementById('lightboxPrev');
  const lightboxNext = document.getElementById('lightboxNext');

  let activeImages = [];
  let activeImgIdx = 0;

  function renderGalleryImage(idx) {
    if (!activeImages.length) return;
    activeImgIdx = (idx + activeImages.length) % activeImages.length;
    const src = activeImages[activeImgIdx];

    modalMainWrap.classList.remove('is-missing');
    modalImgPath.textContent = src;
    modalMainImg.src = src;
    if (galleryCounter) {
      galleryCounter.textContent = `${activeImgIdx + 1} / ${activeImages.length}`;
    }
    if (lightbox && lightbox.classList.contains('open')) {
      lightboxImg.src = src;
      lightboxCounter.textContent = `IMAGE ${activeImgIdx + 1} / ${activeImages.length}`;
    }
    modalMainImg.onerror = () => {
      modalMainWrap.classList.add('is-missing');
    };

    modalThumbs.querySelectorAll('.modal-thumb').forEach((thumb, i) => {
      thumb.classList.toggle('active', i === activeImgIdx);
    });
  }

  function openLightbox() {
    if (!lightbox || !activeImages.length || modalMainWrap.classList.contains('is-missing')) return;
    lightboxImg.src = activeImages[activeImgIdx];
    lightboxCounter.textContent = `IMAGE ${activeImgIdx + 1} / ${activeImages.length}`;
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
  }

  function openProjectModal(key) {
    const data = PROJECT_DATA[key];
    if (!data || !modal) return;

    document.getElementById('modalMeta').textContent = data.code;
    document.getElementById('modalTitle').textContent = data.title;
    document.getElementById('modalDesc').textContent = data.desc;
    const liveBtn = document.getElementById('modalLiveLink');
    const githubBtn = document.getElementById('modalGithubLink');

    if (data.live) {
      liveBtn.href = data.live;
      liveBtn.style.display = 'inline-flex';
    } else {
      liveBtn.style.display = 'none';
    }

    if (data.github) {
      githubBtn.href = data.github;
      githubBtn.style.display = 'inline-flex';
    } else {
      githubBtn.style.display = 'none';
    }

    document.getElementById('modalTags').innerHTML = `
      <span class="tag-pill tag-lime">${data.period}</span>
      <span class="tag-pill tag-black">${data.category}</span>
    `;

    document.getElementById('modalFeatures').innerHTML = data.features
      .map((f) => `<li>${f}</li>`)
      .join('');

    document.getElementById('modalTech').innerHTML = data.tech
      .map((t) => `<span>${t}</span>`)
      .join('');

    activeImages = data.images;
    modalThumbs.innerHTML = activeImages
      .map(
        (src, i) => `
        <button type="button" class="modal-thumb" data-idx="${i}">
          <img src="${src}" alt="Preview ${i + 1}" onerror="this.style.display='none'; this.parentElement.textContent='IMG ${i + 1}';" />
        </button>`
      )
      .join('');

    modalThumbs.querySelectorAll('.modal-thumb').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        renderGalleryImage(Number(thumb.dataset.idx));
      });
    });

    renderGalleryImage(0);
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeProjectModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.querySelectorAll('.open-project').forEach((btn) => {
    btn.addEventListener('click', () => openProjectModal(btn.dataset.project));
  });

  if (prevBtn) prevBtn.addEventListener('click', () => renderGalleryImage(activeImgIdx - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => renderGalleryImage(activeImgIdx + 1));
  if (modalMainImg) modalMainImg.addEventListener('click', openLightbox);
  if (galleryZoomBtn) galleryZoomBtn.addEventListener('click', openLightbox);
  if (lightboxPrev) lightboxPrev.addEventListener('click', () => renderGalleryImage(activeImgIdx - 1));
  if (lightboxNext) lightboxNext.addEventListener('click', () => renderGalleryImage(activeImgIdx + 1));
  if (closeLightboxBtn) closeLightboxBtn.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox || e.target.classList.contains('lightbox-stage')) {
        closeLightbox();
      }
    });
  }
  if (closeModalBtn) closeModalBtn.addEventListener('click', closeProjectModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeProjectModal();
    });
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (lightbox && lightbox.classList.contains('open')) {
        closeLightbox();
      } else {
        closeProjectModal();
      }
    } else if (e.key === 'ArrowLeft' && modal && modal.classList.contains('open')) {
      renderGalleryImage(activeImgIdx - 1);
    } else if (e.key === 'ArrowRight' && modal && modal.classList.contains('open')) {
      renderGalleryImage(activeImgIdx + 1);
    }
  });
})();
