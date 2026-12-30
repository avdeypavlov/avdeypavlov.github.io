// © 2026 Avdey Pavlov. All rights reserved.
(function () {
  "use strict";
  var HOST = "avdeypavlov.github.io", SITE = "2cdc2608-6112-43f6-8223-1ce1f6ef22d4", OFF = "umami.disabled";
  var root = document.documentElement;

  var asked = /[?&]stats=(on|off)\b/.exec(location.search);
  if (asked) {
    try {
      if (asked[1] === "off") localStorage.setItem(OFF, "1"); else localStorage.removeItem(OFF);
      alert(asked[1] === "off" ? "Это устройство больше не считается" : "Это устройство снова считается");
    } catch (e) {}
    history.replaceState(history.state, "", location.pathname + location.hash);
  }
  if (location.hostname !== HOST && !window.umami) return;
  try { if (localStorage.getItem(OFF)) return; } catch (e) {}

  var waiting = [];
  function send(what, data) {
    if (window.umami) window.umami.track(what, data); else if (waiting.length < 50) waiting.push([what, data]);
  }
  function load() {
    if (window.umami) return;
    var script = document.createElement("script");
    script.src = "https://cloud.umami.is/script.js";
    script.dataset.websiteId = SITE;
    script.dataset.domains = HOST;
    script.dataset.autoTrack = "false";
    script.onload = function () { waiting.splice(0).forEach(function (one) { send(one[0], one[1]); }); };
    document.head.appendChild(script);
  }
  function later() { if (window.requestIdleCallback) requestIdleCallback(load, { timeout: 3000 }); else setTimeout(load, 1000); }
  if (document.readyState === "complete") later(); else addEventListener("load", later);

  function inCase() { return !!document.querySelector("main.myplan-case"); }
  var entry = performance.getEntriesByType("navigation")[0], byLink = /[?&]cv=(en|ru)\b/.exec(entry ? entry.name : ""), first = true;
  function page() {
    var url = first && byLink ? (byLink[1] === "ru" ? "/cv-ru" : "/cv") : inCase() ? "/myplan" : "/" + (first ? location.search : ""), title = document.title, fresh = first;
    first = false;
    send(function (all) { return Object.assign({}, all, { url: url, title: title, referrer: fresh ? all.referrer : "" }); });
  }
  page();
  document.addEventListener("viewenter", page);

  var IDLE = { home: 30, resume: 30, works: 60, games: 60, "case": 60 };
  var READ = 5;
  var time = { home: 0, works: 0, games: 0, "case": 0, resume: 0 }, sections = {}, deepest = -1, total = 0;
  var touched = performance.now(), place = "home", section = "", windowOpen = null;
  ["pointerdown", "pointermove", "wheel", "scroll", "keydown", "touchmove"].forEach(function (name) {
    addEventListener(name, function () { touched = performance.now(); }, { passive: true, capture: true });
  });
  function look() {
    var open = document.querySelector("dialog[open]");
    if (open !== windowOpen) {
      windowOpen = open;
      if (open) send("window", { name: open.matches(".resume") ? "resume " + I18N.lang : open.matches(".game-gallery") ? "games" : "case screen" });
    }
    if (open && open.matches(".resume")) return "resume";
    if (open && open.matches(".game-gallery")) return "games";
    if (!inCase()) return scrollY > innerHeight / 2 ? "works" : "home";
    var all = document.querySelectorAll("main.myplan-case section[id]"), now = -1;
    for (var i = 0; i < all.length && all[i].getBoundingClientRect().top < innerHeight * 0.6; i++) now = i;
    deepest = Math.max(deepest, now);
    section = now < 0 ? "0 cover" : now + 1 + " " + all[now].id;
    return "case";
  }
  setInterval(function () {
    if (document.hidden) return;
    place = look();
    if (performance.now() - touched > IDLE[place] * 1000) return;
    total++;
    time[place]++;
    if (place === "case") sections[section] = (sections[section] || 0) + 1;
  }, 1000);
  function works() { return time.works + time.games + time["case"]; }

  var play = null;
  document.addEventListener("mascotplay", function (event) {
    var now = performance.now();
    if (!play) {
      play = { clicks: 0, mandarins: 0, ms: 0, last: now, before: works() >= READ };
      send("capybara");
    }
    if (event.detail === "mandarin") play.mandarins++; else play.clicks++;
    play.ms += Math.min(now - play.last, 10000);
    play.last = now;
    play.works = works();
  });
  function story() {
    var saw = works() >= READ;
    if (!play) return saw ? "no play, saw works" : "no play, no works";
    if (works() - play.works >= READ) return "played, then works";
    return play.before ? "works, then played" : "played, no works";
  }

  addEventListener("click", function (event) {
    var hit = event.target.closest && event.target.closest("a, button");
    if (!hit) return;
    var from = hit.closest("dialog.resume") ? "resume" : inCase() ? "case" : "home";
    if (hit.matches('a[href*="t.me/"]')) send("telegram", { from: from });
    else if (hit.matches(".contact-email, .copy-email")) send("copy email", { from: from });
    else if (hit.matches(".resume-get")) send("resume pdf", { lang: I18N.lang });
    else if (hit.matches(".lang-switch-option")) send("language", { to: I18N.lang });
    else if (hit.matches(".winter-toggle")) send("winter", { to: root.classList.contains("winter") ? "on" : "off" });
    else if (hit.matches(".theme-toggle")) send("theme", { to: root.classList.contains("dark") ? "dark" : "light" });
  });

  var told = 0;
  function sum() {
    if (total - told < (told ? 15 : 1)) return;
    told = total;
    var data = {
      seconds: total, home: time.home, works: time.works, games: time.games, "case": time["case"], resume: time.resume,
      left: place === "case" ? "case " + section : place, capybara: story(),
      language: I18N.lang, theme: root.classList.contains("dark") ? "dark" : "light", winter: root.classList.contains("winter") ? "on" : "off"
    };
    if (play) { data.play = Math.round(play.ms / 1000); data.clicks = play.clicks; data.mandarins = play.mandarins; }
    send("visit", data);
    if (deepest >= 0) send("case read", Object.assign({ sections: deepest + 1 }, sections));
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) sum(); });
  addEventListener("pagehide", sum);
})();
