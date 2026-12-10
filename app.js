(() => {
  const TOTAL_FRAMES = 169;
  const framePath = (idx) => `frames/frame_${String(idx).padStart(3, '0')}.webp`;

  const canvas = document.getElementById('ship-canvas');
  const ctx = canvas.getContext('2d');
  const heroStage = document.getElementById('hero-stage');
  const preloader = document.getElementById('preloader');
  const preloaderBar = document.getElementById('preloader-bar');
  const preloaderPct = document.getElementById('preloader-pct');
  const hatchElevationEl = document.getElementById('hatch-elevation');
  const scrollPctEl = document.getElementById('scroll-pct');
  const beats = document.querySelectorAll('.beat');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const images = new Array(TOTAL_FRAMES);
  let loadedCount = 0;
  let targetFrame = prefersReducedMotion ? TOTAL_FRAMES - 1 : 0;
  let currentFrame = targetFrame;
  let rafId = null;

  // --- Route 3D Canvas (121 frames: Grain Vortex -> Atlantic Route) ---
  const ROUTE_TOTAL = 121;
  const routeFramePath = (idx) => `route-frames/frame_${String(idx).padStart(3, '0')}.webp`;
  const routeCanvas = document.getElementById('route-canvas');
  const routeCtx = routeCanvas ? routeCanvas.getContext('2d') : null;
  const portSection = document.getElementById('puerto');
  const routePhaseEl = document.getElementById('route-phase');
  const routeImages = new Array(ROUTE_TOTAL);
  let routeTarget = prefersReducedMotion ? ROUTE_TOTAL - 1 : 0;
  let routeCurrent = routeTarget;

  function resizeRouteCanvas() {
    if (!routeCanvas || !routeCanvas.parentElement) return;
    const rect = routeCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    routeCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
    routeCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
    drawRouteFrame(Math.round(routeCurrent));
  }

  function drawRouteFrame(index) {
    if (!routeCtx || !routeCanvas) return;
    const safeIdx = Math.max(0, Math.min(ROUTE_TOTAL - 1, index));
    const img = routeImages[safeIdx];
    if (!img || !img.complete || img.naturalWidth === 0) return;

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
    for (let i = 0; i < ROUTE_TOTAL; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.src = routeFramePath(i + 1);
      img.onload = () => {
        if (i === 0 || (prefersReducedMotion && i === ROUTE_TOTAL - 1)) {
          drawRouteFrame(Math.round(routeCurrent));
        }
      };
      routeImages[i] = img;
    }
  }

  // Resize canvas to crisp devicePixelRatio
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    drawFrame(Math.round(currentFrame));
  }

  // Draw image with object-fit: cover behavior (focal point slightly right/center so ship stays centered on mobile)
  function drawFrame(index) {
    const safeIdx = Math.max(0, Math.min(TOTAL_FRAMES - 1, index));
    const img = images[safeIdx];
    if (!img || !img.complete || img.naturalWidth === 0) return;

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

  // Preload all frames progressively
  function preloadFrames() {
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      const img = new Image();
      img.decoding = 'async';
      img.src = framePath(i + 1);
      img.onload = () => {
        loadedCount++;
        const pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
        preloaderBar.style.width = `${pct}%`;
        preloaderPct.textContent = `${pct}%`;

        // Draw first available frame immediately and dismiss preloader once enough frames are ready
        if (i === 0 || (prefersReducedMotion && i === TOTAL_FRAMES - 1)) {
          drawFrame(Math.round(currentFrame));
        }
        if (loadedCount >= 30 && !preloader.classList.contains('hidden')) {
          preloader.classList.add('hidden');
          drawFrame(Math.round(currentFrame));
        }
      };
      images[i] = img;
    }

    // Safety timeout so preloader never blocks even on slow connections
    setTimeout(() => {
      preloader.classList.add('hidden');
      drawFrame(Math.round(currentFrame));
    }, 3500);
  }

  // Compute scroll progress within heroStage & portSection
  function updateScrollTarget() {
    const rect = heroStage.getBoundingClientRect();
    const maxScroll = heroStage.offsetHeight - window.innerHeight;
    const scrolled = Math.max(0, -rect.top);
    const progress = maxScroll > 0 ? Math.min(1, scrolled / maxScroll) : 0;

    if (!prefersReducedMotion) {
      targetFrame = progress * (TOTAL_FRAMES - 1);
    }

    // Route section scroll progress (sticky 240vh on desktop, full viewport travel on mobile)
    if (portSection && !prefersReducedMotion) {
      const pRect = portSection.getBoundingClientRect();
      const maxPortScroll = portSection.offsetHeight - window.innerHeight;
      let routeProgress = 0;

      if (maxPortScroll > 80) {
        // Sticky stage: hold start grain for first 10%, scrub 10%->90%, hold final map 90%->100%
        const raw = Math.max(0, Math.min(1, -pRect.top / maxPortScroll));
        routeProgress = Math.max(0, Math.min(1, (raw - 0.1) / 0.8));
      } else {
        const startY = window.innerHeight * 0.85;
        const endY = window.innerHeight * 0.1;
        routeProgress = Math.max(0, Math.min(1, (startY - pRect.top) / (startY - endY + portSection.offsetHeight * 0.35)));
      }

      routeTarget = routeProgress * (ROUTE_TOTAL - 1);
      if (routePhaseEl) {
        routePhaseEl.textContent = routeProgress < 0.45
          ? i18n[currentLang]['route.phase1']
          : i18n[currentLang]['route.phase2'];
      }
    }

    // Update HUD telemetry
    const pctInt = Math.round(progress * 100);
    scrollPctEl.textContent = `${String(pctInt).padStart(2, '0')}%`;
    const elevation = (Math.max(0, (progress - 0.18) / 0.72) * 14.5).toFixed(1);
    hatchElevationEl.textContent = `${Math.min(14.5, Number(elevation)).toFixed(1)} m`;

    // Toggle narrative beats cleanly with brief deadzones to prevent overlap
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
    rafId = requestAnimationFrame(animate);
  }

  window.addEventListener('resize', () => {
    resizeCanvas();
    resizeRouteCanvas();
  });
  window.addEventListener('scroll', updateScrollTarget, { passive: true });

  // Bilingual ES / EN Dictionary
  const i18n = {
    es: {
      'nav.vessel': 'Operaciones',
      'nav.services': 'Servicios',
      'nav.port': 'Puerto Quequén',
      'nav.contact': 'Contacto',
      'nav.cta': 'Solicitar Escala',
      'hud.port': 'Puerto Quequén, Necochea · Argentina',
      'hud.telemetry': 'ELEVACIÓN ESCOTILLAS',
      'hud.vesselType': 'GEARLESS BULK CARRIER · 6 BODEGAS',
      'beat1.tag': 'Agencia Marítima · Puerto Quequén',
      'beat1.title': 'Agenciamiento Marítimo de Precisión',
      'beat1.desc': 'Operaciones integrales para buques graneleros en la terminal atlántica más profunda de la provincia de Buenos Aires.',
      'beat1.cue': 'Desliza para inspeccionar las 6 bodegas',
      'beat2.tag': 'Capacidad Bulk Carrier',
      'beat2.title': '6 Bodegas. Control Total de Carga.',
      'beat2.desc': 'Coordinamos estiba, draft surveys y despacho de trigo, cebada, soja, maíz, girasol y fertilizantes las 24 horas.',
      'beat3.tag': 'Asistencia 24/7/365',
      'beat3.title': 'Del Mar Abierto a Muelle Sin Demoras',
      'beat3.desc': 'Representación ante Prefectura Naval, Aduana, SENASA y consorcio portuario para escalas ágiles en Panamax y Supramax.',
      'beat3.ctaPrimary': 'Coordinar Escala',
      'beat3.ctaSecondary': 'Ver Puerto Quequén',
      'services.eyebrow': 'Operativa Portuaria',
      'services.title': 'Servicios diseñados para buques graneleros',
      'services.subtitle': 'Cuidamos cada hora de estadía en muelle con seguimiento operativo en tiempo real y equipo local en Necochea.',
      'srv1.title': 'Agenciamiento General y Protector',
      'srv1.desc': 'Representación integral del armador y fletador. Gestión de atraque, prácticos, remolcadores, Prefectura Naval y reportes diarios de operación.',
      'srv2.title': 'Carga a Granel y Estiba',
      'srv2.desc': 'Supervisión de embarques de cereales, oleaginosas y descarga de fertilizantes. Control de calado (draft survey) y secuencia de bodegas.',
      'srv3.title': 'Despacho Aduanero y SENASA',
      'srv3.desc': 'Tramitación ágil de conocimientos de embarque, certificados fitosanitarios, Statement of Facts (SOF) y documentación de exportación.',
      'srv4.title': 'Tripulación, Provisiones y Repuestos',
      'srv4.desc': 'Cambios de tripulación, traslados, asistencia médica, provisión de víveres, agua dulce, combustible y despacho de repuestos en tránsito.',
      'route.tag': 'Puerto Quequén · 14.4 m Calado',
      'route.phase1': 'Superficie · Fondeo',
      'route.phase2': 'Fondo Marino · Sonar 14.4 m',
      'port.eyebrow': 'Ubicación Estratégica',
      'port.title': 'Puerto Quequén: salida directa al Atlántico',
      'port.desc': 'Situado entre Necochea y Quequén, nuestro puerto ofrece acceso directo desde el océano sin largas navegaciones fluviales, permitiendo completar carga en buques Panamax, Kamsarmax y Supramax con máxima eficiencia.',
      'stat1.label': 'Calado operativo',
      'stat2.label': 'Guardia en muelle y rada',
      'stat3.label': 'Posición geográfica',
      'stat4.label': 'Sitios especializados',
      'stat4.unit': 'terminales',
      'contact.eyebrow': 'Contacto Directo',
      'contact.title': 'Coordina tu próxima escala en Puerto Quequén',
      'contact.desc': 'Envíanos el ETA estimado, porte del buque y operación prevista. Nuestro equipo en Necochea responde con presupuesto PDA y disponibilidad de sitio.',
      'contact.locLabel': 'Base Operativa',
      'contact.emailLabel': 'Operaciones 24/7',
      'form.vessel': 'Nombre del Buque / Empresa',
      'form.email': 'Email de contacto',
      'form.eta': 'ETA Estimado',
      'form.cargo': 'Tipo de Carga / Operación',
      'form.optGrain': 'Carga de Granos / Subproductos',
      'form.optFert': 'Descarga de Fertilizantes',
      'form.optProt': 'Agencia Protectora',
      'form.optCrew': 'Cambio de Tripulación / Provisiones',
      'form.notes': 'Detalles de escala (DWT, bodegas, requerimientos)',
      'form.submit': 'Solicitar PDA y Asistencia',
      'form.sent': 'Solicitud recibida. Nuestro equipo operativo en Necochea se pondrá en contacto a la brevedad.',
      'footer.rights': 'Agencia Marítima · Necochea, Puerto Quequén, Argentina.'
    },
    en: {
      'nav.vessel': 'Operations',
      'nav.services': 'Services',
      'nav.port': 'Port Quequén',
      'nav.contact': 'Contact',
      'nav.cta': 'Request Port Call',
      'hud.port': 'Port Quequén, Necochea · Argentina',
      'hud.telemetry': 'HATCH ELEVATION',
      'hud.vesselType': 'GEARLESS BULK CARRIER · 6 HOLDS',
      'beat1.tag': 'Maritime Agency · Port Quequén',
      'beat1.title': 'Precision Maritime Agency',
      'beat1.desc': 'Full-scale port agency for dry bulk carriers at the deepest Atlantic grain terminal in Buenos Aires province.',
      'beat1.cue': 'Scroll to inspect all 6 cargo holds',
      'beat2.tag': 'Bulk Carrier Capacity',
      'beat2.title': '6 Cargo Holds. Total Stowage Control.',
      'beat2.desc': 'We coordinate stevedoring, draft surveys, and loading of wheat, barley, soybeans, corn, sunflower, and fertilizers 24/7.',
      'beat3.tag': '24/7/365 Attendance',
      'beat3.title': 'Open Ocean to Berth Without Delays',
      'beat3.desc': 'Full representation before Coast Guard, Customs, SENASA, and Port Authority for fast Panamax and Supramax turnarounds.',
      'beat3.ctaPrimary': 'Schedule Port Call',
      'beat3.ctaSecondary': 'View Port Quequén',
      'services.eyebrow': 'Port Operations',
      'services.title': 'Services engineered for bulk carriers',
      'services.subtitle': 'We protect every hour of berth time with live operational tracking and our dedicated local team in Necochea.',
      'srv1.title': 'General & Protecting Agency',
      'srv1.desc': 'Comprehensive representation for owners and charterers. Berth coordination, pilots, tugs, Coast Guard clearance, and daily reports.',
      'srv2.title': 'Dry Bulk & Stevedoring',
      'srv2.desc': 'Supervision of grain, oilseed loading, and fertilizer discharge. Draft survey coordination and hold-by-hold stowage planning.',
      'srv3.title': 'Customs & SENASA Clearance',
      'srv3.desc': 'Fast handling of Bills of Lading, phytosanitary certificates, Statement of Facts (SOF), and export clearance paperwork.',
      'srv4.title': 'Crew Change, Provisions & Spares',
      'srv4.desc': 'Crew sign-on/off, transfers, medical assistance, fresh provisions, freshwater, bunkers coordination, and ship spares clearance.',
      'route.tag': 'Port Quequén · 14.4 m Draft',
      'route.phase1': 'Surface · Anchor Drop',
      'route.phase2': 'Seabed · 14.4 m Sonar',
      'port.eyebrow': 'Strategic Gateway',
      'port.title': 'Port Quequén: direct Atlantic access',
      'port.desc': 'Located between Necochea and Quequén, our port provides immediate ocean access with zero river transit delays, enabling top-off and full loading for Panamax, Kamsarmax, and Supramax vessels.',
      'stat1.label': 'Operational draft',
      'stat2.label': 'Berth & anchorage watch',
      'stat3.label': 'Coordinates',
      'stat4.label': 'Specialized berths',
      'stat4.unit': 'terminals',
      'contact.eyebrow': 'Direct Desk',
      'contact.title': 'Plan your next Port Quequén call',
      'contact.desc': 'Send us your estimated ETA, vessel DWT, and cargo scope. Our Necochea operations desk replies promptly with a PDA and berth outlook.',
      'contact.locLabel': 'Operations Base',
      'contact.emailLabel': '24/7 Operations',
      'form.vessel': 'Vessel / Company Name',
      'form.email': 'Contact Email',
      'form.eta': 'Estimated ETA',
      'form.cargo': 'Cargo / Operation Type',
      'form.optGrain': 'Grain / By-products Loading',
      'form.optFert': 'Fertilizer Discharge',
      'form.optProt': 'Protecting Agency',
      'form.optCrew': 'Crew Change / Provisions',
      'form.notes': 'Port call details (DWT, holds, requirements)',
      'form.submit': 'Request PDA & Attendance',
      'form.sent': 'Request received. Our Necochea operations team will reply shortly.',
      'footer.rights': 'Maritime Agency · Necochea, Port Quequén, Argentina.'
    }
  };

  let currentLang = 'es';
  const langButtons = document.querySelectorAll('.lang-btn');

  function setLanguage(lang) {
    currentLang = lang;
    document.documentElement.lang = lang;
    document.title = lang === 'en'
      ? 'SEA LION S.A. — Maritime Agency | Port Quequén, Necochea'
      : 'SEA LION S.A. — Agencia Marítima | Puerto Quequén, Necochea';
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
    updateScrollTarget();
  }

  langButtons.forEach((btn) => {
    btn.addEventListener('click', () => setLanguage(btn.dataset.lang));
  });

  // Form feedback
  const form = document.getElementById('pda-form');
  const feedback = document.getElementById('form-feedback');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    feedback.textContent = i18n[currentLang]['form.sent'];
    form.reset();
  });

  // 3D Depth Scroll Reveals for editorial blocks
  const revealTargets = document.querySelectorAll('.port-editorial, .services-intro, .service-row, .contact-copy, .pda-form');
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    revealTargets.forEach((el) => el.classList.add('reveal-3d'));
    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14 });
    revealTargets.forEach((el) => revealObs.observe(el));
  }

  // Boot
  resizeCanvas();
  resizeRouteCanvas();
  preloadFrames();
  preloadRouteFrames();
  updateScrollTarget();
  animate();
})();
