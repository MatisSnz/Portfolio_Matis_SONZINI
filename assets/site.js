/* Portfolio Matis Sonzini : comportements. Le contenu reste lisible si ce script échoue. */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- mails préremplis : toujours un modèle professionnel ---------- */
  var TO = 'sonzini.matis@gmail.com', FILL = '[à compléter]';
  function buildMail(o) {
    o = o || {};
    var L = ['Bonjour Matis,', '', "J'espère que tu vas bien."];
    if (o.topic) L.push('', 'Je te contacte au sujet de : ' + o.topic + '.');
    L.push('',
      "J'ai un projet : " + FILL,
      'Besoin : ' + (o.needs && o.needs.length ? o.needs.join(', ') : FILL),
      'Côté budget, nous sommes actuellement sur : ' + (o.budget ? o.budget + ' de budget média par mois' : FILL),
      'Nous aimerions prendre une direction : ' + FILL,
      'Échéance souhaitée : ' + FILL,
      '',
      'Pour que tu comprennes mieux le projet :',
      '- Marque ou site : ' + FILL,
      '- Contexte et objectif principal : ' + FILL,
      '- Cible : ' + FILL,
      '- Plateformes déjà utilisées : ' + FILL,
      '',
      'Je reste disponible pour un échange par téléphone ou en visio.',
      '',
      'Bien cordialement,',
      '[Prénom et nom]',
      '[Entreprise]',
      '[Téléphone]');
    return 'mailto:' + TO + '?subject=' + encodeURIComponent(o.subject || 'Prise de contact') + '&body=' + encodeURIComponent(L.join('\n'));
  }
  $$('a[href^="mailto:"]').forEach(function (a) {
    if (a.id === 'send' || a.hasAttribute('data-plain')) return;
    var m = (a.getAttribute('href') || '').match(/subject=([^&]*)/);
    var topic = m ? decodeURIComponent(m[1]) : '';
    a.setAttribute('href', topic ? buildMail({ subject: 'Projet : ' + topic, topic: topic }) : buildMail({}));
  });

  /* ---------- intro : mots, compteur, barre ---------- */
  var root = document.documentElement;
  function whenReady(fn) {
    if (root.classList.contains('ready')) fn(); else document.addEventListener('introdone', fn, { once: true });
  }
  (function intro() {
    var el = $('#intro'), wEl = $('#introWord'), cEl = $('#introCount'), bar = $('#introBar');
    var done = false;
    function finish() {
      if (done) return; done = true;
      root.classList.add('ready');
      if (el) { el.classList.add('is-out'); setTimeout(function () { root.classList.remove('intro'); }, 750); } else { root.classList.remove('intro'); }
      document.dispatchEvent(new Event('introdone'));
    }
    if (!el || !wEl || reduce) { root.classList.remove('intro'); finish(); return; }
    var words = ['Analyse.', 'Stratégie.', 'Performance.'], wi = 0, dur = 2400, t0 = null;
    function swap(i) {
      wEl.classList.add('out');
      setTimeout(function () { wEl.textContent = words[i]; wEl.classList.remove('out'); }, 220);
    }
    (function tick(t) {
      if (done) return;
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      cEl.textContent = String(Math.round(p * 100)).padStart(3, '0');
      bar.style.width = (p * 100) + '%';
      var idx = Math.min(words.length - 1, Math.floor(p * words.length));
      if (idx !== wi) { wi = idx; swap(idx); }
      if (p < 1) requestAnimationFrame(tick); else setTimeout(finish, 350);
    })(performance.now());
  })();

  whenReady(function () {
  /* ---------- révélations au défilement (échelonnées par groupe) ---------- */
  $$('[data-stagger]').forEach(function (g) {
    $$('[data-r]', g).forEach(function (el, i) { if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', (i * 90) + 'ms'); });
  });
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (!e.isIntersecting) return;
        var el = e.target; el.classList.add('is-in'); io.unobserve(el);
        // une fois apparu, on rend la main aux effets de survol du composant
        setTimeout(function () { el.removeAttribute('data-r'); el.classList.remove('is-in'); }, 900 + (parseFloat(el.style.getPropertyValue('--d')) || 0)); });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    $$('[data-r]').forEach(function (el) { io.observe(el); });
  } else {
    $$('[data-r]').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- compteurs ---------- */
  function fmt(el, v) { el.textContent = (el.getAttribute('data-prefix') || '') + Math.round(v) + (el.getAttribute('data-suffix') || ''); }
  var counters = $$('[data-count]');
  if (!reduce && 'IntersectionObserver' in window) {
    counters.forEach(function (el) { fmt(el, 0); });
    var co = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        co.unobserve(e.target);
        var el = e.target, to = parseFloat(el.getAttribute('data-count')), t0 = null, dur = 1400;
        (function step(t) {
          if (t0 === null) t0 = t;
          var p = Math.min(1, (t - t0) / dur), k = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
          fmt(el, to * k);
          if (p < 1) requestAnimationFrame(step);
        })(performance.now());
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { co.observe(el); });
  }

  /* ---------- plateformes qui défilent ---------- */
  var words = $$('.cycle-w');
  if (words.length) {
    var cur = 0;
    words[0].classList.add('is-on');
    if (!reduce) {
      setInterval(function () {
        var out = words[cur];
        out.classList.remove('is-on'); out.classList.add('is-out');
        cur = (cur + 1) % words.length;
        var nxt = words[cur];
        nxt.classList.remove('is-out'); nxt.style.transition = 'none'; nxt.style.transform = 'translateY(110%)';
        void nxt.offsetWidth; nxt.style.transition = ''; nxt.style.transform = '';
        nxt.classList.add('is-on');
        setTimeout(function () { out.classList.remove('is-out'); }, 520);
      }, 2200);
    }
  }

  });

  /* ---------- carrousel de campagnes ---------- */
  var V = [ // [fichier, vignette, marque, titre]
    ['campaigns/bensimon-video-prix.mp4.mp4', 'campaigns/posters/bensimon-video-prix.jpg', 'Bensimon', 'Vidéo prix'],
    ['campaigns/bricolage direct noel.mp4', 'campaigns/posters/bricolage-direct-noel.jpg', 'Bricolage Direct', 'Noël'],
    ['campaigns/Steiner80%.mp4', 'campaigns/posters/Steiner80-.jpg', 'Bricolage Direct', 'Steiner'],
    ['campaigns/dr-pierre-ricaud-creme-zoom.mp4', 'campaigns/posters/dr-pierre-ricaud-creme-zoom.jpg', 'Dr Pierre Ricaud', 'Crème, zoom produit'],
    ['campaigns/pierre-ricaud-sonia.mp4', 'campaigns/posters/pierre-ricaud-sonia.jpg', 'Dr Pierre Ricaud', 'Sonia'],
    ['campaigns/ekoi cofidis.mp4', 'campaigns/posters/ekoi-cofidis.jpg', 'Ekoi', 'Cofidis'],
    ['campaigns/ekoi-city-style.mp4', 'campaigns/posters/ekoi-city-style.jpg', 'Ekoi', 'City style'],
    ['campaigns/lyly-et-oli-sapin-noel.mp4', 'campaigns/posters/lyly-et-oli-sapin-noel.jpg', 'Lyly & Oli', 'Sapin de Noël'],
    ['campaigns/mincidelice-regime.mp4', 'campaigns/posters/mincidelice-regime.jpg', 'Mincidélice', 'Régime'],
    ['campaigns/pmu-crea.mp4', 'campaigns/posters/pmu-crea.jpg', 'PMU', 'Créa'],
    ['campaigns/simone-perele-pre-soldes.mp4', 'campaigns/posters/simone-perele-pre-soldes.jpg', 'Simone Pérèle', 'Pré-soldes'],
    ['campaigns/simone-perele-soldes.mp4', 'campaigns/posters/simone-perele-soldes.jpg', 'Simone Pérèle', 'Soldes']
  ];
  var I = [ // [image, marque, titre]
    ['campaigns/bensimon-la-tennis.jpg', 'Bensimon', 'La Tennis'],
    ['campaigns/bricolage-direct-steiner.jpg', 'Bricolage Direct', 'Steiner'],
    ['campaigns/fitadium.jpg', 'Fitadium', 'Social proof'],
    ['campaigns/ekoi-city-style.jpg', 'Ekoi', 'City style'],
    ['campaigns/tourtel-twist.jpg', 'Tourtel Twist', 'Twist'],
    ['campaigns/bensimon-soldes.jpg', 'Bensimon', 'Soldes'],
    ['campaigns/lashile-good-hair.jpg', 'Lashilé Beauty', 'Good hair'],
    ['campaigns/mincidelice.jpg', 'Mincidélice', 'Acquisition']
  ];
  var NEW = [ // créations récentes (format story), en tête du carrousel
    { v: 'campaigns/tailleur-auto-black-friday.mp4', poster: 'campaigns/posters/tailleur-auto-black-friday.jpg', brand: 'Tailleur Auto', title: 'Black Friday' },
    { v: 'campaigns/guide-high-school-usa-livre.mp4', poster: 'campaigns/posters/guide-high-school-usa-livre.jpg', brand: 'Guide High School USA', title: 'Le système scolaire américain' }
  ];
  var rail = $('#rail');
  var active = null;

  function stop(media) {
    if (!media) return;
    var v = $('video', media); if (!v) return;
    v.pause(); v.muted = true; media.classList.remove('is-live', 'is-active');
    $('.cmp-bar i', media).style.width = '0';
    if (active === media) active = null;
  }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html !== undefined) n.innerHTML = html; return n; }
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function card(item) {
    var c = el('article', 'cmp-card');
    var media;
    if (item.v) {
      media = el('button', 'cmp-media');
      media.type = 'button';
      media.setAttribute('aria-label', 'Lire la vidéo : ' + item.brand + ', ' + item.title);
      var img = new Image(); img.src = item.poster; img.alt = ''; img.loading = 'lazy'; img.width = 420; img.height = 746;
      var vid = document.createElement('video');
      vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'none'; vid.setAttribute('playsinline', '');
      vid.dataset.src = encodeURI(item.v);
      media.appendChild(img); media.appendChild(vid);
      media.appendChild(el('span', 'cmp-play', '<svg class="ico" aria-hidden="true"><use href="#i-play"/></svg>'));
      media.appendChild(el('span', 'cmp-bar', '<i></i>'));
      var load = function () { if (!vid.src) { vid.src = vid.dataset.src; } };
      var preview = function () {
        if (active === media) return;
        load(); media.classList.add('is-live');
        var p = vid.play(); if (p && p.catch) p.catch(function () {});
      };
      var leave = function () { if (active !== media) { vid.pause(); media.classList.remove('is-live'); } };
      media.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') preview(); });
      media.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') leave(); });
      media.addEventListener('focus', preview);
      media.addEventListener('blur', leave);
      media.addEventListener('click', function () {
        if (active === media) { // second clic : pause
          if (vid.paused) { vid.play(); } else { vid.pause(); }
          return;
        }
        stop(active); load();
        active = media; media.classList.add('is-live', 'is-active');
        vid.muted = false; vid.currentTime = 0;
        var p = vid.play(); if (p && p.catch) p.catch(function () { vid.muted = true; vid.play(); });
      });
      vid.addEventListener('timeupdate', function () { if (vid.duration) $('.cmp-bar i', media).style.width = (vid.currentTime / vid.duration * 100) + '%'; });
    } else {
      media = el('div', 'cmp-media');
      var im = new Image(); im.src = item.poster; im.alt = item.brand + ', ' + item.title; im.loading = 'lazy'; im.width = 338; im.height = 600;
      media.appendChild(im);
    }
    c.appendChild(media);
    c.appendChild(el('div', 'cmp-cap', '<strong>' + esc(item.brand) + '</strong><span>' + esc(item.title) + '</span>'));
    return c;
  }

  if (rail) {
    var items = NEW.slice(), i = 0;
    while (i < V.length || i < I.length) {
      if (i < V.length) items.push({ v: V[i][0], poster: V[i][1], brand: V[i][2], title: V[i][3] });
      if (i < I.length) items.push({ poster: I[i][0], brand: I[i][1], title: I[i][2] });
      i++;
    }
    items.forEach(function (it) { rail.appendChild(card(it)); });
    var step = function () { var c = $('.cmp-card', rail); return c ? c.getBoundingClientRect().width * 2 + 32 : 400; };
    $('#railPrev').addEventListener('click', function () { rail.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }); });
    $('#railNext').addEventListener('click', function () { rail.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }); });
    rail.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { rail.scrollBy({ left: step() / 2, behavior: 'smooth' }); }
      if (e.key === 'ArrowLeft') { rail.scrollBy({ left: -step() / 2, behavior: 'smooth' }); }
    });
    // glisser à la main (souris) avec inertie ; le tactile utilise le défilement natif
    (function drag() {
      var down = false, moved = false, sx = 0, sl = 0, lastX = 0, lastT = 0, v = 0, raf = 0;
      rail.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        cancelAnimationFrame(raf); rail.classList.remove('is-dragging');
        down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; lastX = e.clientX; lastT = performance.now(); v = 0;
      });
      rail.addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - sx;
        if (!moved && Math.abs(dx) > 5) { moved = true; rail.classList.add('is-dragging'); try { rail.setPointerCapture(e.pointerId); } catch (err) {} }
        if (!moved) return;
        rail.scrollLeft = sl - dx;
        var now = performance.now(), dt = now - lastT;
        if (dt > 0) v = (e.clientX - lastX) / dt;
        lastX = e.clientX; lastT = now;
      });
      function end() {
        if (!down) return; down = false;
        if (!moved) return;
        var vel = -v * 16;
        (function glide() {
          if (Math.abs(vel) < 0.6) { rail.classList.remove('is-dragging'); return; }
          rail.scrollLeft += vel; vel *= 0.94; raf = requestAnimationFrame(glide);
        })();
      }
      rail.addEventListener('pointerup', end);
      rail.addEventListener('pointercancel', end);
      rail.addEventListener('click', function (e) { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
      rail.addEventListener('dragstart', function (e) { e.preventDefault(); });
    })();

    // pause la vidéo active quand elle sort de l'écran
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { if (!en[0].isIntersecting) stop(active); }, { threshold: 0 }).observe(rail);
    }
  }

  /* ---------- formulaire de brief : prépare le mail ---------- */
  var send = $('#send');
  function sel(id) { return $$('#' + id + ' .pick[aria-pressed="true"]').map(function (b) { return b.textContent.trim(); }); }
  function refresh() {
    if (!send) return;
    var needs = sel('needs'), budget = sel('budgets');
    send.href = buildMail({ subject: needs.length ? 'Projet : ' + needs.join(', ') : 'Nouveau projet', needs: needs, budget: budget[0] });
  }
  $$('#needs .pick').forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); refresh(); });
  });
  $$('#budgets .pick').forEach(function (b) {
    b.addEventListener('click', function () {
      var was = b.getAttribute('aria-pressed') === 'true';
      $$('#budgets .pick').forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', was ? 'false' : 'true'); refresh();
    });
  });
  refresh();

  /* ---------- simulateur de budget ---------- */
  (function sim() {
    var root = $('#simulateur'); if (!root) return;
    var nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }), n1 = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    var ids = ['Budget', 'Cpa', 'Panier', 'Baisse'];
    function calc() {
      var v = {};
      ids.forEach(function (k) {
        var i = $('#s' + k); v[k] = parseFloat(i.value);
        var txt = nf.format(v[k]) + (k === 'Baisse' ? ' %' : ' €');
        $('#o' + k).textContent = txt; i.setAttribute('aria-valuetext', txt);
        i.style.setProperty('--p', ((v[k] - i.min) / (i.max - i.min) * 100) + '%');
      });
      var now = v.Budget / v.Cpa, neu = v.Budget / (v.Cpa * (1 - v.Baisse / 100));
      $('#rGain').textContent = '+' + nf.format((neu - now) * v.Panier) + ' €';
      $('#rNow').textContent = nf.format(now) + ' ventes, ROAS ' + n1.format(now * v.Panier / v.Budget);
      $('#rNew').textContent = nf.format(neu) + ' ventes, ROAS ' + n1.format(neu * v.Panier / v.Budget);
      $('#bNow').style.width = (now / neu * 100) + '%';
    }
    ids.forEach(function (k) { $('#s' + k).addEventListener('input', calc); });
    calc();
  })();

  /* ---------- lecteur de jeux ---------- */
  (function games() {
    var v = $('#gameVideo'), t = $('#gameToggle'); if (!v) return;
    var wanted = !reduce, seen = false;
    function label() { t.textContent = v.paused ? 'Lecture' : 'Pause'; }
    function play() { var p = v.play(); if (p && p.catch) p.catch(label); }
    v.addEventListener('play', label); v.addEventListener('pause', label);
    t.addEventListener('click', function () { wanted = v.paused; if (v.paused) play(); else v.pause(); });
    $$('.game').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('.game').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        var g = b.getAttribute('data-game');
        v.poster = 'jeux/' + g + '.jpg'; v.src = 'jeux/' + g + '.mp4';
        v.setAttribute('aria-label', 'Extrait du jeu ' + $('b', b).textContent);
        $('#gameName').textContent = $('b', b).textContent;
        wanted = true; play();
      });
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) {
      seen = e[0].isIntersecting;
      if (seen && wanted) play(); else if (!seen && !v.paused) v.pause();
    }, { threshold: 0.35 }).observe(v);
  })();

  /* ---------- choix à onglets (pages métiers) ---------- */
  $$('[data-picker]').forEach(function (root) {
    var b = $$('.pk', root), p = $$('.pp', root);
    function show(i) { b.forEach(function (x, k) { x.setAttribute('aria-pressed', k === i ? 'true' : 'false'); }); p.forEach(function (x, k) { x.hidden = k !== i; }); }
    b.forEach(function (x, i) { x.addEventListener('click', function () { show(i); }); });
    show(0);
  });
  $$('.tri').forEach(function (b) { b.addEventListener('click', function () { b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') === 'true' ? 'false' : 'true'); }); });
  $$('[data-score]').forEach(function (root) {
    var c = $$('input', root), n = $('[data-score-n]', root), t = $('[data-score-t]', root);
    function up() {
      var k = c.filter(function (x) { return x.checked; }).length, first = c.filter(function (x) { return !x.checked; })[0];
      n.textContent = k;
      t.textContent = k === 6 ? 'Vous êtes prêt. Il reste à trouver les bons angles, et à tenir le rythme.'
        : k === 0 ? 'Cochez les cases : je vous dis par où commencer.'
        : 'Commencez par ceci : ' + $('b', first.closest('label')).textContent.toLowerCase() + '.';
    }
    c.forEach(function (x) { x.addEventListener('change', up); }); up();
  });
  $$('.nav-more').forEach(function (d) {
    document.addEventListener('click', function (e) { if (!d.contains(e.target)) d.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.open) { d.open = false; $('summary', d).focus(); } });
  });

  /* ---------- menu mobile ---------- */
  (function menu() {
    var nav = $('.nav'), btn = $('.menu-btn'); if (!nav || !btn) return;
    function set(open) { nav.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); btn.textContent = open ? 'Fermer' : 'Menu'; }
    btn.addEventListener('click', function () { set(!nav.classList.contains('is-open')); });
    $$('.nav-links a, .nav .btn', nav).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { set(false); btn.focus(); } });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target)) set(false); });
  })();

  /* ---------- cycle de la performance : survol, focus, toucher ---------- */
  (function cycle() {
    var cy = $('#cy'); if (!cy) return;
    var panel = $('#cyPanel'), body = $('.cy-body', panel);
    var labels = $$('.cy-l', cy), segs = $$('.cy-seg', cy), cur = -1;
    function activate(i) {
      if (i === cur) return; cur = i;
      var l = labels[i];
      labels.forEach(function (x, k) { x.classList.toggle('is-active', k === i); });
      segs.forEach(function (x, k) { x.classList.toggle('is-active', k === i); });
      panel.style.setProperty('--t', l.style.getPropertyValue('--t'));
      panel.style.setProperty('--k', l.style.getPropertyValue('--k'));
      panel.classList.add('is-on');
      $('.cy-ptitle', panel).textContent = $('.cy-name', l).textContent;
      $('.cy-pmore', panel).textContent = l.getAttribute('data-more');
      $('.cy-ppractice span', panel).textContent = l.getAttribute('data-practice');
      body.style.animation = 'none'; void body.offsetWidth; body.style.animation = '';
    }
    labels.concat(segs).forEach(function (el) {
      var i = parseInt(el.getAttribute('data-i'), 10);
      el.addEventListener('mouseenter', function () { activate(i); });
      el.addEventListener('focus', function () { activate(i); });
      el.addEventListener('click', function () { activate(i); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(i); } });
    });
    activate(0); // la première étape est déjà ouverte
  })();
})();
