// © 2026 Avdey Pavlov. All rights reserved.
(function () {
  "use strict";
  var COLOURS = { F: "#a9794f", S: "#7d5537", E: "#141414", M: "#f7a838", D: "#df8420", L: "#6aa84f", ".": "transparent" };
  var CAPYBARA = [
    "..............................",
    "....................LL........",
    "....................MMM.......",
    "...................MMMMM......",
    "...................MMMMM......",
    "................SS.DDDDD......",
    "................SS..DDD.......",
    "..............FFFFFFFFFFFFFF..",
    "..............FFFFFFFFFFFFFF..",
    "............FFFFFFFFFFFFFFFFFF",
    "............FFFFFFFFFFFFFFFFFF",
    "..FFFFFFFFFFFFFFFFFFEEFFFFFFFF",
    "..FFFFFFFFFFFFFFFFFFEEFFFFFFFF",
    "FFFFFFFFFFFFFFFFFFFFEEFFFFSSSS",
    "FFFFFFFFFFFFFFFFFFFFEEFFFFSSSS",
    "FFFFFFFFFFFFFFFFFFFFFFFFFFSSSS",
    "FFFFFFFFFFFFFFFFFFFFFFFFFFSSSS",
    "FFFFFFFFFFFFFFFFFFFFFFFFFFSSSS",
    "FFFFFFFFFFFFFFFFFFFFFFFFFFSSSS",
    "FFFFFFFFFFFFFFFFFFFF..........",
    "FFFFFFFFFFFFFFFFFFFF..........",
    "FFFFFFFFFFFFFFFFFFFF..........",
    "FFFFFFFFFFFFFFFFFFFF..........",
    "FFFFFFFFFFFFFFFFFFFF..........",
    "FFFFFFFFFFFFFFFFFFFF..........",
    ".FFF..SSS...FFF..SSS..........",
    ".FFF..SSS...FFF..SSS..........",
    ".FFF..SSS...FFF..SSS.........."
  ];
  var CELL = "font:12px/14px Menlo,Consolas,monospace;padding:1px .5px 1px 0;margin-right:-.5px;", TEXT = "font:13px/20px system-ui,sans-serif";
  var words = document.documentElement.lang === "ru"
    ? ["Привет! Раз ты здесь, тебе, похоже, интересно, как всё устроено.", "Поговорить о работе: https://t.me/avdey_pavlov"]
    : ["Hi! If you're here, you probably like to know how things work.", "Let's talk about work: https://t.me/avdey_pavlov"];
  var out = "", styles = [];

  for (var y = 0; y < CAPYBARA.length; y += 2) {
    var top = CAPYBARA[y], low = CAPYBARA[y + 1];
    for (var x = 0, n; x < top.length; x += n) {
      for (n = 1; x + n < top.length && top[x + n] === top[x] && low[x + n] === low[x]; n++);
      out += "%c" + " ".repeat(n);
      styles.push(CELL + "background:linear-gradient(" + COLOURS[top[x]] + " 50%," + COLOURS[low[x]] + " 50%)");
    }
    out += "%c\n";
    styles.push("");
  }
  out += "%c\n" + words.concat("© 2026 Avdey Pavlov").join("\n");
  console.log.apply(console, [out].concat(styles, TEXT));
})();
