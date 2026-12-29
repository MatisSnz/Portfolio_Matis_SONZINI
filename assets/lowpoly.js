/* Low poly : petit moteur 3D maison, sans dépendance.
   Formes à facettes, ombrage à plat, rotation, réaction au pointeur.
   Les objets sont décoratifs : les canvas sont aria-hidden. */
(function () {
  'use strict';

  /* ---------- palettes : [ombre, ton moyen, lumière] ---------- */
  var PAL = {
    blue:   ['#0F2F9E', '#1F5BFF', '#86AAFF'],
    green:  ['#0B6B45', '#22A865', '#A6EBC9'],
    coral:  ['#B8213A', '#FF5C6C', '#FFBDB6'],
    gold:   ['#B87A00', '#FFC236', '#FFEAA0'],
    violet: ['#3B10A6', '#6E36F2', '#B9A2FF'],
    ink:    ['#060C22', '#12204A', '#4A5C9E'],
    paper:  ['#AEBBE0', '#DCE6FB', '#FFFFFF']
  };
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function shade(pal, t) {
    var a = hex(pal[0]), b = hex(pal[1]), c = hex(pal[2]), r;
    t = Math.max(0, Math.min(1, t));
    if (t < 0.5) { var k = t * 2; r = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    else { var k2 = (t - 0.5) * 2; r = [b[0] + (c[0] - b[0]) * k2, b[1] + (c[1] - b[1]) * k2, b[2] + (c[2] - b[2]) * k2]; }
    return 'rgb(' + (r[0] | 0) + ',' + (r[1] | 0) + ',' + (r[2] | 0) + ')';
  }

  /* ---------- maths ---------- */
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function norm(a) { var l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function rot(p, ax, ay) {
    var cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
    var x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1];
    var y2 = y * cx - z * sx, z2 = y * sx + z * cx;
    return [x, y2, z2];
  }
  function seeded(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  /* ---------- Mesh : faces orientées vers l'extérieur grâce au centre de leur pièce ---------- */
  function Mesh() { this.faces = []; }
  Mesh.prototype.add = function (pts, tone, center) {
    // pts : tableau de [x,y,z] ; orientation corrigée pour regarder vers l'extérieur de "center"
    var n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    var m = [0, 0, 0];
    for (var i = 0; i < pts.length; i++) { m[0] += pts[i][0]; m[1] += pts[i][1]; m[2] += pts[i][2]; }
    m = [m[0] / pts.length, m[1] / pts.length, m[2] / pts.length];
    if (dot(n, sub(m, center)) < 0) { pts = pts.slice().reverse(); n = [-n[0], -n[1], -n[2]]; }
    this.faces.push({ p: pts, n: n, tone: tone || 0 });
    return this;
  };

  /* ---------- formes ---------- */
  function icosphere(r, seed, jitter) {
    var t = (1 + Math.sqrt(5)) / 2, rnd = seeded(seed || 7);
    var v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
    var f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    if ((jitter === undefined ? 0 : jitter) >= 0 && seed !== 0) { // une subdivision
      var cache = {}, nf = [];
      var mid = function (a, b) {
        var k = a < b ? a + '_' + b : b + '_' + a;
        if (cache[k] === undefined) { var p = norm([(v[a][0] + v[b][0]) / 2, (v[a][1] + v[b][1]) / 2, (v[a][2] + v[b][2]) / 2]); v.push(p); cache[k] = v.length - 1; }
        return cache[k];
      };
      f.forEach(function (q) { var a = mid(q[0], q[1]), b = mid(q[1], q[2]), c = mid(q[2], q[0]); nf.push([q[0], a, c], [q[1], b, a], [q[2], c, b], [a, b, c]); });
      f = nf;
    }
    var jr = jitter === undefined ? 0.07 : jitter;
    var vv = v.map(function (p) { var s = r * (1 + (rnd() - 0.5) * 2 * jr); return [p[0] * s, p[1] * s, p[2] * s]; });
    var m = new Mesh();
    f.forEach(function (q) { m.add([vv[q[0]], vv[q[1]], vv[q[2]]], 0, [0, 0, 0]); });
    return m;
  }

  function gem(r, h, sides) {
    var m = new Mesh(), n = sides || 8, c = [0, 0, 0];
    var ring = function (rad, y, off) { var a = []; for (var i = 0; i < n; i++) { var t = (i + (off || 0)) / n * Math.PI * 2; a.push([Math.cos(t) * rad, y, Math.sin(t) * rad]); } return a; };
    var table = ring(r * 0.52, h * 0.5, 0.5), girdle = ring(r, h * 0.12, 0), tip = [0, -h, 0];
    m.add(table.slice(), 2, c);
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      m.add([table[i], table[j], girdle[j], girdle[i]], 1, c);
      m.add([girdle[i], girdle[j], tip], 0, c);
    }
    return m;
  }

  function shield() {
    var m = new Mesh(), c = [0, 0.05, 0];
    var outline = [[-0.92, 0.88], [0, 1.08], [0.92, 0.88], [0.92, 0.12], [0.58, -0.52], [0, -1.08], [-0.58, -0.52], [-0.92, 0.12]];
    var n = outline.length, d = 0.16;
    var at = function (s, z) { return outline.map(function (p) { return [p[0] * s, p[1] * s + 0.04, z]; }); };
    var back = at(1, -d), outer = at(1, d), inner = at(0.62, d + 0.2);
    var capC = [0, 0.04, d + 0.34];
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      m.add([outer[i], outer[j], back[j], back[i]], 0, c);          // tranche
      m.add([outer[i], outer[j], inner[j], inner[i]], 1, c);        // biseau
      m.add([inner[i], inner[j], capC], 2, c);                       // dôme
      m.add([back[i], back[j], [0, 0.04, -d - 0.04]], 0, c);         // dos
    }
    return m;
  }

  function box(m, x, y0, y1, w, d) {
    var c = [x, (y0 + y1) / 2, 0], hw = w / 2, hd = d / 2;
    var P = function (sx, y, sz) { return [x + sx * hw, y, sz * hd]; };
    m.add([P(-1, y1, -1), P(1, y1, -1), P(1, y1, 1), P(-1, y1, 1)], 2, c);
    m.add([P(-1, y0, 1), P(1, y0, 1), P(1, y1, 1), P(-1, y1, 1)], 1, c);
    m.add([P(1, y0, -1), P(1, y0, 1), P(1, y1, 1), P(1, y1, -1)], 0, c);
    m.add([P(-1, y0, -1), P(-1, y0, 1), P(-1, y1, 1), P(-1, y1, -1)], 0, c);
    m.add([P(-1, y0, -1), P(1, y0, -1), P(1, y1, -1), P(-1, y1, -1)], 1, c);
    m.add([P(-1, y0, -1), P(1, y0, -1), P(1, y0, 1), P(-1, y0, 1)], 0, c);
  }
  function bars() {
    var m = new Mesh(), hs = [0.7, 1.15, 1.7, 2.35], i;
    for (i = 0; i < hs.length; i++) box(m, -1.35 + i * 0.9, -1.2, -1.2 + hs[i], 0.62, 0.62);
    return m;
  }
  function coin(r, th, sides) {
    var m = new Mesh(), n = sides || 10, c = [0, 0, 0], top = [], bot = [];
    for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2; top.push([Math.cos(t) * r, th / 2, Math.sin(t) * r]); bot.push([Math.cos(t) * r, -th / 2, Math.sin(t) * r]); }
    m.add(top, 2, c);
    var inner = top.map(function (p) { return [p[0] * 0.62, p[1] + 0.02, p[2] * 0.62]; });
    m.add(inner, 1, [0, 1, 0]);
    for (var j = 0; j < n; j++) { var k = (j + 1) % n; m.add([top[j], top[k], bot[k], bot[j]], 0, c); }
    m.add(bot, 0, c);
    return m;
  }
  function pyramid(r, h) {
    var m = new Mesh(), c = [0, 0, 0], a = [[-r, -h / 2, -r], [r, -h / 2, -r], [r, -h / 2, r], [-r, -h / 2, r]], t = [0, h / 2, 0];
    m.add(a, 0, c);
    for (var i = 0; i < 4; i++) m.add([a[i], a[(i + 1) % 4], t], i % 2 ? 1 : 2, c);
    return m;
  }

  // extrusion d'un contour (sens libre) entre deux profondeurs
  function extrude(m, pts, z0, z1, tones, c) {
    c = c || [0, 0, 0];
    var n = pts.length, f = pts.map(function (p) { return [p[0], p[1], z1]; }), b = pts.map(function (p) { return [p[0], p[1], z0]; });
    m.add(f, tones[0], c); m.add(b, tones[1], c);
    for (var i = 0; i < n; i++) { var k = (i + 1) % n; m.add([f[i], f[k], b[k], b[i]], tones[1], c); }
    return m;
  }
  // élément posé à plat sur une façade : trié juste devant elle
  function decal(m, pts, z, tone, rank, front) {
    m.add(pts.map(function (p) { return [p[0], p[1], z]; }), tone, [0, 0, -9]);
    var f = m.faces[m.faces.length - 1]; f.at = [0, 0, front]; f.rank = rank;
  }
  function rect(x0, y0, x1, y1, k) {
    k = k || 0.0001;
    return [[x0 + k, y0], [x1 - k, y0], [x1, y0 + k], [x1, y1 - k], [x1 - k, y1], [x0 + k, y1], [x0, y1 - k], [x0, y0 + k]];
  }
  // téléphone avec une pub en story : visuel, bouton lecture, appel à l'action
  function phone() {
    var m = new Mesh(), d = 0.13;
    extrude(m, rect(-0.78, -1.5, 0.78, 1.5, 0.2), -d, d, [0, 0]);
    m.faces[0].at = [0, 0, d];
    decal(m, rect(-0.67, -1.37, 0.67, 1.37, 0.14), d + 0.01, 1, 1, d);
    decal(m, [[-0.67, -0.35], [0.1, 0.35], [-0.67, 0.85]], d + 0.015, 2, 2, d);
    decal(m, [[-0.67, -0.35], [0.67, -0.55], [0.1, 0.35]], d + 0.015, 3, 2, d);
    decal(m, [[0.67, -0.55], [0.67, 1.1], [0.1, 0.35]], d + 0.015, 2, 2, d);
    decal(m, rect(-0.56, 1.18, -0.08, 1.25, 0.02), d + 0.02, 4, 3, d);
    decal(m, rect(0.02, 1.18, 0.56, 1.25, 0.02), d + 0.02, 5, 3, d);
    decal(m, [[-0.22, 0.5], [0.34, 0.16], [-0.22, -0.18]], d + 0.04, 6, 4, d);
    decal(m, rect(-0.5, -1.18, 0.5, -0.84, 0.1), d + 0.03, 4, 3, d);
    return m;
  }
  function megaphone() {
    var m = new Mesh(), n = 8, c = [0, 0, 0], i, a = [], b = [], e = [];
    for (i = 0; i < n; i++) { var t = i / n * Math.PI * 2, y = Math.cos(t), z = Math.sin(t); a.push([-0.75, y * 0.24, z * 0.24]); b.push([0.7, y * 0.82, z * 0.82]); e.push([0.45, y * 0.5, z * 0.5]); }
    for (i = 0; i < n; i++) { var k = (i + 1) % n; m.add([a[i], a[k], b[k], b[i]], 0, c); }
    m.add(a, 1, c);
    // pavillon ouvert : on voit l'intérieur
    for (i = 0; i < n; i++) { k = (i + 1) % n; m.add([b[i], b[k], e[k], e[i]], 1, [-3, 0, 0]); }
    m.add(e, 2, [-3, 0, 0]);
    var g = new Mesh(); extrude(g, [[-0.5, -0.2], [-0.12, -0.28], [-0.2, -0.95], [-0.52, -0.95]], -0.12, 0.12, [1, 1], [-0.33, -0.6, 0]);
    m.faces = m.faces.concat(g.faces);
    return m;
  }
  // étincelle à quatre branches : l'IA
  function spark(r) {
    var m = new Mesh(), o = [], i;
    for (i = 0; i < 8; i++) { var t = i / 8 * Math.PI * 2, q = i % 2 ? r * 0.34 : r; o.push([Math.sin(t) * q, Math.cos(t) * q, 0]); }
    for (i = 0; i < 8; i++) { var k = (i + 1) % 8; m.add([o[i], o[k], [0, 0, r * 0.32]], i % 2, [0, 0, 0]); m.add([o[i], o[k], [0, 0, -r * 0.32]], i % 2, [0, 0, 0]); }
    return m;
  }

  function ngon(cx, cy, r, n, off) { var a = []; for (var i = 0; i < n; i++) { var t = (off || 0) + i / n * Math.PI * 2; a.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return a; }
  // loupe : anneau, verre, manche
  function loupe() {
    var m = new Mesh(), n = 10, o = ngon(0, 0, 1, n), q = ngon(0, 0, 0.74, n), d = 0.13, i;
    for (i = 0; i < n; i++) {
      var k = (i + 1) % n, c = [(o[i][0] + q[k][0]) / 2, (o[i][1] + q[k][1]) / 2, 0], P = function (p, z) { return [p[0], p[1], z]; };
      m.add([P(o[i], d), P(o[k], d), P(q[k], d), P(q[i], d)], 0, c); m.add([P(o[i], -d), P(o[k], -d), P(q[k], -d), P(q[i], -d)], 0, c);
      m.add([P(o[i], d), P(o[k], d), P(o[k], -d), P(o[i], -d)], 0, [0, 0, 0]);
      m.faces.push({ p: [P(q[i], d), P(q[i], -d), P(q[k], -d), P(q[k], d)], n: norm([-(q[i][0] + q[k][0]), -(q[i][1] + q[k][1]), 0]), tone: 0 });
    }
    decal(m, q, -0.02, 1, 0, -0.3);
    decal(m, [[-0.45, 0.1], [-0.1, 0.5], [0.02, 0.4], [-0.35, -0.02]], 0, 2, 1, -0.3);
    var g = new Mesh(); extrude(g, [[0.66, -0.86], [0.86, -0.66], [1.78, -1.5], [1.72, -1.72], [1.5, -1.78]], -0.17, 0.17, [3, 3], [1.25, -1.25, 0]);
    m.faces = m.faces.concat(g.faces); return m;
  }
  // manette de jeu
  function pad() {
    var m = new Mesh(), d = 0.24;
    var s = [[-0.95, 0.72], [-0.35, 0.62], [0.35, 0.62], [0.95, 0.72], [1.38, 0.3], [1.55, -0.62], [1.2, -0.95], [0.72, -0.42], [-0.72, -0.42], [-1.2, -0.95], [-1.55, -0.62], [-1.38, 0.3]];
    extrude(m, s, -d, d, [0, 1]); m.faces[0].at = [0, 0, d];
    decal(m, rect(-1.03, 0.02, -0.43, 0.2), d + 0.02, 2, 1, d); decal(m, rect(-0.82, -0.19, -0.64, 0.41), d + 0.02, 2, 1, d);
    decal(m, ngon(0.72, 0.34, 0.13, 8), d + 0.02, 3, 1, d); decal(m, ngon(0.96, 0.1, 0.13, 8), d + 0.02, 4, 1, d);
    decal(m, ngon(0.72, -0.14, 0.13, 8), d + 0.02, 5, 1, d); decal(m, ngon(0.48, 0.1, 0.13, 8), d + 0.02, 2, 1, d);
    return m;
  }
  // pion : socle, corps, tête
  function pawn() {
    var m = new Mesh(), n = 8, L = [[0.62, -0.95], [0.62, -0.75], [0.3, -0.6], [0.2, 0.15], [0.36, 0.25]], i, j;
    for (j = 0; j < L.length - 1; j++) for (i = 0; i < n; i++) {
      var A = i / n * Math.PI * 2, B = (i + 1) / n * Math.PI * 2, p = function (l, t) { return [Math.cos(t) * l[0], l[1], Math.sin(t) * l[0]]; };
      m.add([p(L[j], A), p(L[j], B), p(L[j + 1], B), p(L[j + 1], A)], 0, [0, (L[j][1] + L[j + 1][1]) / 2, 0]);
    }
    icosphere(0.42, 6, 0.03).faces.forEach(function (f) { m.faces.push({ p: f.p.map(function (q) { return [q[0], q[1] + 0.55, q[2]]; }), n: f.n, tone: 0 }); });
    return m;
  }
  // fenêtre de site
  function browser() {
    var m = new Mesh(), d = 0.1;
    extrude(m, rect(-1.6, -1.1, 1.6, 1.1, 0.16), -d, d, [0, 1]); m.faces[0].at = [0, 0, d];
    decal(m, rect(-1.5, 0.78, 1.5, 1, 0.08), d + 0.01, 1, 1, d);
    decal(m, rect(-1.35, 0.32, 0.1, 0.52), d + 0.01, 2, 1, d); decal(m, rect(-1.35, 0, -0.25, 0.2), d + 0.01, 2, 1, d);
    decal(m, rect(-1.35, -0.42, -0.65, -0.18, 0.1), d + 0.02, 3, 2, d);
    decal(m, rect(0.35, -0.85, 1.4, 0.55, 0.12), d + 0.01, 4, 1, d);
    decal(m, [[0.5, -0.7], [0.9, 0.05], [1.3, -0.7]], d + 0.02, 5, 2, d); decal(m, ngon(1.12, 0.28, 0.13, 8), d + 0.02, 6, 2, d);
    decal(m, rect(-1.35, -0.85, -0.6, -0.62), d + 0.01, 1, 1, d); decal(m, rect(-0.48, -0.85, 0.2, -0.62), d + 0.01, 1, 1, d);
    return m;
  }
  function cursor() { var m = new Mesh(); return extrude(m, [[0, 0], [0, -1.15], [0.27, -0.9], [0.46, -1.3], [0.68, -1.19], [0.5, -0.8], [0.85, -0.78]], -0.1, 0.1, [0, 0], [0.3, -0.75, 0]); }

  var SHAPES = { icosphere: icosphere, gem: gem, shield: shield, bars: bars, coin: coin, pyramid: pyramid };

  /* ---------- scènes : liste d'objets {mesh, pal, pos, scale, spin, orbit, bob} ---------- */
  var PHONE = [PAL.ink, PAL.paper, PAL.blue, PAL.violet, PAL.blue, PAL.paper, PAL.gold];
  function sceneHero() {
    return [
      { mesh: phone(), pal: PHONE, pos: [0, 0, 0], scale: 0.92, spinY: 0, sway: 0.42 },
      { mesh: megaphone(), pal: [PAL.coral, PAL.paper, PAL.coral], scale: 0.62, orbit: { r: 1.75, y: 0.75, speed: 0.5, ph: 0.4 }, sway: 0.5 },
      { mesh: spark(0.62), pal: [PAL.green], orbit: { r: 1.7, y: -0.75, speed: 0.5, ph: 2.5 }, sway: 0.7 },
      { mesh: coin(0.36, 0.13, 10), pal: [PAL.gold], orbit: { r: 1.8, y: 0.05, speed: 0.5, ph: 4.5 }, spinY: 1.3, tilt: 1 }
    ];
  }
  var SCENES = {
    hero: sceneHero,
    marketing: function () { return [{ mesh: icosphere(1.25, 11, 0.09), pal: [PAL.green], scale: 1, spinY: 0.35 }, { mesh: pyramid(0.22, 0.5), pal: [PAL.gold], orbit: { r: 1.9, y: 0.7, speed: 0.6, ph: 0 }, spinY: 1.2 }]; },
    ads: function () { return [{ mesh: bars(), pal: [PAL.blue], scale: 0.95, spinY: 0.28 }, { mesh: coin(0.42, 0.14, 10), pal: [PAL.gold], pos: [1.2, 1.55, 0], bob: { amp: 0.14, speed: 1.6 }, spinY: 1.6, tilt: 0.7 }]; },
    adsw: function () { return [{ mesh: bars(), pal: [PAL.paper], scale: 0.95, spinY: 0.28 }, { mesh: coin(0.42, 0.14, 10), pal: [PAL.gold], pos: [1.2, 1.55, 0], bob: { amp: 0.14, speed: 1.6 }, spinY: 1.6, tilt: 0.7 }]; },
    studio: function () { return [
      { mesh: bars(), pal: [PAL.paper], pos: [-0.75, -0.25, -1.1], scale: 0.95 },
      { mesh: coin(0.5, 0.17, 10), pal: [PAL.gold], pos: [0.62, 1.75, -1.1], bob: { amp: 0.12, speed: 1.6 }, spinY: 1.2, tilt: 0.8 },
      { mesh: phone(), pal: PHONE, pos: [1.15, -0.2, 0.55], scale: 0.86, sway: 0.22 },
      { mesh: megaphone(), pal: [PAL.coral, PAL.paper, PAL.coral], pos: [-1.25, -0.75, 0.95], scale: 0.85, bob: { amp: 0.06, speed: 1.3 }, sway: 0.25 },
      { mesh: spark(0.5), pal: [PAL.green], pos: [-1.55, 1.15, 0.2], bob: { amp: 0.1, speed: 1.1 }, sway: 0.8 }
    ]; },
    crea2: function () { return [
      { mesh: phone(), pal: PHONE, pos: [0.15, 0, 0], scale: 1.02, sway: 0.3 },
      { mesh: gem(0.62, 0.8, 8), pal: [PAL.green], pos: [-1.5, 0.75, 0.3], bob: { amp: 0.1, speed: 1.2 }, spinY: 0.6 },
      { mesh: spark(0.55), pal: [PAL.gold], pos: [1.6, 1.15, 0.1], bob: { amp: 0.08, speed: 1.5 }, sway: 0.9 },
      { mesh: megaphone(), pal: [PAL.blue, PAL.paper, PAL.blue], pos: [1.45, -0.95, 0.7], scale: 0.6, sway: 0.4 }
    ]; },
    seo: function () { return [
      { mesh: bars(), pal: [PAL.paper], pos: [-0.35, -0.1, -1.2], scale: 0.95 },
      { mesh: loupe(), pal: [PAL.ink, PAL.paper, PAL.blue, PAL.gold], pos: [0.1, 0.25, 0.8], scale: 0.98, sway: 0.25, bob: { amp: 0.08, speed: 1.1 } },
      { mesh: spark(0.5), pal: [PAL.blue, PAL.violet], pos: [-1.55, 1.3, 0.4], sway: 0.8, bob: { amp: 0.08, speed: 1.4 } }
    ]; },
    jeu: function () { return [
      { mesh: pad(), pal: [PAL.paper, PAL.violet, PAL.ink, PAL.gold, PAL.coral, PAL.green], pos: [0, -0.35, 0.3], scale: 1.08, sway: 0.28, tilt: 0.12 },
      { mesh: pawn(), pal: [PAL.gold], pos: [-1.35, 1.2, -0.5], scale: 0.72, spinY: 0.5 },
      { mesh: pawn(), pal: [PAL.coral], pos: [0.1, 1.45, -0.9], scale: 0.72, spinY: 0.5 },
      { mesh: pawn(), pal: [PAL.green], pos: [1.45, 1.15, -0.5], scale: 0.72, spinY: 0.5 }
    ]; },
    web: function () { return [
      { mesh: browser(), pal: [PAL.paper, PAL.blue, PAL.ink, PAL.coral, PAL.blue, PAL.paper, PAL.gold], pos: [0, 0.15, 0], scale: 1.12, sway: 0.28 },
      { mesh: cursor(), pal: [PAL.ink], pos: [0.55, -0.35, 1], scale: 0.85, bob: { amp: 0.09, speed: 1.6 }, sway: 0.15 },
      { mesh: gem(0.42, 0.55, 6), pal: [PAL.coral], pos: [-1.75, -1.15, 0.5], spinY: 0.7 }
    ]; },
    crea: function () { return [{ mesh: gem(1.05, 1.3, 8), pal: [PAL.coral], scale: 1, spinY: 0.5 }, { mesh: gem(0.28, 0.4, 5), pal: [PAL.blue], orbit: { r: 1.7, y: 0.5, speed: 0.7, ph: 1 }, spinY: 1.1 }, { mesh: pyramid(0.2, 0.45), pal: [PAL.gold], orbit: { r: 1.6, y: -0.6, speed: 0.7, ph: 4 }, spinY: 1.3 }]; },
ia: function () { return [{ mesh: spark(1.75), pal: [PAL.paper, PAL.blue], sway: 0.6 }, { mesh: spark(0.6), pal: [PAL.gold], pos: [1.75, 1.05, 0.2], sway: 0.9 }, { mesh: icosphere(0.34, 3, 0.05), pal: [PAL.green], orbit: { r: 1.9, y: -0.9, speed: 0.7, ph: 0 }, spinY: 1 }]; },
    shield: function () { return [{ mesh: shield(), pal: [PAL.blue, PAL.blue, PAL.paper], scale: 1.1, spinY: 0, sway: 0.55 }]; }
  };

  /* ---------- rendu ---------- */
  var LIGHT = norm([-0.45, 0.75, 0.62]);

  function Stage(canvas, name, opts) {
    this.c = canvas; this.ctx = canvas.getContext('2d');
    this.objs = SCENES[name](); this.t = Math.random() * 10; this.px = 0; this.py = 0; this.tx = 0; this.ty = 0;
    this.opts = opts || {}; this.visible = false; this.last = 0; this.raf = 0;
    this.baseTilt = this.opts.tilt === undefined ? 0.3 : this.opts.tilt;
    this.zoom = { studio: 0.84, ia: 0.82, hero: 0.98, crea2: 0.92, seo: 0.88, jeu: 0.92, web: 0.92 }[name] || 1;
    this.resize();
  }
  Stage.prototype.resize = function () {
    var r = this.c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(60, r.width); this.h = Math.max(60, r.height);
    this.c.width = Math.round(this.w * d); this.c.height = Math.round(this.h * d);
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  Stage.prototype.draw = function (t) {
    var ctx = this.ctx, W = this.w, H = this.h, polys = [], self = this;
    ctx.clearRect(0, 0, W, H);
    var unit = Math.min(W, H) / 4.5 * this.zoom, fl = 9;
    this.px += (this.tx - this.px) * 0.08; this.py += (this.ty - this.py) * 0.08;
    var worldY = this.py * 0.9, worldX = this.baseTilt + this.px * 0.5;
    this.objs.forEach(function (o, oi) {
      var scale = o.scale || 1, pos = o.pos ? o.pos.slice() : [0, 0, 0];
      var spin = (o.spinY || 0) * t + (o.sway ? Math.sin(t * 0.8) * o.sway : 0);
      if (o.orbit) { var a = t * o.orbit.speed + o.orbit.ph; pos = [Math.cos(a) * o.orbit.r, o.orbit.y, Math.sin(a) * o.orbit.r]; }
      if (o.bob) pos[1] += Math.sin(t * o.bob.speed) * o.bob.amp;
      var pal = o.pal;
      o.mesh.faces.forEach(function (f) {
        var pts = f.p.map(function (p) {
          var q = rot([p[0] * scale, p[1] * scale, p[2] * scale], o.tilt || 0, spin);
          q = [q[0] + pos[0], q[1] + pos[1], q[2] + pos[2]];
          return rot(q, worldX, worldY);
        });
        var n = rot(rot(f.n, o.tilt || 0, spin), worldX, worldY);
        if (n[2] <= 0) return; // face cachée
        var zc = 0;
        if (f.at) { // face d'une même façade : profondeur commune, ordre imposé
          var an = rot([f.at[0] * scale, f.at[1] * scale, f.at[2] * scale], o.tilt || 0, spin);
          zc = rot([an[0] + pos[0], an[1] + pos[1], an[2] + pos[2]], worldX, worldY)[2] + (f.rank || 0) * 0.001;
        } else { pts.forEach(function (p) { zc += p[2]; }); zc /= pts.length; }
        var lit = Math.max(0, dot(n, LIGHT));
        var P = pal[Math.min(f.tone, pal.length - 1)];
        polys.push({ z: zc, pts: pts, col: shade(P, 0.12 + lit * 0.9) });
      });
    });
    polys.sort(function (a, b) { return a.z - b.z; });
    polys.forEach(function (pl) {
      ctx.beginPath();
      pl.pts.forEach(function (p, i) {
        var s = fl / (fl - p[2] * 0.35), x = W / 2 + p[0] * unit * s, y = H / 2 - p[1] * unit * s;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      });
      ctx.closePath(); ctx.fillStyle = pl.col; ctx.strokeStyle = pl.col; ctx.lineWidth = 0.9; ctx.lineJoin = 'round';
      ctx.fill(); ctx.stroke();
    });
  };
  Stage.prototype.loop = function (now) {
    var self = this;
    if (!this.visible) { this.raf = 0; return; }
    var dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0.016; this.last = now;
    this.t += dt; this.draw(this.t);
    this.raf = requestAnimationFrame(function (n) { self.loop(n); });
  };

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stages = [];

  function mount(canvas) {
    if (!canvas.getContext) return;
    var s = new Stage(canvas, canvas.getAttribute('data-lowpoly') || 'hero', { tilt: parseFloat(canvas.getAttribute('data-tilt')) });
    if (isNaN(s.opts.tilt)) s.baseTilt = 0.3;
    stages.push(s);
    s.draw(s.t);
    if (reduce) return;
    var host = canvas.closest('[data-lowpoly-host]') || canvas.parentElement;
    host.addEventListener('pointermove', function (e) {
      var r = host.getBoundingClientRect();
      s.ty = ((e.clientX - r.left) / r.width - 0.5) * 1.6;
      s.tx = ((e.clientY - r.top) / r.height - 0.5) * 0.9;
    });
    host.addEventListener('pointerleave', function () { s.tx = 0; s.ty = 0; });
    var io = new IntersectionObserver(function (en) {
      s.visible = en[0].isIntersecting;
      if (s.visible && !s.raf) { s.last = 0; s.raf = requestAnimationFrame(function (n) { s.loop(n); }); }
    }, { rootMargin: '80px' });
    io.observe(canvas);
  }

  var rz;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () { stages.forEach(function (s) { s.resize(); s.draw(s.t); }); }, 120);
  });

  window.LowPoly = { mount: mount, PAL: PAL };
  document.querySelectorAll('canvas[data-lowpoly]').forEach(mount);
})();
