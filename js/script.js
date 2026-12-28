(function () {
  "use strict";

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  document.addEventListener("touchstart", function () {}, { passive: true });

  function copyText(text) {
    function byHand() {
      return new Promise(function (resolve, reject) {
        var field = document.createElement("textarea");
        field.value = text;
        field.readOnly = true;
        field.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
        document.body.appendChild(field);
        var focused = document.activeElement;
        field.focus({ preventScroll: true });
        field.setSelectionRange(0, text.length);
        var copied = false;
        try { copied = document.execCommand("copy"); } catch (e) {}
        field.remove();
        if (focused && focused.focus) focused.focus({ preventScroll: true });
        if (copied) resolve(); else reject(new Error("copy refused"));
      });
    }
    if (!navigator.clipboard) return byHand();
    return navigator.clipboard.writeText(text).catch(byHand);
  }

  var USE_SYNTH = false;
  var SOUND_FILES = { click: "assets/sounds/click.wav", open: "assets/sounds/open.wav", close: "assets/sounds/close.wav" };
  var isTouch =
    window.matchMedia("(max-width: 768px)").matches ||
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  var UISound = (function () {
    var ctx = null;
    var raw = {};
    var decoded = {};

    function fetchSound(name) {
      if (!raw[name]) raw[name] = fetch(SOUND_FILES[name]).then(function (r) { return r.arrayBuffer(); }).catch(function () {});
      return raw[name];
    }
    function preload() {
      if (USE_SYNTH || isTouch) return;
      var events = ["pointermove", "pointerdown", "wheel", "keydown"];
      function go() {
        events.forEach(function (type) { window.removeEventListener(type, go, true); });
        Object.keys(SOUND_FILES).forEach(fetchSound);
      }
      events.forEach(function (type) { window.addEventListener(type, go, { capture: true, passive: true }); });
    }
    function buffer(name) {
      if (!decoded[name]) {
        if (SOUND_FILES[name]) fetchSound(name);
        decoded[name] = (raw[name] || Promise.resolve()).then(function (data) {
          return data ? ctx.decodeAudioData(data) : null;
        });
      }
      return decoded[name];
    }
    function playFile(name, n) {
      buffer(name).then(function (b) {
        if (!b) return;
        var source = ctx.createBufferSource();
        var gain = ctx.createGain();
        gain.gain.value = n;
        source.buffer = b;
        source.connect(gain).connect(ctx.destination);
        source.start();
      }).catch(function () {});
    }

    function burst(when, freq, opts) {
      opts = opts || {};
      var duration = opts.duration != null ? opts.duration : 0.004;
      var decay = opts.decay != null ? opts.decay : 20;
      var length = Math.round(ctx.sampleRate * duration);
      var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < length; i++) {
        data[i] = (2 * Math.random() - 1) * Math.exp(-i / decay);
      }

      var filter = ctx.createBiquadFilter();
      filter.type = opts.filterType || "bandpass";
      var randomization = opts.randomization != null ? opts.randomization : 0.1;
      filter.frequency.value = freq * (1 + (Math.random() - 0.5) * randomization);
      filter.Q.value = opts.filterQ != null ? opts.filterQ : 8;

      var gain = ctx.createGain();
      gain.gain.value = opts.gain != null ? opts.gain : 1;

      var source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start(when);
      source.onended = function () {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
    }

    var presets = {
      hover: function (t, n) {
        burst(t, 2000, { duration: 0.003, decay: 15, filterQ: 4, gain: 0.4 * n });
      },
      click: function (t, n) {
        burst(t, 4000, { decay: 25, gain: 3 * n });
      },
      select: function (t, n) {
        burst(t, 2000, { duration: 0.006, decay: 30, filterQ: 5, gain: 1.2 * n });
      },
      toggle: function (t, n) {
        burst(t, 3200, { duration: 0.004, decay: 18, filterQ: 7, gain: 1.8 * n });
      },
    };

    function play(name, volume) {
      var n = volume != null ? volume : 1;
      if (isTouch || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      try {
        ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === "suspended") ctx.resume();
        if (USE_SYNTH) { if (presets[name]) presets[name](ctx.currentTime, n); }
        else if (SOUND_FILES[name]) playFile(name, n);
      } catch (e) {}
    }

    return { play: play, preload: preload };
  })();
  window.UISound = UISound;

  function initUISounds() {
    if (isTouch) return;
    UISound.preload();

    var selector = "[data-ui-sound='toggle'], [data-ui-sound='click'], [data-ui-sound='open'], [data-ui-sound='close']";
    var attached = new WeakSet();

    function isDisabled(el) {
      return el.matches(":disabled") || el.getAttribute("aria-disabled") === "true";
    }

    function isPageSound(el) {
      return !USE_SYNTH && (el.dataset.uiSound === "open" || el.dataset.uiSound === "close");
    }

    function sound(el) {
      if (isDisabled(el)) return;
      var kind = el.dataset.uiSound;
      if (USE_SYNTH) UISound.play(kind === "toggle" ? "toggle" : "click");
      else UISound.play(kind === "open" || kind === "close" ? kind : "click");
    }
    function onPress(e) {
      if (e.button === 0 && !isPageSound(e.currentTarget)) sound(e.currentTarget);
    }
    function onClick(e) {
      var el = e.currentTarget;
      if (isPageSound(el)) return;
      if (e.detail === 0) sound(el);
    }

    function attach(el) {
      if (attached.has(el)) return;
      attached.add(el);
      el.addEventListener("pointerdown", onPress);
      el.addEventListener("click", onClick);
    }

    function scan(root) {
      if (root instanceof Element && root.matches(selector)) attach(root);
      root.querySelectorAll(selector).forEach(attach);
    }

    scan(document);

    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node instanceof Element) scan(node);
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  ready(function () {
    initUISounds();
    initPage();
  });

  function initPage() {
    var themeToggle = document.querySelector(".theme-toggle");

    if (themeToggle) {
      themeToggle.addEventListener("click", function () {
        var dark = document.documentElement.classList.toggle("dark");
        try {
          if (dark === matchMedia("(prefers-color-scheme: dark)").matches) localStorage.removeItem("theme");
          else localStorage.setItem("theme", dark ? "dark" : "light");
        } catch (e) {}
      });
    }

    var langSwitch = document.querySelector(".lang-switch");
    var langOptions = document.querySelectorAll(".lang-switch-option");
    if (langSwitch && langOptions.length && window.I18N) {
      var setSwitch = function (l) {
        langSwitch.dataset.active = l;
        langOptions.forEach(function (b) { b.classList.toggle("is-active", b.dataset.lang === l); });
      };
      setSwitch(I18N.lang);
      langOptions.forEach(function (btn) {
        btn.addEventListener("click", function () {
          if (btn.dataset.lang === I18N.lang) return;
          setSwitch(btn.dataset.lang);
          I18N.set(btn.dataset.lang);
        });
      });
    }

    var contactBeam = document.querySelector(".contact-beam");
    if (contactBeam && "IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        contactBeam.toggleAttribute("data-paused", !entries[entries.length - 1].isIntersecting);
      }, { rootMargin: "40px" }).observe(contactBeam);
    }

    var contactEmail = document.querySelector(".contact-email");
    if (contactEmail) {
      var contactLabels = contactEmail.querySelector(".contact-email-labels");
      var contactMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      var contactWidthAnimation;
      var contactResetTimer = null;

      function setContactCopied(copied) {
        if (contactEmail.classList.contains("is-copied") === copied) return;

        var from = contactLabels.getBoundingClientRect().width;
        if (contactWidthAnimation) contactWidthAnimation.cancel();
        contactEmail.classList.toggle("is-copied", copied);

        if (!contactMotion.matches) {
          var to = contactLabels.getBoundingClientRect().width;
          contactWidthAnimation = contactLabels.animate(
            [{ width: from + "px" }, { width: to + "px" }],
            { duration: 260, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
          );
        }
      }

      contactEmail.addEventListener("click", function () {
        var email = contactEmail.dataset.email;
        copyText(email).then(function () {
          setContactCopied(true);
          clearTimeout(contactResetTimer);
          contactResetTimer = setTimeout(function () { setContactCopied(false); }, 2100);
        }).catch(function () {});
      });
    }

    var copyEmailButton = document.querySelector(".copy-email");
    if (copyEmailButton) {
      var measure = copyEmailButton.querySelector(".copy-email-measure");
      var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      var widthAnimation;
      var resetTimer;

      function setFooterEmailCopied(copied) {
        if (copyEmailButton.classList.contains("is-copied") === copied) return;

        var from = measure.getBoundingClientRect().width;
        if (widthAnimation) widthAnimation.cancel();
        copyEmailButton.classList.toggle("is-copied", copied);

        if (!reducedMotion.matches) {
          var to = measure.getBoundingClientRect().width;
          widthAnimation = measure.animate(
            [{ width: from + "px" }, { width: to + "px" }],
            { duration: 220, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
          );
        }
      }

      copyEmailButton.addEventListener("click", function () {
        var email = copyEmailButton.dataset.email;
        copyText(email).then(function () {
          setFooterEmailCopied(true);
          clearTimeout(resetTimer);
          resetTimer = setTimeout(function () { setFooterEmailCopied(false); }, 2100);
        }).catch(function () {});
      });
    }

    document.querySelectorAll(".work-media:not([data-lazy])").forEach(function (video) {
      var tryPlay = function () {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      };
      if (video.readyState >= 2) tryPlay();
      else video.addEventListener("canplay", tryPlay, { once: true });
    });
  }
  window.initPage = initPage;
})();
