(() => {
  const TOTAL_FRAMES = 169;
  const framePath = (idx) => `frames/frame_${String(idx).padStart(3, '0')}.webp`;

  const canvas = document.getElementById('ship-canvas');
  const ctx = canvas.getContext('2d');
  const heroStage = document.getElementById('hero-stage');
  const preloader = document.getElementById('preloader');
  const preloaderBar = document.getElementById('preloader-bar');
  const preloaderPct = document.getElementById('preloader-pct');
  const scrollPctEl = document.getElementById('scroll-pct');
  const topProgressEl = document.getElementById('top-progress');
  const beats = document.querySelectorAll('.beat');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const images = new Array(TOTAL_FRAMES);
  let loadedCount = 0;
  let targetFrame = 0;
  let currentFrame = 0;

  // --- Anchor Drop 3D Canvas (121 frames) ---
  const ROUTE_TOTAL = 121;
  const routeFramePath = (idx) => `route-frames/frame_${String(idx).padStart(3, '0')}.webp`;
  const routeCanvas = document.getElementById('route-canvas');
  const routeCtx = routeCanvas ? routeCanvas.getContext('2d') : null;
  const anchorStage = document.getElementById('anchor-stage');
  const portSection = document.getElementById('puerto');
  const portEditorial = document.querySelector('.port-editorial');
  const heroBeatsEl = document.querySelector('.hero-beats');
  const routePhaseEl = document.getElementById('route-phase');
  const draftCounterEl = document.getElementById('draft-counter');
  const routeImages = new Array(ROUTE_TOTAL);
  let routeTarget = 0;
  let routeCurrent = 0;
  let heroScrollProgress = 0;
  let portScrollProgress = 0;
  let draftAnimated = false;

  // Mouse 3D Parallax state
  let targetMouseX = 0;
  let targetMouseY = 0;
  let mouseX = 0;
  let mouseY = 0;

  window.addEventListener('pointermove', (e) => {
    targetMouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    targetMouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  function resizeRouteCanvas() {
    if (!routeCanvas || !routeCanvas.parentElement) return;
    const rect = routeCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    routeCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
    routeCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
    drawRouteFrame(Math.round(routeCurrent));
  }

  function findNearestLoaded(arr, idx, total) {
    const target = arr[idx];
    if (target && target.complete && target.naturalWidth > 0) return target;
    for (let offset = 1; offset < total; offset++) {
      if (idx - offset >= 0) {
        const prev = arr[idx - offset];
        if (prev && prev.complete && prev.naturalWidth > 0) return prev;
      }
      if (idx + offset < total) {
        const next = arr[idx + offset];
        if (next && next.complete && next.naturalWidth > 0) return next;
      }
    }
    return null;
  }

  function drawRouteFrame(index) {
    if (!routeCtx || !routeCanvas) return;
    const safeIdx = Math.max(0, Math.min(ROUTE_TOTAL - 1, index));
    const img = findNearestLoaded(routeImages, safeIdx, ROUTE_TOTAL);
    if (!img) return;

    const cw = routeCanvas.width;
    const ch = routeCanvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.5;
    const dy = (ch - dh) * 0.5;

    routeCtx.clearRect(0, 0, cw, ch);
    routeCtx.drawImage(img, dx, dy, dw, dh);
  }

  function preloadRouteFrames() {
    // Load key frames first (every 4th), then fill remaining frames
    const order = [];
    for (let i = 0; i < ROUTE_TOTAL; i += 4) order.push(i);
    for (let i = 0; i < ROUTE_TOTAL; i++) {
      if (i % 4 !== 0) order.push(i);
    }
    order.forEach((i) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = routeFramePath(i + 1);
      img.onload = () => {
        if (i === 0 || Math.abs(i - routeCurrent) <= 4) {
          drawRouteFrame(Math.round(routeCurrent));
        }
      };
      routeImages[i] = img;
    });
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    drawFrame(Math.round(currentFrame));
  }

  function drawFrame(index) {
    const safeIdx = Math.max(0, Math.min(TOTAL_FRAMES - 1, index));
    const img = findNearestLoaded(images, safeIdx, TOTAL_FRAMES);
    if (!img) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) * 0.52;
    const dy = (ch - dh) * 0.48;

    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function preloadFrames() {
    // Load key frames first (every 4th) so scroll works immediately on slow networks
    const order = [];
    for (let i = 0; i < TOTAL_FRAMES; i += 4) order.push(i);
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      if (i % 4 !== 0) order.push(i);
    }
    order.forEach((i) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = framePath(i + 1);
      img.onload = () => {
        loadedCount++;
        const pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
        preloaderBar.style.width = `${pct}%`;
        preloaderPct.textContent = `${pct}%`;

        if (i === 0 || Math.abs(i - currentFrame) <= 4) {
          drawFrame(Math.round(currentFrame));
        }
        if (loadedCount >= 24 && !preloader.classList.contains('hidden')) {
          preloader.classList.add('hidden');
          drawFrame(Math.round(currentFrame));
        }
      };
      images[i] = img;
    });

    setTimeout(() => {
      preloader.classList.add('hidden');
      drawFrame(Math.round(currentFrame));
    }, 3500);
  }

  // Bilingual ES / EN Dictionary
  const i18n = {
    es: {
      'nav.port': 'Puerto Quequén',
      'nav.services': 'Servicios',
      'nav.contact': 'Contacto',
      'nav.cta': 'Solicitar Escala',
      'beat1.title': 'Agencia Marítima en Puerto Quequén',
      'beat1.desc': 'Atención integral de buques graneleros en Necochea. Operaciones continuas, despacho ágil y control total de carga a granel.',
      'beat1.cta': 'Coordinar Escala',
      'beat1.cue': 'Desliza para abrir bodegas ↓',
      'beat2.title': '6 Bodegas. Precisión en cada tonelada.',
      'beat2.desc': 'Supervisión de embarque de cereales, oleaginosas y descarga de fertilizantes con draft surveys y coordinación de estiba 24/7.',
      'beat3.title': 'Del Atlántico a muelle sin demoras.',
      'beat3.desc': 'Representación directa ante Prefectura Naval, Aduana y SENASA para buques Panamax, Kamsarmax y Supramax.',
      'beat3.cta': 'Explorar Servicios',
      'route.phase1': 'Superficie · Fondeo',
      'route.phase2': 'Fondo Marino · Sonar 14.4 m',
      'port.title': 'Salida directa al Atlántico Sur',
      'port.desc': 'Puerto Quequén elimina las largas navegaciones fluviales. Ubicados entre Necochea y Quequén, operamos el acceso marítimo más profundo de la provincia de Buenos Aires para completar bodegas sin tiempos muertos.',
      'stat1.label': 'Calado operativo (47 ft)',
      'stat2.label': 'Tránsito fluvial previo',
      'stat3.label': 'Guardia en muelle y rada',
      'term.tab1': 'Terminales Cerealeros',
      'term.tab2': 'Fertilizantes y Granel',
      'term.tab3': 'Rada y Prácticos',
      'term.detail1': 'Sitios especializados en carga de trigo, cebada, maíz, soja y girasol con cintas de alto rendimiento y acceso ferroviario y vial directo.',
      'term.detail2': 'Operaciones de descarga de fertilizantes sólidos y líquidos en muelle dedicado con coordinación de camiones y almacenamiento fiscal.',
      'term.detail3': 'Zona de fondeo exterior segura a minutos de escollera, con servicio permanente de practicaje y remolcadores.',
      'services.title': 'Operativa integral para graneleros',
      'services.subtitle': 'Selecciona un área para ver el alcance operativo que cubrimos en cada escala.',
      'srv1.title': 'Agenciamiento General y Protector',
      'srv1.desc': 'Representación integral del armador y fletador ante autoridades portuarias, garantizando previsibilidad en costos y tiempos de giro.',
      'srv1.b1': 'Coordinación de atraque, prácticos y remolcadores',
      'srv1.b2': 'Gestión ante Prefectura Naval Argentina y Consorcio de Gestión',
      'srv1.b3': 'Reportes diarios de operación (DPR) y control de PDA',
      'srv2.title': 'Carga a Granel y Estiba',
      'srv2.desc': 'Supervisión técnica de embarques de granos, subproductos y descarga de fertilizantes en todas las bodegas.',
      'srv2.b1': 'Planificación de secuencia de carga en las 6 bodegas',
      'srv2.b2': 'Control de calados (Draft Survey) e inspección de bodegas',
      'srv2.b3': 'Coordinación continua con terminales y estibadores',
      'srv3.title': 'Despacho Aduanero y SENASA',
      'srv3.desc': 'Tramitación documental precisa para evitar demoras en zarpada y emisión de conocimientos de embarque.',
      'srv3.b1': 'Emisión de Notice of Readiness (NOR) y Statement of Facts (SOF)',
      'srv3.b2': 'Certificados fitosanitarios ante SENASA y despacho aduanero',
      'srv3.b3': 'Control y envío inmediato de Bills of Lading y manifiestos',
      'srv4.title': 'Tripulación y Provisiones',
      'srv4.desc': 'Soporte logístico completo para tripulantes, reparaciones menores y abastecimiento del buque en muelle o rada.',
      'srv4.b1': 'Cambios de tripulación, migraciones y traslados en Necochea',
      'srv4.b2': 'Asistencia médica, despacho de repuestos en tránsito y lanchas',
      'srv4.b3': 'Provisión de víveres frescos, agua dulce y coordinación de bunkers',
      'srv.cta': 'Solicitar presupuesto PDA →',
      'contact.title': 'Coordina tu próxima escala',
      'contact.desc': 'Envíanos el ETA estimado y características del buque. Nuestro equipo operativo en Necochea responde con cálculo PDA y ventana de muelle.',
      'contact.locLabel': 'Oficina Operativa',
      'contact.emailLabel': 'Mesa de Operaciones 24/7',
      'contact.vhfLabel': 'Posición Portuaria',
      'form.vessel': 'Buque / Armador',
      'form.email': 'Email',
      'form.eta': 'ETA Estimado',
      'form.cargo': 'Operación',
      'form.optGrain': 'Carga de Granos / Subproductos',
      'form.optFert': 'Descarga de Fertilizantes',
      'form.optProt': 'Agencia Protectora',
      'form.optCrew': 'Tripulación / Provisiones',
      'form.notes': 'Detalles de escala (DWT, bodegas, requerimientos)',
      'form.submit': 'Solicitar PDA y Asistencia',
      'form.sent': 'Solicitud recibida. Nuestro equipo operativo en Necochea responderá a la brevedad.',
      'footer.rights': 'Agencia Marítima · Puerto Quequén, Argentina.'
    },
    en: {
      'nav.port': 'Port Quequén',
      'nav.services': 'Services',
      'nav.contact': 'Contact',
      'nav.cta': 'Request Port Call',
      'beat1.title': 'Maritime Agency at Port Quequén',
      'beat1.desc': 'Full-scale bulk carrier attendance in Necochea. Continuous 24/7 operations, fast clearance, and total dry-bulk cargo control.',
      'beat1.cta': 'Schedule Port Call',
      'beat1.cue': 'Scroll to open 6 cargo holds ↓',
      'beat2.title': '6 Cargo Holds. Precision per ton.',
      'beat2.desc': 'Supervision of grain, oilseed loading, and fertilizer discharge with draft surveys and 24/7 stowage coordination.',
      'beat3.title': 'Open Atlantic to berth without delays.',
      'beat3.desc': 'Direct representation before Coast Guard, Customs, and SENASA for Panamax, Kamsarmax, and Supramax vessels.',
      'beat3.cta': 'Explore Services',
      'route.phase1': 'Surface · Anchor Drop',
      'route.phase2': 'Seabed · 14.4 m Sonar',
      'port.title': 'Direct gateway to the South Atlantic',
      'port.desc': 'Port Quequén eliminates long river transits. Located between Necochea and Quequén, we operate the deepest ocean gateway in Buenos Aires province for fast full-cargo and top-off turnarounds.',
      'stat1.label': 'Operational draft (47 ft)',
      'stat2.label': 'Prior river transit',
      'stat3.label': 'Berth & anchorage watch',
      'term.tab1': 'Grain Terminals',
      'term.tab2': 'Fertilizers & Bulk',
      'term.tab3': 'Anchorage & Pilots',
      'term.detail1': 'Specialized berths for wheat, barley, corn, soybeans, and sunflower with high-capacity loaders and direct rail/truck access.',
      'term.detail2': 'Dedicated berth operations for solid and liquid fertilizer discharge with coordinated trucking and bonded storage.',
      'term.detail3': 'Safe outer anchorage minutes from the breakwater, supported by 24/7 pilotage and tug assistance.',
      'services.title': 'Integrated bulk carrier operations',
      'services.subtitle': 'Select an operational area to inspect the scope we cover on every port call.',
      'srv1.title': 'General & Protecting Agency',
      'srv1.desc': 'Comprehensive representation for shipowners and charterers before port authorities, ensuring predictable costs and fast turnarounds.',
      'srv1.b1': 'Berth, pilot, and tugboat coordination',
      'srv1.b2': 'Clearance before Argentine Coast Guard & Port Authority',
      'srv1.b3': 'Daily Position Reports (DPR) and PDA cost control',
      'srv2.title': 'Dry Bulk & Stevedoring',
      'srv2.desc': 'Technical supervision of grain, by-product loading, and fertilizer discharge across all vessel holds.',
      'srv2.b1': 'Loading sequence planning across all 6 cargo holds',
      'srv2.b2': 'Draft surveys and hold cleanliness inspections',
      'srv2.b3': 'Continuous coordination with terminals and stevedores',
      'srv3.title': 'Customs & SENASA Clearance',
      'srv3.desc': 'Accurate documentation handling to prevent sailing delays and ensure prompt Bill of Lading issuance.',
      'srv3.b1': 'Notice of Readiness (NOR) and Statement of Facts (SOF)',
      'srv3.b2': 'Phytosanitary certificates (SENASA) and export customs clearance',
      'srv3.b3': 'Immediate verification and dispatch of Bills of Lading',
      'srv4.title': 'Crew & Husbandry',
      'srv4.desc': 'Complete logistical support for crew members, minor repairs, and vessel supply at berth or anchorage.',
      'srv4.b1': 'Crew sign-on/off, immigration, and local Necochea transfers',
      'srv4.b2': 'Medical assistance, ship spares clearance, and launch service',
      'srv4.b3': 'Fresh provisions, freshwater supply, and bunkers coordination',
      'srv.cta': 'Request PDA estimate →',
      'contact.title': 'Plan your next port call',
      'contact.desc': 'Send us your estimated ETA and vessel particulars. Our Necochea operations desk replies promptly with a PDA and berth outlook.',
      'contact.locLabel': 'Operations Office',
      'contact.emailLabel': '24/7 Operations Desk',
      'contact.vhfLabel': 'Port Coordinates',
      'form.vessel': 'Vessel / Shipowner',
      'form.email': 'Email',
      'form.eta': 'Estimated ETA',
      'form.cargo': 'Operation',
      'form.optGrain': 'Grain / By-products Loading',
      'form.optFert': 'Fertilizer Discharge',
      'form.optProt': 'Protecting Agency',
      'form.optCrew': 'Crew / Provisions',
      'form.notes': 'Port call details (DWT, holds, requirements)',
      'form.submit': 'Request PDA & Attendance',
      'form.sent': 'Request received. Our Necochea operations desk will reply shortly.',
      'footer.rights': 'Maritime Agency · Port Quequén, Argentina.'
    }
  };

  let currentLang = 'es';
  let activeTerm = 'grain';
  let activeSrv = 'agency';

  // Interactive Terminal Tabs
  const termTabs = document.querySelectorAll('.term-tab');
  const termDetailEl = document.getElementById('terminal-detail');
  const termMap = { grain: 'term.detail1', bulk: 'term.detail2', anchorage: 'term.detail3' };

  function renderTerminalTab(key) {
    activeTerm = key;
    termTabs.forEach((btn) => {
      const match = btn.dataset.term === key;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-selected', String(match));
    });
    if (termDetailEl) {
      termDetailEl.textContent = i18n[currentLang][termMap[key]];
    }
  }

  termTabs.forEach((btn) => btn.addEventListener('click', () => renderTerminalTab(btn.dataset.term)));

  // Interactive Master-Detail Services
  const srvTabs = document.querySelectorAll('.srv-tab');
  const srvTitleEl = document.getElementById('srv-panel-title');
  const srvDescEl = document.getElementById('srv-panel-desc');
  const srvListEl = document.getElementById('srv-panel-list');
  const srvPrefix = { agency: 'srv1', cargo: 'srv2', customs: 'srv3', crew: 'srv4' };

  function renderServicePanel(key) {
    activeSrv = key;
    const prefix = srvPrefix[key];
    const dict = i18n[currentLang];
    srvTabs.forEach((btn) => {
      const match = btn.dataset.srv === key;
      btn.classList.toggle('active', match);
      btn.setAttribute('aria-selected', String(match));
    });
    if (srvTitleEl) srvTitleEl.textContent = dict[`${prefix}.title`];
    if (srvDescEl) srvDescEl.textContent = dict[`${prefix}.desc`];
    if (srvListEl) {
      const items = srvListEl.querySelectorAll('li');
      items[0].textContent = dict[`${prefix}.b1`];
      items[1].textContent = dict[`${prefix}.b2`];
      items[2].textContent = dict[`${prefix}.b3`];
    }
  }

  srvTabs.forEach((btn) => btn.addEventListener('click', () => renderServicePanel(btn.dataset.srv)));

  function animateDraftCounter() {
    if (draftAnimated || !draftCounterEl) return;
    draftAnimated = true;
    const start = performance.now();
    const duration = 900;
    function step(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      draftCounterEl.textContent = `${(eased * 14.4).toFixed(1)} m`;
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function updateScrollTarget() {
    const docMax = document.documentElement.scrollHeight - window.innerHeight;
    if (topProgressEl && docMax > 0) {
      topProgressEl.style.width = `${Math.min(100, (window.scrollY / docMax) * 100)}%`;
    }

    const rect = heroStage.getBoundingClientRect();
    const maxScroll = heroStage.offsetHeight - window.innerHeight;
    const scrolled = Math.max(0, -rect.top);
    const progress = maxScroll > 0 ? Math.min(1, scrolled / maxScroll) : 0;
    heroScrollProgress = progress;

    targetFrame = progress * (TOTAL_FRAMES - 1);

    if (portSection) {
      const pRect = portSection.getBoundingClientRect();
      const maxPortScroll = portSection.offsetHeight - window.innerHeight;
      let routeProgress = 0;

      // Clip-path 3D expansion as #puerto enters the viewport
      if (anchorStage && window.innerWidth > 960) {
        const entryProgress = Math.max(0, Math.min(1, (window.innerHeight - pRect.top) / (window.innerHeight * 0.85)));
        const insetVal = ((1 - entryProgress) * 5).toFixed(2);
        const radiusVal = ((1 - entryProgress) * 20).toFixed(1);
        anchorStage.style.clipPath = `inset(${insetVal}% ${insetVal}% round ${radiusVal}px)`;
      }

      if (maxPortScroll > 80) {
        const raw = Math.max(0, Math.min(1, -pRect.top / maxPortScroll));
        routeProgress = Math.max(0, Math.min(1, (raw - 0.1) / 0.8));
      } else {
        const startY = window.innerHeight * 0.85;
        const endY = window.innerHeight * 0.1;
        routeProgress = Math.max(0, Math.min(1, (startY - pRect.top) / (startY - endY + portSection.offsetHeight * 0.35)));
      }

      portScrollProgress = routeProgress;
      routeTarget = routeProgress * (ROUTE_TOTAL - 1);
      if (pRect.top < window.innerHeight * 0.65) {
        animateDraftCounter();
      }
      if (routePhaseEl) {
        routePhaseEl.textContent = routeProgress < 0.45
          ? i18n[currentLang]['route.phase1']
          : i18n[currentLang]['route.phase2'];
      }
    }

    if (prefersReducedMotion) {
      currentFrame = targetFrame;
      routeCurrent = routeTarget;
      drawFrame(Math.round(currentFrame));
      drawRouteFrame(Math.round(routeCurrent));
    }

    const pctInt = Math.round(progress * 100);
    if (scrollPctEl) scrollPctEl.textContent = `${String(pctInt).padStart(2, '0')}%`;

    beats.forEach((beat) => beat.classList.remove('active'));
    if (progress < 0.26) {
      beats[0]?.classList.add('active');
    } else if (progress >= 0.30 && progress < 0.64) {
      beats[1]?.classList.add('active');
    } else if (progress >= 0.68) {
      beats[2]?.classList.add('active');
    }
  }

  function animate() {
    const diff = targetFrame - currentFrame;
    if (Math.abs(diff) > 0.05) {
      currentFrame += diff * 0.18;
      drawFrame(Math.round(currentFrame));
    }
    const rDiff = routeTarget - routeCurrent;
    if (Math.abs(rDiff) > 0.04) {
      routeCurrent += rDiff * 0.12;
      drawRouteFrame(Math.round(routeCurrent));
    }

    // Subtle 3D Mouse Depth Parallax & Scroll Zoom on desktop
    if (!prefersReducedMotion && window.innerWidth > 960) {
      mouseX += (targetMouseX - mouseX) * 0.07;
      mouseY += (targetMouseY - mouseY) * 0.07;

      const heroZoom = 1.03 + heroScrollProgress * 0.04;
      canvas.style.transform = `perspective(1200px) scale(${heroZoom.toFixed(4)}) rotateY(${(mouseX * 1.4).toFixed(2)}deg) rotateX(${(-mouseY * 1.0).toFixed(2)}deg)`;
      if (heroBeatsEl) {
        heroBeatsEl.style.transform = `translate3d(${(-mouseX * 10).toFixed(1)}px, ${(-mouseY * 6).toFixed(1)}px, 0)`;
      }

      if (routeCanvas) {
        const anchorZoom = 1.03 + portScrollProgress * 0.06;
        routeCanvas.style.transform = `perspective(1200px) scale(${anchorZoom.toFixed(4)}) rotateY(${(mouseX * 1.5).toFixed(2)}deg) rotateX(${(-mouseY * 1.1).toFixed(2)}deg)`;
      }
      if (portEditorial) {
        portEditorial.style.transform = `translate3d(${(-mouseX * 12).toFixed(1)}px, ${(-mouseY * 7).toFixed(1)}px, 0)`;
      }
    }

    requestAnimationFrame(animate);
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    resizeRouteCanvas();
  });
  window.addEventListener('scroll', updateScrollTarget, { passive: true });

  const langButtons = document.querySelectorAll('.lang-btn');
  function setLanguage(lang) {
    currentLang = lang;
    document.documentElement.lang = lang;
    document.title = lang === 'en'
      ? 'SEA LION S.A. — Maritime Agency | Port Quequén'
      : 'SEA LION S.A. — Agencia Marítima | Puerto Quequén';
    const vesselInput = document.querySelector('input[name="vessel"]');
    if (vesselInput) {
      vesselInput.placeholder = lang === 'en' ? 'MV Sea Lion / Shipowner' : 'MV Sea Lion / Armador';
    }
    const dict = i18n[lang];
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    langButtons.forEach((btn) => {
      const isMatch = btn.dataset.lang === lang;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });
    renderTerminalTab(activeTerm);
    renderServicePanel(activeSrv);
    updateScrollTarget();
  }

  langButtons.forEach((btn) => btn.addEventListener('click', () => setLanguage(btn.dataset.lang)));

  const form = document.getElementById('pda-form');
  const feedback = document.getElementById('form-feedback');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    feedback.textContent = i18n[currentLang]['form.sent'];
    form.reset();
  });

  resizeCanvas();
  resizeRouteCanvas();
  preloadFrames();
  preloadRouteFrames();
  updateScrollTarget();
  animate();
})();
