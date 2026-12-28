(function () {
  var STORE = 'caseDebugOptions';
  var options = { delay: 0, blockAutoplay: false, shimmer: false, open: true, tab: 'video' };
  try { Object.assign(options, JSON.parse(localStorage.getItem(STORE) || '{}')); } catch (error) {}
  if (options.delay === 'inf') options.delay = Infinity;
  window.caseDebug = options;

  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify(Object.assign({}, options, { delay: isFinite(options.delay) ? options.delay : 'inf' })));
    } catch (error) {}
  }

  var style = document.createElement('style');
  style.textContent = [
    '.case-debug{position:fixed;left:12px;bottom:12px;z-index:2147483000;width:240px;padding:10px 12px;border-radius:12px;',
    'background:rgba(20,20,20,.88);color:#f2f2f2;font:12px/16px Inter,system-ui,sans-serif;letter-spacing:0;',
    'max-height:calc(100dvh - 24px);overflow:auto;box-shadow:0 8px 24px rgba(0,0,0,.25);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}',
    '.case-debug[data-open="false"]{width:auto;padding:6px 10px}',
    '.case-debug[data-open="false"] .case-debug-body{display:none}',
    '.case-debug button{font:inherit;color:inherit;cursor:pointer}',
    '.case-debug-head{display:flex;align-items:center;gap:8px}',
    '.case-debug-head b{font-weight:560;flex:1}',
    '.case-debug-head button{padding:0;border:0;background:none;opacity:.6}',
    '.case-debug-row{margin-top:10px}',
    '.case-debug-label{display:block;margin-bottom:6px;opacity:.6}',
    '.case-debug-seg{display:flex;gap:4px}',
    '.case-debug-seg button{flex:1;padding:4px 0;border:0;border-radius:6px;background:rgba(255,255,255,.08)}',
    '.case-debug-seg button[aria-pressed="true"]{background:#f2f2f2;color:#111}',
    '.case-debug label.case-debug-check{display:flex;align-items:center;gap:8px;margin-top:8px;cursor:pointer}',
    '.case-debug-reset{width:100%;margin-top:10px;padding:6px 0;border:0;border-radius:6px;background:rgba(255,255,255,.14)}',
    '.case-debug-list{margin:10px 0 0;padding:0;list-style:none;opacity:.75}',
    '.case-debug-list li{display:flex;justify-content:space-between;gap:8px}',
    '.case-debug-list span:last-child{opacity:.7;white-space:nowrap}',
    '.case-debug-tabs{margin-top:10px}',
    '.case-debug[data-tab="video"] .case-debug-perf,.case-debug[data-tab="perf"] .case-debug-video{display:none}',
    '.case-debug-perf{margin-top:4px}',
    '.case-debug-perf h4{margin:10px 0 4px;font:inherit;font-weight:560;opacity:.6}',
    '.case-debug-perf .case-debug-list{margin:0;opacity:1}',
    '.case-debug-perf .case-debug-list span:last-child{opacity:1;font-variant-numeric:tabular-nums}',
    '.case-debug-perf [data-grade="good"]{color:#5fd38d}.case-debug-perf [data-grade="mid"]{color:#ffc24b}',
    '.case-debug-perf [data-grade="bad"]{color:#ff6b6b}',
    '.case-debug-note{margin-top:8px;opacity:.5}',
    'html.case-debug-shimmer .myplan-case :is(.phone-screen,.browser-screen,.chart-screen):has(> video[data-lazy])::after{',
    'opacity:1;animation:var(--media-shimmer)}'
  ].join('');
  document.head.appendChild(style);

  var panel = document.createElement('div');
  panel.className = 'case-debug';
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', 'Тестовая панель');
  panel.innerHTML =
    '<div class="case-debug-head"><b>Debug</b>' +
    '<button type="button" data-act="toggle" aria-label="Свернуть">–</button>' +
    '<button type="button" data-act="off" title="Выключить панель в этом браузере">Выкл</button></div>' +
    '<div class="case-debug-body">' +
    '<div class="case-debug-seg case-debug-tabs" data-group="tab">' +
    '<button type="button" data-tab="video">Видео</button><button type="button" data-tab="perf">Скорость</button></div>' +
    '<div class="case-debug-video">' +
    '<div class="case-debug-row"><span class="case-debug-label">Медленная загрузка видео</span>' +
    '<div class="case-debug-seg" data-group="delay">' +
    '<button type="button" data-value="0">Нет</button><button type="button" data-value="2000">2 с</button>' +
    '<button type="button" data-value="5000">5 с</button><button type="button" data-value="inf">∞</button></div></div>' +
    '<label class="case-debug-check"><input type="checkbox" data-opt="blockAutoplay">Автозапуск запрещён (iOS)</label>' +
    '<label class="case-debug-check"><input type="checkbox" data-opt="shimmer">Блик всегда</label>' +
    '<button type="button" class="case-debug-reset" data-act="reset">Перезапустить видео</button>' +
    '<ul class="case-debug-list"></ul></div>' +
    '<div class="case-debug-perf"><div data-perf></div>' +
    '<button type="button" class="case-debug-reset" data-act="copy">Скопировать отчёт</button>' +
    '<p class="case-debug-note">Нагрузку на процессор сервера страница не видит — о ней говорит время ответа сервера. ' +
    'Проверять честно: без кэша (DevTools → Network → Disable cache) и с замедлением сети.</p></div></div>';
  document.body.appendChild(panel);

  var list = panel.querySelector('.case-debug-list');
  function render() {
    panel.dataset.open = String(options.open);
    panel.dataset.tab = options.tab;
    panel.querySelectorAll('[data-group="tab"] button').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.tab === options.tab));
    });
    panel.querySelector('[data-act="toggle"]').textContent = options.open ? '–' : '+';
    panel.querySelectorAll('[data-group="delay"] button').forEach(function (button) {
      var value = button.dataset.value === 'inf' ? Infinity : Number(button.dataset.value);
      button.setAttribute('aria-pressed', String(value === options.delay));
    });
    panel.querySelectorAll('[data-opt]').forEach(function (input) { input.checked = !!options[input.dataset.opt]; });
    document.documentElement.classList.toggle('case-debug-shimmer', !!options.shimmer);
  }
  function apply() {
    save();
    render();
    if (window.caseVideos) window.caseVideos.reset();
  }

  panel.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.tab) {
      options.tab = button.dataset.tab;
      save();
      render();
      renderPerf();
    } else if (button.dataset.act === 'copy') {
      var text = JSON.stringify(report(), null, 2);
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { button.textContent = 'Скопировано'; setTimeout(function () { button.textContent = 'Скопировать отчёт'; }, 1500); });
      console.log(text);
    } else if (button.dataset.value !== undefined) {
      options.delay = button.dataset.value === 'inf' ? Infinity : Number(button.dataset.value);
      apply();
    } else if (button.dataset.act === 'toggle') {
      options.open = !options.open;
      save();
      render();
    } else if (button.dataset.act === 'reset') {
      if (window.caseVideos) window.caseVideos.reset();
    } else if (button.dataset.act === 'off') {
      try { localStorage.removeItem('caseDebug'); localStorage.removeItem(STORE); } catch (error) {}
      location.href = location.pathname + location.hash;
    }
  });
  panel.addEventListener('change', function (event) {
    var input = event.target.closest('[data-opt]');
    if (!input) return;
    options[input.dataset.opt] = input.checked;
    if (input.dataset.opt === 'shimmer') { save(); render(); } else apply();
  });

  function state(video) {
    if (window.caseVideos && !window.caseVideos.shown(video)) return video.paused ? 'вне экрана' : 'играет';
    if (video.parentElement.classList.contains('is-loading')) return 'блик';
    if (video.debugWait) return 'ждёт';
    if (!video.paused) return 'играет';
    if (options.blockAutoplay) return 'постер';
    return video.readyState >= 3 && !video.gated ? 'пауза' : 'грузится';
  }
  function name(video) {
    var source = video.currentSrc || (video.querySelector('source') || {}).src || '';
    return source.split('/').pop().split(/[.?]/)[0];
  }
  setInterval(function () {
    if (!options.open || !window.caseVideos) return;
    list.innerHTML = window.caseVideos.list.filter(function (video) { return !video.closest('dialog'); }).map(function (video) {
      return '<li><span>' + name(video) + '</span><span>' + state(video) + '</span></li>';
    }).join('');
  }, 400);

  var perf = { lcp: 0, cls: 0, inp: 0, tbt: 0, longTasks: 0, fps: 0 };
  function observe(type, fn, extra) {
    try {
      new PerformanceObserver(function (entries) { entries.getEntries().forEach(fn); })
        .observe(Object.assign({ type: type, buffered: true }, extra));
    } catch (error) {}
  }
  observe('largest-contentful-paint', function (e) { perf.lcp = e.startTime; });
  observe('layout-shift', function (e) { if (!e.hadRecentInput) perf.cls += e.value; });
  observe('event', function (e) { if (e.interactionId) perf.inp = Math.max(perf.inp, e.duration); }, { durationThreshold: 16 });
  observe('longtask', function (e) { perf.longTasks++; perf.tbt += Math.max(0, e.duration - 50); });
  var frames = 0, since = performance.now();
  (function tick(now) {
    frames++;
    if (now - since >= 1000) { perf.fps = Math.round(frames * 1000 / (now - since)); frames = 0; since = now; }
    requestAnimationFrame(tick);
  })(since);

  function kind(entry) {
    if (entry.entryType === 'navigation') return 'html';
    var path = entry.name.split(/[?#]/)[0];
    if (/\.(mp4|webm|mov)$/i.test(path)) return 'видео';
    if (/\.(jpe?g|png|webp|avif|gif|svg)$/i.test(path)) return 'картинки';
    if (/\.(woff2?|ttf|otf)$/i.test(path) || /fonts\./.test(entry.name)) return 'шрифты';
    if (/\.js$/i.test(path)) return 'скрипты';
    if (/\.css$/i.test(path)) return 'стили';
    if (/\.(wav|mp3|ogg)$/i.test(path)) return 'звуки';
    return 'другое';
  }
  function report() {
    var nav = performance.getEntriesByType('navigation')[0] || {};
    var paint = performance.getEntriesByName('first-contentful-paint')[0];
    var all = [nav].concat(performance.getEntriesByType('resource')).filter(function (e) { return e.name; });
    var sent = 0, size = 0, cached = 0, server = [], types = {};
    all.forEach(function (e) {
      sent += e.transferSize || 0;
      size += e.decodedBodySize || 0;
      if (!e.transferSize && e.decodedBodySize) cached++;
      if (e.transferSize && e.requestStart > 0 && e.responseStart > e.requestStart) server.push(e.responseStart - e.requestStart);
      var k = kind(e);
      types[k] = (types[k] || 0) + (e.transferSize || 0);
    });
    var serverAvg = server.length ? server.reduce(function (a, b) { return a + b; }, 0) / server.length : 0;
    return {
      page: location.pathname,
      load: {
        ttfb: nav.responseStart ? Math.round(nav.responseStart) : null,
        fcp: paint ? Math.round(paint.startTime) : null,
        lcp: perf.lcp ? Math.round(perf.lcp) : null,
        domReady: nav.domContentLoadedEventEnd ? Math.round(nav.domContentLoadedEventEnd) : null,
        loaded: nav.loadEventEnd ? Math.round(nav.loadEventEnd) : null
      },
      responsiveness: { cls: +perf.cls.toFixed(3), inp: perf.inp ? Math.round(perf.inp) : null, tbt: Math.round(perf.tbt), longTasks: perf.longTasks },
      network: {
        requests: all.length, fromCache: cached, transferredKB: Math.round(sent / 1024), decodedKB: Math.round(size / 1024),
        byTypeKB: Object.keys(types).reduce(function (o, k) { o[k] = Math.round(types[k] / 1024); return o; }, {}),
        serverResponseMs: { avg: Math.round(serverAvg), max: Math.round(server.length ? Math.max.apply(null, server) : 0), samples: server.length }
      },
      now: {
        fps: perf.fps,
        jsHeapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
        domNodes: document.getElementsByTagName('*').length
      }
    };
  }
  function grade(value, good, poor) {
    if (value === null || value === undefined) return '';
    return value <= good ? 'good' : value > poor ? 'bad' : 'mid';
  }
  function ms(value) { return value === null ? '—' : value >= 1000 ? (value / 1000).toFixed(2) + ' с' : value + ' мс'; }
  function kb(value) { return value >= 1024 ? (value / 1024).toFixed(1) + ' МБ' : value + ' КБ'; }
  function row(label, value, tone) {
    return '<li><span>' + label + '</span><span' + (tone ? ' data-grade="' + tone + '"' : '') + '>' + value + '</span></li>';
  }
  function renderPerf() {
    if (!options.open || options.tab !== 'perf') return;
    var r = report(), l = r.load, x = r.responsiveness, n = r.network, now = r.now;
    var types = Object.keys(n.byTypeKB).sort(function (a, b) { return n.byTypeKB[b] - n.byTypeKB[a]; })
      .filter(function (k) { return n.byTypeKB[k] > 0; })
      .map(function (k) { return row('&nbsp;&nbsp;' + k, kb(n.byTypeKB[k])); }).join('');
    panel.querySelector('[data-perf]').innerHTML =
      '<h4>Загрузка</h4><ul class="case-debug-list">' +
      row('Ответ сервера (TTFB)', ms(l.ttfb), grade(l.ttfb, 800, 1800)) +
      row('Первый контент (FCP)', ms(l.fcp), grade(l.fcp, 1800, 3000)) +
      row('Главный контент (LCP)', ms(l.lcp), grade(l.lcp, 2500, 4000)) +
      row('DOM готов', ms(l.domReady)) +
      row('Полная загрузка', ms(l.loaded)) + '</ul>' +
      '<h4>Отзывчивость</h4><ul class="case-debug-list">' +
      row('Сдвиги вёрстки (CLS)', x.cls, grade(x.cls, 0.1, 0.25)) +
      row('Отклик на действие (INP)', x.inp === null ? 'нет действий' : '≈ ' + ms(x.inp), grade(x.inp, 200, 500)) +
      row('Блокировка (TBT)', ms(x.tbt), grade(x.tbt, 200, 600)) +
      row('Длинных задач', x.longTasks) + '</ul>' +
      '<h4>Сеть</h4><ul class="case-debug-list">' +
      row('Запросов', n.requests + (n.fromCache ? ' (кэш ' + n.fromCache + ')' : '')) +
      row('Передано', kb(n.transferredKB)) + types +
      row('Распаковано', kb(n.decodedKB)) +
      row('Сервер, сред / макс', n.serverResponseMs.samples ? n.serverResponseMs.avg + ' / ' + ms(n.serverResponseMs.max) : '—',
        grade(n.serverResponseMs.avg, 200, 600)) + '</ul>' +
      '<h4>Сейчас</h4><ul class="case-debug-list">' +
      row('Кадров в секунду', now.fps || '—', now.fps ? (now.fps >= 55 ? 'good' : now.fps < 30 ? 'bad' : 'mid') : '') +
      row('Память JS', now.jsHeapMB === null ? 'только Chrome' : now.jsHeapMB + ' МБ') +
      row('Элементов DOM', now.domNodes, grade(now.domNodes, 1400, 3000)) + '</ul>';
  }
  setInterval(renderPerf, 1000);

  render();
  renderPerf();
  if (options.delay || options.blockAutoplay) apply();
})();
