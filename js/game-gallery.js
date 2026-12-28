// © 2026 Avdey Pavlov. All rights reserved.
(function () {
  var card = document.querySelector(".game-strip");
  var dialog = document.querySelector(".game-gallery");
  if (!card || !dialog) return;

  var strip = card.querySelector(".game-track");
  var track = dialog.querySelector(".game-gallery-track");
  var veil = dialog.querySelector(".game-gallery-veil");
  var nav = dialog.querySelector(".game-gallery-nav");
  var arrows = Array.prototype.slice.call(dialog.querySelectorAll(".game-gallery-arrow"));
  var phones = Array.prototype.slice.call(strip.querySelectorAll(".game-phone"));
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function spring(damping, speed, seconds) {
    var swing = speed * Math.sqrt(1 - damping * damping), points = [];
    for (var i = 0; i < 40; i++) {
      var x = i / 40 * seconds, decay = Math.exp(-damping * speed * x);
      points.push(1 - decay * (Math.cos(swing * x) + damping * speed / swing * Math.sin(swing * x)));
    }
    return { duration: seconds * 1000, points: points.concat(1) };
  }
  var OPEN = spring(0.8, 12, 0.6);
  var CLOSE = spring(0.99, 23, 0.32);
  function stagger() { return window.innerWidth > 768 ? 16 : 8; }

  phones.forEach(function (phone) {
    var copy = document.createElement("div");
    copy.className = phone.className;
    copy.innerHTML = '<div class="game-phone-body">' + phone.innerHTML + "</div>";
    track.appendChild(copy);
    var picture = phone.querySelector(".game-phone-screen img"), twin = copy.querySelector(".game-phone-screen img");
    function ready() { twin.loading = "eager"; }
    if (picture && picture.complete) ready();
    else if (picture) picture.addEventListener("load", ready, { once: true });
  });
  var slides = Array.prototype.slice.call(track.children);
  var screens = slides.map(function (slide, i) {
    var copy = slide.querySelector("video");
    if (!copy) return null;
    var canvas = document.createElement("canvas");
    canvas.width = copy.width;
    canvas.height = copy.height;
    var poster = "url(" + copy.dataset.poster + ")";
    copy.replaceWith(canvas);
    return { video: phones[i].querySelector("video"), canvas: canvas, brush: canvas.getContext("2d", { alpha: true }), poster: poster };
  });
  var FRAMES = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
  function fitScreens() {
    screens.forEach(function (screen) {
      if (!screen) return;
      var source = screen.video, scale = Math.min(1, screen.canvas.offsetWidth * window.devicePixelRatio / source.width);
      var width = Math.round(source.width * scale), height = Math.round(source.height * scale);
      if (!width || screen.canvas.width === width) return;
      screen.canvas.width = width;
      screen.canvas.height = height;
      screen.fresh = true;
    });
  }
  function awaitFrame(screen) {
    if (!FRAMES || screen.awaited) return;
    screen.awaited = screen.video.requestVideoFrameCallback(function () { screen.awaited = 0; screen.fresh = true; });
  }
  var mirrorFrame;
  function mirror() {
    var now = performance.now();
    var middle = track.scrollLeft + track.clientWidth / 2;
    screens.forEach(function (screen, i) {
      if (!screen) return;
      var video = screen.video, slide = slides[i];
      var away = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - middle) - slide.offsetWidth / 2;
      var near = away < track.clientWidth / 2 + slide.offsetWidth;
      if (video.mirrored !== near) { video.mirrored = near; window.caseVideos.sync(video); }
      screen.canvas.parentElement.classList.toggle("is-loading", video.parentElement.classList.contains("is-loading"));
      if (video.readyState < 2 || (away >= track.clientWidth / 2 && !track.classList.contains("is-morphing"))) {
        screen.fresh = true;
        return;
      }
      if (flying && i !== active && screen.drawnAt > startedAt) { screen.fresh = true; return; }
      awaitFrame(screen);
      if (FRAMES && !screen.fresh && (video.paused || now - screen.drawnAt < 100)) return;
      screen.fresh = false;
      screen.drawnAt = now;
      screen.brush.drawImage(video, 0, 0, screen.canvas.width, screen.canvas.height);
    });
  }
  var flying = false, startedAt = 0;
  function restPage(rest) {
    window.caseVideos.list.forEach(function (video) {
      if (phones.some(function (phone) { return phone.contains(video); })) return;
      if (rest) video.mirrored = false; else delete video.mirrored;
      window.caseVideos.sync(video);
    });
  }
  function startMirror() {
    startedAt = performance.now();
    restPage(true);
    screens.forEach(function (screen) {
      if (!screen) return;
      screen.canvas.parentElement.style.backgroundImage = screen.poster;
      screen.fresh = true;
    });
    fitScreens();
    (function step() { mirror(); mirrorFrame = requestAnimationFrame(step); })();
  }
  function stopMirror() {
    cancelAnimationFrame(mirrorFrame);
    restPage(false);
    screens.forEach(function (screen) {
      if (!screen) return;
      delete screen.video.mirrored;
      window.caseVideos.sync(screen.video);
    });
  }
  var bodies = slides.map(function (slide) { return slide.firstElementChild; });

  function snapLeft(scroller, item) {
    if (scroller === track) return item.offsetLeft + item.offsetWidth / 2 - track.clientWidth / 2;
    return item.offsetLeft - (parseFloat(getComputedStyle(scroller).scrollPaddingLeft) || 0);
  }
  function maxLeft(scroller) { return scroller.scrollWidth - scroller.clientWidth; }
  function nearest(scroller, items, left) {
    var best = 0;
    items.forEach(function (item, i) {
      if (Math.abs(Math.min(snapLeft(scroller, item), maxLeft(scroller)) - left) <
          Math.abs(Math.min(snapLeft(scroller, items[best]), maxLeft(scroller)) - left)) best = i;
    });
    return best;
  }
  function stopGlide(scroller) {
    if (!scroller.glide) return;
    cancelAnimationFrame(scroller.glide.frame);
    scroller.glide = null;
    scroller.classList.remove("is-gliding");
  }
  function glideTo(scroller, items, index, speed) {
    index = Math.max(0, Math.min(items.length - 1, index));
    var target = Math.min(snapLeft(scroller, items[index]), maxLeft(scroller));
    var last = scroller.glide;
    var x = scroller.scrollLeft, v = speed === undefined ? (last ? last.v : 0) : speed;
    stopGlide(scroller);
    if (reducedMotion.matches) { scroller.scrollTo({ left: target, behavior: "instant" }); return index; }
    var K = 11, off = x - target;
    var limit = K * Math.abs(off);
    if (off * v < 0) v = Math.max(-limit, Math.min(limit, v));
    var glide = scroller.glide = { v: v }, push = v + K * off, start = performance.now();
    scroller.classList.add("is-gliding");
    (function step() {
      var s = Math.max(0, performance.now() - start) / 1000, decay = Math.exp(-K * s);
      var rest = (off + push * s) * decay;
      glide.v = (push - K * (off + push * s)) * decay;
      if (Math.abs(rest) < 0.3 && Math.abs(glide.v) < 10) {
        scroller.scrollTo({ left: target, behavior: "instant" });
        stopGlide(scroller);
        return;
      }
      scroller.scrollTo({ left: target + rest, behavior: "instant" });
      glide.frame = requestAnimationFrame(step);
    })();
    return index;
  }

  function draggable(scroller, items, onLand) {
    var startX = 0, startLeft = 0, from = 0, pointer = null, moved = false, trail = [];
    function takeOver() { stopGlide(scroller); }
    scroller.addEventListener("wheel", takeOver, { passive: true });
    scroller.addEventListener("touchstart", takeOver, { passive: true });
    scroller.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      pointer = e.pointerId;
      from = nearest(scroller, items, scroller.scrollLeft);
      startX = e.clientX;
      trail = [{ x: e.clientX, t: e.timeStamp }];
      moved = false;
    });
    scroller.addEventListener("pointermove", function (e) {
      if (e.pointerId !== pointer || scroller.classList.contains("is-locked")) return;
      if (!moved && Math.abs(e.clientX - startX) < 4) return;
      if (!moved) {
        moved = true;
        stopGlide(scroller);
        startX = e.clientX;
        startLeft = scroller.scrollLeft;
        scroller.classList.add("is-dragging");
        scroller.setPointerCapture(pointer);
      }
      trail.push({ x: e.clientX, t: e.timeStamp });
      while (trail.length > 2 && e.timeStamp - trail[0].t > 80) trail.shift();
      scroller.scrollLeft = startLeft - (e.clientX - startX);
    });
    function end(e) {
      if (e.pointerId !== pointer) return;
      pointer = null;
      if (!moved) return;
      var first = trail[0], last = trail[trail.length - 1];
      var speed = e.timeStamp - last.t > 80 ? 0 : -(last.x - first.x) / Math.max(8, last.t - first.t) * 1000;
      var to = nearest(scroller, items, scroller.scrollLeft + speed * 0.2);
      if (to === from && Math.abs(speed) > 400) to = from + (speed > 0 ? 1 : -1);
      to = glideTo(scroller, items, to, speed);
      scroller.classList.remove("is-dragging");
      if (onLand) onLand(to);
    }
    scroller.addEventListener("pointerup", end);
    scroller.addEventListener("pointercancel", end);
    scroller.addEventListener("click", function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
    scroller.addEventListener("dragstart", function (e) { e.preventDefault(); });
  }
  draggable(strip, Array.prototype.slice.call(strip.children));
  draggable(track, slides, function (index) { setActive(index); });

  var active = 0;
  function clampedSnap(scroller, item) { return Math.min(snapLeft(scroller, item), maxLeft(scroller)); }
  function cardFollows() {
    var box = card.getBoundingClientRect(), spot = phones[active].getBoundingClientRect();
    if (spot.left >= box.left - 1 && spot.right <= box.right + 1) return;
    strip.scrollLeft = clampedSnap(strip, phones[active]);
  }
  function setActive(index) {
    if (state !== "open") return;
    active = Math.max(0, Math.min(slides.length - 1, index));
  }
  function go(index) {
    if (state === "open") setActive(glideTo(track, slides, index));
  }
  var AWAY_SCALE = 0.08, AWAY_DIM = 0.45;
  var dim = 0, far = [], fades = [], fade = null;
  function light(i, amount) { return "brightness(" + (1 - AWAY_DIM * far[i] * amount).toFixed(3) + ")"; }
  function dimNow() {
    var part = fade && fades.length ? fades[0].effect.getComputedTiming().progress : null;
    return part === null ? dim : fade.from + (dim - fade.from) * part;
  }
  function stopFade() {
    fades.forEach(function (a) { a.cancel(); });
    fades = [];
    fade = null;
  }
  function dimTo(target, duration) {
    var from = dimNow();
    stopFade();
    dim = target;
    focus();
    if (reducedMotion.matches || duration <= 0) return;
    var mine = fade = { from: from, end: performance.now() + duration };
    fades = bodies.filter(function (body, i) { return !idle[i]; }).map(function (body) {
      var i = bodies.indexOf(body);
      return body.animate([{ filter: light(i, from) }, { filter: light(i, target) }], { duration: duration, easing: "cubic-bezier(.33, 1, .68, 1)" });
    });
    fades[0].onfinish = function () { if (fade === mine) stopFade(); };
  }
  function focus() {
    var middle = track.scrollLeft + track.clientWidth / 2;
    var centres = slides.map(function (slide) { return slide.offsetLeft + slide.offsetWidth / 2; });
    slides.forEach(function (slide, i) {
      var next = centres[i] > middle ? i - 1 : i + 1;
      if (next < 0 || next >= slides.length) next = i ? i - 1 : 1;
      far[i] = Math.min(1, Math.abs(centres[i] - middle) / Math.abs(centres[i] - centres[next]));
      bodies[i].style.transform = "scale(" + (1 - AWAY_SCALE * far[i]).toFixed(4) + ")";
      bodies[i].style.filter = light(i, dim);
      slide.classList.toggle("is-side", far[i] > 0.5);
    });
  }
  var lastScroll = 0;
  var frozen = 0;
  track.addEventListener("scroll", function () {
    if (state === "closing" && Math.abs(track.scrollLeft - frozen) > 0.5) {
      track.scrollTo({ left: frozen, behavior: "instant" });
    }
    lastScroll = performance.now();
    if (fade) dimTo(dim, fade.end - lastScroll);
    else focus();
  }, { passive: true });
  window.addEventListener("resize", function () { if (state === "open") { fitScreens(); focus(); } });
  var restTimer;
  track.addEventListener("scroll", function () {
    if (state !== "open") return;
    clearTimeout(restTimer);
    restTimer = setTimeout(function () {
      if (state !== "open" || track.glide || track.classList.contains("is-dragging") || track.classList.contains("is-morphing")) return;
      if (Math.abs(clampedSnap(track, slides[active]) - track.scrollLeft) > 2) {
        setActive(nearest(track, slides, track.scrollLeft));
      }
    }, 140);
  }, { passive: true });
  function updateArrows() {
    arrows[0].disabled = track.scrollLeft <= 2;
    arrows[1].disabled = track.scrollLeft >= maxLeft(track) - 2;
  }
  track.addEventListener("scroll", updateArrows, { passive: true });
  arrows.forEach(function (arrow) {
    arrow.addEventListener("click", function () { go(active + Number(arrow.dataset.step)); });
  });
  dialog.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    go(active + (e.key === "ArrowRight" ? 1 : -1));
  });

  var animations = [];
  var state = "closed";
  function stop() {
    var list = animations;
    animations = [];
    list.forEach(function (a) { a.cancel(); });
  }
  function rectOf(el) { return el.getBoundingClientRect(); }
  function onto(target, natural) {
    var dx = target.left + target.width / 2 - (natural.left + natural.width / 2);
    var dy = target.top + target.height / 2 - (natural.top + natural.height / 2);
    return { x: dx, y: dy, scale: target.width / natural.width };
  }
  var HOME = { x: 0, y: 0, scale: 1 };
  var idle = [];
  function outOfSight(rect) { return rect.right <= 0 || rect.left >= window.innerWidth; }
  function inCard(i) {
    var box = rectOf(card), spot = rectOf(phones[i]);
    return {
      transform: onto(spot, rectOf(bodies[i])),
      shows: spot.right <= box.left || spot.left >= box.right ? "gone" :
        spot.left < box.left - 1 || spot.right > box.right + 1 ? "cut" : "whole"
    };
  }
  function run(el, frames, timing, delay) {
    var still = reducedMotion.matches;
    animations.push(el.animate(frames, {
      duration: still ? 0 : timing.duration, delay: still ? 0 : delay || 0, easing: timing.easing, fill: "both"
    }));
  }
  function fly(el, from, to, way, delay, look) {
    run(el, way.points.map(function (part) {
      function mix(key) { return from[key] + (to[key] - from[key]) * part; }
      var frame = look ? look(part) : {};
      frame.transform = "translate(" + mix("x").toFixed(3) + "px, " + mix("y").toFixed(3) + "px) scale(" + mix("scale").toFixed(5) + ")";
      return frame;
    }), { duration: way.duration, easing: "linear" }, delay);
  }
  function landed() { return Promise.all(animations.map(function (a) { return a.finished; })); }
  function hideCardPhones(hidden) {
    phones.forEach(function (phone, i) { phone.classList.toggle("is-away", hidden(i)); });
  }
  function open(index) {
    if (state !== "closed") return;
    state = "open";
    flying = true;
    active = index;
    stopGlide(strip);
    document.documentElement.style.setProperty("--scrollbar", window.innerWidth - document.documentElement.getBoundingClientRect().width + "px");
    dialog.showModal();
    track.classList.add("is-morphing");
    track.scrollLeft = clampedSnap(track, slides[index]);
    updateArrows();
    focus();
    startMirror();
    var starts = slides.map(function (slide, i) { return inCard(i); });
    hideCardPhones(function (i) { return starts[i].shows !== "cut"; });
    slides.forEach(function (slide, i) {
      idle[i] = starts[i].shows === "gone" && outOfSight(rectOf(bodies[i]));
      if (idle[i]) return;
      fly(slide, starts[i].transform, HOME, OPEN, Math.min(3, Math.abs(i - index)) * stagger(), starts[i].shows === "whole" ? null : function (part) {
        var seen = Math.min(1, part / 0.6);
        return { opacity: seen, filter: "blur(" + (12 * (1 - seen)).toFixed(2) + "px)" };
      });
      if (starts[i].shows === "cut") run(phones[i], [{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-out" });
    });
    dim = 0;
    focus();
    run(veil, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: "ease-out" });
    run(nav, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out" }, 200);
    slides[index].style.zIndex = 1;
    var flight = animations;
    flight.forEach(function (a) { a.pause(); });
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      if (animations !== flight || state !== "open") return;
      flight.forEach(function (a) { a.play(); });
      dimTo(1, 360);
    }); });
    landed().then(function () {
      if (state !== "open") return;
      flying = false;
      hideCardPhones(function () { return true; });
      stop();
      slides[index].style.zIndex = "";
      snapWhenStill();
    }, function () {});
  }
  function snapWhenStill() {
    if (state !== "open") return;
    if (performance.now() - lastScroll < 120) { setTimeout(snapWhenStill, 60); return; }
    var near = nearest(track, slides, track.scrollLeft);
    if (Math.abs(clampedSnap(track, slides[near]) - track.scrollLeft) > 2) go(near);
    track.classList.remove("is-morphing");
  }
  function close() {
    if (state !== "open") return;
    state = "closing";
    flying = true;
    track.classList.add("is-morphing", "is-locked");
    if (active !== nearest(track, slides, track.scrollLeft)) active = nearest(track, slides, track.scrollLeft);
    frozen = track.scrollLeft;
    track.scrollTo({ left: frozen, behavior: "instant" });
    stopGlide(track);
    focus();
    var now = slides.map(function (slide, i) {
      return { rect: rectOf(bodies[i]), opacity: Number(getComputedStyle(slide).opacity) };
    });
    var veilNow = getComputedStyle(veil).opacity, navNow = getComputedStyle(nav).opacity;
    stop();
    pull(0, 0);
    cardFollows();
    strip.classList.add("is-settling");
    var ends = slides.map(function (slide, i) { return inCard(i); });
    hideCardPhones(function (i) { return ends[i].shows !== "cut"; });
    slides.forEach(function (slide, i) {
      slide.style.zIndex = i === active ? 1 : "";
      idle[i] = ends[i].shows === "gone" && outOfSight(now[i].rect);
      if (idle[i]) return;
      if (ends[i].shows === "cut") {
        run(phones[i], [{ opacity: 0, filter: "blur(8px)" }, { opacity: 1, filter: "blur(0px)" }], { duration: 200, easing: "ease-out" }, 120);
      }
      fly(slide, onto(now[i].rect, rectOf(bodies[i])), ends[i].transform, CLOSE, 0, function (part) {
        if (ends[i].shows === "whole") return { opacity: now[i].opacity + (1 - now[i].opacity) * part };
        var gone = Math.min(1, part / 0.6);
        return { opacity: now[i].opacity * (1 - gone), filter: "blur(" + (16 * gone).toFixed(2) + "px)" };
      });
    });
    dimTo(0, 220);
    run(veil, [{ opacity: veilNow }, { opacity: 0 }], { duration: 280, easing: "ease-out" });
    run(nav, [{ opacity: navNow }, { opacity: 0 }], { duration: 100, easing: "ease-out" });
    landed().then(finishClose, finishClose);
  }
  function finishClose() {
    if (state === "closed") return;
    state = "closed";
    flying = false;
    stop();
    if (dialog.open) dialog.close();
    track.classList.remove("is-morphing", "is-locked", "is-dragging");
    stopFade();
    stopMirror();
    slides.forEach(function (slide) { slide.style.zIndex = ""; });
    hideCardPhones(function () { return false; });
  }
  dialog.addEventListener("close", finishClose);
  function settle() { strip.classList.remove("is-settling"); }
  strip.addEventListener("pointerleave", settle);
  strip.addEventListener("pointerdown", settle);

  phones.forEach(function (phone, index) {
    phone.addEventListener("click", function () { open(index); });
  });
  var PULL_FAR = 96, PULL_FAST = 500;
  var pulled = HOME;
  function pull(x, y) {
    var part = Math.min(1, Math.abs(y) / 400);
    pulled = { x: x, y: y, scale: 1 - 0.16 * part };
    slides.forEach(function (slide) {
      slide.style.transform = x || y ? "translate(" + x + "px, " + y + "px) scale(" + pulled.scale + ")" : "";
    });
    veil.style.opacity = y ? 1 - 0.6 * part : "";
    nav.style.opacity = y ? Math.max(0, 1 - Math.abs(y) / 80) : "";
  }
  function pullBack() {
    var from = pulled, veilNow = getComputedStyle(veil).opacity, navNow = getComputedStyle(nav).opacity;
    pull(0, 0);
    slides.forEach(function (slide) { fly(slide, from, HOME, CLOSE); });
    run(veil, [{ opacity: veilNow }, { opacity: 1 }], { duration: CLOSE.duration, easing: "ease-out" });
    run(nav, [{ opacity: navNow }, { opacity: 1 }], { duration: CLOSE.duration, easing: "ease-out" });
    landed().then(function () {
      if (state !== "open") return;
      stop();
      snapWhenStill();
    }, function () {});
  }
  var swipe = null, swipedAt = -1000;
  dialog.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse") return;
    if (swipe) { endSwipe(false); return; }
    if (!e.isPrimary || state !== "open" || track.classList.contains("is-morphing") || e.target.closest(".game-gallery-arrow")) return;
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, trail: [] };
  });
  dialog.addEventListener("pointermove", function (e) {
    if (!swipe || e.pointerId !== swipe.id) return;
    if (state !== "open") { swipe = null; return; }
    var x = e.clientX - swipe.x, y = e.clientY - swipe.y;
    if (!swipe.on) {
      if (Math.max(Math.abs(x), Math.abs(y)) < 8) return;
      if (Math.abs(x) > Math.abs(y)) { swipe = null; return; }
      swipe.on = true;
      swipe.x = e.clientX;
      swipe.y = e.clientY;
      x = y = 0;
      track.classList.add("is-morphing");
      dialog.setPointerCapture(e.pointerId);
    }
    swipe.trail.push({ y: y, t: e.timeStamp });
    while (swipe.trail.length > 2 && e.timeStamp - swipe.trail[0].t > 80) swipe.trail.shift();
    pull(x, y);
  });
  function endSwipe(released, time) {
    var done = swipe;
    swipe = null;
    if (!done || !done.on || state !== "open") return;
    swipedAt = performance.now();
    var first = done.trail[0], last = done.trail[done.trail.length - 1];
    var speed = !released || time - last.t > 80 ? 0 : (last.y - first.y) / Math.max(8, last.t - first.t) * 1000;
    var onward = speed * last.y >= 0;
    if (released && (Math.abs(last.y) > PULL_FAR ? onward || Math.abs(speed) < 200 : onward && Math.abs(speed) > PULL_FAST)) close();
    else pullBack();
  }
  dialog.addEventListener("pointerup", function (e) { if (swipe && e.pointerId === swipe.id) endSwipe(true, e.timeStamp); });
  dialog.addEventListener("pointercancel", function (e) { if (swipe && e.pointerId === swipe.id) endSwipe(false); });
  dialog.addEventListener("click", function (e) {
    if (performance.now() - swipedAt < 300) return;
    if (state !== "open" || e.target.closest(".game-gallery-arrow")) return;
    var slide = e.target.closest(".game-gallery .game-phone");
    if (slide) return go(slides.indexOf(slide));
    close();
  });
  dialog.addEventListener("cancel", function (e) { e.preventDefault(); close(); });
})();
