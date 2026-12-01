/* FLTEC — camada de interação e movimento
   - Logo animada que viaja do hero até o cabeçalho conforme a rolagem
   - Mouse do logo acompanha o cursor; logo inclina em 3D e "enverga" com a velocidade da rolagem
   - Raio dispara ao encaixar no cabeçalho, ao passar o mouse ou tocar no logo
   - GSAP + ScrollTrigger + Lenis para entradas, scrollytelling e micro-interações
   Tudo respeita prefers-reduced-motion e funciona (sem animação) se as bibliotecas não carregarem. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Sem GSAP não há quem revele o conteúdo escondido: mostra tudo.
  if (!hasGsap) root.classList.remove('motion');

  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  /* ---------------- Menu mobile ---------------- */
  var toggle = document.querySelector('.menu-toggle');
  var links = document.querySelector('.nav-links');
  var setMenu = function (open) {
    links.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  };
  toggle.addEventListener('click', function () { setMenu(!links.classList.contains('is-open')); });
  links.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  /* ---------------- Cabeçalho ---------------- */
  var header = document.querySelector('.site-header');
  var onScrollHeader = function () { header.classList.toggle('is-scrolled', window.scrollY > 10); };
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* ---------------- Logo voador ---------------- */
  var heroSlot = document.getElementById('heroLogoSlot');
  var brandSlot = document.getElementById('brandSlot');
  var brandLink = brandSlot.closest('a');

  function setupFlyingLogo() {
    if (reduce || !window.FLTEC_LOGO_SVG) { root.classList.remove('fly'); return; }

    var fly = document.createElement('div');
    fly.className = 'fly-logo';
    fly.setAttribute('aria-hidden', 'true');
    var inner = document.createElement('div');
    inner.className = 'fly-inner';
    inner.innerHTML = window.FLTEC_LOGO_SVG;
    fly.appendChild(inner);
    document.body.appendChild(fly);

    var svg = inner.querySelector('svg');
    var follow = svg.querySelector('#flx-follow');

    var W = 0, H = 0;
    var state = { x: 0, y: 0, s: 1, p: 0 };
    var docked = false;
    var dirty = true;

    // springs
    var rx = 0, ry = 0, sk = 0, fx = 0, fy = 0;
    var rxT = 0, ryT = 0, fxT = 0, fyT = 0;
    var pointer = null;
    var lastY = window.scrollY;

    function measure() {
      var r = heroSlot.getBoundingClientRect();
      W = r.width; H = r.height;
      fly.style.width = W + 'px';
      fly.style.height = H + 'px';
      dirty = true;
    }

    var easeInOut = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

    // Replay do raio: reinicia o ciclo das animações em loop (mantém a entrada concluída)
    var lastZap = 0;
    function zap() {
      var now = performance.now();
      if (now - lastZap < 1400) return;
      lastZap = now;
      if (!svg.getAnimations) return;
      svg.getAnimations({ subtree: true }).forEach(function (an) {
        var name = an.animationName || '';
        if (name.indexOf('logoIn') === -1 && name.indexOf('mouseIn') === -1) an.currentTime = 0;
      });
    }

    function position() {
      var a = heroSlot.getBoundingClientRect();
      var b = brandSlot.getBoundingClientRect();
      var range = Math.max(240, window.innerHeight * .6);
      var p = clamp(window.scrollY / range, 0, 1);
      var e = easeInOut(p);
      state.x = lerp(a.left, b.left, e);
      state.y = lerp(a.top, b.top, e);
      state.s = W ? lerp(a.width, b.width, e) / W : 1;
      state.p = p;
      fly.style.transform = 'translate3d(' + state.x.toFixed(2) + 'px,' + state.y.toFixed(2) + 'px,0) scale(' + state.s.toFixed(4) + ')';

      if (p >= .999 && !docked) { docked = true; fly.classList.add('is-docked'); zap(); }
      else if (p < .97 && docked) { docked = false; fly.classList.remove('is-docked'); }
    }

    function tick() {
      var y = window.scrollY;
      var vel = y - lastY;
      lastY = y;
      if (vel !== 0 || dirty) { position(); dirty = false; }

      // alvos guiados pelo ponteiro
      if (pointer && W) {
        var w = W * state.s, h = H * state.s;
        var cx = state.x + w * .5, cy = state.y + h * .58;
        var gdx = clamp((pointer.x - cx) / (window.innerWidth * .5), -1, 1);
        var gdy = clamp((pointer.y - cy) / (window.innerHeight * .5), -1, 1);
        fxT = gdx * 46; fyT = gdy * 34; // o mouse do logo "olha" para o cursor

        if (state.p < .35) {
          var ldx = clamp((pointer.x - cx) / (w * .6), -1, 1);
          var ldy = clamp((pointer.y - cy) / (h * .6), -1, 1);
          ryT = ldx * 12; rxT = -ldy * 9;
        } else { rxT = 0; ryT = 0; }
      } else { fxT = 0; fyT = 0; rxT = 0; ryT = 0; }

      var skT = clamp(-vel * .4, -10, 10); // enverga com a velocidade da rolagem
      rx += (rxT - rx) * .08; ry += (ryT - ry) * .08; sk += (skT - sk) * .12;
      fx += (fxT - fx) * .1; fy += (fyT - fy) * .1;

      inner.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) skewX(' + sk.toFixed(2) + 'deg)';
      if (follow) follow.setAttribute('transform', 'translate(' + fx.toFixed(1) + ' ' + fy.toFixed(1) + ')');

      requestAnimationFrame(tick);
    }

    if (finePointer) {
      window.addEventListener('pointermove', function (e) { pointer = { x: e.clientX, y: e.clientY }; }, { passive: true });
      document.addEventListener('pointerleave', function () { pointer = null; });
    }
    heroSlot.addEventListener('pointerenter', zap);
    heroSlot.addEventListener('click', zap);
    brandLink.addEventListener('pointerenter', function () { if (docked) zap(); });

    window.addEventListener('resize', measure);
    if (window.ResizeObserver) new ResizeObserver(measure).observe(heroSlot);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

    measure();
    position();
    requestAnimationFrame(function () { fly.classList.add('is-ready'); });
    requestAnimationFrame(tick);
  }
  setupFlyingLogo();

  /* ---------------- Spotlight do cartão (CSS vars) ---------------- */
  var tracker = document.getElementById('tracker');
  tracker.addEventListener('pointermove', function (e) {
    var r = tracker.getBoundingClientRect();
    tracker.style.setProperty('--sx', (e.clientX - r.left) + 'px');
    tracker.style.setProperty('--sy', (e.clientY - r.top) + 'px');
  });

  /* ---------------- Etapas do cartão ---------------- */
  var trackerSteps = tracker.querySelectorAll('.step');
  function setStage(n) {
    trackerSteps.forEach(function (li, i) {
      li.classList.toggle('is-done', i < n);
      li.classList.toggle('is-current', i === n);
      li.classList.toggle('is-pending', i > n);
    });
  }

  if (!hasGsap || reduce) return;

  /* ================= GSAP ================= */
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  /* Rolagem suave (Lenis) */
  var lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: .1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = id === '#inicio' ? 0 : document.querySelector(id);
      if (target === null) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -84, duration: 1.3 });
      else window.scrollTo({ top: target === 0 ? 0 : target.getBoundingClientRect().top + window.scrollY - 84, behavior: 'smooth' });
    });
  });

  /* Entrada do hero: um único momento orquestrado */
  var heroTl = gsap.timeline({ defaults: { ease: 'expo.out', duration: 1 }, delay: .15 });
  heroTl
    .fromTo('.hero .kicker', { autoAlpha: 0, x: -24 }, { autoAlpha: 1, x: 0, duration: .8 })
    .fromTo('.hero h1 .line > span', { autoAlpha: 0, yPercent: 110 }, { autoAlpha: 1, yPercent: 0, stagger: .12, duration: 1.1 }, '-=.55')
    .fromTo('.hero-lead', { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0 }, '-=.75')
    .fromTo('.hero-actions .button', { autoAlpha: 0, '--my': '18px' }, { autoAlpha: 1, '--my': '0px', stagger: .1 }, '-=.75')
    .fromTo('.hero-note, .logo-hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: .8 }, '-=.6');

  /* Revelações em cascata (stagger) */
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: function (els) {
      gsap.fromTo(els, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, stagger: .09, duration: .75, ease: 'expo.out', overwrite: true });
    }
  });

  /* Barra de progresso no cabeçalho */
  gsap.to('.scroll-progress', {
    scaleX: 1, ease: 'none',
    scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: .3 }
  });

  /* Faixa decorativa do contato: parallax leve */
  gsap.fromTo('.contact-stripe', { xPercent: -60 }, {
    xPercent: 80, ease: 'none',
    scrollTrigger: { trigger: '.contact-box', start: 'top bottom', end: 'bottom top', scrub: true }
  });

  /* Processo: linha que se desenha + cartão que avança junto (scrollytelling) */
  gsap.fromTo('.process-fill', { scaleY: 0 }, {
    scaleY: 1, ease: 'none',
    scrollTrigger: { trigger: '.process-steps', start: 'top 62%', end: 'bottom 62%', scrub: .4 }
  });

  var steps = gsap.utils.toArray('.process-step');
  setStage(0);
  function activate(index) {
    steps.forEach(function (s, i) {
      s.classList.toggle('is-active', i <= index);
      s.classList.toggle('is-current', i === index);
    });
    setStage(index < 0 ? 0 : Number(steps[index].dataset.stage));
  }
  steps.forEach(function (step, i) {
    ScrollTrigger.create({
      trigger: step,
      start: 'top 62%',
      onEnter: function () { activate(i); },
      onLeaveBack: function () { activate(i - 1); }
    });
  });

  /* Nota 5,0 contando */
  var score = document.getElementById('scoreValue');
  var counter = { v: 0 };
  ScrollTrigger.create({
    trigger: score, start: 'top 85%', once: true,
    onEnter: function () {
      gsap.fromTo(counter, { v: 0 }, {
        v: 5, duration: 1.6, ease: 'expo.out',
        onUpdate: function () { score.textContent = counter.v.toFixed(1).replace('.', ','); }
      });
    }
  });

  /* Micro-interações: botões magnéticos + compressão no clique */
  if (finePointer) {
    document.querySelectorAll('[data-magnetic]').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        gsap.to(btn, {
          '--mx': ((e.clientX - r.left - r.width / 2) * .25) + 'px',
          '--my': ((e.clientY - r.top - r.height / 2) * .35) + 'px',
          duration: .4, ease: 'power3.out', overwrite: 'auto'
        });
      });
      btn.addEventListener('pointerleave', function () {
        gsap.to(btn, { '--mx': '0px', '--my': '0px', '--press': 1, duration: .7, ease: 'elastic.out(1, .45)', overwrite: 'auto' });
      });
    });

    /* Cartão de acompanhamento: inclinação 3D seguindo o cursor */
    var tiltX = gsap.quickTo(tracker, 'rotationY', { duration: .6, ease: 'power3.out' });
    var tiltY = gsap.quickTo(tracker, 'rotationX', { duration: .6, ease: 'power3.out' });
    gsap.set(tracker, { transformPerspective: 900 });
    tracker.addEventListener('pointermove', function (e) {
      var r = tracker.getBoundingClientRect();
      tiltX(((e.clientX - r.left) / r.width - .5) * 10);
      tiltY(-((e.clientY - r.top) / r.height - .5) * 8);
    });
    tracker.addEventListener('pointerleave', function () { tiltX(0); tiltY(0); });
  }
  document.querySelectorAll('.button').forEach(function (btn) {
    btn.addEventListener('pointerdown', function () { gsap.to(btn, { '--press': .96, duration: .12, ease: 'power2.out' }); });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      btn.addEventListener(ev, function () { gsap.to(btn, { '--press': 1, duration: .5, ease: 'elastic.out(1, .4)' }); });
    });
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
