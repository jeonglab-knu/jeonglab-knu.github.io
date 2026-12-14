/*
  animated ascii christmas tree.
  it appears wherever a page has <div id="xmas-tree"></div>.
  to take it down after the holidays, delete this file.
*/

(function () {
  "use strict";

  var CAPTION =
    "과학계산연구실이 따뜻한 성탄절과 행복한 새해를 기원합니다";
  var MESSAGE = "MERRY  CHRISTMAS";

  var W = 41; // columns
  var CX = 20; // center column
  var TIERS = [
    [1, 7],
    [5, 13],
    [9, 21],
  ];
  var STAR_TOP = 2;
  var TREE_TOP = STAR_TOP + 3;
  var ORNAMENT_COLORS = 5;

  // small deterministic hash -> [0, 1)
  function hash(a, b, c) {
    var h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263);
    h = Math.imul(h ^ Math.imul(c | 0, 1274126177), 2246822519);
    h ^= h >>> 13;
    h = Math.imul(h, 3266489917);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  // build the fixed parts of the scene once
  function buildScene() {
    var grid = [];
    function row() {
      var r = [];
      for (var i = 0; i < W; i++) r.push(null);
      grid.push(r);
      return r;
    }

    // sky + star rows
    for (var i = 0; i < TREE_TOP; i++) row();
    for (var s = 0; s < 3; s++) {
      for (var dx = -2; dx <= 2; dx++) {
        grid[STAR_TOP + s][CX + dx] = { k: "star", r: s, d: dx };
      }
    }

    // tree
    var y = TREE_TOP;
    TIERS.forEach(function (tier) {
      for (var w = tier[0]; w <= tier[1]; w += 2) {
        var r = row();
        var half = (w - 1) / 2;
        r[CX - half - 1] = { k: "edge", ch: "/" };
        r[CX + half + 1] = { k: "edge", ch: "\\" };
        for (var x = CX - half; x <= CX + half; x++) {
          var left = r[x - 1];
          var near = left && left.k === "orn";
          var n = hash(x, y, 1);
          if (!near && n < 0.17) {
            r[x] = {
              k: "orn",
              c: Math.floor(hash(x, y, 2) * ORNAMENT_COLORS),
              p: hash(x, y, 3),
              ch: hash(x, y, 4) < 0.7 ? "o" : "@",
            };
          } else {
            r[x] = { k: "leaf", s: hash(x, y, 5) < 0.55 ? 1 : 2, y: y };
          }
        }
        y++;
      }
    });

    // trunk with presents beside it
    var t1 = row();
    var t2 = row();
    "|   |".split("").forEach(function (ch, i) {
      if (ch !== " ") t1[CX - 2 + i] = { k: "trunk", ch: ch };
    });
    "|___|".split("").forEach(function (ch, i) {
      t2[CX - 2 + i] = { k: "trunk", ch: ch };
    });
    [
      [CX - 10, "g1"],
      [CX - 6, "g2"],
      [CX + 4, "g3"],
      [CX + 8, "g1"],
    ].forEach(function (g) {
      t2[g[0]] = { k: "gift", ch: "[", c: g[1] };
      t2[g[0] + 1] = { k: "ribbon", ch: "#", c: g[1] };
      t2[g[0] + 2] = { k: "gift", ch: "]", c: g[1] };
    });

    // snowy ground
    var ground = row();
    for (var gx = 0; gx < W; gx++) ground[gx] = { k: "ground" };

    // message
    row();
    var msg = row();
    var start = CX - Math.floor(MESSAGE.length / 2);
    MESSAGE.split("").forEach(function (ch, i) {
      if (ch !== " ") msg[start + i] = { k: "text", ch: ch, i: i };
    });

    return { grid: grid, groundRow: grid.indexOf(ground) };
  }

  var STAR_FRAMES = [
    [" \\|/ ", "--*--", " /|\\ "],
    ["  .  ", " -*- ", "  '  "],
  ];

  // what to draw in a fixed cell at time t (seconds)
  function look(cell, x, y, t) {
    switch (cell.k) {
      case "star": {
        var f = STAR_FRAMES[Math.floor(t / 0.45) % 2];
        var ch = f[cell.r][cell.d + 2];
        return [ch, cell.d === 0 && cell.r === 1 ? "xt-star" : "xt-ray"];
      }
      case "edge":
        return [cell.ch, "xt-edge"];
      case "orn": {
        var step = Math.floor(t * 1.6 + cell.p * 5);
        var color = (cell.c + step) % ORNAMENT_COLORS;
        var on = (step + cell.c) % 3 !== 0;
        return [cell.ch, "xt-o" + color + (on ? " xt-glow" : " xt-dim")];
      }
      case "leaf": {
        // a garland that slowly winds around the tree
        var band = (x - CX - (y - TREE_TOP) + Math.floor(t * 3)) % 7;
        if (band === 0) return ["~", "xt-garland"];
        // a few needles sparkle at random
        if (hash(x, y, Math.floor(t * 6) + 10) < 0.025)
          return ["+", "xt-sparkle"];
        return ["*", "xt-l" + cell.s];
      }
      case "trunk":
        return [cell.ch, "xt-trunk"];
      case "gift":
        return [cell.ch, "xt-" + cell.c];
      case "ribbon":
        return [cell.ch, "xt-ribbon"];
      case "ground":
        return ["~", hash(x, 0, 99) < 0.35 ? "xt-ground xt-dim" : "xt-ground"];
      case "text": {
        var wave = (cell.i - Math.floor(t * 6)) % 16;
        if (wave < 0) wave += 16;
        var cls = ["xt-red", "xt-green", "xt-gold"][cell.i % 3];
        return [cell.ch, cls + (wave < 3 ? " xt-glow" : "")];
      }
    }
    return [" ", ""];
  }

  // falling snow, computed from time so there is no state to keep
  function makeFlakes(count, height) {
    var flakes = [];
    for (var i = 0; i < count; i++) {
      flakes.push({
        x: hash(i, 0, 50) * W,
        y: hash(i, 0, 51) * height,
        v: 1.2 + hash(i, 0, 52) * 2.4,
        a: 0.4 + hash(i, 0, 53) * 1.2,
        w: 0.6 + hash(i, 0, 54) * 1.4,
        ch: ".*.'"[Math.floor(hash(i, 0, 55) * 4)],
        dim: hash(i, 0, 56) < 0.4,
      });
    }
    return flakes;
  }

  function snowAt(flakes, height, t) {
    var map = {};
    flakes.forEach(function (f, i) {
      var y = Math.floor((f.y + f.v * t) % height);
      var x = Math.round(f.x + Math.sin(t * f.w + i) * f.a);
      x = ((x % W) + W) % W;
      map[y * W + x] = f;
    });
    return map;
  }

  function escape(ch) {
    if (ch === "<") return "&lt;";
    if (ch === ">") return "&gt;";
    if (ch === "&") return "&amp;";
    return ch;
  }

  function render(pre, scene, flakes, t) {
    var snow = snowAt(flakes, scene.groundRow, t);
    var out = [];
    scene.grid.forEach(function (r, y) {
      var line = "";
      var openCls = null;
      var buf = "";
      function flush() {
        if (!buf) return;
        line += openCls ? '<span class="' + openCls + '">' + buf + "</span>" : buf;
        buf = "";
      }
      for (var x = 0; x < W; x++) {
        var cell = r[x];
        var drawn;
        if (cell) drawn = look(cell, x, y, t);
        else if (snow[y * W + x]) {
          var f = snow[y * W + x];
          drawn = [f.ch, f.dim ? "xt-snow xt-dim" : "xt-snow"];
        } else drawn = [" ", ""];
        if (drawn[0] === " ") drawn[1] = "";
        var cls = drawn[1] || null;
        if (cls !== openCls) {
          flush();
          openCls = cls;
        }
        buf += escape(drawn[0]);
      }
      flush();
      out.push(line);
    });
    pre.innerHTML = out.join("\n");
  }

  var STYLE = [
    ".xmas-tree{container-type:inline-size;max-width:640px;margin:30px auto;padding:26px 12px 22px;border-radius:18px;background:radial-gradient(ellipse at 50% 0%,#22345c 0%,#0d1730 55%,#080f20 100%);box-shadow:0 12px 32px rgba(0,0,0,.28);text-align:center;overflow:hidden}",
    ".xmas-tree pre{display:inline-block;margin:0;padding:0;background:none;border:0;color:#e9ecef;text-align:left;white-space:pre;line-height:1.15;font-family:var(--code,monospace);font-size:min(17px,calc((100vw - 110px)/25));user-select:none}",
    "@supports (font-size:1cqw){.xmas-tree pre{font-size:min(17px,calc(100cqw/25.5))}}",
    ".xmas-tree p.xmas-caption{margin:16px 0 0;color:#dbe4ff;text-align:center;font-size:.95em;line-height:1.5;word-break:keep-all}",
    ".xt-star{color:#fff3bf;text-shadow:0 0 10px #ffd43b,0 0 2px #fff}",
    ".xt-ray{color:#ffd43b}",
    ".xt-edge{color:#2b8a3e}",
    ".xt-l1{color:#2f9e44}",
    ".xt-l2{color:#51cf66}",
    ".xt-garland{color:#fcc419;text-shadow:0 0 6px rgba(252,196,25,.6)}",
    ".xt-sparkle{color:#ffffff;text-shadow:0 0 6px #fff}",
    ".xt-o0{color:#ff6b6b}.xt-o1{color:#ffd43b}.xt-o2{color:#74c0fc}.xt-o3{color:#f783ac}.xt-o4{color:#ffffff}",
    ".xt-glow{text-shadow:0 0 8px currentColor}",
    ".xt-dim{opacity:.45}",
    ".xt-trunk{color:#b07b52}",
    ".xt-g1{color:#e03131}.xt-g2{color:#4dabf7}.xt-g3{color:#9775fa}",
    ".xt-ribbon{color:#ffe066}",
    ".xt-ground{color:#c5d4ee}",
    ".xt-snow{color:#f1f3f5}",
    ".xt-red{color:#ff6b6b}.xt-green{color:#69db7c}.xt-gold{color:#ffd43b}",
  ].join("\n");

  function init() {
    var host = document.getElementById("xmas-tree");
    if (!host || host.dataset.ready) return;
    host.dataset.ready = "true";

    if (!document.getElementById("xmas-tree-style")) {
      var style = document.createElement("style");
      style.id = "xmas-tree-style";
      style.textContent = STYLE;
      document.head.appendChild(style);
    }

    host.className = "xmas-tree";
    var pre = document.createElement("pre");
    pre.setAttribute("role", "img");
    pre.setAttribute("aria-label", "반짝이는 크리스마스 트리 애니메이션");
    var caption = document.createElement("p");
    caption.className = "xmas-caption";
    caption.textContent = CAPTION;
    host.appendChild(pre);
    host.appendChild(caption);

    var scene = buildScene();
    var flakes = makeFlakes(40, scene.groundRow);

    var still =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) {
      render(pre, scene, flakes, 0);
      return;
    }

    var visible = true;
    var running = false;
    var last = 0;
    var start = performance.now();

    function frame(now) {
      if (!visible) {
        running = false;
        return;
      }
      if (now - last > 80) {
        last = now;
        render(pre, scene, flakes, (now - start) / 1000);
      }
      requestAnimationFrame(frame);
    }

    function go() {
      if (running) return;
      running = true;
      requestAnimationFrame(frame);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) go();
      }).observe(host);
    }
    render(pre, scene, flakes, 0);
    go();
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
