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
  if (location.hostname !== HOST) return;
  try { if (localStorage.getItem(OFF)) return; } catch (e) {}

  var pass = "", url = "/", came = document.referrer.indexOf(location.origin) === 0 ? "" : document.referrer;
  function send(name, data) {
    var headers = { "Content-Type": "application/json" };
    if (pass) headers["x-umami-cache"] = pass;
    fetch("https://gateway.umami.is/api/send", {
      method: "POST", keepalive: true, credentials: "omit", headers: headers,
      body: JSON.stringify({ type: "event", payload: {
        website: SITE, hostname: HOST, screen: screen.width + "x" + screen.height, language: navigator.language,
        title: document.title, url: url, referrer: came, name: name, data: data
      } })
    }).then(function (answer) { return answer.json(); }).then(function (answer) { pass = answer.cache || pass; }).catch(function () {});
  }

  function inCase() { return !!document.querySelector("main.myplan-case"); }
  var entry = performance.getEntriesByType("navigation")[0], byLink = /[?&]cv=(en|ru)\b/.exec(entry ? entry.name : ""), first = true;
  function page() {
    url = first && byLink ? (byLink[1] === "ru" ? "/cv-ru" : "/cv") : inCase() ? "/myplan" : "/" + (first ? location.search : "");
    if (!first) came = "";
    first = false;
    send();
  }
  page();
  document.addEventListener("viewenter", page);

  var LANG = { en: "English", ru: "Russian" }, happened = {};
  function once(name) {
    if (happened[name]) return;
    happened[name] = true;
    send(name);
  }

  var IDLE = { home: 30, resume: 30, works: 60, games: 60, "case": 60 };
  var READ = 5;
  var WORKS = ["my.plan", "Lust", "Lumi", "YUM", "Games"];
  var SECTIONS = ["About", "Navigation", "Service screen", "New eSIM", "Bulk editing", "Usage and charges", "Edge cases", "Other screens", "Summary"];
  var time = { home: 0, works: 0, "case": 0, games: 0, resume: 0 }, cards = [], read = [], deepest = -1, total = 0;
  var touched = performance.now(), place = "home", section = -1, windowOpen = null;
  ["pointerdown", "pointermove", "wheel", "scroll", "keydown", "touchmove"].forEach(function (name) {
    addEventListener(name, function () { touched = performance.now(); }, { passive: true, capture: true });
  });
  function look() {
    var open = document.querySelector("dialog[open]");
    if (open !== windowOpen) {
      windowOpen = open;
      if (open) once(open.matches(".resume") ? "Opened resume, " + LANG[I18N.lang] : open.matches(".game-gallery") ? "Opened games" : "Opened a case screen");
    }
    if (open && open.matches(".resume")) return "resume";
    if (open && open.matches(".game-gallery")) return "games";
    if (!inCase()) return scrollY > innerHeight / 2 ? "works" : "home";
    var all = document.querySelectorAll("main.myplan-case section[id]");
    section = -1;
    for (var i = 0; i < all.length && all[i].getBoundingClientRect().top < innerHeight * 0.6; i++) section = i;
    deepest = Math.max(deepest, section);
    return "case";
  }
  function add(list, i) { if (i >= 0) list[i] = (list[i] || 0) + 1; }
  function longest(names, spent) {
    var best = -1;
    names.forEach(function (name, i) { if (spent[i] && (best < 0 || spent[i] > spent[best])) best = i; });
    return best < 0 ? "" : names[best] + ", " + spent[best] + " sec";
  }
  setInterval(function () {
    if (document.hidden) return;
    place = look();
    if (performance.now() - touched > IDLE[place] * 1000) return;
    total++;
    time[place]++;
    if (place === "case") add(read, section);
    if (place === "works") add(cards, Array.prototype.findIndex.call(document.querySelectorAll(".work-item"), function (card) {
      var box = card.getBoundingClientRect();
      return box.top <= innerHeight / 2 && box.bottom >= innerHeight / 2;
    }));
  }, 1000);
  function works() { return time.works + time.games + time["case"]; }

  var play = null;
  document.addEventListener("mascotplay", function () {
    var now = performance.now();
    if (!play) play = { ms: 0, last: now, before: works() >= READ };
    once("Played with the capybara");
    if (now - play.last < 10000) play.ms += now - play.last;
    play.last = now;
    play.works = works();
  });
  function story() {
    if (!play) return "didn't play";
    var spent = "played " + Math.round(play.ms / 1000) + " sec";
    if (works() - play.works >= READ) return spent + ", then saw the works";
    return spent + (play.before ? ", after the works" : ", didn't see the works");
  }

  addEventListener("click", function (event) {
    if (!event.target.closest) return;
    var hit = event.target.closest("a, button"), card = event.target.closest("article.work-item");
    if (!hit) {
      if (card) once("Wanted a case, " + WORKS[Array.prototype.indexOf.call(document.querySelectorAll(".work-item"), card)]);
      return;
    }
    if (hit.matches('a[href*="t.me/"]')) once("Clicked Telegram");
    else if (hit.matches(".contact-email, .copy-email")) once("Copied email");
    else if (hit.matches(".resume-get")) once("Downloaded resume, " + LANG[I18N.lang]);
    else if (hit.matches(".lang-switch-option")) once("Switched to " + LANG[I18N.lang]);
    else if (hit.matches(".winter-toggle")) once(root.classList.contains("winter") ? "Winter on" : "Winter off");
    else if (hit.matches(".theme-toggle")) once(root.classList.contains("dark") ? "Dark theme" : "Light theme");
    else if (hit.matches('.seg [data-view="mob"], .seg [data-view="web"]')) once("Used Mobile/Web switch");
    else if (hit.matches(".case-toc-toggle")) once("Used case menu");
  });

  var told = 0;
  function did(pairs) { return pairs.filter(function (one) { return happened[one[0]]; }).map(function (one) { return one[1]; }).join(", ") || "no"; }
  function sum() {
    if (total - told < (told ? 15 : 1)) return;
    told = total;
    send("Visit summary", {
      "1 Time": total + " sec",
      "2 Where": Object.keys(time).filter(function (one) { return time[one]; }).map(function (one) { return one + " " + time[one]; }).join(", "),
      "3 Works": longest(WORKS, cards) ? "longest on " + longest(WORKS, cards) : "didn't scroll",
      "4 Case": !time["case"] ? "didn't open" : (deepest < 0 ? "only the cover" : "got to " + (deepest + 1) + " of " + SECTIONS.length + ": " + SECTIONS[deepest] + "; longest on " + (longest(SECTIONS, read) || "the cover")),
      "5 Resume": did([["Opened resume, English", "English"], ["Opened resume, Russian", "Russian"], ["Downloaded resume, English", "downloaded"], ["Downloaded resume, Russian", "downloaded in Russian"]]),
      "6 Contact": did([["Clicked Telegram", "Telegram"], ["Copied email", "email"]]),
      "7 Capybara": story(),
      "8 Left from": place === "case" ? "case: " + (SECTIONS[section] || "cover") : place
    });
  }
  document.addEventListener("visibilitychange", function () { if (document.hidden) sum(); });
  addEventListener("pagehide", sum);
})();
