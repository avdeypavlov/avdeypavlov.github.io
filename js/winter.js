// © 2026 Avdey Pavlov. All rights reserved.
(function () {
  "use strict";
  var today = new Date(), root = document.documentElement;
  if (today.getMonth() !== 11 && today.getMonth() > 1) return;

  var css = document.createElement("style");
  css.textContent = `
    html.winter:not(.dark) { --background: 210 4% 88%;
      --color-primary-10: hsl(var(--primary) / 0.14); --color-primary-20: hsl(var(--primary) / 0.28); --color-primary-30: hsl(var(--primary) / 0.62);
      --color-primary-40: hsl(var(--primary) / 0.66); --color-primary-60: hsl(var(--primary) / 0.74); --color-primary-75: hsl(var(--primary) / 0.86); --color-primary: hsl(var(--primary) / 0.95); }
    html.winter:not(.dark) .browser-window { background: #fff; }
    html.winter:not(.dark) :is(.seg, .lang-switch, .winter-pair, .name-cv:not(:hover)) { background: rgb(255 255 255 / 0.4); }
    html.winter:not(.dark) :is(.seg .pill, .lang-switch-thumb) { background: rgb(255 255 255 / 0.85); }
    html.winter.dark :is(.seg, .lang-switch, .winter-pair) { background: rgb(255 255 255 / 0.03);
      --color-primary-30: hsl(var(--primary) / 0.46); --color-primary-40: hsl(var(--primary) / 0.46); --color-primary-75: hsl(var(--primary) / 0.82); }
    html.winter.dark :is(.seg .pill, .lang-switch-thumb) { background: rgb(255 255 255 / 0.06); }
    html.winter:not(.dark) .case-sidebar { --color-primary-40: hsl(var(--primary) / 0.46); }
    html.winter .case-toc li[data-active="true"] a { color: hsl(var(--primary)); }
    .winter-pair { display: flex; border-radius: 999px; corner-shape: round; background: var(--color-primary-4); }
    .winter-pair .theme-toggle:not(:hover) { background: none; }
    .winter-toggle { display: flex; align-items: center; justify-content: center; flex: none; width: 30px; height: 30px; padding: 0;
      border: 0; border-radius: 50%; corner-shape: round; background: none; color: var(--color-primary-40);
      cursor: pointer; transition: color 150ms, background 150ms, transform 0.1s ease; }
    .winter-toggle[aria-pressed="true"] { color: var(--color-primary-75); }
    .winter-toggle:active { transform: scale(0.98); }
    .winter-toggle:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 2px; }
    @media (hover: hover) and (pointer: fine) { .winter-toggle:hover { background: var(--color-primary-10); color: var(--color-primary); } }
    .winter-toggle svg { transition: transform 600ms cubic-bezier(0.22, 1, 0.36, 1); }
    .winter-toggle[aria-pressed="true"] svg { transform: rotate(60deg); }
    .winter-sky, .winter-air { position: fixed; top: 0; left: 0; width: 100%; height: 100vh; height: 100lvh; pointer-events: none; }
    .winter-sky { z-index: -1; opacity: 0; transition: opacity 800ms ease; }
    .winter-air { z-index: 25; }
    .winter-room { position: absolute; top: 0; left: 0; width: 100%; height: 100vh; pointer-events: none; }
    html:not(.resume-over) .winter-room { animation: winter-room 500ms ease; }
    @keyframes winter-room { from { opacity: 0; } }
    html:not(.resume-over) .is-leaving .winter-room { opacity: 0; transition: opacity 100ms; }
    html.resume-over .winter-room { clip-path: inset(0 round 38px); }
    html:not(.snowing) .winter-room { display: none; }
    .snow-host { position: relative; }
    .snowcap { position: absolute; z-index: 2; margin: -72px 0 0 -24px; pointer-events: none; opacity: 0;
      transform: scaleY(0); transform-origin: 0 72px; transition: transform 800ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease; }
    .frost { position: absolute; z-index: 1; pointer-events: none; clip-path: circle(0 at var(--from) 100%); transition: clip-path 1800ms cubic-bezier(0.22, 1, 0.36, 1) 500ms; }
    html.snowing .frost { clip-path: circle(156px at var(--from) 100%); }
    html:not(.winter) .frost { transition: clip-path 500ms ease; }
    html.snowing .winter-sky, html.snowing .snowcap { opacity: 1; }
    html.snowing .snowcap { transform: none; }
    html:not(.winter) .winter-sky, html:not(.winter) .snowcap { visibility: hidden; transition: opacity 500ms ease, transform 500ms ease, visibility 0s 500ms; }
    html.snow-grab :is(.work-grid, .profile, .case-article, .resume-text) { cursor: grab; }
    html.snow-grabbing, html.snow-grabbing * { cursor: grabbing !important; }
    @media (prefers-reduced-motion: reduce) { .winter-sky, .snowcap, .frost, .winter-toggle svg { transition: none !important; } }`;
  document.head.appendChild(css);

  var STEP = 3, UP = 72, LOW = 14, PAD = 24, THIN = 1.6, CELL = 8.5;
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  var ratio = function () { return Math.min(2, devicePixelRatio || 1); };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function lim(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var drifts = [], COL = {}, scenes = [], scene = null;
  var ZONE = ".work, .profile, .case-article, .resume";
  function addDrift(host, box, thick, big, man, roof) {
    var cv = document.createElement("canvas");
    cv.className = "snowcap";
    cv.setAttribute("aria-hidden", "true");
    host.classList.add("snow-host");
    host.appendChild(cv);
    drifts.push({ cv: cv, box: box, roof: roof, from: 0, slim: host === box && big < 8, thick: thick, big: big, man: man, w: 0, h: [], goal: [], quiet: 0 });
  }
  function ease(q) { return q * q * (3 - 2 * q); }
  function size(d) {
    var w = d.box.offsetWidth, k = ratio(), own = d.cv.parentElement === d.box;
    if (w) { d.cv.style.top = (own ? -d.box.clientTop : d.box.offsetTop) + "px"; d.cv.style.left = (own ? -d.box.clientLeft : d.box.offsetLeft) + "px"; }
    var from = d.roof && w ? Math.max(0, Math.round(d.roof.getBoundingClientRect().right - d.box.getBoundingClientRect().left) - 6) : 0;
    if (!w || (w === d.w && k === d.k && from === d.from)) return;
    var n = Math.ceil(w / STEP) + 1, old = d.h, p = [rnd(0, 6), rnd(0, 6), rnd(0, 6)];
    d.w = w; d.k = k; d.from = from; d.goal = []; d.h = [];
    d.R = Math.min(parseFloat(getComputedStyle(d.box).borderTopLeftRadius) || 0, d.box.offsetHeight / 2);
    for (var i = 0; i < n; i++) {
      var x = i * STEP, e = lim(Math.min(x, w - x) - 1, 0, 15) / 15;
      var thin = 1, side = Math.min(x, w - x);
      if (from) thin = ease(lim(x - from, 0, 72) / 72);
      if (d.slim) thin = ease(lim((side - d.R * 0.4) / (w * 0.32), 0, 1));
      d.goal[i] = Math.sqrt(1 - (1 - e) * (1 - e)) * thin * d.thick * (1 + 0.18 * Math.sin(x / 120 + p[0]) + 0.1 * Math.sin(x / 61 + p[1]) + 0.04 * Math.sin(x / 23 + p[2]));
      d.h[i] = !d.goal[i] ? 0 : old.length ? old[Math.min(old.length - 1, Math.round(i * old.length / n))] : d.goal[i];
    }
    d.cv.width = (w + PAD * 2) * k; d.cv.height = (UP + LOW) * k;
    d.cv.style.width = w + PAD * 2 + "px"; d.cv.style.height = UP + LOW + "px";
    d.dirty = d.moving = true;
  }
  function colors() {
    var dark = root.classList.contains("dark");
    COL = dark ? { dark: dark, top: "#eef0f1", low: "#c6cdd6", edge: "rgba(255,255,255,.35)", flake: "rgb(226,234,243)" }
      : { dark: dark, top: "#ffffff", low: "#dfe3e8", edge: "rgba(92,102,116,.4)", flake: "#ffffff", rim: "rgba(84,94,108,.62)" };
    drawFrost(scene);
    drifts.forEach(function (d) { d.dirty = true; });
    furnish();
  }
  function hAt(d, x) { return d.h[lim(Math.round(x / STEP), 0, d.h.length - 1)] || 0; }
  function corner(d, x) {
    var q = d.R - Math.min(x, d.w - x);
    return q > 0 ? Math.min(LOW - 3, d.R - Math.sqrt(Math.max(0, d.R * d.R - q * q))) : 0;
  }
  function paint(d) {
    d.dirty = false;
    var c = d.cv.getContext("2d"), n = d.h.length, pts = [], x, i;
    c.setTransform(d.k, 0, 0, d.k, 0, 0);
    c.clearRect(0, 0, d.w + PAD * 2, UP + LOW);
    c.translate(PAD, UP);
    function point(x) {
      var q = x / STEP, a = Math.min(n - 2, Math.floor(q)), h = d.h[a] + (d.h[a + 1] - d.h[a]) * (q - a);
      var t = 1 - Math.min(1, (Math.min(x, d.w - x) - 1.5) / 5), m = Math.sqrt(1 - t * t);
      pts.push([x, corner(d, x), h * m, m * Math.min(1, h / 7) * (1.6 + 0.9 * Math.sin(x / 33))]);
    }
    for (x = 1.5; x < d.w - 1.5; x += x < 21 || x > d.w - 24 ? 0.75 : STEP) point(x);
    point(d.w - 1.5);
    var g = c.createLinearGradient(0, -d.thick - 5, 0, 4);
    g.addColorStop(0, COL.top); g.addColorStop(0.35, COL.top); g.addColorStop(1, COL.low);
    c.beginPath();
    pts.forEach(function (p) { c.lineTo(p[0], p[1] - p[2]); });
    for (i = pts.length - 1; i >= 0; i--) c.lineTo(pts[i][0], pts[i][1] + pts[i][3]);
    c.closePath(); c.fillStyle = g; c.fill();
    c.strokeStyle = COL.edge; c.lineWidth = 1; c.beginPath();
    for (i = 1; i < pts.length; i++) {
      var p = pts[i - 1], q = pts[i], seen = lim((Math.min(p[2], q[2]) - 0.6) / 2.4, 0, 1);
      if (seen < 1) {
        c.stroke(); c.beginPath();
        if (seen) { c.globalAlpha = seen; c.moveTo(p[0], p[1] - p[2]); c.lineTo(q[0], q[1] - q[2]); c.stroke(); c.globalAlpha = 1; c.beginPath(); }
        c.moveTo(q[0], q[1] - q[2]);
      } else { if (i === 1) c.moveTo(p[0], p[1] - p[2]); c.lineTo(q[0], q[1] - q[2]); }
    }
    c.stroke();
    balls.forEach(function (b) { if (b.d === d && b.pop == null) ball(c, b, b.x, yOf(b)); });
    men.forEach(function (m) { if (m.d === d) snowman(c, m); });
  }
  function grow(d, dt) {
    var h = d.h, most = 0;
    for (var i = 1; i < h.length - 1; i++) {
      var step = d.goal[i] ? (d.goal[i] - h[i]) * dt / (d.goal[i] > h[i] ? 25 : 90) + (h[i - 1] + h[i + 1] - 2 * h[i]) * 0.06 : -h[i];
      h[i] += step;
      most = Math.max(most, Math.abs(d.goal[i] - h[i]));
    }
    d.dirty = true;
    d.moving = most > 0.6;
  }

  var REST = { reach: 1.6, deep: 1.3, thick: 1.1, dark: 0.25 }, HOVER = { reach: 2.1, deep: 2, thick: 1.7, dark: 0.35 };
  function rime(c, R, h, down, up, seed, f) {
    function roll(a, b) { seed = seed * 16807 % 2147483647; return a + seed / 2147483647 * (b - a); }
    function edge(s) {
      var q = Math.PI * 0.75 - s / R;
      if (q > Math.PI * 1.5) return { x: R + (q - Math.PI * 1.5) * R, y: 0, n: Math.PI / 2 };
      if (q < Math.PI / 2) return { x: R + (Math.PI / 2 - q) * R, y: h, n: -Math.PI / 2 };
      return { x: R + Math.cos(q) * R, y: R + Math.sin(q) * R, n: q + Math.PI };
    }
    var D = down * f.reach, U = up * f.reach, farD = down * HOVER.reach, farU = up * HOVER.reach, most = 3;
    function force(s) { return Math.pow(Math.max(0, 1 - (s > 0 ? s / D : -s / U)), 1.2); }
    function out() { return lim((f.thick / most * 1.12 - roll(0, 1)) / 0.12, 0, 1); }
    function needle(x, y, a, len, bend, alpha, width) {
      c.globalAlpha = Math.min(1, alpha * (0.5 + f.thick / 2)); c.lineWidth = width;
      c.beginPath(); c.moveTo(x, y);
      c.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5, x + Math.cos(a + bend) * len, y + Math.sin(a + bend) * len);
      c.stroke();
    }
    var wave = roll(0, 6), s, p, q, i, seen;
    for (s = -farU; s < farD; s += 0.45 / most) {
      var lean = (s > 0 ? 1 : -1) * roll(0.5, 1.15), long = roll(0.4, 1), bend = roll(-0.15, 0.15), ink = roll(0.5, 1), width = roll(0.35, 0.6);
      seen = out();
      if (s > D || s < -U || !seen) continue;
      p = edge(s); q = force(s) * (0.55 + 0.45 * Math.sin(s * 0.55 + wave) * Math.sin(s * 0.23 + wave * 2));
      needle(p.x, p.y, p.n + lean, (2 + 13 * q * long) * f.deep * (0.4 + 0.6 * seen), bend, (0.12 + 0.7 * q * ink) * seen, width);
    }
    [[2, 1, 20], [-3, -1, 17], [down * 0.3, 1, 16]].forEach(function (one) {
      p = edge(one[0]);
      var a = p.n + one[1] * roll(0.75, 0.95), n = one[2], z = f.deep / 1.2;
      needle(p.x, p.y, a, n * z, 0, 0.6, 0.6);
      for (i = 2; i < n; i += 1.1) [-1, 1].forEach(function (side) {
        needle(p.x + Math.cos(a) * i * z, p.y + Math.sin(a) * i * z, a + side * 0.75, (n - i) * z * 0.42 * roll(0.7, 1), -side * 0.15, 0.55 * (1 - i / n) + 0.1, 0.4);
      });
    });
    for (i = 420 * most * HOVER.reach; i > 0; i--) {
      var rare = roll(0, 1), far = roll(0, 1), pale = roll(0.2, 0.85), dot = roll(0.2, 0.55);
      s = roll(-farU, farD); seen = out(); q = force(s);
      if (s > D || s < -U || !seen || rare > q + 0.08) continue;
      p = edge(s);
      var deep = f.deep * (2 + 12 * q) * Math.pow(far, 2.2);
      c.globalAlpha = lim(pale * (1 - deep / (18 * f.deep)) * seen, 0, 1);
      c.beginPath(); c.arc(p.x + Math.cos(p.n) * deep, p.y + Math.sin(p.n) * deep, dot, 0, 7); c.fill();
    }
  }
  function drawFrost(set) {
    if (!set || !set.button) return;
    var box = set.button, k = ratio(), w = 144, h = box.offsetHeight, f = {};
    if (!h) return;
    if (!set.frost.length) {
      box.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") freeze(set, 1); });
      box.addEventListener("pointerleave", function () { freeze(set, 0); });
      box.addEventListener("focus", function () { if (box.matches(":focus-visible")) freeze(set, 1); });
      box.addEventListener("blur", function () { freeze(set, 0); });
    }
    for (var key in REST) f[key] = REST[key] + (HOVER[key] - REST[key]) * set.grown;
    var ink = COL.dark ? "rgb(" + [125 - 73 * f.dark, 156 - 58 * f.dark, 186 - 43 * f.dark].map(Math.round) + ")" : "#e4f0fb";
    [0, 1].forEach(function (right) {
      var cv = set.frost[right];
      if (!cv) {
        cv = set.frost[right] = document.createElement("canvas");
        cv.className = "frost"; cv.setAttribute("aria-hidden", "true");
        cv.style.setProperty("--from", right ? "100%" : "0%");
        cv.style.cssText += ";bottom:0;" + (right ? "right" : "left") + ":0";
        set.host.appendChild(cv);
      }
      if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) {
        cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        cv.style.width = w + "px"; cv.style.height = h + "px";
      }
      var c = cv.getContext("2d"), R = h / 2;
      c.setTransform(right ? -k : k, 0, 0, k, right ? w * k : 0, 0);
      c.clearRect(0, 0, w, h); c.save();
      c.beginPath(); c.arc(R, R, R - 1, Math.PI / 2, Math.PI * 1.5); c.lineTo(w, 1); c.lineTo(w, h - 1); c.closePath(); c.clip();
      c.strokeStyle = c.fillStyle = ink; c.lineCap = "round";
      if (right) rime(c, R, h, 46, 36, 77, f); else rime(c, R, h, 54, 30, 4242, f);
      c.restore();
    });
  }
  function freeze(set, to) {
    if (set.to === to || !snowing) return;
    var from = set.grown, begin = performance.now(), time = to ? 800 : 1100;
    set.to = to;
    cancelAnimationFrame(set.growing);
    (function step(now) {
      var q = calm.matches ? 1 : lim((now - begin) / time, 0, 1);
      set.grown = from + (to - from) * (1 - Math.pow(1 - q, 2.5));
      if (!snowing || (set !== scene && set !== room)) return;
      drawFrost(set);
      if (q < 1) set.growing = requestAnimationFrame(step);
    })(begin);
  }

  var balls = [], men = [], air = [], crumbs = [], held = null, seen = null, hand = null, press = null;
  var mx = 0, my = 0, moved = false, skip = false, T = 0;
  function sink(b) {
    var R = Math.min(b.d.R, 16), k = R + b.r, x = Math.max(0, R - b.x, b.x - b.d.w + R);
    return k - Math.sqrt(Math.max(0, k * k - x * x));
  }
  function yOf(b) { return sink(b) - hAt(b.d, b.x) * 0.6 - b.r + 1; }
  function ball(c, b, x, y) {
    var p = b.wob != null ? 0.16 * Math.exp(-6 * b.wob) * Math.sin(21 * b.wob) : 0;
    c.save(); c.translate(x, y + b.r * p); c.scale(1 + 0.5 * p, 1 - p);
    var g = c.createRadialGradient(-b.r * 0.3, -b.r * 0.4, b.r * 0.2, 0, 0, b.r * 1.1);
    g.addColorStop(0, COL.top); g.addColorStop(0.55, COL.top); g.addColorStop(1, COL.low);
    c.rotate(b.a); c.beginPath();
    for (var i = 0; i < 28; i++) {
      var q = i / 14 * Math.PI, w = b.r * (0.96 + 0.03 * Math.sin(3 * q + b.s) + 0.022 * Math.sin(5 * q + b.s * 2) + 0.012 * Math.sin(8 * q + b.s * 3));
      c.lineTo(Math.cos(q) * w, Math.sin(q) * w);
    }
    c.closePath(); c.rotate(-b.a); c.fillStyle = g; c.fill();
    c.strokeStyle = COL.edge; c.lineWidth = 1; c.stroke();
    c.clip(); c.rotate(b.a); c.globalAlpha = 0.3; c.fillStyle = COL.low;
    [0.7, 3.4].forEach(function (q) { c.beginPath(); c.ellipse(Math.cos(q) * b.r * 0.8, Math.sin(q) * b.r * 0.8, b.r * 0.75, b.r * 0.42, q + 1.57, 0, 7); c.fill(); });
    c.restore();
  }
  function roll(b, to) {
    var d = b.d, area = 0, a = Math.max(0, Math.floor(Math.min(b.x, to) / STEP)), z = Math.min(d.h.length - 1, Math.ceil(Math.max(b.x, to) / STEP));
    for (var i = a; i <= z; i++) { var t = Math.max(0, d.h[i] - THIN); d.h[i] -= t; area += t * STEP; }
    b.r = Math.min(Math.max(d.big, b.r), Math.sqrt(b.r * b.r + area / Math.PI));
    b.r = Math.min(b.r, d.big);
    b.a += (to - b.x) / b.r;
    b.x = to;
    d.dirty = d.moving = true;
  }
  function crumble(X, Y, r) {
    for (var i = 0; i < 6 + r * 0.7; i++) {
      var s = i % 2 ? 1 : -1;
      crumbs.push({ x: X + s * r * rnd(0.4, 1), y: Y + r * rnd(-0.6, 0.3), vx: s * rnd(20, 110), vy: rnd(-150, -20), r: rnd(0.8, 2.6), end: Y + r + rnd(0, 10) });
    }
  }
  function pile(b, dt) {
    var d = b.d, k0 = b.pop, k1 = b.pop = Math.min(1, k0 + dt / 0.38), s = 14 + b.was * 1.1, all = Math.PI * b.was * b.was / (s * 2.5066), i, q;
    var from = Math.max(1, Math.floor((b.x - s * 3) / STEP)), to = Math.min(d.h.length - 2, Math.ceil((b.x + s * 3) / STEP));
    for (i = from; i <= to; i++) if (d.goal[i]) d.h[i] = Math.min(30, d.h[i] + all * (k1 - k0) * Math.exp(-Math.pow((i * STEP - b.x) / s, 2) / 2));
    for (q = 0; q < 3; q++) for (i = from; i <= to; i++) if (d.goal[i]) d.h[i] += (d.h[i - 1] + d.h[i + 1] - 2 * d.h[i]) * 0.3;
    d.dirty = d.moving = true;
    return k1 < 1;
  }
  function let_go() {
    if (held) { var b = held.b; if (b.r < 6) b.melt = true; else { b.vx = lim(b.vx || 0, -600, 600); b.free = true; b.drag = 10; b.rest = 0; } }
    held = seen = null;
  }

  function tiers(m) {
    var y = 1 - hAt(m.d, m.x) * 0.6;
    return m.rs.map(function (r, i) { return (y -= i ? (m.rs[i - 1] + r) * 0.8 : r); });
  }
  function next(m, r) { var last = m.to[m.to.length - 1]; return lim(r, last * 0.72, last * 0.8); }
  function snowman(c, m) {
    var t = tiers(m), b = m.rs[1], h = m.rs[2], by = t[1], hy = t[2];
    function pop(i) { var q = lim(((m.done || 0) - 0.25 - i * 0.2) / 0.28, 0, 1); return q ? q + 0.35 * Math.sin(Math.PI * q) : 0; }
    function dot(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
    c.save(); c.translate(m.x, 0); c.lineCap = c.lineJoin = "round";
    if (m.wob != null) c.rotate(0.13 * Math.exp(-4 * m.wob) * Math.sin(17 * m.wob));
    var arms = pop(3);
    if (arms) {
      c.strokeStyle = COL.dark ? "#a0765a" : "#7a5136"; c.lineWidth = 1.5;
      [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * b * 0.8, by - 1); c.lineTo(s * b * (0.8 + 1.1 * arms), by - b * (s > 0 ? 1.05 : 0.35) * arms); c.stroke(); });
    }
    m.rs.forEach(function (r, i) { ball(c, { r: r, a: 0, s: m.s[i] }, 0, t[i]); });
    if (m.rs.length > 2) {
      c.fillStyle = "#23262b";
      if (pop(1)) { dot(-h * 0.34, hy - h * 0.18, h * 0.13 * pop(1)); dot(h * 0.34, hy - h * 0.18, h * 0.13 * pop(1)); }
      if (pop(4)) { dot(0, by, b * 0.1 * pop(4)); dot(0, by + b * 0.45, b * 0.1 * pop(4)); }
      var w = pop(0), y = hy + h * 0.82, n = pop(2);
      if (w) {
        c.strokeStyle = m.scarf; c.lineWidth = h * 0.38; c.beginPath(); c.moveTo(-h * 0.72 * w, y - 1); c.quadraticCurveTo(0, y + h * 0.3, h * 0.72 * w, y - 1); c.stroke();
        c.lineWidth = h * 0.32; c.beginPath(); c.moveTo(h * 0.45, y); c.lineTo(h * 0.62, y + h * 0.8 * w); c.stroke();
      }
      if (n) { c.fillStyle = "#ee8a3c"; c.beginPath(); c.moveTo(0, hy - h * 0.08); c.lineTo(h * 1.05 * n, hy + h * 0.14); c.lineTo(0, hy + h * 0.24); c.closePath(); c.fill(); }
    }
    c.restore();
  }
  function spot(b) {
    var found = null;
    function near(d, x, y, r, make) {
      if (found || !d.rect) return;
      var X = d.rect.left + x, Y = d.rect.top + scrollY + y;
      if (Math.abs(b.X - X) < r * 1.4 + 14 && b.Y > Y - 48 && b.Y < Y + r * 2.2) { found = make; found.X = X; found.Y = Y; }
    }
    men.forEach(function (m) {
      if (m.rs.length > 2) return;
      var t = tiers(m), k = t.length - 1, r = next(m, b.r);
      near(m.d, m.x, t[k] - (m.rs[k] + r) * 0.8, m.rs[0], { m: m, r: r });
    });
    balls.forEach(function (q) {
      if (q.r < 7 || q.melt || q.into || q.pop != null) return;
      var r = lim(b.r, q.r * 0.72, q.r * 0.8);
      near(q.d, q.x, yOf(q) - (q.r + r) * 0.8, q.r, { b: q, r: r });
    });
    return found;
  }
  function stack(b, s) {
    var m = s.m;
    if (!m) {
      balls.splice(balls.indexOf(s.b), 1);
      m = { d: s.b.d, x: s.b.x, rs: [s.b.r], to: [Math.min(s.b.r, s.b.d.man)], s: [s.b.s], scarf: ["#d8483f", "#3f7fd0", "#2f9a68", "#e0a02c"][Math.floor(rnd(0, 4))] };
      men.push(m);
      if (men.length > 5) men.shift().d.dirty = true;
    }
    m.to.push(next(m, b.r)); m.rs.push(b.r); m.s.push(b.s); m.wob = 0;
    if (m.rs.length > 2) m.done = 0;
  }
  function unstack(m) {
    var t = tiers(m), b = { X: m.d.rect.left + m.x, Y: m.d.rect.top + scrollY + t[t.length - 1], r: m.rs.pop(), s: m.s.pop(), a: 0 };
    m.to.pop(); m.done = null; m.wob = 0; m.d.dirty = true;
    if (m.rs.length < 2) { men.splice(men.indexOf(m), 1); balls.push({ d: m.d, x: m.x, r: m.rs[0], s: m.s[0], a: 0, rest: 0 }); }
    return b;
  }

  function look() { drifts.forEach(function (d) { d.rect = d.big && d.w ? d.box.getBoundingClientRect() : null; }); }
  function overBall(x, y, more) {
    return balls.find(function (b) { return !b.melt && !b.into && b.pop == null && b.d.rect && !(b.d.slim && y > b.d.rect.top + 3) && Math.hypot(x - b.d.rect.left - b.x, y - b.d.rect.top - yOf(b)) < b.r + more; });
  }
  function overMan(x, y) {
    return men.find(function (m) {
      if (!m.d.rect) return false;
      var t = tiers(m), Y = y - m.d.rect.top;
      return Math.abs(x - m.d.rect.left - m.x) < m.rs[0] + 6 && Y < 6 && Y > t[t.length - 1] - m.rs[m.rs.length - 1] - 4;
    });
  }
  function driftAt(x, y, up) {
    return drifts.find(function (d) { return d.rect && x > d.rect.left + (d.from ? d.from + 8 : -8) && x < d.rect.right + 8 && y > d.rect.top - (d.big < 10 ? 12 : up) && y < d.rect.top + (d.slim ? 3 : 7); });
  }
  function deep(d) { return d.slim ? 3 : d.big < 10 ? 12 : 36; }
  function other(box) { return !!box && !(room && room.on && room.box === box); }
  function control(e) { var el = e.target.closest && e.target.closest("a, button, input, dialog"); return !e.target.closest || !!el && (el.tagName !== "DIALOG" || other(el)); }
  function playing(e) { return snowing && !calm.matches && e.pointerType === "mouse" && !other(document.querySelector("dialog[open]")); }

  function mascot(x, y) { return !!window.mascotAt && window.mascotAt(x, y); }
  function past() {
    if (!held) return false;
    held.past = held.past || held.way || Math.sign(mx - held.b.d.rect.left - held.was);
    return !held.past || held.way !== -held.past;
  }
  window.snowDepth = function (host, x) {
    var d = (scene ? scene.drifts : drifts).find(function (d) { return host.parentElement.contains(d.box); });
    if (!d || !d.h.length) return 0;
    x = lim(x, 0, d.w);
    var q = x / STEP, i = Math.min(d.h.length - 2, Math.floor(q));
    return d.h[i] + (d.h[i + 1] - d.h[i]) * (q - i) - corner(d, x);
  };
  function tread(d, dt) {
    if (window.mascotFeet) window.mascotFeet(d.box).forEach(function (feet) {
      for (var i = Math.max(1, Math.ceil((feet.x - feet.half) / STEP)); i <= Math.min(d.h.length - 2, (feet.x + feet.half) / STEP); i++) {
        var low = d.thick * (0.5 + 0.5 * Math.pow(Math.abs(i * STEP - feet.x) / feet.half, 6)), over = d.h[i] - low;
        if (over > 0.3) { d.h[i] -= over * Math.min(1, dt * 9); d.dirty = d.moving = true; }
      }
    });
  }

  function onMove(e) {
    if (!playing(e)) return;
    mx = e.clientX; my = e.clientY;
    if (!held && !hand && !press && !seen && !(e.target.closest && e.target.closest(ZONE))) { root.classList.remove("snow-grab"); return; }
    moved = true;
    wake();
  }
  function follow() {
    moved = false;
    if (press && !hand && Math.hypot(mx - press.x, my - press.y) > 6) take(press);
    if (hand) return;
    var near = !press && mascot(mx, my);
    if (near && !past()) { root.classList.remove("snow-grab"); return let_go(); }
    if (!near && held) held.past = 0;
    var man = overMan(mx, my), mine = held && !man && my > held.b.d.rect.top - held.b.r * 2 - 30 && my < held.b.d.rect.top + deep(held.b.d) && mx > held.b.d.rect.left + held.b.d.from - 8 && held.b.d;
    var d = mine || (!man && ((overBall(mx, my, 5) || {}).d || driftAt(mx, my, 24)));
    if (near && !mine) { root.classList.remove("snow-grab"); return let_go(); }
    root.classList.toggle("snow-grab", !!(d || man));
    if (press) return;
    if (!d || d.quiet > T) return let_go();
    if (mine) { held.x = mx - d.rect.left; return; }
    var x = lim(mx - d.rect.left, 2, d.w - 2);
    if (!seen || seen.d !== d) { let_go(); seen = { d: d, x: x }; return; }
    var b = balls.find(function (b) { return b.d === d && !b.melt && !b.into && b.pop == null && Math.abs(b.x - x) < b.r + 10; });
    if (!b) {
      if (Math.abs(x - seen.x) < 12) return;
      b = { d: d, x: seen.x, r: 3, a: 0, s: rnd(0, 6) };
      balls.push(b);
      if (balls.length > 16) balls.shift().d.dirty = true;
    }
    b.free = false; b.rest = 0;
    held = { b: b, x: x, was: x, off: b.x - x, way: 0, turn: 0, v: 0 };
  }
  function take(p) {
    var b;
    if (p.man && men.indexOf(p.man) >= 0) b = unstack(p.man);
    else if (p.ball && balls.indexOf(p.ball) >= 0) {
      b = p.ball; balls.splice(balls.indexOf(b), 1); b.d.dirty = true;
      b = { X: b.d.rect.left + b.x, Y: b.d.rect.top + scrollY + yOf(b), r: b.r, s: b.s, a: b.a };
    } else {
      var d = p.drift, j = Math.round((p.x - d.rect.left) / STEP);
      for (var i = Math.max(0, j - 4); i <= Math.min(d.h.length - 1, j + 4); i++) d.h[i] = Math.min(d.h[i], THIN + Math.abs(i - j));
      d.dirty = d.moving = true;
      b = { X: p.x, Y: p.y + scrollY, r: 8, s: rnd(0, 6), a: 0 };
    }
    b.r = Math.max(7, b.r); b.vx = b.vy = 0;
    held = seen = null; hand = b;
    root.classList.add("snow-grabbing");
  }
  function release() {
    press = null;
    if (!hand) return;
    var b = hand, s = spot(b) || spot({ X: mx, Y: my + scrollY, r: b.r });
    hand = null; skip = true;
    setTimeout(function () { skip = false; }, 60);
    root.classList.remove("snow-grabbing");
    if (s) stack(b, s); else { b.vx = lim(b.vx, -900, 900); b.vy = lim(b.vy, -900, 900); air.push(b); }
    wake();
  }
  document.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerdown", function (e) {
    press = null;
    if (!playing(e) || e.button || control(e) || !e.target.closest(ZONE) || mascot(e.clientX, e.clientY)) return;
    look();
    var p = { x: e.clientX, y: e.clientY, man: overMan(e.clientX, e.clientY), ball: overBall(e.clientX, e.clientY, 8), drift: driftAt(e.clientX, e.clientY, 14) };
    if (p.man || p.ball || p.drift) press = p;
  });
  document.addEventListener("mousedown", function (e) { if (press) e.preventDefault(); });
  document.addEventListener("pointerup", release);
  document.addEventListener("pointercancel", release);
  addEventListener("blur", release);
  root.addEventListener("pointerleave", function () { if (held || seen) { let_go(); wake(); } });
  document.addEventListener("click", function (e) {
    if (skip) { skip = false; e.preventDefault(); e.stopPropagation(); return; }
    if (!snowing || calm.matches || control(e) || !e.target.closest(ZONE) || (e.pointerType && e.pointerType !== "mouse") || mascot(e.clientX, e.clientY)) return;
    look();
    var m = overMan(e.clientX, e.clientY), b = !m && overBall(e.clientX, e.clientY, 5);
    if (m && e.detail < 2) m.wob = 0;
    else if (m) {
      tiers(m).forEach(function (y, i) { crumble(m.d.rect.left + m.x, m.d.rect.top + scrollY + y, m.rs[i]); });
      men.splice(men.indexOf(m), 1);
      balls.push({ d: m.d, x: m.x, r: m.rs[0], a: 0, s: 0, pop: 0, was: Math.hypot.apply(Math, m.rs) });
      m.d.quiet = T + 0.7;
    } else if (b) {
      crumble(b.d.rect.left + b.x, b.d.rect.top + scrollY + yOf(b), b.r);
      b.pop = 0; b.was = b.r; b.free = false; b.d.quiet = T + 0.7; held = seen = null;
    } else return;
    wake();
  }, true);

  function play(dt) {
    T += dt;
    if (moved || held || hand || air.length) look();
    if (moved) follow();
    if (held) {
      if (my < held.b.d.rect.top - held.b.r * 2 - 30 || my > held.b.d.rect.top + deep(held.b.d)) let_go();
    }
    if (held && dt) {
      var h = held, b = h.b, step = h.x - h.was;
      h.was = h.x;
      if (step) {
        h.turn = Math.sign(step) === Math.sign(h.turn) ? h.turn + step : step;
        if (Math.abs(h.turn) > 5) h.way = Math.sign(h.turn);
        h.off += (h.way * b.r * 0.5 - h.off) * (1 - Math.exp(-Math.abs(step) / 26));
      }
      h.v += (step / dt - h.v) * (1 - Math.exp(-dt / 0.025));
      var x = b.x + (h.x + h.off + lim(h.v * 0.032, -14, 14) - b.x) * (1 - Math.exp(-dt / 0.04));
      b.vx = (b.vx || 0) * 0.4 + (x - b.x) / dt * 0.6;
      if (Math.abs(x - b.x) > 0.02) roll(b, x);
    }
    function ready(b) { return !b.into && !b.melt && b.pop == null; }
    for (var i = 0; i < balls.length; i++) for (var j = i + 1; j < balls.length; j++) {
      var p = balls[i], q = balls[j];
      if (p.d !== q.d || !ready(p) || !ready(q) || Math.abs(p.x - q.x) > 2 * Math.sqrt(p.r * q.r)) continue;
      if (q.r > p.r) { var swap = p; p = q; q = swap; }
      if (held && held.b === q) { held.b = p; held.off = p.x - held.x; }
      q.into = p; q.free = false; q.was = q.r; q.gap = q.x - p.x; q.p = 0; p.rest = 0;
      p.to = Math.min(p.d.big, Math.hypot(p.to || p.r, q.r));
    }
    var busy = !!(held || hand);
    balls = balls.filter(function (b) {
      var d = b.d, mine = held && held.b === b;
      if (b.pop != null) { busy = true; return pile(b, dt); }
      if (b.into) {
        busy = d.dirty = true;
        b.p = Math.min(1, b.p + dt / 0.2);
        if (b.p === 1 || balls.indexOf(b.into) < 0) { b.into.r = Math.max(b.into.r, b.into.to || 0); b.into.to = 0; b.into.wob = 0; return false; }
        b.r = b.was * Math.sqrt(1 - b.p); b.x = b.into.x + b.gap * (1 - b.p);
        return true;
      }
      if (b.wob != null) { busy = d.dirty = true; if ((b.wob += dt) > 0.6) b.wob = null; }
      if (b.melt) {
        busy = d.dirty = d.moving = true;
        b.r -= 14 * dt;
        for (var j = Math.round(b.x / STEP), i = j - 3; i <= j + 3; i++) if (d.goal[i]) d.h[i] += 8 * dt;
        return b.r > 1;
      }
      if (b.free) {
        busy = true;
        b.vx *= Math.exp(-(b.drag || 5) * dt);
        if (Math.abs(b.vx) < 8) { b.free = false; b.rest = 0; } else roll(b, b.x + b.vx * dt);
      } else if (!mine && (b.rest = (b.rest || 0) + dt) > (b.r < 8 ? 20 : 120)) b.melt = true;
      if (d.from && b.x < d.from + b.r) {
        b.x = d.from + b.r;
        if (b.free) b.vx *= -0.3;
      }
      men.forEach(function (m) {
        var gap = 2 * Math.sqrt(b.r * m.rs[0]), off = b.x - m.x;
        if (m.d !== d || Math.abs(off) >= gap) return;
        b.x = m.x + (off < 0 ? -gap : gap);
        if (b.free) { if (Math.abs(b.vx) > 40) m.wob = 0; b.vx *= -0.3; }
      });
      if (b.x < 0 || b.x > d.w) {
        if (mine) held = seen = null;
        look();
        air.push({ X: d.rect.left + b.x, Y: d.rect.top + scrollY + yOf(b), r: b.r, s: b.s, a: b.a, vx: (b.x < 0 ? -1 : 1) * lim(Math.abs(b.vx || 0), 70, 700), vy: 30 });
        d.dirty = busy = true;
        return false;
      }
      return true;
    });
    men.forEach(function (m) {
      m.rs.forEach(function (r, i) { if (Math.abs(m.to[i] - r) > 0.05) { m.rs[i] += (m.to[i] - r) * Math.min(1, dt * 11); m.d.dirty = busy = true; } });
      if (m.wob != null) { m.d.dirty = busy = true; if ((m.wob += dt) > 0.9) m.wob = null; }
      if (m.done != null && m.done < 2) { m.done += dt; m.d.dirty = busy = true; }
    });
    if (hand && dt) {
      var k = Math.min(1, dt * 28), dx = (mx - hand.X) * k, dy = (my + scrollY - hand.Y) * k;
      hand.X += dx; hand.Y += dy; hand.a += dx / hand.r * 0.3;
      hand.vx = hand.vx * 0.5 + dx / dt * 0.5; hand.vy = hand.vy * 0.5 + dy / dt * 0.5;
    }
    air = air.filter(function (b) {
      var from = b.Y + b.r;
      b.vy += 1800 * dt; b.X += b.vx * dt; b.Y += b.vy * dt; b.a += b.vx * dt / b.r;
      var d = b.vy > 0 && drifts.find(function (d) { return d.rect && b.X > d.rect.left + d.from && b.X < d.rect.right && from <= d.rect.top + scrollY + 4 && b.Y + b.r >= d.rect.top + scrollY - 6; });
      if (d) { balls.push({ d: d, x: b.X - d.rect.left, r: Math.min(b.r, d.big), s: b.s, a: b.a, wob: 0, rest: 0 }); d.dirty = true; return false; }
      return b.Y - scrollY < innerHeight + 60;
    });
    crumbs = crumbs.filter(function (q) { q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; return q.y < q.end; });
    drawAir();
    return busy || air.length > 0 || crumbs.length > 0;
  }
  var over = null;
  function drawAir() {
    if (!hand && !air.length && !crumbs.length) { if (over) { over.remove(); over.width = 0; over = null; } return; }
    var k = ratio(), s = hand && spot(hand);
    if (!over) {
      over = document.createElement("canvas");
      over.className = "winter-air"; over.setAttribute("aria-hidden", "true");
      (room && room.on ? room.box : document.body).appendChild(over);
      over.width = over.clientWidth * k; over.height = over.clientHeight * k;
    }
    var c = over.getContext("2d");
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, over.width, over.height);
    c.strokeStyle = COL.edge; c.lineWidth = 1.5;
    if (s) { c.setLineDash([3, 4]); c.beginPath(); c.arc(s.X, s.Y - scrollY, s.r, 0, 7); c.stroke(); c.setLineDash([]); }
    air.concat(hand || []).forEach(function (b) { ball(c, b, b.X, b.Y - scrollY); });
    c.beginPath();
    crumbs.forEach(function (q) { c.moveTo(q.x + q.r, q.y - scrollY); c.arc(q.x, q.y - scrollY, q.r, 0, 7); });
    c.fillStyle = COL.top; c.fill(); c.strokeStyle = COL.edge; c.lineWidth = 0.6; c.stroke();
  }

  var clock = 0, cost = 0, share = 1, sky = field("winter-sky", 120);
  function field(name, least) {
    var cv = document.createElement("canvas");
    cv.className = name;
    cv.setAttribute("aria-hidden", "true");
    return { cv: cv, least: least, W: 0, H: 0, flakes: [], gyre: null, still: 2, lines: [], mask: null, across: 0, down: 0, seenAt: -1, scroll: function () { return scrollY; } };
  }
  function flake(o) { return { q: Math.random(), x: rnd(0, o.W), y: rnd(0, o.H), z: Math.max(-0.2, 1.6 * Math.pow(Math.random(), 1.5) - 0.24), p: rnd(0, 6.28), vx: 0, vy: 22, a: 0 }; }
  function fit(o) {
    var k = ratio(), w = o.cv.clientWidth, h = o.cv.clientHeight;
    if (o.cv.width !== Math.round(w * k) || o.cv.height !== Math.round(h * k)) { o.cv.width = Math.round(w * k); o.cv.height = Math.round(h * k); }
    o.W = w; o.H = h;
    var n = Math.round(lim(o.W * o.H / 2100, o.least, 900) * share);
    while (o.flakes.length < n) o.flakes.push(flake(o));
    o.flakes.length = n;
  }
  var PANELS = ".hero-demo, .frame, .web-stage, .step-single, .box, .live-frame";
  function readLines(o) {
    o.lines = []; o.mask = null;
    var main = document.querySelector("main"), box = document.createRange(), node;
    if (!main) return;
    var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while ((node = walk.nextNode())) {
      if (!node.data.trim()) continue;
      var el = node.parentElement, side = el.closest(".profile, .case-sidebar");
      if ((!side && !main.contains(el)) || el.closest("script, style, dialog, .work-media-box, " + PANELS)) continue;
      if (side && side.matches(".case-sidebar") && o.W < 840) continue;
      var pinned = !!side && o.W >= 840;
      box.selectNodeContents(node);
      Array.prototype.forEach.call(box.getClientRects(), function (r) {
        if (r.width > 1) o.lines.push({ l: r.left, r: r.right, t: r.top + (pinned ? 0 : scrollY), b: r.bottom + (pinned ? 0 : scrollY), pinned: pinned });
      });
    }
  }
  function cover(o) {
    var at = o.scroll();
    if (o.mask && o.seenAt === at) return;
    o.seenAt = at; o.across = Math.ceil(o.W / CELL) + 1; o.down = Math.ceil(o.H / CELL) + 1;
    var far = o.far || (o.W < 700 ? 40 : 88);
    o.mask = new Float32Array(o.across * o.down).fill(1);
    o.lines.forEach(function (n) {
      var t = n.t - (n.pinned ? 0 : at), b = n.b - (n.pinned ? 0 : at), few = o.far ? 0 : o.W < 700 ? 0.2 : n.pinned ? 0 : 0.05;
      if (b < -far || t > o.H + far) return;
      for (var y = Math.max(0, Math.ceil((t - far) / CELL)); y < o.down && y * CELL < b + far; y++)
        for (var x = Math.max(0, Math.ceil((n.l - far) / CELL)); x < o.across && x * CELL < n.r + far; x++) {
          var d = Math.hypot(Math.max(n.l - x * CELL, 0, x * CELL - n.r), Math.max(t - y * CELL, 0, y * CELL - b));
          d = lim((d - 6) / (far - 6), 0, 1);
          var v = few + (1 - few) * d * d * (3 - 2 * d), i = y * o.across + x;
          if (v < o.mask[i]) o.mask[i] = v;
        }
    });
  }
  function wind(o, dt) {
    if (o.gyre) {
      o.gyre.x += o.gyre.vx * dt; o.gyre.y += o.gyre.vy * dt;
      if ((o.gyre.age += dt) > o.gyre.life) { o.gyre = null; o.still = rnd(2, 5); }
    } else if ((o.still -= dt) < 0) {
      var s = Math.random() < 0.5 ? 1 : -1;
      o.gyre = { x: o.W * (s > 0 ? rnd(0.05, 0.5) : rnd(0.5, 0.95)), y: o.H * rnd(0.15, 0.6), vx: s * rnd(50, 110), vy: rnd(10, 35), s: s, R: Math.min(o.W * 0.32, rnd(130, 230)), age: 0, life: rnd(5, 8) };
    }
  }
  var stirs = [], swing = null;
  function onSwing(e) {
    var t = e.timeStamp, x = e.clientX, y = e.clientY, s = swing;
    if (!playing(e) || held || hand || mascot(x, y)) { swing = null; return; }
    if (!s || t - s.t > 120) { swing = { x: x, y: y, t: t, vx: 0, vy: 0, way: 0, turn: 0, side: 1 }; return; }
    var dt = Math.max(0.004, (t - s.t) / 1000), dx = x - s.x, dy = y - s.y, k = Math.min(1, dt * 25), vx = s.vx + (dx / dt - s.vx) * k, vy = s.vy + (dy / dt - s.vy) * k;
    s.turn = s.turn * 0.9 + (s.vx * vy - s.vy * vx) / (Math.hypot(s.vx, s.vy) * Math.hypot(vx, vy) + 1);
    if (Math.abs(s.turn) > 0.15) s.side = Math.sign(s.turn);
    s.vx = vx; s.vy = vy; s.x = x; s.y = y; s.t = t;
    if ((s.way += Math.hypot(dx, dy)) < 40) return;
    s.way = 0;
    var v = Math.hypot(vx, vy), p = Math.pow(lim(v / 1800, 0, 1), 1.3);
    if (p < 0.02) return;
    stirs.push({ x: x, y: y, vx: vx / v * p, vy: vy / v * p, p: p, s: s.side, R: 60 + 90 * p, age: 0, life: 0.8 + 1.4 * p });
    if (stirs.length > 10) stirs.shift();
  }
  function stir(x, y) {
    var vx = 0, vy = 0;
    stirs.forEach(function (e) {
      var dx = x - e.x, dy = y - e.y, q = Math.hypot(dx, dy) || 1;
      if (q > e.R) return;
      var left = 1 - e.age / e.life, round = 60 * e.p * e.s * Math.sin(Math.PI * q / e.R) * left, on = 44 * (1 - q / e.R) * left;
      vx += -dy / q * round + e.vx * on; vy += dx / q * round + e.vy * on;
    });
    var v = Math.hypot(vx, vy), k = Math.min(1, 96 / (v || 1));
    return { x: vx * k, y: vy * k, v: v * k };
  }
  function fall(o, f, dt) {
    var vx = 14 * Math.sin(f.x / 260 + clock * 0.3) * Math.cos(f.y / 210 - clock * 0.2) + 12 * Math.sin(clock * 0.21) + 6 * Math.sin(clock * 0.9 + f.p), vy = 15 + 17 * f.z, quick = 1.6;
    if (o.gyre) {
      var dx = f.x - o.gyre.x, dy = f.y - o.gyre.y, q = Math.hypot(dx, dy) || 1, R = o.gyre.R * 1.4;
      if (q < R) {
        var p = 92 * Math.sin(Math.PI * o.gyre.age / o.gyre.life) * Math.min(1, 1.6 * (1 - q / R));
        vx += (-dy / q * o.gyre.s - dx / q * 0.25) * p; vy += (dx / q * o.gyre.s - dy / q * 0.25) * p;
      }
    }
    if (o === sky && stirs.length) { var m = stir(f.x, f.y); vx += m.x; vy += m.y; quick += m.v / 12; }
    var ease = Math.min(1, dt * quick);
    f.vx += (vx - f.vx) * ease; f.vy += (vy - f.vy) * ease;
    f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.x < -6) f.x = o.W + 6; else if (f.x > o.W + 6) f.x = -6;
    if (f.y > o.H + 6) { f.y = -6; f.x = rnd(0, o.W); f.a = 0; } else if (f.y < -30) f.y = -6;
  }
  function near(o, f) { return o.mask[lim(Math.round(f.y / CELL), 0, o.down - 1) * o.across + lim(Math.round(f.x / CELL), 0, o.across - 1)] || 0; }
  function low(o, y) { return 1 - 0.7 * ease(lim((y / o.H - 0.35) / 0.65, 0, 1)); }
  function drawSky(o, dt) {
    var from = performance.now(), c = o.cv.getContext("2d"), k = ratio(), tones = [];
    if (o.cv.width !== Math.round(o.W * k)) fit(o);
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, o.W, o.H);
    wind(o, dt); cover(o);
    o.flakes.forEach(function (f) {
      if (dt) fall(o, f, dt);
      f.a += (lim((near(o, f) * 1.25 - f.q) * 4, 0, 1) - f.a) * (dt ? Math.min(1, dt * 5) : 1);
      var a = (COL.rim ? 0.25 + 0.25 * f.z : 0.25 + 0.35 * f.z) * f.a * low(o, f.y), n = Math.min(9, Math.floor(a * 10));
      if (a > 0.03) (tones[n] = tones[n] || []).push(f);
    });
    tones.forEach(function (list, n) {
      c.beginPath();
      list.forEach(function (f) {
        var side = Math.max(1, Math.round((1.6 + 1.15 * f.z) * (COL.rim ? 1.5 : 1) * k) / k);
        c.rect(Math.round((f.x - side / 2) * k) / k, Math.round((f.y - side / 2) * k) / k, side, side);
      });
      c.globalAlpha = (n + 0.7) / 10;
      if (COL.rim) { c.strokeStyle = COL.rim; c.lineWidth = 0.8; c.stroke(); c.globalAlpha = 1; }
      c.fillStyle = COL.flake; c.fill();
    });
    c.globalAlpha = 1;
    cost += (performance.now() - from - cost) * 0.05;
    if (cost > 4 && share > 0.3) { share /= 2; cost = 0; fit(o); }
  }

  var room = null;
  function findRoom() {
    var box = document.querySelector("dialog.resume"), kept = drifts;
    if (!box || (room && room.box === box)) return;
    var text = box.querySelector(".resume-text");
    room = { box: box, text: text, on: false, balls: [], men: [], frost: [], grown: 0, to: 0, host: box.querySelector(".resume-button"), button: box.querySelector(".resume-get"), snow: field("winter-room", 60) };
    room.snow.far = 34;
    room.snow.scroll = function () { return text.scrollTop; };
    drifts = [];
    addDrift(room.host, room.button, 6, 8, 6);
    room.drift = drifts[0];
    drifts = kept;
    new MutationObserver(function () {
      room.on = box.open;
      if (box.open) { room.grown = room.to = 0; hands(true); settle(); furnish(); if (snowing && room.inside) drawSky(room.snow, 0); wake(); }
      else {
        hands(false);
        room.snow.cv.width = room.snow.cv.height = 0;
        if (snowing) document.body.appendChild(sky.cv);
        sky.cv.style.cssText = "";
        setTimeout(measure);
      }
    }).observe(box, { attributes: true, attributeFilter: ["open"] });
  }
  function hands(inside) {
    if (!room || !scene || !!room.mine === inside) return;
    release(); held = seen = null; air = []; crumbs = [];
    drawAir();
    root.classList.remove("snow-grab");
    var from = inside ? scene : room, to = inside ? room : scene;
    from.balls = balls; from.men = men;
    balls = to.balls; men = to.men; drifts = inside ? [room.drift] : scene.drifts;
    drifts.forEach(function (d) { d.dirty = true; });
    room.mine = inside;
  }
  function settle() {
    room.inside = room.box.clientWidth < 640;
    (room.inside ? room.text : room.box.querySelector(".resume-sheet")).before(room.snow.cv);
    if (!snowing || !root.classList.contains("resume-over")) return;
    scene.key.prepend(sky.cv);
    sky.cv.style.cssText = "position:absolute;left:0;margin:0;top:" + (scrollY - scene.key.offsetTop) + "px";
  }
  function furnish() {
    if (!room || !room.on || !snowing) return;
    var o = room.snow, at = o.cv.getBoundingClientRect(), node, box = document.createRange();
    fit(o); size(room.drift); paint(room.drift); drawFrost(room);
    o.lines = []; o.mask = null;
    if (!room.inside) return;
    function add(r, pinned) {
      var y = pinned ? 0 : room.text.scrollTop, k = o.cv.offsetWidth / at.width;
      if (r.width > 1) o.lines.push({ l: (r.left - at.left) * k, r: (r.right - at.left) * k, t: (r.top - at.top) * k + y, b: (r.bottom - at.top) * k + y, pinned: pinned });
    }
    var walk = document.createTreeWalker(room.text, NodeFilter.SHOW_TEXT);
    while ((node = walk.nextNode())) {
      if (!node.data.trim()) continue;
      box.selectNodeContents(node);
      Array.prototype.forEach.call(box.getClientRects(), function (r) { add(r); });
    }
    room.box.querySelectorAll(".resume-text .photo").forEach(function (el) { add(el.getBoundingClientRect()); });
    room.box.querySelectorAll(".resume-title, .resume-close").forEach(function (el) { add(el.getBoundingClientRect(), true); });
  }

  var winter = false, snowing = false, frame = 0, timer = 0, last = 0, skyDue = 0, slow = 0, offTimer = 0;
  function away() { return !snowing || document.hidden; }
  function wake() {
    clearTimeout(timer); timer = 0;
    if (!frame && !away()) frame = requestAnimationFrame(tick);
  }
  function rest(ms) { clearTimeout(timer); timer = setTimeout(wake, ms); }
  function snowfall(dt) {
    clock += dt;
    stirs = stirs.filter(function (e) { e.x += e.vx * 70 * dt; e.y += e.vy * 70 * dt; return (e.age += dt) < e.life; });
    drawSky(sky, dt);
    if (room && room.on) drawSky(room.snow, dt);
  }
  function tick(now) {
    frame = 0;
    if (away()) return;
    var box = document.querySelector("dialog[open]");
    if (other(box)) { release(); rest(400); return; }
    if (box && room.inside && performance.now() < box.moving) { last = now; wake(); return; }
    var dt = Math.min(0.1, (now - last) / 1000), busy = play(Math.min(0.04, dt)) || !calm.matches;
    last = now;
    if (calm.matches) snowfall(0);
    else if ((skyDue += dt) > 0.012) { snowfall(skyDue); skyDue = 0; }
    if ((slow += dt) > 0.5) { drifts.forEach(function (d) { if (d.moving) grow(d, slow); }); slow = 0; }
    drifts.forEach(function (d) { tread(d, dt); if (d.dirty && d.w) paint(d); });
    if (busy) wake();
  }
  function measure() { if (!snowing) return; fit(sky); if (!room || !room.on) readLines(sky); drifts.forEach(size); furnish(); wake(); }

  function enter() {
    var key = document.querySelector("main");
    scene = scenes.find(function (s) { return s.key === key; });
    if (!scene) {
      scenes.push(scene = { key: key, drifts: drifts = [], balls: [], men: [], frost: [], host: document.querySelector(".contact-beam"), button: document.querySelector(".contact-button") });
      document.querySelectorAll(".work-grid > .work-item").forEach(function (item, i) {
        addDrift(item, item.querySelector(".work-media-box"), 9, i ? 18 : 12, i ? 13 : 8);
      });
      document.querySelectorAll(".case-article :is(" + PANELS + ")").forEach(function (panel) {
        var tabs = panel.closest(".cmp") && panel.closest(".cmp").querySelector(":scope > .seg");
        if (tabs && !tabs.querySelector(".snowcap")) addDrift(tabs, tabs, 5, 7, 5);
        addDrift(getComputedStyle(panel).overflowY === "visible" ? panel : panel.parentElement, panel, 8, 12, 8, tabs);
      });
      if (scene.button) addDrift(scene.host, scene.button, 6, 8, 6);
      if (window.ResizeObserver) { var watch = new ResizeObserver(measure); drifts.forEach(function (d) { watch.observe(d.box); }); watch.observe(key); }
    }
    drifts = scene.drifts; balls = scene.balls; men = scene.men;
    scene.grown = scene.to = 0;
    document.body.appendChild(sky.cv);
    findRoom();
  }
  function start() {
    clearTimeout(offTimer);
    if (!winter || snowing) return;
    enter();
    snowing = true;
    colors(); measure();
    void sky.cv.offsetWidth;
    root.classList.add("snowing");
  }
  function stop() {
    release();
    root.classList.remove("snowing", "snow-grab", "snow-grabbing");
    clearTimeout(offTimer);
    offTimer = setTimeout(function () {
      snowing = false; held = seen = null;
      balls = []; men = []; air = []; crumbs = [];
      drawAir();
      sky.cv.width = sky.cv.height = 0;
      scenes.forEach(function (s) {
        s.balls = []; s.men = [];
        s.drifts.forEach(function (d) { d.cv.width = d.cv.height = 0; d.w = 0; d.h = []; });
        s.frost.forEach(function (cv) { cv.width = cv.height = 0; });
      });
    }, 600);
  }

  var button = document.createElement("button");
  button.type = "button";
  button.className = "winter-toggle";
  button.dataset.uiSound = "toggle";
  button.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9.5 3.8 12 6.3l2.5-2.5M9.5 20.2l2.5-2.5 2.5 2.5M3.2 10.4l3.4-.9-.9-3.4M20.8 13.6l-3.4.9.9 3.4M20.8 10.4l-3.4-.9.9-3.4M3.2 13.6l3.4.9-.9 3.4"/></svg>';
  function label() { button.setAttribute("aria-label", root.lang === "ru" ? "Зимняя тема" : "Winter theme"); }
  function set(on) {
    winter = on;
    button.setAttribute("aria-pressed", on);
    root.classList.toggle("winter", on);
  }
  button.addEventListener("click", function () {
    set(!winter);
    try { localStorage.setItem("winter", winter ? "on" : "off"); } catch (e) {}
    if (winter) { if (snowing) { clearTimeout(offTimer); root.classList.add("snowing"); } else start(); } else stop();
  });
  var saved = null;
  try { saved = localStorage.getItem("winter"); } catch (e) {}
  label();
  set(saved !== "off");
  function addButton() {
    var theme = document.querySelector(".utility-bar .theme-toggle"), pair = document.createElement("div");
    if (!theme || button.isConnected || button.parentElement) return;
    pair.className = "winter-pair";
    theme.before(pair);
    pair.append(button, theme);
  }
  addButton();

  var tongue = root.lang;
  new MutationObserver(function () {
    label();
    if (tongue !== root.lang) { tongue = root.lang; measure(); }
    if (snowing && root.classList.contains("dark") !== COL.dark) { colors(); wake(); }
  }).observe(root, { attributes: true, attributeFilter: ["class", "lang"] });
  addEventListener("pointermove", onSwing, { passive: true });
  addEventListener("resize", measure);
  addEventListener("scroll", function () { if (calm.matches) wake(); }, { passive: true });
  document.addEventListener("visibilitychange", wake);
  document.addEventListener("viewleave", function () {
    hands(false);
    release(); held = seen = null; air = []; crumbs = [];
    drawAir();
    sky.cv.remove();
    if (scene) { scene.balls = balls; scene.men = men; }
  });
  document.addEventListener("viewenter", function () {
    addButton();
    if (!snowing) { start(); return; }
    enter(); colors(); measure();
    drifts.forEach(function (d) { if (d.dirty && d.w) paint(d); });
  });

  function later() { if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 1500 }); else setTimeout(start, 300); }
  if (document.readyState === "complete") later(); else addEventListener("load", later);
  document.addEventListener("resumelink", function () {
    start();
    if (snowing) drifts.forEach(function (d) { if (d.dirty && d.w) paint(d); });
  });
})();
