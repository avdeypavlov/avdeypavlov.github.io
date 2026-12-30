// © 2026 Avdey Pavlov. All rights reserved.
(function () {
  var agent = navigator.userAgentData;
  var macChrome = agent && agent.platform === 'macOS' && agent.brands.some(function (brand) {
    return brand.brand === 'Chromium' && +brand.version >= 130;
  });
  var hevc = 'video/mp4; codecs="hvc1.1.6.L123.B0"';
  var hevcOnMac = macChrome && document.createElement('video').canPlayType(hevc) === 'probably';
  function preferHevc(video) {
    if (!hevcOnMac) return;
    video.querySelectorAll('source[type^="video/quicktime"]').forEach(function (source) {
      source.type = hevc;
      video.load();
    });
  }

  function preferAv1(video) {
    if (!video.dataset.av1 || !navigator.mediaCapabilities) return;
    navigator.mediaCapabilities.decodingInfo({ type: 'file', video: {
      contentType: 'video/mp4; codecs="av01.0.09M.10"',
      width: video.width, height: video.height, bitrate: 3000000, framerate: 60
    } }).then(function (info) {
      if (!info.supported || !info.smooth || !info.powerEfficient || !video.paused || video.readyState || video.file) return;
      video.addEventListener('error', function () {
        var playing = !video.paused;
        showStill(video);
        video.removeAttribute('src');
        video.load();
        if (playing) startVideo(video);
        else syncVideo(video);
      }, { once: true });
      video.src = video.dataset.av1;
    }).catch(function () {});
  }

  var lazyVideos = [];
  var iphone = window.matchMedia('(hover: none)').matches && CSS.supports('font', '-apple-system-body');
  var SHIMMER_DELAY = 400;
  var SHIMMER_LIMIT = 30000;
  var held = false;
  function videoShown(video) {
    if (held) return false;
    if (typeof video.ordered === 'boolean') return video.ordered;
    var view = video.closest('.view');
    return video.inView && (!view || view.classList.contains('is-active'));
  }
  function addStill(video, src) {
    src = src || video.getAttribute('poster');
    if (video.still || !src) return;
    var still = document.createElement('img'), style = getComputedStyle(video);
    still.className = 'video-still';
    still.alt = '';
    still.setAttribute('aria-hidden', 'true');
    still.style.objectFit = style.objectFit;
    still.style.objectPosition = style.objectPosition;
    still.draggable = false;
    if (under(video)) {
      still.classList.add('is-under');
      video.after(still);
      video.removeAttribute('poster');
    } else still.addEventListener('load', function () {
      if (video.framed) return;
      video.after(still);
      video.removeAttribute('poster');
    }, { once: true });
    still.src = src;
    video.still = still;
  }
  function under(video) { return iphone && !video.classList.contains('cover-video'); }
  function showStill(video) {
    video.framed = false;
    if (video.still) video.still.hidden = false;
  }
  function hideStill(video) {
    if (video.framed || video.seeking) return;
    if (video.startAt > 0.5 && Math.abs(video.currentTime - video.startAt) > 1) {
      var time = video.startAt;
      video.startAt = 0;
      video.addEventListener('seeked', function () { hideStill(video); }, { once: true });
      video.currentTime = time % (video.duration || Infinity);
      return;
    }
    video.startAt = 0;
    video.framed = true;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      if (video.framed && video.still && !under(video)) video.still.hidden = true;
    }); });
  }
  function awaitFirstFrame(video) {
    if (video.framed) return;
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(function () { if (!video.paused) hideStill(video); });
  }
  function setLoading(video, on) {
    if (on && video.loadingShown) return;
    video.loadingShown = on;
    video.loadingAt = performance.now();
    video.stoodAt = video.currentTime;
    clearTimeout(video.shimmerTimer);
    clearTimeout(video.shimmerEnd);
    if (!on) { video.parentElement.classList.remove('is-loading'); return; }
    video.shimmerTimer = setTimeout(function () {
      if (videoShown(video)) video.parentElement.classList.add('is-loading');
    }, SHIMMER_DELAY);
    video.shimmerEnd = setTimeout(function () { video.parentElement.classList.remove('is-loading'); }, SHIMMER_LIMIT);
  }

  var START_MIN = 2, START_SLOW = 3, START_MAX = 8, AMPLE = 12, FAST = 3;
  function ahead(video) {
    for (var i = 0; i < video.buffered.length; i++) {
      if (video.buffered.start(i) <= video.currentTime + 0.1 && video.buffered.end(i) > video.currentTime)
        return video.buffered.end(i) - video.currentTime;
    }
    return 0;
  }
  function remaining(video) { return (video.duration || Infinity) - video.currentTime; }
  function loadedToEnd(video) { return video.readyState > 1 && ahead(video) >= remaining(video) - 0.3; }
  function measure(video) {
    var now = performance.now(), end = video.currentTime + ahead(video), log = video.loadLog || (video.loadLog = []);
    if (log.length && end < log[log.length - 1].end - 0.5) log.length = 0;
    if (!log.length || end > log[log.length - 1].end) video.grewAt = now;
    log.push({ at: now, end: end });
    while (log.length > 2 && now - log[0].at > 3000) log.shift();
    if (now - log[0].at > 90) video.rate = (end - log[0].end) / (now - log[0].at) * 1000;
  }
  function ready(video) {
    if (video.error || loadedToEnd(video)) return true;
    if (video.eager && video.readyState) { video.ownPace = true; return true; }
    var have = ahead(video), rate = video.rate || 0;
    if (video.gated && video.networkState === 1 && video.readyState < 3 && performance.now() - video.gatedAt > 400) {
      video.ownPace = true;
      return true;
    }
    if (video.readyState < 3) return false;
    if (have >= START_MAX) return true;
    if (video.networkState === 1 || (have >= START_MIN && performance.now() - video.grewAt > 1500)) return true;
    return have >= Math.max(rate >= FAST ? 0.5 : rate >= 1.5 ? START_MIN : START_SLOW, Math.min(START_MAX, remaining(video) * (1 - rate * 0.75)));
  }
  function gate(video) {
    openFile(video);
    if (ready(video)) { video.gated = false; startVideo(video); return; }
    if (!video.gated) { video.gated = true; video.gatedAt = performance.now(); video.loadLog = []; measure(video); }
    video.preload = 'auto';
    if (!video.networkState) video.load();
    wake();
  }
  function refill(video) {
    setTimeout(function () {
      if (video.paused || video.readyState > 2 || !videoShown(video) || video.error) return;
      setLoading(video, true);
      if (video.ownPace) return;
      video.pause();
      gate(video);
    }, 120);
  }
  var ticker = 0;
  function wake() { if (!ticker) ticker = setInterval(tick, 100); }
  function tick() {
    lazyVideos.forEach(function (video) {
      if (!videoShown(video)) { if (video === warming) measure(video); return; }
      measure(video);
      if (video.gated) gate(video);
    });
    nextTurn();
    warm();
    if (!warming && !lazyVideos.some(function (video) { return videoShown(video) && (video.gated || filling(video)); })) { clearInterval(ticker); ticker = 0; }
  }
  function startVideo(video) {
    video.triedAt = performance.now();
    var attempt = video.play();
    if (attempt) attempt.catch(function (error) {
      if (!video.paused || error.name !== 'NotAllowedError') return;
      video.refused = true;
      setLoading(video, false);
    });
  }
  function moves(video) {
    if (video.paused || video.seeking || video.currentTime === video.stoodAt) return;
    video.refused = false;
    video.silent = 0;
    setLoading(video, false);
  }
  var SILENCE = 5000, ASK_AGAIN = 400, ASK_REFUSED = 3000;
  function insist(video) {
    if (!videoShown(video) || video.stopped || video.error || video.turnTimer > 0) return;
    var now = performance.now();
    if (video.paused && !video.gated && now - (video.triedAt || 0) > (video.refused ? ASK_REFUSED : ASK_AGAIN)) {
      if (video.refused || video.loadingShown) startVideo(video);
      else syncVideo(video);
    }
    if (!video.loadingShown || video.readyState > 2) return;
    if (now - Math.max(video.loadingAt, video.heardAt || 0) < SILENCE * Math.pow(2, video.silent || 0)) return;
    video.silent = Math.min((video.silent || 0) + 1, 3);
    video.heardAt = now;
    if (video.currentSrc || video.file) reopen(video);
    else video.load();
  }
  function checkStart(video) {
    if (!video.eager) return;
    var time = video.currentTime;
    clearTimeout(video.startCheck);
    video.startCheck = setTimeout(function () {
      if (video.paused || video.seeking || !videoShown(video)) return;
      if (video.currentTime !== time) { video.startTries = 0; return; }
      if (video.readyState < 4) { checkStart(video); return; }
      video.startTries = (video.startTries || 0) + 1;
      if (video.startTries > 4) return;
      video.pause();
      startVideo(video);
      checkStart(video);
    }, 150);
  }
  function unfreeze() {
    if (document.hidden) return;
    lazyVideos.forEach(function (video) {
      insist(video);
      var time = video.currentTime;
      video.seekingFor = videoShown(video) && !video.paused && video.seeking && video.readyState > 2 ? (video.seekingFor || 0) + 1 : 0;
      if (video.seekingFor === 4) {
        video.seekingFor = video.startAt = 0;
        showStill(video);
        video.src = video.currentSrc;
        syncVideo(video);
        return;
      }
      var stuck = videoShown(video) && !video.paused && !video.seeking && !video.error && video.readyState > 2 && time === video.lastTime;
      video.lastTime = time;
      if (!stuck) { video.stuckFor = 0; return; }
      video.stuckFor = (video.stuckFor || 0) + 1;
      if (video.stuckFor === 2) { video.pause(); syncVideo(video); }
      else if (video.stuckFor === 4) {
        video.startAt = time;
        showStill(video);
        video.stuckFor = -6;
        video.src = video.currentSrc;
        syncVideo(video);
      }
    });
  }
  setInterval(unfreeze, 300);
  function syncVideo(video) {
    if (videoShown(video)) {
      if (!video.paused || video.gated || video.stopped) return;
      setLoading(video, true);
      if (waitTurn(video)) return;
      gate(video);
    } else {
      video.gated = false;
      clearTimeout(video.turnTimer);
      video.turnTimer = 0;
      setLoading(video, false);
      if (!video.paused) video.pause();
    }
  }
  window.caseVideos = {
    list: lazyVideos,
    add: add,
    shown: videoShown,
    sync: syncVideo,
    filling: filling,
    fewOpen: iphone,
    open: function (video) { openFile(video); video.preload = 'auto'; if (!video.networkState) video.load(); },
    close: function (video) { if (!video.file && video.currentSrc && (video.readyState || video.preload === 'auto')) drop(video); },
    hold: function (on) {
      if (held === on) return;
      held = on;
      lazyVideos.forEach(syncVideo);
    }
  };
  function showPoster(video) {
    var src = video.dataset.poster;
    document.querySelectorAll('video[data-poster]').forEach(function (item) {
      if (item.dataset.poster !== src) return;
      item.removeAttribute('data-poster');
      if (!under(item)) item.poster = src;
      addStill(item, src);
    });
  }
  var nearBlock = 'IntersectionObserver' in window && new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      nearBlock.unobserve(entry.target);
      entry.target.querySelectorAll('video[data-poster]').forEach(showPoster);
    });
  }, { rootMargin: '200% 0px' });
  function posterLater(video) {
    if (!video.dataset.poster) return;
    if (nearBlock) nearBlock.observe(video.closest('.frame, .box, .web-stage') || video.parentElement);
    else showPoster(video);
  }

  var warming = null, measured = false;
  function filling(video) {
    if (!videoShown(video) || video.error || video.turnTimer > 0 || loadedToEnd(video) || ahead(video) >= AMPLE) return false;
    if (video.paused && !video.gated) return false;
    if (video.networkState === 1 && video.readyState > 2) return false;
    return video.paused || !(video.rate >= FAST);
  }
  var TURN_LIMIT = 10000, SHARE = 5;
  function fromMiddle(video) {
    var box = (video.closest('.work-item') || video).getBoundingClientRect();
    return Math.abs(box.top + box.height / 2 - innerHeight / 2);
  }
  function waitTurn(video) {
    if (video.turnTimer === -1 || video.ordered) return false;
    var own = fromMiddle(video), place = lazyVideos.indexOf(video);
    var before = lazyVideos.some(function (other, i) {
      if (other === video || !videoShown(other)) return false;
      if (!other.turnTimer && (!filling(other) || (!other.paused && ahead(other) >= SHARE))) return false;
      var gap = fromMiddle(other) - own;
      return Math.abs(gap) < 40 ? i < place : gap < 0;
    });
    if (!before) { clearTimeout(video.turnTimer); video.turnTimer = 0; return false; }
    wake();
    if (!video.turnTimer) video.turnTimer = setTimeout(function () { video.turnTimer = -1; syncVideo(video); }, TURN_LIMIT);
    return true;
  }
  function nextTurn() {
    lazyVideos.forEach(function (video) { if (video.turnTimer > 0 && video.paused) syncVideo(video); });
  }
  function unfinished(video) { return !videoShown(video) && !video.error && video.currentSrc && video.preload === 'auto' && !loadedToEnd(video); }
  function drop(video) {
    showStill(video);
    video.preload = 'none';
    if (iphone && !video.eager) closeFile(video);
    else video.src = video.currentSrc;
    video.rate = 0;
    video.loadLog = [];
    if (warming === video) warming = null;
  }
  function closeFile(video) {
    if (video.file || !video.currentSrc) return;
    video.file = { src: video.currentSrc, sources: Array.prototype.slice.call(video.querySelectorAll('source')) };
    video.removeAttribute('src');
    video.file.sources.forEach(function (source) { source.remove(); });
    video.load();
  }
  function openFile(video) {
    var file = video.file;
    if (!file) return;
    video.file = null;
    video.src = file.src;
    video.append.apply(video, file.sources);
  }
  var READY_NEARBY = 2, REST_AFTER = 1500, CROWD = 6, RETRIES = 3, nearby = [], lastScroll = 0, upwards = false;
  function closable(video) { return !video.eager && !videoShown(video) && typeof video.ordered !== 'boolean'; }
  function rest() {
    if (document.hidden || held) return;
    var now = performance.now();
    if (scrollY !== lastScroll) { upwards = scrollY < lastScroll; lastScroll = scrollY; }
    nearby = lazyVideos.filter(function (video) {
      return closable(video) && !video.error && video.getClientRects().length && distance(video) <= innerHeight * 10;
    }).sort(function (a, b) { return wayTo(a) - wayTo(b); }).slice(0, READY_NEARBY);
    var open = lazyVideos.filter(function (video) { return !video.file && (video.preload === 'auto' || video.readyState); }).length;
    lazyVideos.forEach(function (video) {
      if (video.file) return;
      if (!closable(video)) { video.leftAt = 0; return; }
      video.leftAt = video.leftAt || now;
      if (now - video.leftAt < (open > CROWD ? 300 : REST_AFTER) || (video.preload !== 'auto' && !video.readyState)) return;
      if (!video.framed && nearby.indexOf(video) >= 0) return;
      video.startAt = video.reopened = 0;
      drop(video);
    });
    warm();
  }
  function wayTo(video) {
    var above = video.getBoundingClientRect().bottom < 0;
    return distance(video) * (above === upwards ? 1 : 3);
  }
  function reopen(video) {
    video.startAt = 0;
    drop(video);
    syncVideo(video);
  }
  function retry(video) {
    showStill(video);
    if ((video.reopened || 0) >= RETRIES) { setLoading(video, false); return; }
    video.reopened = (video.reopened || 0) + 1;
    setTimeout(function () { if (video.error) reopen(video); }, 1000);
  }
  if (iphone) setInterval(rest, 500);
  function clearWay() {
    var now = performance.now(), needy = false, stuck = false;
    lazyVideos.forEach(function (video) {
      if (!filling(video)) return;
      var waited = video.gated ? now - video.gatedAt : Infinity;
      needy = needy || waited > 300;
      stuck = stuck || (waited > 1000 && !video.readyState);
    });
    if (needy) lazyVideos.forEach(function (video) {
      if (!unfinished(video)) return;
      if ((video.networkState === 2 && ahead(video) < video.duration * 0.8) || !video.readyState || stuck) drop(video);
    });
  }
  function distance(video) {
    var box = video.getBoundingClientRect();
    return Math.max(box.top - innerHeight, -box.bottom, 0) * 10 + Math.max(box.left - innerWidth, -box.right, 0);
  }
  var connection = navigator.connection || {};
  var timing = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var OPEN_LIMIT = iphone ? READY_NEARBY : timing && /^h[23]/.test(timing.nextHopProtocol) ? Infinity : 3;
  function idle(video) { return video.networkState === 1 && video.readyState > 2; }
  function warm() {
    if (!measured || document.hidden || held) return;
    if (lazyVideos.some(filling)) { clearWay(); return; }
    if (warming && !videoShown(warming) && !warming.error && !loadedToEnd(warming) && !idle(warming)) {
      if (performance.now() - Math.max(warming.warmedAt, warming.grewAt || 0) < 5000) return;
      warming.warmFailed = true;
    }
    warming = null;
    if (lazyVideos.filter(unfinished).length >= OPEN_LIMIT) return;
    warming = lazyVideos.filter(function (video) {
      if (videoShown(video) || video.error || video.warmFailed || video.preload === 'auto' || loadedToEnd(video) || !video.getClientRects().length) return false;
      if (iphone && nearby.indexOf(video) < 0) return false;
      return !connection.saveData || distance(video) < innerHeight * 15;
    }).sort(function (a, b) { return distance(a) - distance(b); })[0] || null;
    if (!warming) return;
    warming.warmedAt = performance.now();
    warming.loadLog = [];
    openFile(warming);
    warming.preload = 'auto';
    wake();
  }
  function seen(entries) {
    entries.forEach(function (entry) {
      var video = entry.target;
      clearTimeout(video.settle);
      if (iphone && entry.isIntersecting && !video.inView && !video.eager && measured) {
        video.settle = setTimeout(function () { video.inView = true; syncVideo(video); }, 120);
        return;
      }
      video.inView = entry.isIntersecting;
      syncVideo(video);
    });
    measured = true;
    warm();
  }
  var onScreen = nearBlock && new IntersectionObserver(seen, { threshold: 0.15 });
  var onEdge = nearBlock && new IntersectionObserver(seen, { threshold: 0.05 });
  function watch(video) {
    if (!nearBlock) { video.preload = 'auto'; video.play(); return; }
    video.addEventListener('canplaythrough', function () { nextTurn(); warm(); });
    video.addEventListener('error', function () {
      if (iphone && video.error && !video.eager) retry(video);
      nextTurn();
      warm();
    }, true);
    addStill(video);
    video.addEventListener('playing', function () { awaitFirstFrame(video); checkStart(video); });
    video.addEventListener('timeupdate', function () { moves(video); });
    video.addEventListener('progress', function () { video.heardAt = performance.now(); });
    video.addEventListener('timeupdate', function () { if (!video.paused && video.currentTime > 0.25) hideStill(video); });
    video.addEventListener('waiting', function () { refill(video); });
    video.addEventListener('loadedmetadata', function () { if (video.eager && video.gated) gate(video); });
    (video.dataset.lazy === 'edge' ? onEdge : onScreen).observe(video);
    var view = video.closest('.view');
    if (view) new MutationObserver(function () { syncVideo(video); }).observe(view, { attributes: true, attributeFilter: ['class'] });
  }
  function chooseFile(video) {
    if (!video.networkState && !video.src) video.append.apply(video, video.querySelectorAll('source'));
  }
  var rings = [];
  var RING = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle class="video-ring-track" cx="8" cy="8" r="7"/>' +
    '<circle class="video-ring-value" cx="8" cy="8" r="7" pathLength="100"/>' +
    '<path class="video-ring-pause" d="M6 6h1v4h-1zM9 6h1v4h-1z"/><path class="video-ring-play" d="M6 5v6l5-3z"/></svg>';
  function addRing(video) {
    var box = video.closest('.myplan-case :is(.frame, .box, .step)');
    if (!box || video.classList.contains('cover-video')) return;
    var ring = rings.filter(function (item) { return item.box === box; })[0];
    if (!ring) {
      ring = { box: box, videos: [], button: document.createElement('button') };
      ring.button.type = 'button';
      ring.button.className = 'video-ring';
      ring.button.innerHTML = RING;
      ring.value = ring.button.querySelector('.video-ring-value');
      ring.button.addEventListener('click', function () { if (ring.video) toggle(ring.video); drawRing(ring); });
      box.appendChild(ring.button);
      rings.push(ring);
    }
    ring.videos.push(video);
    var opener = video.closest('button');
    if (opener) opener.addEventListener('click', function () { if (video.stopped) toggle(video); });
  }
  function toggle(video) {
    if (!video.stopped && !video.refused) {
      video.stopped = true;
      video.gated = false;
      clearTimeout(video.turnTimer);
      video.turnTimer = 0;
      setLoading(video, false);
      video.pause();
      return;
    }
    video.stopped = false;
    video.turnTimer = -1;
    if (video.refused) { openFile(video); startVideo(video); }
    else syncVideo(video);
  }
  function setOnce(ring, name, value, apply) {
    if (ring[name] === value) return;
    ring[name] = value;
    apply(value);
  }
  function drawRing(ring) {
    var video = ring.videos.filter(videoShown)[0];
    if (!video && !ring.videos.some(function (item) { return !item.closest('.view:not(.is-active), .slide[inert]'); })) ring.video = null;
    else if (video) ring.video = video;
    setOnce(ring, 'on', !!ring.video, function (on) { ring.button.classList.toggle('is-on', on); });
    if (!video) return;
    var idle = !!(video.stopped || video.refused);
    var loading = !idle && !!video.loadingShown && performance.now() - video.loadingAt > SHIMMER_DELAY;
    setOnce(ring, 'idle', idle, function (on) {
      ring.button.classList.toggle('is-stopped', on);
      ring.button.setAttribute('aria-label', I18N.t(on ? 'Play the video' : 'Pause the video'));
    });
    setOnce(ring, 'loading', loading, function (on) { ring.button.classList.toggle('is-loading', on); });
    setOnce(ring, 'part', loading ? 25 : Math.min(100, Math.round(video.currentTime / (video.duration || Infinity) * 1000) / 10), function (part) {
      ring.value.style.strokeDashoffset = 100 - part;
    });
  }
  setInterval(function () { if (!document.hidden) rings.forEach(drawRing); }, 100);

  function add() {
    var fresh = Array.prototype.filter.call(document.querySelectorAll('video[data-lazy]'), function (video) { return lazyVideos.indexOf(video) < 0; });
    fresh.forEach(function (video) {
      lazyVideos.push(video);
      video.eager = iphone && video.classList.contains('cover-video');
      chooseFile(video);
      preferHevc(video);
      preferAv1(video);
    });
    fresh.forEach(posterLater);
    fresh.forEach(watch);
    fresh.forEach(addRing);
  }
  add();
})();
