// © 2026 Avdey Pavlov. All rights reserved.
(function () {
  "use strict";
  var GUM = "#f48fb1", DUST = "#a9b6c2";
  var FUR = "#a9794f", SHADE = "#7d5537", BABY = "#d0a06e", EYE = "#141414";
  var ICE = "#a9ccf5", WOOL = "#d5564a", KNIT = { D: "#1b4585", L: "#5795e3" };
  var HAT = [
    "..DDDDDDDDD.........",
    "..DDDDLDDLLDD.......",
    ".DDDLDLLDDLLLDD.....",
    ".DDDLLDDDDDDDDDD....",
    ".DDDDDDLLLLDDLLLD...",
    "DDLDDLLLDLLLLDLLLDD.",
    "DLLDLLLLDLLLLDLLLDLD",
    "DLLDLLLLDLLLLDLLLDLD",
    "DLLDLLLLDDDDDDLLLDLD",
    "DDDDDDDDD....DDDDDDD",
    "DDDD.............DDD"
  ];
  var BALLS = [{ r: 7, y: -6 }, { r: 5, y: -16 }, { r: 4, y: -22 }], TOP = -25;
  var LEAD = 31;
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var stages = [], shown = new Set(), frame = 0, last = 0;
  var mouse = { x: -1e4, y: -1e4, moved: 0, taken: false };

  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var lim = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var mix = function (a, b, k) { return a + (b - a) * k; };
  var hash = function (a, b) { var s = Math.sin(a * 12.99 + b * 78.23) * 43758.5; return s - Math.floor(s); };
  var arc = function (k, h) { return 4 * h * k * (1 - k); };
  var winter = function () { return root.classList.contains("winter"); };

  function Stage(host) {
    var canvas = host.appendChild(document.createElement("canvas")), g = canvas.getContext("2d");
    var inCase = host.classList.contains("mascot--case");
    var W = 0, H = 0, edge = 0, wide = 0, scale = 1, cell = 2, time = 0, warm = 0, ox = 0, oy = 0, dir = 1;
    var cap = { x: 0, d: 1, up: 0 };
    var pup = { x: 0, d: -1, up: 0, k: 0, on: false, lead: LEAD, run: false, over: false, here: false, gone: 0, far: false, hat: false };
    var drops = [], pile = 1, wobble = 0, swim = [];
    var sag = 0, dip = 0;
    var flake = null, snow = 0, petted = 0;
    var bird = null, fly = null, garden = null, bubble = 0, bits = [], tub = null, wet = false;
    var hat = null, skates = false, rink = null, trail = [], cushion = 0, hop = 0, pom = { x: -1.9, u: 0, turn: 1, windX: 0, windY: 0, wasX: 0, wasY: 0 }, leg = 0, tilt = 0, ran = 0;
    var man = null, ball = null, lid = null;
    var me, it;
    var play = null, now = inCase ? 4 : winter() ? 0 : 2, feeding = false, before = "";

    function at(x, y, d) { ox = x; oy = y; dir = d; }
    function on(x, half) {
      var deep = 0, unit = cell / scale;
      if (!inCase && winter()) {
        if (still.matches || !window.snowDepth) deep = 3;
        else {
          var under = [-1, 0, 1].map(function (i) { return Math.min(3, window.snowDepth(host, (x + i * half + W / 2) * unit)); });
          deep = half > 1 ? (under[0] + under[1] + under[2]) / 3 : Math.min.apply(Math, under);
        }
      }
      g.setTransform(1, 0, 0, 1, 0, -Math.floor(deep * scale));
    }
    function onHer(x) { if (wet && tub) on(tub.x, 20); else on(x, 8); }
    function box(x, y, w, h, colour) {
      var a = ox + x * dir, b = ox + (x + w) * dir, left = Math.round((W / 2 + Math.min(a, b)) * cell), right = Math.round((W / 2 + Math.max(a, b)) * cell);
      var top = Math.round((H + oy + y) * cell), bottom = Math.round((H + oy + y + h) * cell);
      g.fillStyle = colour;
      g.fillRect(left, top, right - left, bottom - top);
    }
    function eye(x, y, w, h, pose) {
      if (!pose.shut) return box(x, y - (pose.wide ? 1 : 0), w, h + (pose.wide ? 1 : 0), EYE);
      box(x - 1, y + 2, w + 2, 1, EYE);
      if (pose.joy) { box(x - 2, y + 3, 1, 1, EYE); box(x + w + 1, y + 3, 1, 1, EYE); }
    }
    function back() { return (skates ? -18 : -17) + Math.round(sag) + (me.breath ? 1 : 0); }
    function head() { return back() - (sag > 1.5 ? 3 : 4) + Math.round(dip) + (me.nod || 0); }
    function mid() { return cap.x + (me.jit ? (time % 0.14 < 0.07 ? 1 : -1) : 0); }
    function side() { return me.face === 2 ? -cap.d : cap.d; }
    function brow() { return mid() + (me.face % 2 ? 0 : (dip > 3 ? 8 : 7) * side()); }
    function heap() { return cap.up + head() - Math.round(cushion) + Math.round(hop); }
    function crown() { return heap() - pile * 4; }

    function drawCap() {
      var y = back(), h = head(), x = dip > 3 ? 1 : 0, chew = me.chew && time % 0.4 < 0.2 ? 1 : 0;
      at(mid(), cap.up, side());
      if (me.face % 2) {
        foot(me.tuck ? -5 : -8, FUR, 0); foot(me.tuck ? 2 : 5, SHADE, 0);
        if (me.face === 3) { drawHead(-7, h, chew, true); if (hat && hat.worn) drawHat(-7, h); }
        box(-8, y, 16, 2, FUR); box(-9, y + 2, 18, Math.round(sag) - (skates ? 4 : 3) - y - 2, FUR);
        if (me.face === 1) { drawHead(-7, h, chew); if (hat && hat.worn) drawHat(-7, h); }
        return;
      }
      var free = leg > 0.05;
      if (sag < 2.5 || skates && !me.lie) (me.push ? [-15, -8, -2, 5] : [-13, -8, -2, 3]).forEach(function (leg, i) {
        if (free && !i) return stretch();
        if (tilt > 0.2 && i < 2) box(leg, -8, 3, 4, i % 2 ? SHADE : FUR);
        foot(leg, i % 2 ? SHADE : FUR, me.run ? (Math.floor(time / HOP) + i) % 2 * 2 : me.walk && (time * 5 + (i % 2)) % 2 < 1 ? 1 : 0);
      });
      else if (skates) { box(-17, -3, 4, 2, FUR); box(-20, -4, 3, 3, "#fff"); box(-21, -4, 1, 4, DUST); }
      for (var part = 0; part < 4; part++) {
        var lift = tilt * (part < 3 ? 3 - part : 0) * 0.8;
        box(part ? -14 + part * 5 : -12, y - lift, part === 0 ? 3 : part === 3 ? 3 : 5, 3, FUR);
        box(-14 + part * 5, y + 2 - lift, 5, Math.round(sag) - (skates ? 4 : 3) - y - 2 + Math.min(0, lift), FUR);
      }
      if (snow > 8 && !pup.on) { box(-11, y - 1, snow > 16 ? 9 : 6, 1, "#fff"); box(-12, y, snow > 16 ? 11 : 8, 1, "#e3edf6"); }
      if (me.front) drawHead(x, h, chew);
      else {
        box(x + 2, h - (me.ear ? 1 : 2), 2, 2, SHADE);
        box(x, h, 14, 2, FUR); box(x - 2, h + 2, 18, 10, FUR);
        box(x + 12, h + 6, 4, 6 + chew, SHADE);
        eye(x + 6, h + 4, 2, 4, me);
        if (me.petal) box(x + 14, h + 9, 3, 2, "#ee7fa0");
      }
      if (hat && hat.worn) drawHat(x, h);
    }
    function foot(x, colour, up) {
      if (!skates) return box(x, -4, 3, 4 - up, colour);
      box(x, -5, 3, 2, colour); box(x, -3 - up, 3, 2, "#fff"); box(x - 1, -1 - up, 5, 1, DUST);
    }
    function stretch() {
      var x = mix(-13, -21, leg), y = mix(-3, -9, leg) - tilt * 1.6, hip = -8 - tilt * 1.6;
      for (var i = 0; i < 4; i++) box(mix(-13, x + 1, i / 3), mix(hip, y - 1, i / 3), 3, 3, FUR);
      if (leg < 0.4) { box(x, y, 3, 2, "#fff"); box(x - 1, y + 2, 5, 1, DUST); } else { box(x - 1, y - 1, 3, 4, "#fff"); box(x - 2, y - 1, 1, 5, DUST); }
    }
    function drawHead(x, h, chew, away) {
      box(x, h - 2, 2, 2, SHADE); box(x + 12, h - 2, 2, 2, SHADE);
      box(x, h, 14, 2, FUR); box(x - 2, h + 2, 18, 10, FUR);
      if (away) return;
      box(x + 2, h + 8, 10, 4 + chew, SHADE);
      eye(x, h + 4, 2, 4, me); eye(x + 12, h + 4, 2, 4, me);
      if (me.gum) { box(x + 1, h + 7, 12, 3, GUM); box(x + 2, h + 10, 3, 2, GUM); box(x + 9, h + 10, 2, 1, GUM); box(x + 6, h + 6, 4, 1, GUM); }
      if (me.petal) box(x + 6, h + 10, 4, 2, "#ee7fa0");
    }
    function drawHat(x, y) {
      var f = pom.turn * dir;
      HAT.forEach(function (row, j) {
        var a = row.search(/[DL]/), b = row.replace(/\.+$/, "").length, left = Math.round(7 + ((a + b) / 2 - 10) * f - (b - a) / 2);
        var line = f < 0 ? row.slice(a, b).split("").reverse().join("") : row.slice(a, b);
        for (var i = 0, n; i < line.length; i += n) { for (n = 1; line[i + n] === line[i]; n++); if (line[i] !== ".") box(x + left + i, y - 9 + j, n, 1, KNIT[line[i]]); }
      });
      var px = 7 - 6 * f, dx = pom.x * dir;
      for (var s = 0; s < 4; s++) box(x + Math.round(px + dx * s / 3 - 2.5), y + Math.round(-10.5 - 2.6 * s / 3), 5, 3, KNIT.D);
      drawPompon(x + Math.round(px + dx), y - 11);
    }
    function drawPompon(x, y) {
      var wind = pom.windX * dir, power = Math.min(1, Math.hypot(wind, pom.windY) / 1.6), R = 3.4;
      for (var n = 0; n < 9; n++) {
        var a = n * 0.7 + 0.35, long = 1.8 + 1.9 * hash(n, 3);
        for (var k = 0; k < long; k++) {
          var bend = 0.3 * (k + 1), tip = (Math.sin(time * 15 + n * 2.1) * power * 0.35 + Math.sin(time * 2 + n) * 0.08) * k, size = k + 1 < long ? 2 : 1;
          var vx = Math.cos(a) + wind * bend - Math.sin(a) * tip, vy = Math.sin(a) + pom.windY * bend + Math.cos(a) * tip, m = (R + k) / (Math.hypot(vx, vy) || 1);
          box(x + Math.round(vx * m - size / 2), y + Math.round(vy * m - size / 2), size, size, n % 3 === 1 ? KNIT.L : KNIT.D);
        }
      }
      for (var j = -4; j < 4; j++) for (var i = -4; i < 4; i++) {
        var far = Math.hypot(i + 0.5, j + 0.5);
        if (far < R + 0.15) box(x + i, y + j, 1, 1, far < R - 0.5 && j < 1 && hash(i + 9, j + 5) < 0.52 ? KNIT.L : KNIT.D);
      }
    }
    function swing() {
      var y = cap.up + head(), vx = lim(cap.x - pom.wasX, -6, 6), vy = lim(y - pom.wasY, -6, 6);
      pom.wasX = cap.x; pom.wasY = y;
      pom.turn += ((me.face % 2 ? 0 : side() * (me.front ? 0.6 : 1)) - pom.turn) * 0.5;
      pom.u += (-1.9 * pom.turn - pom.x) * 0.25 - pom.u * 0.62;
      pom.x += pom.u;
      pom.windX += (lim(-vx - pom.u, -3, 3) - pom.windX) * 0.35;
      pom.windY += (lim(-vy, -3, 3) - pom.windY) * 0.35;
    }
    function drawLid(x, y) {
      at(x, y, 1);
      box(-7, -1, 14, 1, "#5a5a63"); box(-4, -6, 8, 5, "#5a5a63"); box(-4, -3, 8, 2, WOOL);
    }
    function drawBall(x, y, r) {
      at(x, y, 1);
      for (var j = -r; j < r; j++) {
        var w = Math.round(Math.sqrt(r * r - (j + 0.5) * (j + 0.5)));
        box(-w, j, w * 2, 1, "#f1f6fb"); box(-w, j, Math.ceil(w * 0.6), 1, "#c4d3e2");
      }
    }
    function lean(y) { return man.x + Math.round((me.sway || 0) * -y / 12); }
    function manTop() { return { x: lean(TOP), y: man.y + TOP - (me.lift || 0) }; }
    function drawMan() {
      var up = man.y - (me.lift || 0);
      BALLS.slice(0, man.n).forEach(function (b) { drawBall(lean(b.y), up + b.y, b.r); });
      if (man.n < 3) return;
      at(lean(-22), up, -man.d);
      if (man.dots > 0) { box(-2, -24, 1, 2, EYE); box(2, -24, 1, 2, EYE); }
      if (man.nose) { box(0, -22, 3, 1, "#f7a838"); box(0, -21, 3, 1, "#df8420"); box(1, -23, 1, 1, "#6aa84f"); }
      at(lean(-16), up, -man.d);
      if (man.dots > 1) { box(1, -17, 1, 1, EYE); box(1, -14, 1, 1, EYE); }
    }
    function drawRink() {
      var w = Math.round((edge - 2) * rink.k);
      at(0, 0, 1);
      for (var x = -w; x < w; x++) { on(x + 0.5, 1); box(x, -1, 1, 1, "#e4edf7"); }
      trail.forEach(function (q) { if (q.t > 0.75 || (Math.round(q.x) % 8 + 8) % 8 < 8 * q.t) { on(q.x, 1); box(Math.round(q.x) - 1, -1, 3, 1, "#9dc0ea"); } });
    }
    function drawPup() {
      var on = pup.k * pup.k * (3 - 2 * pup.k), lie = it.lie, h = (lie ? -10 : -12) + (it.low ? 3 : 0);
      var chew = it.chew && time % 0.36 < 0.18 ? 1 : 0;
      at(mix(pup.x, cap.x - 7 * cap.d, on), mix(pup.up, cap.up + back(), on) - (pup.k < 1 ? arc(pup.k, 7) : 0), pup.d);
      if (!lie) [-7, -4, -1].forEach(function (leg, i) {
        var up = pup.run && (time * 8 + i) % 2 < 1 ? 1 : 0;
        box(leg, -3, 2, 3 - up, i === 1 ? SHADE : BABY);
      });
      box(-6, lie ? -6 : -8, 7, 1, BABY);
      box(-7, lie ? -5 : -7, 9, 5, BABY);
      box(1, h - (it.ear ? 2 : 1), 2, it.ear ? 2 : 1, SHADE);
      box(0, h, 7, 1, BABY); box(0, h + 1, 8, 5, BABY);
      box(6, h + 2, 2, 4 + chew, SHADE);
      if (it.shut) { box(2, h + 2, 3, 1, EYE); if (it.joy) { box(1, h + 3, 1, 1, EYE); box(5, h + 3, 1, 1, EYE); } } else box(3, h + 1, 2, it.wide ? 4 : 3, EYE);
      if (pup.hat) mandarin(ox + 3 * pup.d, oy + h);
    }
    function mandarin(x, y, bites) {
      at(x, y, 1);
      var left = 4 - (bites || 0);
      if (left > 3) { box(-1, -6, 2, 1, "#6aa84f"); box(-1.5, -5, 3, 1, "#f7a838"); }
      if (left > 2) box(-2.5, -4, 5, 1, "#f7a838");
      if (left > 1) box(-2.5, -3, 5, 1, "#f7a838");
      if (left > 0) { box(-2.5, -2, 5, 1, "#df8420"); box(-1.5, -1, 3, 1, "#df8420"); }
    }
    function melon(x, y, bites) {
      at(x, y, 1);
      if (bites < 1) { box(-3, -6, 7, 1, "#ef6a6f"); }
      if (bites < 2) { box(-4, -5, 9, 1, "#ef6a6f"); box(-2, -5, 1, 1, EYE); box(2, -5, 1, 1, EYE); }
      if (bites < 3) { box(-4, -4, 9, 1, "#ef6a6f"); box(0, -4, 1, 1, EYE); }
      if (bites < 4) box(-4, -3, 9, 1, "#ef6a6f");
      box(-4, -2, 9, 1, "#dff0c8"); box(-3, -1, 7, 1, "#4f9a4f");
    }
    function drawFruit() {
      for (var i = 0; i < pile; i++) mandarin(brow() + Math.sin(time * (wobble ? 9 : 3)) * i * (wobble ? 1 : 0.3) * cap.d, heap() - i * 4);
      drops.forEach(function (f) { on(f.x, 3); (f.melon ? melon : mandarin)(f.x, f.y, f.bites || 0); });
      onHer(cap.x);
    }
    function drawSwim(behind) {
      swim.forEach(function (f, i) {
        if ((i === 0 && f.x < 16.5) === behind) mandarin(tub.x + f.x * tub.d, tub.y * 1.8 - (Math.sin(time * 2 + i * 2) > 0 ? 4 : 5), f.bites);
      });
    }
    function drawFlake() {
      at(flake.x, flake.y, 1);
      if (flake.leaf) { box(-2, -1, 4, 2, "#d9923f"); box(-1, -2, 4, 1, "#d9923f"); box(2, -3, 1, 1, "#a8672a"); return; }
      box(-2, -1, 5, 1, "#a5cdea"); box(0, -3, 1, 5, "#a5cdea"); box(-1, -2, 1, 1, "#d6eaf8"); box(1, -2, 1, 1, "#d6eaf8"); box(-1, 0, 1, 1, "#d6eaf8"); box(1, 0, 1, 1, "#d6eaf8");
    }
    function drawTuft() {
      var h = me.tuft.h + (!inCase && winter() ? 1 : 0);
      at(me.tuft.x, 0, cap.d);
      for (var i = 0; i < 4; i++) if (me.tuft.h > 0) box(i * 1.5 - 2, -h - i % 2, 1, h + i % 2, "#6aa84f");
    }
    function drawBird() {
      var p = birdAt(), flap = bird.k < 1 && time % 0.24 < 0.12;
      at(p.x, p.y, p.d);
      box(-3, -4, 5, 3, "#5f93c9"); box(1, -6, 3, 3, "#5f93c9"); box(4, -5, 1, 1, "#f0a63c");
      if (bird.shut) box(1, -4, 2, 1, EYE); else box(2, -5, 1, 1, EYE);
      box(-5, -4, 2, 1, "#46749f");
      if (bird.k < 1) box(-2, flap ? -7 : -3, 3, 3, "#46749f"); else { box(-2, -3, 3, 1, "#46749f"); box(-1, -1, 1, 1, "#f0a63c"); }
      if (bird.gift) mandarin(p.x + 2 * p.d, p.y + 5);
    }
    function drawGarden() {
      garden.beds.forEach(function (b) {
        var h = Math.round(b.h);
        on(b.x, 4); at(b.x, garden.y, 1);
        box(-4, -1, 8, 1, "#8a6a4f"); box(-2, -2, 5, 1, "#9c7a5c");
        if (h > 0) box(0, -h - 1, 1, h, "#5f9f52");
        if (h > 4) { box(1, -5, 2, 1, "#5f9f52"); box(-2, -4, 2, 1, "#5f9f52"); }
        if (h > 7) { box(-1, -h - 5, 3, 7, "#ee7fa0"); box(-3, -h - 3, 7, 3, "#ee7fa0"); box(-1, -h - 3, 3, 3, "#f7c644"); }
      });
    }
    function drawButterfly() {
      var open = time % 0.3 < 0.15;
      at(fly.x, fly.y, 1);
      box(0, -2, 1, 3, "#3d3f5c");
      if (open) { box(-3, -4, 3, 3, "#7b8fe0"); box(1, -4, 3, 3, "#7b8fe0"); box(-2, -1, 2, 1, "#5f72c4"); box(1, -1, 2, 1, "#5f72c4"); }
      else { box(-1, -5, 1, 4, "#7b8fe0"); box(1, -5, 1, 4, "#7b8fe0"); }
    }
    function drawBubble() {
      var r = Math.round(bubble);
      at(cap.x + (17 + r) * cap.d, cap.up + head() + 8, 1);
      for (var y = -r; y < r; y++) {
        var w = Math.round(Math.sqrt(r * r - (y + 0.5) * (y + 0.5)));
        box(-w, y, w * 2, 1, GUM);
      }
      if (r > 2) box(-Math.ceil(r / 2), -Math.ceil(r / 2), 1, 1, "#fff");
    }
    function drawTub(near) {
      at(tub.x, tub.y, 1);
      if (!near) {
        var q = time % 1.6 < 0.8 ? 0 : 1;
        box(-19, -8, 38, 1, "#8fcbe6"); box(-15 + q, -8, 4, 1, "#c9e8f5"); box(18 - q, -8, 1, 1, "#c9e8f5");
        return;
      }
      box(-20, -7, 40, 2, "#c99a62"); box(-19, -5, 38, 2, "#c99a62"); box(-18, -3, 36, 2, "#c99a62"); box(-17, -1, 34, 1, "#c99a62");
      for (var x = -13; x < 13; x += 5) box(x, -5, 1, 5, "#b98a55");
      box(-20, -6, 40, 1, "#a87b45");
    }
    var SHAPES = {
      heart: [[-2, -2, 2, 1], [1, -2, 2, 1], [-2, -1, 5, 1], [-1, 0, 3, 1], [0, 1, 1, 1]],
      z: [[-2, -3, 4, 1], [0, -2, 1, 1], [-1, -1, 1, 1], [-2, 0, 4, 1]],
      note: [[0, -4, 1, 4], [0, -4, 2, 1], [-1, -1, 2, 1]],
      steam: [[-1, -2, 3, 1], [-2, -1, 5, 2], [-1, 1, 3, 1]]
    };
    function bit(kind, x, y, vx, vy, life, colour) {
      if (bits.length < 80) bits.push({ kind: kind, x: x, y: y, vx: vx, vy: vy, t: 0, life: life, colour: colour });
    }
    function drawBits(steam) {
      bits.forEach(function (b) {
        if ((b.kind === "steam") !== steam) return;
        at(b.x + (b.kind === "steam" ? Math.sin(b.t * 2 + b.life * 9) * 2 : 0), b.y, 1);
        g.globalAlpha = b.kind === "steam" ? Math.sin(Math.PI * b.t / b.life) * (root.classList.contains("dark") ? 0.4 : 0.9) : Math.min(1, (b.life - b.t) * 4);
        (SHAPES[b.kind] || [[0, 0, 1, 1]]).forEach(function (r) { box(r[0], r[1], r[2], r[3], b.colour); });
      });
      g.globalAlpha = 1;
    }
    function hearts(x, y, n) { while (n--) bit("heart", x + rnd(-5, 5), y, rnd(-2, 2), rnd(-11, -7), rnd(1, 1.4), "#f0808a"); }
    function dust(n) { while (n--) bit("crumb", cap.x + rnd(-14, 14), -1, rnd(-14, 14), rnd(-12, -5), 0.45, DUST); }
    function crumbs(x, y, colour) { for (var i = 0; i < 4; i++) bit("crumb", x + rnd(-2, 2), y, rnd(-10, 10), rnd(-20, -10), 0.4, colour); }
    function sleepy() {
      if (time % 1.8 < 1 / 30) bit("z", cap.x + 15 * cap.d, cap.up + head() - 2, 2 * cap.d, -5, 1.6, "#8d98a5");
      if (pup.on && (time + 0.9) % 1.8 < 1 / 30) bit("z", cap.x + 4 * cap.d, cap.up + back() - 13, 2 * cap.d, -5, 1.4, "#8d98a5");
    }

    function* hold(sec, pose) {
      for (var t = 0; t < sec; t += 1 / 30) { if (pose) pose(t, t / sec); yield; }
    }
    function room() { return pup.here && !pup.on ? edge - LEAD - 16 : edge - (WORLDS[now].name === "gum" ? 36 : 24); }
    function clampX(x) {
      var r = room(), wall = man && !man.out && !feeding ? man.x - 24 * man.d : null;
      return lim(x, wall !== null && man.d < 0 ? wall : -r, wall !== null && man.d > 0 ? wall : r);
    }
    function* turn(d) {
      if (cap.d === d) return;
      if (pup.here && !pup.on) {
        while (pup.far) yield;
        var from = pup.x;
        yield* hold(0.2, function () { it.ear = true; });
        yield* hold(0.9, function (t, k) {
          pup.over = true; pup.d = d; pup.run = true;
          pup.x = mix(from, cap.x + LEAD * d, k); pup.up = -arc(k, 23);
          me.shut = t > 0.25 && t < 0.65; me.nod = t > 0.3 && t < 0.6 ? 1 : 0;
          if (k > 0.6) cap.d = d;
        });
        pup.over = false; pup.up = 0; pup.x = cap.x + LEAD * d;
      } else {
        yield* hold(0.12, function () { me.front = true; });
        cap.d = d;
        yield* hold(0.12, function () { me.front = true; });
      }
    }
    function eager(far) { return lim(far / 1.5, 16, pup.here ? 24 : 32); }
    var HOP = 0.26;
    function* walk(x, pose, speed) {
      x = clampX(x);
      if (Math.abs(x - cap.x) < 3) return;
      yield* turn(x > cap.x ? 1 : -1);
      for (var t = 0; Math.abs(x - cap.x) > 0.5; t += 1 / 30) {
        var fast = speed && speed.call ? Math.min(speed(Math.abs(x - cap.x)), 16 + t * 40) : speed || 7;
        if (!pose) cap.up = 0;
        if (warm <= 0) {
          me.walk = true;
          if (!pose && fast > 18) { me.run = true; cap.up = -arc(time % HOP / HOP, 2); }
          cap.x += cap.d * Math.min(Math.abs(x - cap.x), fast / 30);
          pup.lead = LEAD + 5;
          if (fast >= 14 && winter() && (me.run || !cap.up) && time % 0.2 < 1 / 30) bit("crumb", cap.x - 12 * cap.d, -1, -12 * cap.d + rnd(-4, 4), rnd(-20, -10), 0.45, ICE);
        }
        if (pose) pose();
        yield;
      }
      if (!pose) cap.up = 0;
      pup.lead = LEAD;
    }
    function spot() {
      var r = room(), x = rnd(-r, r);
      return Math.abs(x - cap.x) < 14 ? cap.x + (cap.x > 0 ? -1 : 1) * rnd(16, 30) : x;
    }
    function* happy(sec) { yield* hold(sec, function () { me.shut = me.joy = it.shut = it.joy = true; }); }
    function lying() { me.lie = true; }
    function asleep(t) { me.lie = true; me.shut = t > 1.4; it.lie = t > 0.8; it.shut = t > 1.8; if (t > 2) sleepy(); }
    function* wake() {
      yield* hold(1.2, function (t) { me.lie = it.lie = true; me.ear = it.ear = t % 0.28 < 0.14; it.shut = t < 0.5; me.shut = t < 0.8; });
      yield* hold(1.2, function () { me.lie = it.lie = me.front = true; });
    }
    function* shake(sec, colour) {
      yield* hold(sec, function (t) { me.jit = me.shut = true; if (t % 0.2 < 1 / 30) crumbs(cap.x + rnd(-12, 8), cap.up + back(), colour); });
      snow = 0;
    }
    function* land(n) { dust(n); yield* hold(0.16, function () { me.sq = 2; }); }
    function* doze() { yield* hold(rnd(6, 9), asleep); yield* wake(); }
    function* climbOn() {
      if (pup.on) return;
      yield* hold(0.4, lying);
      pup.on = true;
      yield* hold(0.6, lying);
    }
    function* come() {
      if (pup.here) return;
      var most = edge - LEAD - 16, d = pup.gone ? Math.sign(pup.x - cap.x) : cap.x < 0 ? -1 : 1;
      yield* walk(lim(cap.x, -most, most));
      yield* turn(d);
      if (!pup.gone) { pup.x = d * far(); pup.k = 0; pup.d = -d; }
      pup.gone = 0; pup.here = pup.far = true;
      while (pup.far) { me.ear = time % 0.5 < 0.25; me.wide = true; yield; }
      yield* WORLDS[now].acts.nose();
    }
    function far() { return inCase ? W / 2 + 10 : edge + 12; }
    function leave() {
      if (!pup.here) return;
      if (pup.on) { pup.on = false; pup.x = cap.x + LEAD * cap.d; }
      pup.here = false; pup.gone = Math.sign(pup.x - cap.x) || cap.d;
    }
    function* getOff() {
      if (!pup.on) return;
      var most = edge - LEAD - 16;
      yield* walk(lim(cap.x, -most, most));
      pup.x = cap.x + LEAD * cap.d; pup.on = false;
      yield* hold(0.7, lying);
    }

    function* bites(f) {
      while (pup.here && pup.far) yield;
      for (var i = 1; i < 5; i++) {
        yield* hold(0.6, function () { me.low = me.chew = it.low = it.chew = true; me.shut = it.shut = i > 1; me.joy = it.joy = true; });
        f.bites = i; crumbs(f.x, f.y - 2, "#f7a838");
      }
      drops.splice(drops.indexOf(f), 1);
      hearts(f.x, f.y - 14, 2);
    }
    function* reach(f) {
      var side = [1, -1].map(function (d) { var x = clampX(f.x - 20 * d); return { d: d, x: x, far: Math.abs(x - cap.x) + 3 * Math.abs(x + 20 * d - f.x) + (d === cap.d ? 0 : 6) + (man && !man.out && Math.abs(x - man.x) < 24 ? 200 : 0) }; })
        .sort(function (a, b) { return a.far - b.far; })[0];
      f.taken = true;
      if (skates) yield* skid(side.x); else yield* walk(side.x, null, eager);
      yield* turn(side.d);
      var from = f.x, to = cap.x + 20 * cap.d;
      yield* hold(0.4, function (t, k) { me.low = it.wide = true; f.x = mix(from, to, k); });
      f.x = to;
    }
    function* eat(f) { yield* reach(f); yield* bites(f); yield* happy(1); }
    function* share() {
      var f = { x: cap.x + 7 * cap.d, y: heap() - (pile - 1) * 4, rest: true, taken: true }, x = f.x, y = f.y, to = cap.x + 20 * cap.d;
      pile--; drops.push(f);
      yield* hold(0.45, function (t, k) { me.low = it.low = it.wide = true; f.x = mix(x, to, k); f.y = mix(y, 0, k * k); });
      f.x = to; f.y = 0;
      yield* bites(f);
      yield* happy(1);
    }
    function* snack() {
      var f = swim[0];
      if (!f) return;
      while (f.x !== 17) yield;
      yield* hold(0.5, function (t) { me.wide = true; me.nod = t < 0.25 ? 0 : 2; });
      while ((f.bites || 0) < 4) {
        yield* hold(0.5, function () { me.nod = 2; me.chew = true; me.shut = me.joy = f.bites > 0; });
        f.bites = (f.bites || 0) + 1; crumbs(tub.x + 17 * tub.d, -10, "#f7a838");
      }
      swim.shift();
      yield* hold(1.2, function () { me.chew = me.shut = me.joy = true; });
      hearts(cap.x + 8 * cap.d, crown() - 2, 1);
    }
    function* guest() {
      var f, caught = pile;
      for (;;) {
        if (drops.some(function (f) { return !f.rest; })) { me.wide = it.wide = true; me.nod = -1; yield; continue; }
        f = drops.find(function (f) { return f.rest && !f.sink && !f.keep; });
        if (wet && swim.length > 2) yield* snack();
        else if (pup.here && pile > 1) { yield* hold(0.7, function (t) { me.shut = me.joy = true; me.nod = t < 0.15 ? 1 : 0; it.wide = true; }); yield* share(); }
        else if (f) yield* eat(f);
        else break;
      }
      if (pile > caught) { hearts(cap.x + 7 * cap.d, crown() - 2, 2); yield* happy(1.2); }
    }

    function* calm(pose) {
      var a = rnd(0.9, 2), b = rnd(0.9, 2.5), look = Math.floor(rnd(0, 4));
      if (Math.random() < 0.5) breath();
      yield* hold(a, function (t) { if (pose) pose(t); });
      yield* hold(b, function (t) {
        if (look === 0) me.front = true;
        if (look === 1) me.ear = t < 0.6 && t % 0.24 < 0.12;
        if (look === 2) me.nod = -1;
        if (look === 3) { me.front = true; me.shut = me.joy = t > 0.5; }
        if (pose) pose(a + t);
      });
    }
    var WORLDS = [
      { name: "skate", cold: true, first: "lap", enter: dress, rest: glide, rare: [], acts: {
        lap: function* () {
          var far = away();
          yield* ride(far, ["joy", "jump"], false, true); yield* ride(-far, ["low", "jump"], false, true);
          yield* hold(1.2, function () { me.front = me.shut = me.joy = true; });
        },
        pirouette: function* () {
          yield* ride(away() * rnd(0, 0.5), ["low"]);
          yield* spin(1.7);
          yield* hold(1.4, function (t) { me.front = true; me.jit = t < 0.7 && t % 0.4 < 0.2; me.nod = t % 0.5 < 0.25 ? 1 : 0; me.shut = t < 0.9; });
          yield* happy(0.8);
        },
        jumps: function* () {
          yield* ride(away(), ["jump", "jump"], false, true);
          yield* hold(1, function () { me.low = 4; me.shut = me.joy = true; });
          hearts(cap.x + 7 * cap.d, crown() - 2, 1);
        },
        whirl: function* () {
          var far = away();
          yield* ride(far, ["", "whirl"], false, true);
          yield* ride(-far * 0.5, ["whirl", "low"]);
          yield* hold(1, function (t) { me.front = true; me.jit = t < 0.4; me.shut = me.joy = t > 0.4; });
        },
        backwards: function* () {
          yield* ride(away(), ["joy"], true);
          yield* hold(0.7, function () { me.front = me.wide = true; });
          yield* ride(spot(), ["low"], false, true);
        },
        juggle: function* () {
          var high = Math.min(10, H - 39);
          yield* ride(away() * rnd(0.2, 0.6), ["joy"], false, true);
          yield* hold(0.3, function () { me.sq = 2; me.nod = 1; });
          yield* hold(1.1, function (t, k) { me.hop = -arc(k, high); me.face = k > 0.1 && k < 0.9 ? Math.floor((k - 0.1) * 15) % 4 : 0; me.nod = me.face ? 0 : -1; if (t % 0.2 < 1 / 30) spray(cap.x, 1, 0); });
          yield* hold(0.25, function () { me.sq = 2; me.shut = true; });
          yield* hold(1.2, function () { me.front = me.shut = me.joy = true; });
          hearts(cap.x + 7 * cap.d, crown() - 2, 1);
        },
        slip: function* () {
          var far = away();
          yield* ride(far, ["low"], false, true);
          yield* ride(far * 0.2, [""]);
          yield* hold(0.5, function (t) { me.push = t % 0.2 < 0.1; me.jit = me.wide = true; });
          yield* hold(0.25, function (t, k) { cap.up = -arc(k, 5); me.wide = me.push = true; });
          cap.up = 0; spray(cap.x, 10, 20 * cap.d);
          var from = cap.x, to = clampX(from + 60 * cap.d);
          yield* hold(2.4, function (t, k) { cap.x = mix(from, to, 1 - (1 - k) * (1 - k)); me.lie = true; me.wide = t < 0.5; me.front = t > 1; if (t < 1.6 && t % 0.15 < 1 / 30) fan(cap.x + 12 * cap.d, 1, 24 * cap.d); });
          yield* hold(1.4, function (t) { me.lie = me.front = true; me.shut = t > 0.5 && t < 0.7; });
          yield* shake(0.8, "#d6eaf8");
          yield* happy(1);
        }
      } },
      { name: "snowman", cold: true, enter: build, rest: calm, rare: ["nap"], acts: {
        dance: function* () {
          yield* visit();
          yield* hold(5, function (t) {
            var beat = Math.floor(t / 0.45);
            me.sway = beat % 2 ? 1 : -1; me.sq = beat % 2 ? 2 : 0; me.front = beat % 8 > 3; me.shut = me.joy = beat % 8 > 5 || beat % 8 < 2; me.nod = beat % 2;
            if (t % 0.9 < 1 / 30) bit("note", man.x - 14 * man.d, -24, -2 * man.d, -8, 1.2, "#5f93c9");
          });
          yield* happy(1);
        },
        sneeze: function* () {
          yield* visit();
          yield* hold(1.1, function (t) { me.nod = t > 0.4 ? -2 : -1; me.shut = t > 0.4; me.ear = t > 0.7; });
          spray(cap.x + 17 * cap.d, 8, 30 * cap.d, -11); snow = 0;
          yield* hold(0.5, function (t, k) { me.nod = 3; me.shut = me.jit = true; me.sway = k < 0.7 ? man.d : 0; me.tip = arc(k, 7); });
          yield* hold(1.4, function (t) { me.front = true; me.wide = t < 0.7; me.shut = me.joy = t > 0.7; });
        },
        borrow: function* () {
          yield* visit();
          yield* hold(0.8, function () { me.nod = -1; me.wide = true; });
          yield* lend(true);
          yield* hold(1.4, function (t) { me.front = true; me.wide = t < 0.6; me.shut = me.joy = t > 0.6; });
          yield* walk(man.x - 58 * man.d, function () { me.nod = -1; me.shut = true; }, 9);
          yield* visit();
          yield* lend(false);
          yield* happy(1);
        },
        nose: function* () {
          yield* visit();
          yield* hold(2, function (t) { me.nod = t % 0.7 < 0.35 ? -1 : 0; me.wide = t > 0.8; });
          yield* hold(0.5, function (t) { me.front = true; me.shut = false; });
          var x = lean(-22) - 2 * man.d, f = { x: x, y: -20, rest: true, taken: true };
          man.nose = false; drops.push(f);
          yield* hold(0.5, function (t, k) { me.low = 3; me.wide = true; f.x = mix(x, cap.x + 20 * cap.d, k); f.y = -20 * (1 - k * k); });
          f.y = 0;
          yield* bites(f);
          yield* hold(1.6, function (t) { me.front = true; me.wide = t > 0.3 && t < 1.2; });
          yield* mend();
          yield* happy(1);
        },
        statues: function* () {
          yield* visit();
          yield* walk(man.x - 64 * man.d);
          if (Math.abs(man.x - cap.x) < 46) return;
          yield* turn(-man.d);
          yield* hold(0.6);
          yield* tiptoe(-1);
          yield* hold(0.4, function (t) { me.ear = t % 0.24 < 0.12; });
          yield* turn(man.d);
          yield* hold(1.5, function (t) { me.wide = t < 0.9; me.front = t > 0.9; });
          yield* turn(-man.d);
          yield* hold(0.4);
          yield* tiptoe(1);
          yield* turn(man.d);
          yield* hold(1.2, function (t) { me.wide = true; me.front = t > 0.7; });
          yield* visit();
          yield* happy(1);
        },
        hug: function* () {
          yield* walk(man.x - 24 * man.d); yield* turn(man.d);
          yield* hold(2.6, function (t) { me.shut = me.joy = true; me.nod = t % 1 < 0.5 ? 0 : 1; me.sway = t > 0.6 ? -man.d : 0; if (Math.abs(t % 1.2 - 0.6) < 1 / 60) hearts(man.x - 12 * man.d, -26, 1); });
        },
        nap: function* () { yield* visit(); yield* doze(); yield* shake(0.8, "#d6eaf8"); }
      } },
      { name: "walk", first: "flake", rest: calm, rare: ["loaf", "trot"], acts: {
        flake: function* () {
          var x = function () { return cap.x + 15 * cap.d; }, y = function () { return cap.up + head() + 5; };
          flake = { x: x(), y: -H, leaf: !winter() };
          yield* hold(2.8, function (t, k) { me.nod = k < 0.7 ? -1 : 0; me.wide = k > 0.6; flake.x = x() + Math.sin(t * 2.6) * 6 * (1 - k); flake.y = mix(-H - 4, y(), k); });
          yield* hold(1.1, function (t) { me.wide = t < 0.7; me.shut = t > 0.7; me.nod = t > 0.7 ? -1 : 0; flake.x = x(); flake.y = y(); });
          crumbs(x(), y(), flake.leaf ? "#d9923f" : "#a5cdea"); crumbs(x(), y(), flake.leaf ? "#d9923f" : "#a5cdea");
          flake = null;
          yield* hold(0.7, function (t) { me.shut = me.jit = true; me.nod = t < 0.25 ? 3 : 1; });
          snow = 0;
          yield* hold(1.2, function (t) { me.front = true; me.wide = t < 0.4; me.shut = me.joy = t > 0.4; });
          hearts(cap.x + 7 * cap.d, crown() - 2, 1);
        },
        stroll: function* () {
          var p = where();
          yield* walk(p && !p.her ? p.x : spot(), null, 9);
          yield* hold(1.6, function (t) { me.front = t > 0.3; me.ear = t > 0.8 && t < 1.2 && t % 0.24 < 0.12; });
        },
        graze: function* () {
          var x = cap.x + 18 * cap.d, h = 0;
          yield* hold(0.5, function (t, k) { h = Math.round(4 * k); me.tuft = { x: x, h: h }; me.wide = true; });
          yield* hold(3.6, function (t) {
            h = Math.max(0, 4 - Math.floor((t + 0.5) / 1)); me.tuft = { x: x, h: h };
            me.low = 7 - (t % 1 < 0.5 ? 0 : 1); me.chew = t > 0.4;
            if ((t + 0.5) % 1 < 1 / 30) crumbs(x, -3, "#6aa84f");
          });
          yield* hold(1.4, function (t) { me.chew = t < 1; me.shut = me.joy = true; });
        },
        loaf: function* () { yield* doze(); yield* shake(0.8, winter() ? "#d6eaf8" : DUST); },
        ears: function* () { yield* hold(1.8, function (t) { me.ear = t % 0.3 < 0.15; me.nod = t > 0.9 && t < 1.2 ? 1 : 0; }); yield* hold(1, function () { me.front = true; }); },
        smile: function* () { yield* hold(2, function (t) { me.front = true; me.shut = me.joy = t > 0.6; }); hearts(cap.x + 7 * cap.d, crown() - 2, 1); },
        trot: function* () {
          var from;
          yield* turn(cap.x > 0 ? -1 : 1);
          yield* hold(0.4, function () { me.sq = 2; me.wide = true; });
          from = time;
          yield* walk(-Math.sign(cap.x || -cap.d) * room(), function () { var k = (time - from) % 0.36 / 0.36; me.wide = true; cap.up = -arc(k, 3); if (k < 0.1) dust(1); }, 24);
          cap.up = 0; dust(7);
          yield* hold(0.35, function () { me.sq = 1; me.shut = true; me.nod = -1; });
          yield* hold(1.2, function () { me.front = me.shut = me.joy = true; });
        }
      } },
      { name: "baby", enter: come, rest: calm, rare: ["nap"], acts: {
        nose: function* () {
          yield* hold(0.5, function () { pup.lead = LEAD - 5; });
          yield* hold(2.2, function (t) {
            pup.lead = LEAD - 5;
            me.low = me.shut = me.joy = it.shut = it.joy = true; it.low = t % 0.8 < 0.3;
            if (Math.abs(t % 1.1 - 0.4) < 1 / 60) hearts(cap.x + 18 * cap.d, -16, 1);
          });
          pup.lead = LEAD;
        },
        ride: function* () {
          yield* climbOn();
          yield* walk(spot(), function () { it.ear = time % 0.5 < 0.25; });
          yield* hold(1.6, function (t) { me.front = true; me.shut = me.joy = it.shut = it.joy = t > 0.4; });
          yield* walk(spot());
          yield* getOff();
        },
        copy: function* () {
          yield* hold(5.4, function (t) {
            var l = t - 0.5;
            me.ear = t < 1.2 && t % 0.4 < 0.2; it.ear = l > 0 && l < 1.2 && l % 0.4 < 0.2;
            me.low = t > 1.5 && t < 2.5; it.low = l > 1.5 && l < 2.5;
            me.lie = t > 2.9 && t < 4.9; it.lie = l > 2.9;
            me.shut = me.joy = t > 3.4 && t < 4.7; it.shut = it.joy = l > 3.4 && l < 4.7;
          });
          hearts(cap.x + 18 * cap.d, -16, 2);
        },
        walk: function* () { yield* walk(spot()); yield* hold(1.6, function (t) { me.front = true; me.shut = me.joy = it.shut = it.joy = t > 0.4; }); },
        laps: function* () {
          yield* turn(-cap.d); yield* hold(0.5, function () { me.wide = true; }); yield* turn(-cap.d);
          yield* happy(1.2);
        },
        share: function* () {
          var d = cap.d;
          leave();
          while (pup.gone) { me.nod = -1; yield; }
          yield* hold(1, function (t) { me.front = t > 0.3; me.ear = t % 0.4 < 0.2; });
          pup.x = d * far(); pup.d = -d; pup.here = pup.far = pup.hat = true;
          while (pup.far) { me.wide = true; me.ear = time % 0.5 < 0.25; yield; }
          var f = { x: pup.x - 3 * d, y: -12, rest: true, taken: true }, x = f.x, to = cap.x + 20 * d;
          pup.hat = false; drops.push(f);
          yield* hold(0.4, function (t, k) { it.low = me.wide = true; f.x = mix(x, to, k); f.y = -12 * (1 - k * k); });
          f.y = 0;
          yield* bites(f);
          yield* hold(1.2, function (t) { me.shut = me.joy = it.shut = it.joy = true; pup.up = t < 0.8 ? -arc(t % 0.4 / 0.4, 5) : 0; });
          pup.up = 0;
        },
        nap: function* () { yield* climbOn(); yield* doze(); yield* getOff(); }
      } },
      { name: "bath", enter: getIn, rare: ["nap", "bird", "out"], rest: function* () {
        yield* hold(rnd(3, 5), function (t) { lying(); me.front = t > 1 && t < 2.4; me.shut = me.joy = t > 2.8; me.nod = t % 3 < 1.5 ? 0 : 1; });
      }, acts: {
        sink: function* () {
          yield* hold(3.4, function (t) { lying(); me.nod = t < 2.8 ? Math.min(4, Math.floor(t * 8)) : 0; me.shut = t > 0.3; if (t > 0.6 && t < 2.8 && t % 0.3 < 1 / 30) bit("crumb", cap.x + 15 * cap.d, -9, rnd(-3, 3), -12, 0.4, "#b9e0f0"); });
          yield* hold(1, function (t) { lying(); me.front = me.wide = true; });
        },
        splash: function* () {
          yield* hold(1.3, function (t) { lying(); me.jit = true; me.nod = t % 0.2 < 0.1 ? 1 : 0; me.shut = me.joy = true; if (t % 0.14 < 1 / 30) crumbs(tub.x + rnd(-16, 16), -9, "#8fcbe6"); });
          yield* hold(1, function () { lying(); me.front = me.shut = me.joy = true; });
          hearts(cap.x + 7 * cap.d, crown() - 2, 1);
        },
        snack: snack,
        rain: function* () {
          if (swim.length > 1) return;
          drop(tub.x, -H - 4);
          while (drops.length) { me.nod = -1; me.wide = true; yield; }
          yield* hold(1.4, function (t) { me.front = true; me.wide = t < 0.5; me.shut = me.joy = t > 0.5; });
        },
        bird: function* () {
          yield* birdTo("rim", 1.4);
          yield* hold(4, function (t) {
            me.front = t < 1; me.shut = me.joy = t > 1.2; me.nod = t % 0.9 < 0.45 ? 1 : 0; bird.hop = t % 0.9 < 0.15 ? 1 : 0;
            if (t % 0.9 < 1 / 30) bit("note", tub.x - 17 * tub.d, -15, 2 * tub.d, -7, 1.2, "#5f93c9");
          });
          yield* birdTo("away", 1.2);
        },
        out: function* () {
          yield* getOut(true);
          var home = cap.x;
          yield* walk(home + cap.d * 14);
          yield* hold(3, function (t) { me.front = t > 0.4; me.shut = me.joy = t > 1.2; if (t % 0.4 < 1 / 30) bit("steam", cap.x + rnd(-10, 10), back() - 2, 0, rnd(-8, -5), 2, root.classList.contains("dark") ? "#fff" : "#d3e0ea"); });
          yield* getIn();
        },
        nap: function* () { yield* hold(rnd(6, 9), asleep); yield* hold(1.2, function (t) { lying(); me.ear = t % 0.28 < 0.14; }); }
      } },
      { name: "garden", first: "smell", rest: calm, enter: function* () {
        if (garden && garden.out) while (garden) yield;
        if (!garden) {
          var r = room(), x = Math.round(19 + r * 0.6);
          garden = { y: 14, beds: [{ x: -x, h: r > 23 ? 5 : 0 }, { x: x, h: 10 }] };
          if (r > 23) garden.beds.push({ x: 0, h: 0 });
        }
        var from = garden.y;
        yield* hold(0.5, function (t, k) { me.wide = true; garden.y = from * (1 - k) * (1 - k); });
        garden.y = 0;
      }, rare: ["eat", "butterfly", "loaf"], acts: {
        smell: function* () {
          var b = garden.beds.filter(function (b) { return b.h >= 8; }).sort(function () { return Math.random() - 0.5; })[0];
          if (!b) return;
          yield* toBed(b);
          yield* hold(2.6, function (t) { me.nod = t % 0.8 < 0.4 ? 1 : 0; me.shut = t > 0.5; me.joy = true; });
          hearts(b.x, -20, 1);
        },
        eat: function* () {
          var b = garden.beds.find(function (b) { return b.h >= 10; });
          if (!b) return;
          yield* toBed(b);
          yield* hold(0.7, function () { me.wide = true; });
          yield* hold(0.3, function () { me.low = 3; });
          b.h = 2; crumbs(b.x, -11, "#ee7fa0"); crumbs(b.x, -9, "#ee7fa0");
          yield* hold(1.6, function () { me.chew = me.petal = true; });
          yield* hold(1, function () { me.front = me.wide = me.petal = true; });
          yield* happy(1);
          hearts(cap.x + 7 * cap.d, crown() - 2, 1);
        },
        watch: function* () {
          var b = garden.beds.find(function (b) { return b.h > 0 && b.h < 8; });
          if (!b) return;
          yield* toBed(b);
          yield* hold(1.6, function () { me.low = true; });
          yield* hold(1.4, function () { b.h = Math.min(10, b.h + 0.25); me.wide = true; });
          yield* happy(1.2);
        },
        melon: function* () {
          var b = garden.beds.find(function (b) { return !b.h; });
          if (!b) return;
          yield* toBed(b);
          var f = { x: cap.x + 20 * cap.d, y: -H - 4, vx: 0, vy: 40, own: true, melon: true };
          drops.push(f);
          while (!f.rest) { me.nod = -1; me.wide = true; yield; }
          f.taken = true;
          for (var i = 1; i < 5; i++) { yield* hold(0.6, function () { me.low = me.chew = true; me.shut = me.joy = i > 1; }); f.bites = i; crumbs(f.x, -5, "#ef6a6f"); }
          drops.splice(drops.indexOf(f), 1);
          yield* hold(0.8, function () { me.chew = me.shut = true; });
          for (i = 0; i < 3; i++) {
            yield* hold(0.25, function () { me.nod = -1; });
            bit("crumb", cap.x + 16 * cap.d, cap.up + head() + 9, 8 * cap.d, -8, 0.6, root.classList.contains("dark") ? "#c9b18f" : "#3b2c20");
            yield* hold(0.15, function () { me.nod = 1; me.wide = true; });
          }
          b.h = 1;
          yield* happy(1.2);
        },
        dig: function* () {
          if (garden.beds.some(function (b) { return b.h < 10; })) return;
          var b = garden.beds[Math.floor(rnd(0, garden.beds.length))];
          yield* toBed(b);
          yield* hold(1.6, function (t) { me.low = 7; me.jit = me.shut = true; if (t % 0.2 < 1 / 30) crumbs(b.x, -2, "#8a6a4f"); b.h = 10 * (1 - t / 1.6); });
          b.h = 0;
          yield* hold(1.2, function (t) { me.front = true; me.wide = t < 0.5; me.shut = me.joy = t > 0.5; });
        },
        walk: function* () { yield* walk(spot()); yield* hold(1.2, function () { me.front = true; }); },
        butterfly: function* () {
          var d = cap.d, x = function () { return cap.x + 14 * d; }, y = function () { return cap.up + head() + 5; };
          fly = { x: -d * (edge + 6), y: -36, d: d };
          yield* hold(3, function (t, k) { fly.x = mix(-d * (edge + 6), x(), k) + 4 * Math.sin(t * 5) * (1 - k); fly.y = mix(-36, y(), k) - arc(k, 8) + 3 * Math.sin(t * 7) * (1 - k); me.ear = k > 0.7; me.wide = k > 0.8; });
          yield* hold(2.4, function (t) { fly.x = x(); fly.y = y(); me.wide = t < 1; me.shut = me.joy = t > 1.4; });
          fly.off = true;
          yield* hold(1.6, function () { me.nod = -1; });
        },
        loaf: function* () { yield* doze(); }
      } },
      { name: "bird", rare: ["doze", "gift"], enter: function* () {
        yield* birdTo("head", 1.4);
        yield* hold(1.2, function (t) { me.nod = t < 0.15 ? 1 : 0; me.wide = t < 0.5; me.front = t > 0.5; me.shut = me.joy = t > 0.8; });
      }, rest: calm, acts: {
        loop: function* () { yield* birdTo("nose", 0.8); yield* hold(0.7, function () { me.wide = true; }); yield* birdTo("back", 0.8); yield* hold(1, function (t) { me.front = true; me.ear = t % 0.3 < 0.15; }); yield* birdTo("head", 0.7); yield* happy(0.8); },
        itch: function* () {
          yield* birdTo("head", 0.8);
          yield* hold(1.4, function (t) { me.jit = me.shut = true; bird.hop = Math.round(arc(t % 0.35 / 0.35, 4)); });
          bird.hop = 0;
          yield* hold(1.2, function (t) { me.front = true; me.wide = t < 0.5; me.shut = me.joy = t > 0.5; });
        },
        sing: function* () {
          yield* birdTo("head", 0.8);
          yield* hold(4, function (t) {
            me.shut = me.joy = t > 0.6; me.nod = t % 0.9 < 0.45 ? 1 : 0; bird.hop = t % 0.9 < 0.15 ? 1 : 0;
            if (t % 0.9 < 1 / 30) bit("note", cap.x + 14 * cap.d, crown() - 5, 4 * cap.d, -7, 1.2, "#5f93c9");
          });
          bird.hop = 0;
        },
        walk: function* () { yield* birdTo("head", 0.8); yield* walk(spot(), function () { bird.hop = time % 0.6 < 0.15 ? 1 : 0; }); bird.hop = 0; yield* hold(1.2, function () { me.front = true; }); },
        nose: function* () {
          yield* birdTo("nose", 0.9);
          yield* hold(2.4, function (t) { me.low = me.shut = me.joy = t > 0.5; me.wide = t < 0.5; bird.hop = t % 0.6 < 0.15 ? 1 : 0; });
          hearts(cap.x + 18 * cap.d, -14, 2);
          yield* birdTo("head", 0.9);
        },
        gift: function* () {
          yield* birdTo("away", 1.2);
          yield* hold(1.6, function (t) { me.front = t < 0.8; me.ear = t > 0.8 && t % 0.4 < 0.2; });
          bird.gift = true;
          yield* birdTo("nose", 1.4);
          yield* hold(0.3);
          var f = { x: cap.x + 20 * cap.d, y: 0, rest: true, taken: true };
          bird.gift = false; drops.push(f);
          yield* birdTo("head", 0.7);
          yield* bites(f);
          yield* happy(1);
        },
        doze: function* () { yield* birdTo("head", 0.8); yield* hold(rnd(6, 9), function (t) { asleep(t); bird.shut = t > 2.2; }); bird.shut = false; yield* wake(); }
      } },
      { name: "fruits", rare: ["doze"], first: "add", rest: function (p) { return calm(p); }, acts: {
        add: function* () {
          if (pile >= most() || drops.length) return;
          yield* more();
          if (pile < most()) yield* more();
        },
        walk: function* () { yield* walk(spot(), function () { me.wide = pile > 3; }, pile > 3 ? 4 : 7); yield* hold(1.3, function (t) { me.front = true; me.shut = me.joy = t > 0.5; }); },
        wobble: function* () {
          if (pile < 4) return;
          yield* hold(1.8, function (t) { wobble = 1; me.wide = me.jit = true; });
          wobble = 0;
          yield* happy(1.2);
          hearts(cap.x + 7 * cap.d, crown() - 2, 1);
        },
        crash: function* () {
          if (pile < Math.min(5, most())) return;
          yield* hold(1.5, function () { wobble = 1; me.wide = true; });
          wobble = 0;
          for (var y = cap.up + head(), i = pile - 1; i > 0; i--) drops.push({ x: brow(), y: y - i * 4, vx: (i % 2 ? 1 : -1) * rnd(12, 34), vy: -rnd(6, 20), own: true, keep: true });
          pile = 1;
          yield* hold(1.6, function (t) { me.sq = t < 0.2 ? 2 : 0; me.wide = t < 1; me.front = t > 0.5; me.shut = t > 1.2; });
          yield* gather();
        },
        gather: gather,
        eat: function* () { if (pile < 3 || pile > 4) return; yield* hold(0.5, function () { me.jit = me.shut = true; }); yield* share(); },
        doze: function* () { yield* doze(); }
      } },
      { name: "gum", first: "small", enter: function* () { yield* walk(cap.x); }, rare: ["float", "sleep"], rest: function* () { yield* calm(function (t) { me.chew = t % 2.6 < 1.9; }); }, acts: {
        small: function* () { yield* blow(1.6, 4); yield* pop(); yield* hold(1.2, function () { me.chew = true; }); },
        puffs: function* () { for (var i = 2; i < 5; i++) { yield* blow(0.8, i); yield* pop(); } },
        walk: function* () { yield* walk(spot(), function () { me.chew = true; }); yield* hold(1.2, function () { me.front = me.chew = true; }); },
        splat: function* () {
          yield* blow(2.2, 6); burst();
          yield* hold(1.3, function () { me.front = me.gum = me.wide = true; });
          yield* hold(1, function (t) { me.front = me.chew = true; me.gum = t < 0.5; });
          yield* happy(1);
        },
        offer: function* () { yield* hold(1.4, function () { me.front = me.chew = true; }); yield* hold(1.2, function () { me.front = me.shut = me.joy = true; }); hearts(cap.x + 7 * cap.d, crown() - 2, 1); },
        float: function* () {
          var d = cap.x > 0 ? -1 : 1, from, to;
          yield* turn(d);
          from = cap.x; to = lim(d * room(), from - 70, from + 70);
          yield* blow(1.8, 7);
          yield* hold(4.6, function (t, k) {
            bubble = 7; cap.x = mix(from, to, k * k * (3 - 2 * k));
            cap.up = -11 * Math.min(1, t / 1.2) - Math.round(Math.sin(t * 2.2)); me.wide = t < 1.6; me.shut = me.joy = t > 1.8;
          });
          for (var i = 0; i < 3; i++) crumbs(cap.x + rnd(18, 28) * d, cap.up + head() + rnd(3, 12), GUM);
          bubble = 0;
          var y = cap.up;
          yield* hold(0.15, function () { me.wide = me.gum = true; });
          yield* hold(0.3, function (t, k) { cap.up = mix(y, 0, k * k); me.wide = true; });
          cap.up = 0; yield* land(8);
          yield* hold(1.2, function () { me.front = me.wide = me.gum = true; });
          yield* hold(1, function (t) { me.front = me.chew = true; me.gum = t < 0.4; });
          yield* happy(1);
          hearts(cap.x + 7 * cap.d, crown() - 2, 2);
        },
        sleep: function* () {
          yield* hold(rnd(6, 8), function (t) { asleep(t); if (t > 2) bubble = 3 + 2 * Math.sin(t * 1.9); });
          burst();
          yield* hold(0.35, function (t, k) { cap.up = -arc(k, 5); me.wide = true; });
          cap.up = 0; yield* land(4);
          yield* hold(1.4, function (t) { me.front = true; me.wide = t < 0.9; });
        }
      } }
    ];
    function* blow(sec, size) { yield* hold(sec, function (t, k) { bubble = 1 + (size - 1) * k + (t % 0.6 < 0.3 ? 0 : 0.5); me.wide = k > 0.7 && size > 4; }); }
    function* pop() {
      burst();
      yield* hold(0.3, function () { me.shut = true; });
    }
    function burst() {
      if (bubble) { crumbs(cap.x + 22 * cap.d, cap.up + head() + 8, GUM); crumbs(cap.x + 24 * cap.d, cap.up + head() + 6, GUM); }
      bubble = 0;
    }
    function most() { return WORLDS[now].name === "fruits" ? Math.min(6, Math.floor((H - (inCase ? 25 : 29)) / 4)) : 3; }
    function* more() {
      var f = { x: brow(), y: -H - 4, vx: 0, vy: 40, own: true };
      drops.push(f);
      while (!f.rest && drops.indexOf(f) >= 0) { me.nod = -1; f.x = brow(); yield; }
      yield* hold(0.7, function (t) { me.sq = t < 0.16 ? 1 : 0; me.shut = me.joy = t > 0.2; });
    }
    function* gather() {
      for (var n = 1, f; (f = drops.find(function (f) { return f.keep && f.rest && !f.sink; })); n++) {
        yield* reach(f);
        if (n % 3 === 0 || pile >= most()) { yield* bites(f); continue; }
        var x = f.x;
        yield* hold(0.15, function () { me.low = 7; });
        yield* hold(0.5, function (t, k) { me.nod = k < 0.7 ? -1 : 0; me.wide = true; f.x = mix(x, brow(), k); f.y = mix(0, crown(), k) - arc(k, 8); });
        drops.splice(drops.indexOf(f), 1); pile++;
        yield* hold(0.4, function (t) { me.sq = t < 0.16 ? 1 : 0; me.shut = me.joy = t > 0.16; });
      }
    }
    function* toBed(b) {
      var d = Math.abs(clampX(b.x - 19) - b.x + 19) <= Math.abs(clampX(b.x + 19) - b.x - 19) ? 1 : -1;
      if (Math.abs(clampX(b.x - 19 * cap.d) - b.x + 19 * cap.d) < 1) d = cap.d;
      yield* walk(b.x - 19 * d);
      yield* turn(d);
    }
    function perch(to) {
      if (to === "head") return { x: cap.x + 7 * cap.d, y: crown() - 1 - (bird.hop || 0), d: cap.d };
      if (to === "back") return { x: cap.x - 7 * cap.d, y: cap.up + back(), d: cap.d };
      if (to === "rim") return { x: tub.x - 20 * tub.d, y: tub.y - 7 - (bird.hop || 0), d: tub.d };
      if (to === "nose") return { x: cap.x + 21 * cap.d, y: -(bird.hop || 0), d: -cap.d };
      return { x: bird.side * (edge + 26), y: -44, d: bird.side };
    }
    function birdAt() {
      var to = perch(bird.to), k = bird.k * bird.k * (3 - 2 * bird.k);
      return k === 1 ? to : { x: mix(bird.x, to.x, k), y: mix(bird.y, to.y, k) - arc(k, 5), d: Math.sign(to.x - bird.x) || 1 };
    }
    function birdFly(to, sec) {
      if (!bird) { bird = { to: "away", k: 1, side: -cap.d }; }
      if (bird.to === to) return;
      var p = birdAt();
      bird.x = p.x; bird.y = p.y; bird.to = to; bird.k = 0; bird.sec = sec; bird.hop = 0; bird.shut = false;
    }
    function* birdTo(to, sec) {
      birdFly(to, sec);
      while (bird && bird.k < 1) { me.ear = bird.k > 0.6; if (to === "away") me.nod = -1; yield; }
    }

    function spray(x, n, vx, y) { while (n--) bit("crumb", x + rnd(-4, 4), y || -1, (vx || 0) + rnd(-16, 16), rnd(-26, -8), rnd(0.35, 0.6), ICE); }
    function fan(x, n, vx) {
      while (n--) bit("crumb", x + rnd(-2, 2), -1, vx * rnd(0.4, 1.2) + rnd(-4, 4), rnd(-30, -8), rnd(0.35, 0.65), root.classList.contains("dark") ? "#e6eff8" : "#b4c8dc");
    }
    function breath() {
      if (!winter() || wet) return;
      for (var i = 0; i < 2; i++) bit("steam", cap.x + (19 + i * 3) * cap.d, cap.up + head() + 7, (4 + i * 2) * cap.d, -3, 1.3 + i * 0.3, root.classList.contains("dark") ? "#fff" : "#c3d5e3");
    }
    function away() { return (cap.x > 0 ? -1 : 1) * room(); }
    function* toss(f, to) {
      var x = f.x = cap.x + 20 * cap.d;
      yield* hold(0.4, function (t, k) { me.wide = true; f.y = 8 * (1 - k); });
      yield* hold(0.3, function () { me.low = 7; f.y = 0; });
      yield* hold(0.55, function (t, k) { var p = to(); me.nod = -1; me.wide = true; if (f === hat && k > 0.5) me.hop = -arc(k * 2 - 1, 12) - 5 * (k * 2 - 1); f.x = mix(x, p.x, k); f.y = mix(0, p.y, k) - arc(k, 8); });
    }
    function* dress() {
      if (!rink || rink.out) rink = { k: rink ? rink.k : 0 };
      yield* walk(cap.x);
      if (!hat || !hat.worn) {
        while (hat) yield;
        yield* turn(cap.x > 0 ? -1 : 1);
        hat = { x: 0, y: 8 };
        yield* toss(hat, function () { return { x: brow(), y: cap.up + head() }; });
        hat.worn = true; cushion = 8; hop = 0;
        yield* hold(0.2, function () { me.sq = 2; me.shut = true; });
        yield* hold(0.9, function (t) { me.front = true; me.shut = me.joy = t > 0.3; });
      }
      if (!skates) {
        yield* hold(0.25, function () { me.sq = 2; });
        yield* hold(0.3, function (t, k) { cap.up = -arc(k, 6); me.wide = true; skates = k > 0.5; });
        cap.up = 0; skates = true; spray(cap.x - 8, 5, -10); spray(cap.x + 8, 5, 10);
        yield* hold(0.3, function () { me.sq = 2; });
        yield* hold(0.7, function (t) { me.push = t % 0.24 < 0.12; me.jit = me.wide = true; });
      }
    }
    var BRAKE = 0.5;
    function pace(k, sec, stop) {
      var a = Math.min(0.5, 0.7 / sec), b = Math.min(0.5, stop / sec), all = 1 - (a + b) / 2;
      return (k < a ? k * k / (2 * a) : k > 1 - b ? all - (1 - k) * (1 - k) / (2 * b) : k - a / 2) / all;
    }
    function* ride(to, tricks, backwards, brake) {
      to = clampX(to);
      var from = cap.x, way = Math.sign(to - from), far = Math.abs(to - from), sec = 1 + far / 75, part = (sec - 0.5) / tricks.length, v = 1, up = false, down = 0, stop = brake ? BRAKE : 0.7;
      if (far < 14) return;
      yield* turn(backwards ? -way : way);
      yield* hold(0.25, function () { me.sq = 2; me.tilt = -0.6; });
      fan(cap.x - 14 * way, 6, -26 * way);
      for (var t = 0; t < sec;) {
        var i = lim(Math.floor((t - 0.3) / part), 0, tricks.length - 1), trick = tricks[i], jump = trick === "jump", long = jump ? Math.min(0.66, part * 0.8) : part * 0.75;
        var q = (t - 0.3 - part * (i + 0.5)) / long + 0.5, on = q > 0 && q < 1, dig = brake && t > sec - stop && !(jump && on);
        v += ((warm > 0 && !(jump && on) ? 0 : 1) - v) * 0.15;
        ran = cap.x; cap.x = mix(from, to, pace(t / sec, sec, stop)); ran = cap.x - ran;
        cap.up = 0; me.glide = true;
        if (t < 0.22) { me.push = !backwards; me.sq = 1; me.tilt = 0.3; }
        else if (t > sec - 0.45) { me.leg = 0; me.sq = 1; me.tilt = -0.3; }
        else { me.leg = backwards ? 0.5 : 1; me.tilt = backwards ? -0.5 : 1; }
        if (backwards) me.shut = me.joy = true;
        if (jump && on) {
          cap.up = -arc(q, Math.min(9, H - 41)); me.face = q < 0.12 || q > 0.88 ? 0 : Math.floor((q - 0.12) / 0.76 * 8) % 4;
          me.leg = 0.4; me.tilt = q < 0.4 ? -1 : 0.4; me.tuck = me.wide = up = true;
        } else if (jump && q > -0.45 && q <= 0) { me.sq = 2; me.leg = 0.3; me.tilt = -0.4; }
        else if (up) { up = false; down = 9; fan(cap.x + 6 * way, 5, 24 * way); fan(cap.x - 6 * way, 4, -20 * way); }
        else if (on && trick === "joy") { me.shut = me.joy = true; me.nod = Math.round(Math.sin(t * 4) - 0.5); }
        else if (on && trick === "low") { me.sq = 2; me.leg = 0.6; me.tilt = 0; me.nod = 1; }
        else if (on && trick === "whirl") { me.face = Math.floor(q * q * (3 - 2 * q) * 8) % 4; me.leg = 0.4; me.tuck = me.shut = me.joy = true; }
        if (down-- > 0) { me.sq = 2; me.leg = 1; me.tilt = 0.6; me.shut = true; }
        if (dig) {
          me.leg = me.nod = 0; me.shut = me.joy = false; me.push = true; me.sq = 2; me.tilt = -1;
          fan(cap.x + 12 * way, Math.round(5 * (sec - t) / stop), 34 * way);
        }
        if (!up) trail.push({ x: cap.x, t: 1.3 });
        t += v / 30;
        yield;
      }
      cap.x = to; cap.up = ran = 0;
      if (brake) yield* hold(0.2, function () { me.sq = 1; });
    }
    function* glide() {
      breath();
      yield* hold(rnd(0.5, 1.2));
      yield* ride(away() * rnd(0.3, 0.9), [""]);
      yield* hold(rnd(0.5, 1.2), function (t) { me.shut = t > 0.3 && t < 0.42; });
    }
    function* spin(sec) {
      yield* hold(0.25, function () { me.sq = 2; me.leg = 0.7; me.tilt = -0.4; });
      for (var t = 0, turn = 0; t < sec || Math.floor(turn) % 4; t += 1 / 30) {
        var k = Math.min(1, t / sec), low = k > 0.3 && k < 0.75;
        turn += 0.2 + 0.36 * Math.sin(Math.PI * k);
        me.face = Math.floor(turn) % 4; me.sq = low ? 2 : 0; me.leg = 0.5; me.tuck = me.shut = me.joy = true;
        if (t % 0.1 < 1 / 30) fan(cap.x, 1, t % 0.2 < 0.1 ? 28 : -28);
        yield;
      }
      fan(cap.x + 6, 4, 26); fan(cap.x - 6, 4, -26);
      yield* hold(0.7, function (t) { me.leg = 1; me.tilt = 1; me.sq = t < 0.15 ? 1 : 0; me.shut = me.joy = true; });
      yield* hold(0.3, function () { me.sq = 1; });
    }

    function aside(half) {
      var box = host.getBoundingClientRect(), end = box.left, text = document.createRange();
      document.querySelectorAll(".built-title, .built-subtitle").forEach(function (line) { text.selectNodeContents(line); end = Math.max(end, text.getBoundingClientRect().right); });
      return Math.round(Math.min((end - box.left) / 2 * scale / cell, edge - half));
    }
    function* hurry(x) { yield* walk(x, null, lim(Math.abs(x - cap.x) / 4, 14, 30)); }
    function* skid(x) {
      x = clampX(x);
      var from = cap.x, far = Math.abs(x - from);
      if (far < 3) return;
      if (far < 14) {
        yield* turn(Math.sign(x - from));
        yield* hold(0.5, function (t, k) { me.glide = me.push = true; me.sq = 1; me.tilt = k < 0.3 ? 0.3 : -1; cap.x = mix(from, x, 1 - (1 - k) * (1 - k)); });
        cap.x = x;
      } else { yield* ride(x, [""], false, true); }
    }
    function* visit() { if (behind()) yield* hurry(man.x - 28 * man.d); yield* walk(man.x - 28 * man.d); yield* turn(man.d); }
    function behind() { return (cap.x - man.x) * man.d > 0; }
    function* build() {
      if (man && man.out) while (man) yield;
      if (!man) {
        man = { x: inCase ? 0 : aside(54) - 17, d: -1,
          y: 0, n: 0, dots: 0, nose: false };
      }
      while (man.n < 3) yield* roll(BALLS[man.n]);
      while (lid && (lid.off || lid.home)) yield;
      if (!lid) {
        yield* visit();
        lid = { x: 0, y: 8 };
        yield* toss(lid, manTop);
        lid.on = "man";
        yield* hold(0.4, function (t) { me.tip = t < 0.15 ? 1 : 0; me.shut = me.joy = true; });
      }
      if (!man.nose) yield* mend();
      while (man.dots < 2) {
        yield* visit();
        yield* hold(0.3, function () { me.nod = -2; });
        man.dots++;
        yield* hold(0.25, function () { me.nod = 1; me.sway = man.d; });
        if (man.dots === 2) {
          yield* hold(0.9, function (t) { cap.up = -arc(t % 0.45 / 0.45, 5); me.shut = me.joy = true; });
          cap.up = 0; hearts(cap.x + 7 * cap.d, crown() - 2, 2);
          yield* hold(1, function () { me.front = me.shut = me.joy = true; });
        }
      }
      if (behind()) yield* visit();
    }
    function* roll(b) {
      var d = man.d, home = man.x - d * (man.n ? 24 + 2 * b.r : 24), from = clampX(home - d * (man.n ? 18 : 46));
      yield* hurry(from);
      yield* turn(d);
      from = cap.x;
      ball = { x: cap.x + 18 * d, y: -2, r: 2 };
      yield* hold(0.4, function (t, k) { me.low = 6; ball.y = 2 - 4 * k; });
      while (Math.abs(home - cap.x) > 0.5) {
        yield* walk(home, function () {
          me.low = 5;
          ball.r = Math.round(mix(2, b.r, lim((cap.x - from) / (home - from), 0, 1)));
          ball.x = cap.x + (16 + ball.r) * d; ball.y = -ball.r;
          if (time % 0.25 < 1 / 30) spray(ball.x, 1, -8 * d);
        }, 20);
        if (Math.abs(home - cap.x) < 3) cap.x = home;
      }
      if (man.n) {
        var x = ball.x, y = ball.y;
        yield* hold(0.25, function () { me.low = 7; });
        yield* hold(0.45, function (t, k) { me.nod = -1; me.wide = true; ball.x = mix(x, man.x, k); ball.y = mix(y, b.y, k) - arc(k, 5); });
      }
      ball = null; man.n++;
      spray(man.x, 7, 0, b.y + b.r - 1);
      yield* hold(0.5, function (t) { me.sway = t < 0.12 ? man.d : 0; me.shut = me.joy = true; });
    }
    function* mend() {
      yield* visit();
      var f = { y: 8, rest: true, taken: true };
      drops.push(f);
      yield* toss(f, function () { return { x: lean(-22) - 2 * man.d, y: man.y - 20 }; });
      drops.splice(drops.indexOf(f), 1);
      man.nose = true;
      yield* hold(0.3, function (t) { me.sway = t < 0.12 ? man.d : 0; });
    }
    function* lend(hers) {
      var from = hers ? manTop() : { x: brow(), y: cap.up + head() };
      lid.on = "";
      yield* hold(0.5, function (t, k) {
        var to = hers ? { x: brow(), y: cap.up + head() } : manTop();
        me.wide = true; if (hers && k > 0.5) me.hop = -arc(k * 2 - 1, 10) - 7 * (k * 2 - 1);
        lid.x = mix(from.x, to.x, k); lid.y = mix(from.y, to.y, k) - arc(k, 5);
      });
      lid.on = hers ? "her" : "man";
      if (hers) { cushion = 7; hop = 0; }
      yield* hold(0.2, function () { me.sq = hers ? 2 : 0; me.shut = true; });
    }
    function* tiptoe(way) {
      for (var i = 0; i < 2; i++) {
        var x = man.x;
        yield* hold(0.35, function (t, k) { me.lift = Math.round(arc(k, 3)); man.x = mix(x, x + 6 * way * man.d, k); });
        man.x = Math.round(x + 6 * way * man.d);
        yield* hold(0.25);
      }
    }

    function* getIn() {
      if (wet) return;
      while (tub && tub.out) yield;
      var d = 1, from, to, high;
      if (!tub) {
        to = inCase ? 22 : aside(34);
        yield* hurry(to - 40);
        yield* turn(d);
        cap.x = to - 40;
        tub = { x: to, y: 18, d: d };
        swim = [{ x: 17 }, { x: -17 }];
        yield* hold(0.8, function (t, k) { me.wide = true; tub.y = 18 * (1 - k) * (1 - k); });
        tub.y = 0;
      } else { yield* walk(tub.x - 40 * d); yield* turn(d); }
      yield* hold(0.4, function () { me.sq = 2; me.wide = true; });
      from = cap.x; to = tub.x - d; high = leap();
      yield* hold(0.7, function (t, k) { cap.x = mix(from, to, k); cap.up = mix(0, -2, k) - arc(k, high); me.lie = k > 0.4; });
      for (var i = 0; i < 6; i++) crumbs(tub.x + rnd(-16, 16), -9, "#8fcbe6");
      cap.x = to; cap.up = -2; wet = true;
      yield* hold(0.3, function () { me.shut = true; me.nod = 3; });
      yield* happy(1);
      hearts(cap.x + 7 * cap.d, crown() - 2, 1);
    }
    function leap() { return Math.min(18, H - 27 - pile * 4); }
    function* getOut(back) {
      var d = tub.d, x = cap.x, y = cap.up, to = tub.x - 40 * d, high = leap();
      wet = false;
      cap.d = -d;
      yield* hold(0.6, function (t, k) { cap.x = mix(x, to, k); cap.up = mix(y, 0, k) - arc(k, high); });
      cap.x = to; cap.up = 0; tub.out = !back;
      yield* land(4);
      yield* shake(0.8, "#86c1e4");
    }

    function* settle(hop) {
      if (tub && !tub.out && Math.abs(cap.x - tub.x) < 39) { yield* getOut(); return; }
      if (tub) tub.out = true;
      var y = cap.up, baby = pup.up;
      yield* hold(0.3, function (t, k) { cap.up = mix(y, 0, k) - arc(k, hop); pup.up = mix(baby, 0, k); me.wide = it.wide = true; if (skates) cap.x = clampX(cap.x + ran * (1 - k)); });
      cap.up = pup.up = ran = 0;
      if (hop || y < -4) yield* land(5);
    }
    function* live(given) {
      var world = WORLDS[now], bag = [], pick, act;
      if (!wet || world.name !== "bath") {
        yield* settle(given ? 0 : 3);
        if (pup.here) yield* getOff();
      }
      if (given) yield* guest();
      feeding = false;
      if (world.enter) yield* world.enter();
      if (world.first && !given) { before = world.name + "." + world.first; yield* world.acts[world.first](); }
      yield* world.rest();
      while (true) {
        if (!bag.length) bag = Object.keys(world.acts).filter(function (name) { return world.rare.indexOf(name) < 0 || Math.random() < 0.45; }).sort(function () { return Math.random() - 0.5; });
        pick = bag.pop();
        act = world.name + "." + pick === before ? null : world.acts[pick]();
        if (!act || act.next().done) { yield; continue; }
        before = world.name + "." + pick;
        yield;
        yield* act;
        yield* world.rest();
      }
    }
    function stop() {
      burst();
      if (fly) fly.off = true;
      if (flake) flake.off = true;
      if (pup.hat) { pup.hat = false; drops.push({ x: pup.x, y: pup.up - 12, vx: 0, vy: 0, sink: true }); }
      if (bird && WORLDS[now].name === "bath") birdFly("away", 1.2);
      wobble = 0; pup.lead = LEAD;
      if (hat && !hat.worn) hat.off = true;
      if (ball) ball.off = true;
      if (lid && lid.on !== "man") {
        if (lid.on === "her") { lid.x = brow(); lid.y = cap.up + head(); }
        lid.on = ""; lid.home = true;
      }
      if (pup.over) { pup.over = false; cap.d = Math.sign(pup.x - cap.x) || cap.d; }
      drops.forEach(function (f) { if (f.taken || f.own && !f.vx) f.sink = true; });
      if (bird) { bird.hop = 0; bird.shut = bird.gift = false; }
    }
    function change() {
      stop();
      do now = (now + 1) % WORLDS.length; while (WORLDS[now].cold && !winter());
      if (WORLDS[now].name !== "skate") {
        if (hat && hat.worn) { hat.worn = false; hat.off = true; hat.x = brow(); hat.y = cap.up + head(); }
        if (skates) spray(cap.x, 6);
        skates = false; if (rink) rink.out = true;
      }
      if (WORLDS[now].name !== "snowman" && man) {
        if (lid && lid.on === "man") { lid.x = man.x; lid.y = man.y + TOP; }
        if (lid) { lid.on = ""; lid.off = true; }
        man.out = true;
      }
      if (WORLDS[now].name !== "baby") leave();
      drops.forEach(function (f) { f.sink = true; });
      while (pile > 1) drops.push({ x: brow(), y: heap() - --pile * 4, vx: rnd(-26, 26), vy: -rnd(6, 20), sink: true });
      if (bird && WORLDS[now].name !== "bird") birdFly("away", 1.2);
      if (garden) garden.out = true;
      feeding = false;
      host.dataset.busy = WORLDS[now].name;
      play = live(false);
    }
    function hungry() {
      if (WORLDS[now].name === "bath") return wet && swim.length < 3 && !drops.length;
      return drops.filter(function (f) { return !f.sink && !f.keep; }).length < 4;
    }
    function drop(x, y) {
      var f = { x: lim(x, 4 - edge, edge - 4), y: y, vx: 0, vy: -24 };
      if (man && !man.out && man.n && Math.abs(f.x - man.x) < 14) f.x = man.x + (f.x < man.x ? -14 : 14);
      if (wet) f.x = lim(f.x, tub.x - 70, tub.x + 70);
      if (wet) f.vx = (tub.x + [17, -17, -9][swim.length] * tub.d - f.x) / ((24 + Math.sqrt(576 + 240 * (-7 - f.y))) / 120);
      drops.push(f);
    }
    function give(x, y) {
      drop(x, Math.min(y, -9));
      if (feeding) return;
      stop();
      feeding = true;
      play = live(true);
    }
    function fall() {
      drops.forEach(function (f) {
        if (f.rest) { if (f.sink) f.y += 0.6; return; }
        var was = f.y, top = crown();
        f.vy += 4; f.y += f.vy / 30; f.x = lim(f.x + (f.vx || 0) / 30, 4 - edge, edge - 4);
        if (wet && !f.sink && f.y >= -7) { f.gone = true; swim.push({ x: (f.x - tub.x) * tub.d }); crumbs(f.x, -9, "#8fcbe6"); crumbs(f.x, -9, "#8fcbe6"); return; }
        if (!wet && !f.sink && !(f.own && f.vx) && !f.melon && f.vy > 0 && pile < most() && !(bird && bird.to === "head") && Math.abs(f.x - brow()) < 6 && was <= top + 1 && f.y >= top) { pile++; f.rest = f.gone = true; return; }
        if (f.y >= 0) { f.y = 0; if (f.vy > 30) { f.vy *= -0.35; f.vx = (f.vx || 0) * 0.5; } else f.rest = true; }
      });
      drops = drops.filter(function (f) { return !f.gone && f.y < 14; });
    }

    function pose() {
      var breath = time % 2.6 > 1.3;
      me = { breath: breath, shut: time % 4.1 < 0.12, lie: wet };
      it = { shut: (time + 2) % 3.3 < 0.12 };
    }
    function follow() {
      pup.k = lim(pup.k + (pup.on ? 1 : -1) / 30 * 2.2, 0, 1);
      if (pup.on) { pup.d = cap.d; pup.run = pup.far = false; if (pup.k === 1) pup.x = cap.x; return; }
      if (pup.over || !pup.here && !pup.gone) return;
      var to = pup.gone ? pup.gone * far() : lim(cap.x + pup.lead * cap.d, -edge + 9, edge - 9), gap = to - pup.x;
      if (pup.gone && Math.abs(gap) < 1) { pup.gone = pup.up = 0; pup.run = false; return; }
      if (Math.abs(gap) > (pup.run ? 0.6 : 5) || (pup.lead < LEAD && Math.abs(gap) > 0.6)) {
        pup.run = true; pup.d = Math.sign(gap);
        if (!pup.k) pup.x += Math.sign(gap) * Math.min(Math.abs(gap), (pup.gone || pup.far ? 44 : 26) / 30);
      } else { pup.run = false; pup.d = -cap.d; }
      pup.far = pup.here && Math.abs(to - pup.x) > 6;
      var off = Math.abs(pup.x) - edge;
      if (off > 0 && !inCase) pup.up = off * off / 8; else if (pup.up > 0) pup.up = 0;
    }
    function where() {
      var r = canvas.getBoundingClientRect(), unit = cell / scale, x = (mouse.x - r.left) / unit - W / 2, y = (mouse.y - r.top) / unit - H;
      if (mouse.taken || Math.abs(x) > edge || y < -H || y > 1) return null;
      return { x: x, y: y, her: Math.abs(x - cap.x) < 17 && y > cap.up - 26 };
    }
    function step() {
      time += 1 / 30;
      pose();
      if (me.breath && !me.lie && time % 5.2 > 2.6) me.breath = false;
      if (tub && !tub.y && winter() && time % 0.3 < 1 / 30) bit("steam", tub.x + rnd(-17, 17), -10, rnd(-1, 1), rnd(-9, -6), rnd(1.8, 2.8), root.classList.contains("dark") ? "#fff" : "#d3e0ea");
      warm = Math.max(0, warm - 1 / 30);
      if (WORLDS[now].cold && !winter()) change();
      play.next();
      if (warm > 0) petted += 1 / 30; else petted = 0;
      if (petted > 3 && !cap.up && !me.sq) { me.lie = true; me.low = 0; it.shut = it.joy = true; }
      var low = me.low === true ? 6 : me.low || 0, down = me.lie ? 3 : me.sq || 0;
      sag += lim(down - sag, -1, 1); dip += lim((me.lie ? Math.min(low, 3) : low) - dip, -1.5, 1.5);
      if (!winter() || me.walk || me.glide || me.jit || cap.up || wet) { if (snow > 8) for (var i = 0; i < 2; i++) crumbs(cap.x - 6 * cap.d, cap.up + back(), "#d6eaf8"); snow = 0; } else snow += 1 / 30;
      follow();
      fall();
      if (tub && tub.out && (tub.y += 0.8) > 18) { tub = null; swim = []; }
      swim.forEach(function (f, i) { f.x += lim([17, -17, -9][i] - f.x, -0.4, 0.4); });
      if (fly && fly.off) { fly.x += fly.d * 1.2; fly.y += Math.sin(time * 7) - 0.9; if (fly.y < -H - 4) fly = null; }
      if (flake && flake.off && (flake.y += 0.8) > 0) flake = null;
      if (bird && bird.k < 1) bird.k = Math.min(1, bird.k + 1 / 30 / bird.sec);
      if (bird && bird.k === 1 && bird.to === "away" && WORLDS[now].name !== "bird") bird = null;
      cushion += lim((hat && hat.worn ? (Math.abs(pom.turn) < 0.86 ? 9 : 8) : lid && lid.on === "her" ? 7 : 0) - cushion, -1, 1);
      hop = me.hop === undefined ? Math.min(0, hop + 2) : me.hop;
      leg += lim((me.leg || 0) - leg, -0.14, 0.14); tilt += ((me.tilt || 0) - tilt) * 0.2;
      if (Math.abs(tilt) < 0.03) tilt = 0;
      swing();
      if (hat && hat.off && (hat.y += 1.6) > 14) hat = null;
      if (rink && (rink.k = lim(rink.k + (rink.out ? -1 : 1) / 24, 0, 1)) === 0) rink = null;
      trail = trail.filter(function (q) { return (q.t -= 1 / 30) > 0 && rink; });
      if (ball && ball.off && (ball.y += 0.8) > ball.r + 4) ball = null;
      if (man && man.out && (man.y += 1.4) > 34) man = null;
      if (lid && lid.off && (lid.y += 1.6) > 14) lid = null;
      if (lid && lid.home && !lid.off) {
        var top = manTop(), way = Math.hypot(top.x - lid.x, top.y - lid.y);
        if (way < 3) { lid.home = false; lid.on = "man"; } else { lid.x += (top.x - lid.x) / way * 2.5; lid.y += (top.y - lid.y) / way * 2.5; }
      }
      if (garden) {
        garden.beds.forEach(function (b) { if (b.h) b.h = Math.min(10, b.h + 0.35 / 30); });
        if (garden.out && (garden.y += 0.8) > 16) garden = null;
      }
      if (warm > 0) {
        me.shut = me.joy = true; me.wide = false; me.front = me.front && !me.low;
        if (time % 0.3 < 0.15) me.nod = (me.nod || 0) + 1;
        if (time % 0.6 < 1 / 30) hearts(cap.x + 7 * cap.d, crown() - 2, 1);
      }
      bits = bits.filter(function (b) {
        b.t += 1 / 30; b.x += b.vx / 30; b.y += b.vy / 30;
        if (b.kind === "crumb") b.vy += 60 / 30;
        return b.t < b.life;
      });
    }
    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      if (tub) { on(tub.x, 20); drawTub(false); drawSwim(true); }
      onHer(cap.x);
      drawBits(true);
      if (garden) drawGarden();
      if (rink) drawRink();
      if (man) { on(man.x, 8); drawMan(); if (lid && lid.on === "man") { var top = manTop(); drawLid(top.x, top.y - Math.round(me.tip || 0)); } }
      if (ball) { on(ball.x, 3); drawBall(ball.x, ball.y, ball.r); }
      if (me.tuft) { on(me.tuft.x, 3); drawTuft(); }
      onHer(cap.x);
      drawCap();
      if (pup.here || pup.gone) { onHer(mix(pup.x, cap.x, pup.k)); drawPup(); onHer(cap.x); }
      if (hat && !hat.worn) { at(hat.x, hat.y, 1); drawHat(-7, 0); }
      if (lid && lid.on !== "man") { if (lid.on) drawLid(brow(), cap.up + head()); else drawLid(lid.x, lid.y); }
      drawFruit();
      if (bird) drawBird();
      if (fly) drawButterfly();
      if (bubble) drawBubble();
      if (flake) drawFlake();
      if (tub) { on(tub.x, 20); drawSwim(false); drawTub(true); }
      onHer(cap.x);
      drawBits(false);
    }
    function fit() {
      var w = host.clientWidth, h = canvas.clientHeight, dpr = Math.min(3, Math.max(1, Math.round(window.devicePixelRatio || 1)));
      if (!w || w === wide && scale === dpr) return;
      wide = w; scale = dpr;
      cell = inCase ? 2 * dpr : dpr + 1;
      W = w * dpr / cell; H = h * dpr / cell;
      canvas.width = w * dpr; canvas.height = h * dpr;
      edge = Math.min(W / 2, inCase ? 110 : 1e4) - (inCase ? 1 : 18 * dpr / cell);
      wet = WORLDS[now].name === "bath";
      tub = wet ? { x: inCase ? 22 : aside(34), y: 0, d: 1 } : null;
      drops = []; bits = []; bird = fly = garden = flake = hat = rink = man = ball = lid = null; skates = false; trail = []; cushion = hop = leg = tilt = 0; pile = 1; bubble = warm = wobble = snow = petted = dip = 0; feeding = pup.hat = false;
      sag = wet ? 3 : 0; swim = wet ? [{ x: 17 }, { x: -17 }] : [];
      cap.d = wet ? 1 : -1; cap.x = wet ? tub.x - 1 : Math.round(lim(edge * 0.45, 0, edge - LEAD - 16)); cap.up = wet ? -2 : 0;
      pup.here = WORLDS[now].name === "baby"; pup.on = pup.far = pup.over = false; pup.gone = pup.k = pup.up = 0; pup.lead = LEAD; pup.d = -cap.d; pup.x = cap.x + LEAD * cap.d;
      host.dataset.busy = WORLDS[now].name;
      play = live(false);
      pose();
      me.front = true; me.shut = it.shut = false;
      draw();
    }
    this.host = host;
    this.fit = fit;
    this.hover = function () {
      var p = where(), her = p && p.her && !/snow-grab/.test(root.className);
      if (her && mouse.moved > 0) warm = 0.5;
      return her ? 2 : p && (p.her || hungry()) ? 1 : 0;
    };
    this.press = function () {
      var p = where();
      if (!p) return;
      if (p.her) { warm = 0; change(); } else if (hungry()) give(p.x, p.y + 3); else return;
      document.dispatchEvent(new CustomEvent("mascotplay", { detail: p.her ? "her" : "mandarin" }));
    };
    this.near = function (px, py) {
      var r = canvas.getBoundingClientRect(), unit = cell / scale, x = (px - r.left) / unit - W / 2, y = (py - r.top) / unit - H;
      var by = function (a) { return Math.abs(x - a.x) < 24; };
      return y > -36 && y < 10 && (by(cap) || pup.here && by(pup) || man && by(man));
    };
    this.feet = function () {
      var unit = cell / scale, all = [];
      if (inCase) return all;
      if (rink && !rink.out) all.push([0, (edge - 2) * rink.k]);
      else if (tub || me.run || !cap.up) all.push([tub ? tub.x : cap.x, tub ? 24 : 16]);
      if (man && !man.out && man.n) all.push([man.x, 12]);
      if (me.tuft && me.tuft.h > 0) all.push([me.tuft.x, 7]);
      if (garden && !garden.out) garden.beds.forEach(function (b) { all.push([b.x, 9]); });
      return all.map(function (a) { return { x: (a[0] + W / 2) * unit, half: a[1] * unit }; });
    };
    this.step = function () { step(); draw(); };
    fit();
  }

  function run(now) {
    frame = 0;
    if (!shown.size || document.hidden || still.matches) return;
    frame = requestAnimationFrame(run);
    if (now - last < 31) return;
    last = now;
    var over = 0;
    shown.forEach(function (stage) { over = Math.max(over, stage.hover()); stage.step(); });
    mouse.moved = Math.max(0, mouse.moved - 1);
    root.classList.toggle("mascot-near", over > 0);
    root.classList.toggle("mascot-pet", over > 1);
  }
  function start() { if (!frame) frame = requestAnimationFrame(run); }

  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var stage = stages.find(function (s) { return s.host === entry.target; });
      if (entry.isIntersecting) shown.add(stage); else shown.delete(stage);
    });
    if (!shown.size) root.classList.remove("mascot-near", "mascot-pet");
    start();
  });
  var size = new ResizeObserver(function (entries) {
    entries.forEach(function (entry) { stages.find(function (s) { return s.host === entry.target; }).fit(); });
  });
  function setup() {
    document.querySelectorAll(".mascot").forEach(function (host) {
      if (stages.some(function (s) { return s.host === host; })) return;
      stages.push(new Stage(host));
      seen.observe(host); size.observe(host);
    });
  }
  document.addEventListener("viewenter", setup);
  document.addEventListener("visibilitychange", start);
  still.addEventListener("change", start);
  function point(e) {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.taken = !!(e.target.closest && e.target.closest("a, button, input, dialog"));
  }
  var down = { x: 0, y: 0 };
  document.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse") { point(e); mouse.moved = 8; }
  }, { passive: true });
  document.addEventListener("pointerdown", function (e) { down = { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.addEventListener("pointerup", function (e) {
    if (e.button || still.matches || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
    point(e);
    shown.forEach(function (stage) { stage.press(); });
    if (e.pointerType !== "mouse") mouse.x = -1e4;
  });
  window.mascotAt = function (x, y) { return !still.matches && Array.from(shown).some(function (stage) { return stage.near(x, y); }); };
  window.mascotFeet = function (box) {
    var stage = Array.from(shown).find(function (stage) { return stage.host.parentElement.contains(box); });
    return stage && !still.matches ? stage.feet() : [];
  };
  setup();
})();
