// © 2026 Avdey Pavlov. All rights reserved.
(function () {
  if (!history.pushState || !window.fetch || !window.DOMParser || !document.body.replaceChildren) return;

  var WAIT = 8000;
  var PAGES = ["index", "myplan"];
  var STORE = "viewScroll";
  var phone = matchMedia("(hover: none)"), still = matchMedia("(prefers-reduced-motion: reduce)");

  function nameOf(url) {
    var name = url.pathname.split("/").pop().replace(/\.html$/, "") || "index";
    return url.origin === location.origin && PAGES.indexOf(name) >= 0 ? name : null;
  }
  function fileOf(src) { return new URL(src, location.href).pathname; }
  function coverIn(root) { return root.querySelector(".cover-video"); }
  function look(video) { return { hidden: video.getAttribute("aria-hidden"), label: video.getAttribute("aria-label") }; }
  function setAttr(el, name, value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); }

  var views = {}, pages = {}, turn = 0, flight = null;
  var here = { name: nameOf(location), url: location.href.split("#")[0], box: coverIn(document).parentElement, look: look(coverIn(document)), lang: I18N.lang };
  if (!here.name) return;
  views[here.name] = here;
  var scripts = Array.prototype.filter.call(document.scripts, function (script) { return script.src; }).map(function (script) { return fileOf(script.src); });

  function fetchPage(name, url) {
    if (views[name]) return Promise.resolve();
    if (!pages[name]) {
      pages[name] = fetch(url).then(function (answer) {
        if (!answer.ok) throw new Error(answer.status);
        return answer.text();
      }).then(function (text) {
        var page = new DOMParser().parseFromString(text, "text/html");
        if (!coverIn(page)) throw new Error("not a page of the site");
        return Promise.all(Array.prototype.map.call(page.querySelectorAll('link[rel="stylesheet"]'), addStyle)).then(function () { return page; });
      });
      pages[name].catch(function () { delete pages[name]; });
    }
    return pages[name];
  }
  function addStyle(link) {
    var file = fileOf(link.getAttribute("href"));
    var known = Array.prototype.some.call(document.querySelectorAll('link[rel="stylesheet"]'), function (own) { return fileOf(own.href) === file; });
    if (known) return null;
    return new Promise(function (done, fail) {
      var own = document.createElement("link");
      own.rel = "stylesheet";
      own.href = link.getAttribute("href");
      own.onload = done;
      own.onerror = fail;
      document.head.appendChild(own);
    });
  }
  function build(name, url, page) {
    var cover = coverIn(page), view = { name: name, url: url.split("#")[0], title: page.title, look: look(cover), lang: "en" };
    cover.parentElement.setAttribute("data-cover-box", "");
    cover.remove();
    view.scripts = Array.prototype.slice.call(page.querySelectorAll("body script"));
    view.scripts.forEach(function (script) { script.remove(); });
    var body = document.importNode(page.body, true);
    view.box = body.querySelector("[data-cover-box]");
    view.box.removeAttribute("data-cover-box");
    view.nodes = Array.prototype.slice.call(body.childNodes);
    views[name] = view;
    return view;
  }
  function runScripts(view) {
    var files = [];
    view.scripts.forEach(function (script) {
      var src = script.getAttribute("src"), own = document.createElement("script");
      if (src && scripts.indexOf(fileOf(src)) >= 0) return;
      if (src) {
        scripts.push(fileOf(src));
        files.push(new Promise(function (done) { own.onload = own.onerror = done; }));
        own.async = false;
        own.src = src;
      } else own.textContent = script.textContent;
      document.body.appendChild(own);
    });
    delete view.scripts;
    window.initPage();
    if (files.length) Promise.all(files).then(window.caseVideos.add); else window.caseVideos.add();
  }

  function swap(view, y) {
    var old = here, video = coverIn(document), picture = video.still, fresh = !!view.scripts;
    document.dispatchEvent(new Event("viewleave"));
    document.querySelectorAll("dialog[open]").forEach(function (dialog) { dialog.close(); });
    old.title = document.title;
    old.focus = document.activeElement;
    old.nodes = Array.prototype.slice.call(document.body.childNodes);

    var loading = old.box.classList.contains("is-loading");
    old.box.classList.remove("is-loading");
    view.box.classList.toggle("is-loading", loading);
    setAttr(video, "aria-hidden", view.look.hidden);
    setAttr(video, "aria-label", view.look.label);
    if (picture && picture.parentElement) view.box.prepend(video, picture); else view.box.prepend(video);
    document.body.replaceChildren.apply(document.body, view.nodes);
    delete view.nodes;
    here = view;
    document.title = view.title;

    if (fresh) runScripts(view);
    if (view.lang !== I18N.lang) I18N.translate();
    view.lang = old.lang = I18N.lang;
    if (!fresh) window.dispatchEvent(new Event("resize"));
    scrollTo({ top: y || 0, behavior: "instant" });
    document.dispatchEvent(new Event("viewenter"));
    window.caseVideos.sync(video);

    var target = !fresh && view.focus && view.focus !== document.body && view.focus.isConnected ? view.focus : document.querySelector("main");
    if (target.tagName === "MAIN") target.tabIndex = -1;
    target.focus({ preventScroll: true, focusVisible: target.tagName !== "MAIN" && keyboard });
  }
  function inView(box) {
    var rect = box.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < innerHeight;
  }
  function show(view, y, animated) {
    var mine = ++turn, box = here.box;
    if (flight) { flight.skipTransition(); flight = null; }
    if (!animated || still.matches || document.hidden || !document.startViewTransition) { swap(view, y); return; }
    var flies = inView(box);
    box.style.viewTransitionName = view.box.style.viewTransitionName = flies ? "" : "none";
    var own = flight = document.startViewTransition(function () {
      if (mine === turn) swap(view, y);
    });
    own.ready.then(smooth, function () {});
    own.finished.then(end, end);
    function end() {
      box.style.viewTransitionName = view.box.style.viewTransitionName = "";
      if (flight === own) flight = null;
    }
  }
  function smooth() {
    document.getAnimations().forEach(function (animation) {
      if (!animation.effect || !/^::view-transition-group/.test(animation.effect.pseudoElement || "")) return;
      var frames = animation.effect.getKeyframes(), from = frames[0], to = frames[frames.length - 1];
      if (frames.length !== 2 || from.width !== to.width || from.height !== to.height || !from.transform || !to.transform) return;
      try { animation.effect.setKeyframes([{ transform: from.transform, easing: from.easing }, { transform: to.transform }]); } catch (e) {}
    });
  }

  var scrolls = {};
  try { scrolls = JSON.parse(sessionStorage.getItem(STORE)) || {}; } catch (e) {}
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function mark(more) { history.replaceState(Object.assign({ id: newId() }, history.state, more), ""); return history.state.id; }
  var entry = mark();
  function remember() { scrolls[entry] = here.y = Math.round(scrollY); }
  function push(url, state) {
    remember();
    history.scrollRestoration = "manual";
    history.pushState(Object.assign({ id: newId() }, state), "", url);
    entry = history.state.id;
  }
  function manual() { history.scrollRestoration = "manual"; }
  if (document.readyState === "complete") manual(); else addEventListener("load", function () { setTimeout(manual, 100); });
  addEventListener("pagehide", function () {
    remember();
    history.scrollRestoration = "auto";
    try { sessionStorage.setItem(STORE, JSON.stringify(scrolls)); } catch (e) {}
  });
  addEventListener("pageshow", function (event) {
    if (!event.persisted) return;
    manual();
    window.caseVideos.list.forEach(window.caseVideos.sync);
  });

  function withPage(name, url, ready, failed) {
    if (views[name]) { ready(views[name]); return; }
    var mine = ++turn, timer = setTimeout(fail, WAIT);
    function fail() { clearTimeout(timer); if (mine === turn) { turn++; failed(); } }
    fetchPage(name, url).then(function (page) {
      clearTimeout(timer);
      if (mine === turn) ready(views[name] || build(name, url, page));
    }).catch(fail);
  }

  var keyboard = false, ownBack = false;
  addEventListener("keydown", function () { keyboard = true; }, true);
  addEventListener("pointerdown", function () { keyboard = false; }, true);

  function linkOf(event) {
    var link = event.target.closest && event.target.closest("a[href]");
    if (!link || link.target || link.hasAttribute("download")) return null;
    var name = nameOf(link);
    return name && name !== here.name ? { el: link, name: name, url: link.href } : null;
  }
  function ahead(event) {
    var link = linkOf(event);
    if (link) fetchPage(link.name, link.url).catch(function () {});
  }
  document.addEventListener("touchstart", ahead, { passive: true });
  document.addEventListener("pointerover", function (event) { if (event.pointerType === "mouse") ahead(event); });
  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = linkOf(event);
    if (!link) return;
    event.preventDefault();
    if (link.el.dataset.uiSound && !ownBack) window.UISound.play(link.el.dataset.uiSound);
    if (history.state && history.state.from === link.name) {
      if (!ownBack) history.back();
      ownBack = true;
      return;
    }
    withPage(link.name, link.url, function (view) {
      push(view.url, { from: here.name });
      show(view, view.name === "index" ? view.y : 0, true);
    }, function () { location.href = link.url; });
  });

  addEventListener("popstate", function (event) {
    var own = ownBack, name = nameOf(location);
    ownBack = false;
    remember();
    var known = history.state && history.state.id;
    entry = mark();
    if (name === here.name) {
      turn++;
      if (known && scrolls[entry] !== undefined) scrollTo({ top: scrolls[entry], behavior: "instant" });
      return;
    }
    if (!name) { location.reload(); return; }
    var animated = own || (!phone.matches && !event.hasUAVisualTransition);
    withPage(name, location.href, function (view) { show(view, scrolls[entry], animated); }, function () { location.reload(); });
  });

  window.siteViews = { push: push };
})();
