// © 2026 Avdey Pavlov. All rights reserved.
(function () {
  "use strict";
  var dialog = document.querySelector(".resume"), badge = document.querySelector(".name-cv");
  if (!dialog || !badge || !dialog.showModal || !window.fetch) return;

  var PHONE = { side: 12, start: 56, under: 172, top: 1 }, WIDE = { width: 660, edge: 26 };
  var SPEED = 440, LEAVE = 200, BOUNCE = 0.16;
  var FILES = { en: "Avdey Pavlov – Product Designer CV.pdf", ru: "Авдей Павлов – Product Designer CV.pdf" };
  var SIZES = { en: "51 KB", ru: "133 КБ" };

  var page = document.querySelector("main.page"), root = document.documentElement;
  function part(name) { return dialog.querySelector(".resume-" + name); }
  var shade = part("shade"), frame = part("frame"), shape = part("shape"), body = part("body"), edge = part("edge"), foot = part("foot");
  var sheet = dialog.querySelector(".resume-sheet"), bar = dialog.querySelector(".resume-bar");
  var text = dialog.querySelector(".resume-text"), get = dialog.querySelector(".resume-get"), weight = get.querySelector("small");
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var isOpen = false, G = {};
  function lim(value, min, max) { return Math.max(min, Math.min(max, value)); }

  var asked = {}, shown = "";
  function load(lang) {
    if (!asked[lang]) {
      asked[lang] = fetch("assets/cv/" + lang + ".html?v=1").then(function (answer) {
        if (!answer.ok) throw new Error(answer.status);
        return answer.text();
      });
      asked[lang].catch(function () { delete asked[lang]; });
    }
    return asked[lang];
  }
  function fill(lang, html) {
    if (shown === lang) return;
    shown = lang;
    text.innerHTML = html;
    get.href = "assets/cv/avdey-pavlov-cv-" + lang + ".pdf";
    get.download = FILES[lang];
    weight.textContent = SIZES[lang];
  }

  var y = 0, speed = 0, goal = 0, run = null, soon = 0, STEP = 1 / 60;
  var IOS = CSS.supports("-webkit-touch-callout", "none"), LEAD = IOS ? 2 : 1, SEEN = (IOS ? LEAD + 1 : 1) * STEP * 1000;
  function now(ahead) {
    var way = run.way, at = Math.max(0, ((run.all[0].currentTime || 0) + (ahead || 0)) / 1000 / STEP - LEAD), i = Math.min(Math.floor(at), way.length - 1), next = way[Math.min(i + 1, way.length - 1)];
    return [way[i][0] + (next[0] - way[i][0]) * Math.min(at - i, 1), way[i][1]];
  }
  function stop() {
    cancelAnimationFrame(soon);
    soon = 0;
    if (!run) return;
    var was = run, at = now(SEEN);
    run = null;
    y = at[0];
    speed = at[1];
    draw();
    was.all.forEach(function (one) { one.onfinish = null; one.cancel(); });
  }
  function path(v, bounce) {
    var w = 2 * Math.PI / ((!isOpen && !G.phone ? LEAVE : SPEED) / 1000), k = w * w, c = 2 * w * (1 - bounce), near = isOpen ? 0.3 : 4, at = y, way = [[at, v]];
    var flat = isOpen && G.phone && !goal;
    if (flat) { w = lim(-v / Math.max(at, 1), w, 60); k = w * w; c = 2 * w; }
    way.top = at;
    while (way.length < 200 && (Math.abs(at - goal) > near || Math.abs(v) > near * 20)) {
      for (var i = 0; i < 8; i++) { v += (-k * (at - goal) - c * v) * STEP / 8; at += v * STEP / 8; }
      if (flat && at <= 0) break;
      way.push([at, v]);
      way.top = Math.min(way.top, at);
    }
    way.push([goal, 0]);
    return way;
  }
  function put(to) { stop(); y = goal = to; speed = 0; draw(); }
  function go(to, from, bounce, done) {
    stop();
    if (to && !goal) quiet();
    goal = to;
    if (from !== null) speed = from;
    if (still.matches) { put(to); if (done) done(); return; }
    var way = path(speed, bounce);
    draw();
    var most = Math.max.apply(null, way.map(function (point) { return point[0]; }));
    var side = goal !== G.half || !G.half ? 0 : y < goal ? (most < goal + 12 ? 1 : 0) : way.top > goal - 12 ? -1 : 0;
    var poses = way.map(function (point) { return pose(point[0], side); }), time = { duration: (way.length - 1 + LEAD) * STEP * 1000, fill: "both" };
    for (var i = 0; i < LEAD; i++) poses.unshift(poses[0]);
    var all = poses[0].map(function (first, i) {
      if (G.phone && behind.indexOf(first[0]) >= 0) return null;
      var frames = poses.map(function (all) { return all[i][1]; }), was = JSON.stringify(first[1]);
      return frames.some(function (one) { return JSON.stringify(one) !== was; }) && first[0].animate(frames, time);
    }).filter(Boolean);
    if (!all.length) { put(to); if (done) done(); return; }
    run = { way: way, side: side, all: all, done: done };
    follow();
    all[0].onfinish = function () { put(goal); if (done) done(); };
  }
  function place() {
    dialog.style.setProperty("--at", held + "px");
    dialog.style.setProperty("--tall", innerHeight + "px");
    var probe = dialog.appendChild(document.createElement("i"));
    probe.style.cssText = "position:absolute;visibility:hidden;height:100svh";
    var small = probe.offsetHeight;
    probe.style.height = "100lvh";
    var barOut = IOS && probe.offsetHeight - small > 8 && innerHeight - small < 8, phone = root.classList.contains("resume-over");
    dialog.style.setProperty("--foot", phone ? (barOut ? "0px" : "24px") : "");
    dialog.style.setProperty("--side", phone && barOut ? "34px" : "");
    dialog.style.setProperty("--round", phone && barOut ? "26px" : "");
    dialog.style.setProperty("--low", phone ? (barOut ? "0px" : "12px") : "");
    probe.remove();
  }
  function measure() {
    var was = run || soon && { done: settle }, half = G.half, to = goal;
    stop();
    place();
    var W = dialog.clientWidth, H = dialog.clientHeight, phone = root.classList.contains("resume-over");
    var first = lim(Math.round(H * PHONE.start / 100), Math.min(260, H - 24), H - 24);
    var low = parseFloat(getComputedStyle(dialog).getPropertyValue("--low")) || 0;
    G = { W: W, H: H, phone: phone, half: phone ? H - low - first : 0, low: low, top: IOS ? PHONE.top : 0, near: phone && !!dialog.style.getPropertyValue("--side"), paper: getComputedStyle(page).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number), foot: parseFloat(getComputedStyle(foot).paddingBottom), dim: +getComputedStyle(shade).getPropertyValue("--dim") };
    G.gone = H + (phone ? 120 : 24 - WIDE.edge);
    sheet.style.width = phone ? "" : Math.min(WIDE.width, W - 32) + "px";
    if (phone) sheet.style.opacity = "";
    sheet.style.top = phone ? "" : WIDE.edge + "px";
    sheet.style.height = phone ? "" : H - WIDE.edge * 2 + "px";
    page.style.transformOrigin = "50% " + (H / 2 - page.getBoundingClientRect().top) + "px";
    to = !to ? 0 : to === half ? G.half : G.gone;
    if (!was && (!isOpen || drag && drag.on)) { goal = to; draw(); return; }
    if (was) go(to, null, 0, was.done); else put(to);
  }
  function pose(y, side) {
    var far = side > 0 ? 0 : y - G.half, q = G.half && far < 0 ? 1 : lim(1 - far / (G.gone - G.half), 0, 1);
    var out = (G.phone ? 38 : 30) * 0.6 * (1 - q * q);
    var scale = 1 - (G.phone ? PHONE.side * 2 / G.W : 0.05) * q, down = G.phone ? PHONE.side - G.H * PHONE.side / G.W : 0;
    var gap = 0.05 * Math.max(G.W, G.H) * q;
    var place = "translate3d(0," + q * down + "px,0) scale(", move = { transform: still.matches ? "none" : place + scale + ")" };
    var all = [
      [sheet, G.phone ? { transform: "translate3d(0," + (side < 0 ? far : Math.max(far, 0)) + "px,0)" } : { transform: "scale(" + (1 - 0.1 * far / G.gone) + ")", opacity: Math.min(1, q * 1.6) }],
      [page, move],
      [frame, { transform: place + (G.phone ? scale * (1 + out / G.W) + "," + scale : 1 + (out - gap) / G.W + "," + (1 + (out - gap) / G.H)) + ")", opacity: still.matches ? 0 : G.phone ? veil(q) : Math.min(1, q * 6) }],
      [shade, { opacity: q * G.dim }]
    ];
    if (!G.phone) return all;
    var full = side > 0 ? 1 - y / G.half : side < 0 ? 0 : lim(-far / G.half, 0, 1), up = (side > 0 ? y : side < 0 ? G.half : Math.min(y, G.half)) + G.top * full, wide = 1 - PHONE.side * 2 / G.W * (1 - full), squeeze = " scale(" + wide + ",1)", whole = " scale(" + wide + ")";
    return all.concat([
      [shape, { transform: "translate3d(0," + up + "px,0)" + squeeze }],
      [body, { transform: "translate3d(0," + up + "px,0)" + whole }],
      [edge, { transform: "translate3d(0," + full * PHONE.under + "px,0)" + squeeze }],
      [foot, { transform: "translate3d(0," + (full - 1) * (G.low + 24 - G.foot * (G.near ? 1 : 1 - PHONE.side * 2 / G.W)) + "px,0)" + (G.near ? "" : whole) }]
    ]);
  }
  function veil(q) { return q * (2 - q); }
  var paint = "";
  function tint(y) {
    if (!G.phone || !root.classList.contains("resume-over")) return;
    var q = y < G.half ? 1 : lim(1 - (y - G.half) / (G.gone - G.half), 0, 1), light = (1 - q * G.dim) * (still.matches ? 1 : 1 - veil(q)), to = "rgb(" + G.paper.map(function (one) { return Math.round(one * light); }) + ")";
    if (to !== paint) root.style.backgroundColor = document.body.style.backgroundColor = paint = to;
  }
  var behind = [page, frame, shade];
  function hush() { dialog.moving = performance.now() + 120; }
  function follow() {
    if (!run || !G.phone) return;
    if (Math.abs(now()[0] - goal) > 3) hush();
    tint(now(IOS ? 50 : 16)[0]);
    pose(now(LEAD * STEP * 1000)[0], run.side).forEach(function (one) { if (behind.indexOf(one[0]) >= 0) Object.assign(one[0].style, one[1]); });
    requestAnimationFrame(follow);
  }
  function draw() {
    tint(y);
    pose(y).forEach(function (one) { Object.assign(one[0].style, one[1]); });
  }

  function halt(el) { el.style.overflow = "hidden"; void el.offsetHeight; el.style.overflow = ""; }
  function quiet() { cancelAnimationFrame(slide); if (text.scrollTop) halt(text); }
  function settle() { if (!sheet.contains(document.activeElement)) text.focus({ preventScroll: true }); }
  var held = 0;
  function open() {
    if (isOpen || dialog.open) return;
    root.style.setProperty("--scrollbar", window.innerWidth - root.getBoundingClientRect().width + "px");
    root.classList.toggle("resume-over", innerWidth < 640);
    if (root.classList.contains("resume-over")) halt(root);
    held = scrollY;
    place();
    sheet.inert = true;
    dialog.showModal();
    sheet.inert = false;
    keep();
    if (root.classList.contains("resume-over")) document.addEventListener("touchmove", hold, { passive: false });
    page.style.willChange = "transform";
    page.style.transform = "none";
    quiet();
    text.scrollTop = 0;
    measure();
    put(G.gone);
    isOpen = true;
    goal = G.half;
    soon = requestAnimationFrame(function () {
      soon = requestAnimationFrame(function () {
        go(G.half, 0, BOUNCE, settle);
      });
    });
  }
  function close(from) {
    if (!isOpen) return;
    isOpen = false;
    dialog.classList.add("is-leaving");
    go(G.gone, from || null, 0, function () { tidy(); dialog.close(); });
  }
  function tidy() {
    stop();
    [shape, body, edge, foot].forEach(function (one) { one.style.transform = ""; });
    document.removeEventListener("touchmove", hold);
    isOpen = false;
    drag = null;
    dialog.classList.remove("is-leaving");
    page.style.transform = page.style.transformOrigin = page.style.willChange = "";
    document.body.style.transition = "none";
    root.classList.remove("resume-over");
    root.style.backgroundColor = document.body.style.backgroundColor = paint = "";
    void getComputedStyle(document.body).backgroundColor;
    document.body.style.transition = "";
  }
  dialog.addEventListener("close", function () { if (!dialog.open) tidy(); });
  dialog.addEventListener("cancel", function (event) { event.preventDefault(); close(); });
  dialog.querySelector(".resume-close").addEventListener("click", function () { close(); });
  dialog.addEventListener("click", function (event) {
    if (event.target !== dialog && event.target !== frame) return;
    if (!G.phone || goal > 0) close(); else if (isOpen && !still.matches) go(goal, 260, 0.1);
  });
  addEventListener("resize", function () { if (dialog.open) measure(); });
  function keep() { if (dialog.open && root.classList.contains("resume-over") && scrollY !== held) scrollTo({ top: held, behavior: "instant" }); }
  addEventListener("scroll", keep, { passive: true });
  function hold(event) {
    if (!event.cancelable || event.touches.length > 1) return;
    if (!isOpen || goal > 0 || !text.contains(event.target)) event.preventDefault();
  }

  function early() { load(I18N.lang).catch(function () {}); }
  badge.addEventListener("pointerenter", early);
  badge.addEventListener("touchstart", early, { passive: true });
  badge.addEventListener("focus", early);
  badge.addEventListener("click", function (event) {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    var lang = I18N.lang;
    load(lang).then(function (html) { fill(lang, html); open(); }, function () { location.href = badge.href; });
  });

  var asks = /[?&]cv=(en|ru)\b/.exec(location.search);
  if (asks) {
    var home = location.pathname, link = asks[1] === "ru" ? "cv-ru" : "cv";
    history.replaceState(history.state, "", home);
    var ready = new Promise(function (done) {
      if (document.readyState === "complete") done();
      addEventListener("load", done);
      setTimeout(done, 1000);
    });
    var scripts = new Promise(function (done) {
      if (document.readyState === "complete") done();
      document.addEventListener("DOMContentLoaded", done);
    });
    Promise.all([load(asks[1]), ready, scripts]).then(function (all) {
      if (!dialog.isConnected || dialog.open || location.pathname !== home) return;
      fill(asks[1], all[0]);
      document.dispatchEvent(new Event("resumelink"));
      open();
      history.replaceState(history.state, "", link);
      dialog.addEventListener("close", function () { history.replaceState(history.state, "", home); }, { once: true });
    }, function () { location.href = badge.href; });
  }

  var drag = null, slide = 0;
  function glide(v) {
    var at = text.scrollTop, last = performance.now();
    slide = requestAnimationFrame(function step(now) {
      var dt = Math.max(0, now - last);
      last = now;
      v *= Math.pow(0.998, dt);
      text.scrollTop = at += v * dt / 1000;
      slide = Math.abs(v) > 20 && at > 0 && at < text.scrollHeight - text.clientHeight ? requestAnimationFrame(step) : 0;
    });
  }
  function start(target, x, py) {
    cancelAnimationFrame(slide);
    hush();
    drag = !isOpen || target.closest("button, .resume-get") ? null : { x: x, y: py, on: false, text: !bar.contains(target), free: bar.contains(target) || goal > 0 || text.scrollTop <= 0, top: text.scrollTop, trail: [] };
  }
  function move(event, x, py, slop) {
    if (!drag) return;
    var dy = py - drag.y;
    if (!drag.on) {
      if (Math.abs(dy) < slop && Math.abs(x - drag.x) < slop) return;
      if (!drag.free || Math.abs(x - drag.x) > Math.abs(dy) || dy < 0 && !goal && drag.text) { drag = null; return; }
      stop();
      drag.on = true;
      drag.y = py;
      drag.from = drag.seen = y;
      dy = 0;
    }
    if (event.cancelable) event.preventDefault();
    y = drag.from + dy;
    if (drag.text) { if (y < 0 || drag.over) text.scrollTop = drag.top + Math.max(0, -y); drag.over = y < 0; y = Math.max(0, y); }
    y = Math.max(0, y);
    hush();
    drag.trail.push([py, event.timeStamp]);
    while (drag.trail.length > 2 && event.timeStamp - drag.trail[0][1] > 40) drag.trail.shift();
    draw();
    var mine = drag;
    requestAnimationFrame(function () { mine.seen = y; });
  }
  function end(event) {
    var was = drag;
    drag = null;
    if (!was || !was.on || !isOpen) return;
    var a = was.trail[0], b = was.trail[was.trail.length - 1];
    var v = !b || event.timeStamp - b[1] > 90 || b[1] === a[1] ? 0 : (b[0] - a[0]) / (b[1] - a[1]) * 1000, to = y + v * 0.16;
    if (v && !was.over && !still.matches) y = Math.max(0, was.seen + v * STEP);
    if (was.over) { put(0); if (!still.matches) glide(-v); return; }
    land(steps().reduce(function (best, at, i, all) { return Math.abs(at - to) < Math.abs(all[best] - to) ? i : best; }, 0), v);
  }
  function steps() { return [0].concat(G.half ? [G.half] : [], G.half + Math.min((G.gone - G.half) * 0.55, 360)); }
  function land(i, v) {
    var all = steps();
    if (i >= all.length - 1) close(v); else go(all[i], v, BOUNCE);
  }
  sheet.addEventListener("touchstart", function (event) {
    if (event.touches.length > 1) { end(event); return; }
    start(event.target, event.touches[0].clientX, event.touches[0].clientY);
  }, { passive: true });
  sheet.addEventListener("touchmove", function (event) { move(event, event.touches[0].clientX, event.touches[0].clientY, 1); }, { passive: false });
  sheet.addEventListener("touchend", end);
  sheet.addEventListener("touchcancel", end);

  var pad = null, rest = 0;
  sheet.addEventListener("wheel", function (event) {
    if (!isOpen || !G.phone || event.ctrlKey) return;
    var now = event.timeStamp, a = Math.abs(event.deltaY);
    var fresh = !pad || now - pad.at > 140 || pad.how !== "pull" && now - pad.since > 250 && a > pad.last * 1.6 + 8;
    if (fresh) pad = { how: event.deltaY < 0 && text.scrollTop <= 0 || event.deltaY > 0 && goal > 0 ? "pull" : "text", y: 0, since: now, step: Math.max(0, steps().indexOf(goal)) };
    pad.last = a;
    pad.at = now;
    if (pad.how === "text") return;
    event.preventDefault();
    if (pad.how === "done") return;
    if (fresh) start(bar, 0, 0);
    pad.y -= event.deltaY;
    move(event, 0, pad.y, 1);
    clearTimeout(rest);
    function finish(i) {
      drag = null;
      pad.how = "done";
      pad.since = now;
      if (isOpen) land(i, 0);
    }
    if (Math.abs(pad.y) > 90) finish(Math.max(0, pad.step + Math.sign(pad.y))); else rest = setTimeout(finish, 140, pad.step);
  }, { passive: false });

  var busy = false;
  get.addEventListener("click", function (event) {
    if (busy) { event.preventDefault(); return; }
    busy = true;
    get.classList.add("is-busy");
    function wait(ms) { return new Promise(function (done) { setTimeout(done, ms); }); }
    Promise.all([fetch(get.href).then(function (answer) {
      if (!answer.ok) throw new Error(answer.status);
      return answer.blob();
    }), wait(700)]).then(function () {
      get.classList.add("is-done");
      return wait(1800);
    }).catch(function () {}).then(function () {
      get.classList.remove("is-busy", "is-done");
      busy = false;
    });
  });
})();
