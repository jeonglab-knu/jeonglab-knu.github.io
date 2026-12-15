/*
  holiday animations drawn with math symbols:
  a growing 3d christmas tree (right margin) and santa flying to the moon
  (left margin). they appear on pages that have
  <div id="xmas-tree"></div> and <div id="xmas-santa"></div>,
  only on screens wide enough to have side margins.
  click either one to play it again from the start.
  to take them down after the holidays, delete this file.
*/

(function () {
  "use strict";

  // ---------------------------------------------------------------------
  // every scene draws on a virtual 720 x 760 picture, then gets scaled
  // ---------------------------------------------------------------------

  var VW = 720;
  var VH = 760;
  var CELL_RATIO = 1.32; // character cell height / width

  // tree camera (world units: tree is 1 tall, ground is y = 0)
  var CAM_D = 4.0;
  var CAM_Y = 0.42;
  var PITCH = -0.017;
  var FOCAL = 2078;
  var CX = 360;
  var CY = 425;
  var COSP = Math.cos(PITCH);
  var SINP = Math.sin(PITCH);

  var SPIN = (17.76 * Math.PI) / 180; // radians per second

  // light from the upper left, in front
  var LX = -0.42;
  var LY = 0.55;
  var LZ = -0.72;
  (function () {
    var l = Math.hypot(LX, LY, LZ);
    LX /= l;
    LY /= l;
    LZ /= l;
  })();
  // half vector for highlights (viewer looks along +z)
  var HX = LX;
  var HY = LY;
  var HZ = LZ - 1;
  (function () {
    var l = Math.hypot(HX, HY, HZ);
    HX /= l;
    HY /= l;
    HZ /= l;
  })();

  // tree timeline, in seconds
  var T = {
    growStart: 0.8,
    growEnd: 6.0,
    tinselStart: 6.1,
    tinselEnd: 8.9,
    baubleStart: 7.9,
    baubleEnd: 10.2,
    lightStart: 8.6,
    lightEnd: 10.9,
    starStart: 11.0,
    starLand: 11.55,
  };

  // tree shape
  var H = 1.0;
  var RB = 0.44;
  var TIERS = 7;
  var STAR_Y = H + 0.04;

  // ---------------------------------------------------------------------
  // characters and colors
  // ---------------------------------------------------------------------

  // each list runs from faint to bold
  var R_LEAF = "·∘−+÷=×±≈eπλ√∂∫∞∑"; // · ∘ − + ÷ = × ± ≈ e π λ √ ∂ ∫ ∞ ∑
  var R_TINSEL = "−=≈∞∑"; // − = ≈ ∞ ∑
  var R_BAUBLE = "∘eθφΘΦ"; // ∘ e θ φ Θ Φ
  var R_LIGHT = "·∘+×∗π"; // · ∘ + × ∗ π
  var R_GIFT = "−÷×±≡∏∑"; // − ÷ × ± ≡ ∏ ∑
  var R_STAR = "∗ππ∑"; // ∗ π π ∑
  var R_TRUNK = "|∫∫"; // | ∫ ∫
  var R_SNOW = "=≡∞"; // = ≡ ∞
  // santa scene
  var R_MOON = "∘÷=≈eπ∂∑"; // ∘ ÷ = ≈ e π ∂ ∑
  var R_RED = "÷×±≡∑"; // ÷ × ± ≡ ∑
  var R_WHITE = "∘eθΘ"; // ∘ e θ Θ
  var R_BROWN = "÷=≈θΦ"; // ÷ = ≈ θ Φ
  var R_GOLD = "−∫∑"; // − ∫ ∑
  var R_PINE = "∧λΔ"; // ∧ λ Δ
  var R_SPARK = "·+∗×"; // · + ∗ ×
  var DASH = "−";
  var DOT = "·";
  var ALL = " " + R_LEAF + R_TINSEL + R_BAUBLE + R_LIGHT + R_GIFT + R_STAR +
    R_TRUNK + R_SNOW + R_MOON + R_RED + R_WHITE + R_BROWN + R_GOLD + R_PINE +
    R_SPARK + "|/\\" + DASH + DOT + "÷≈ψ∎≡∏∘"; // ψ ∎
  var CHARS = [];
  var CHAR_ID = {};
  for (var ci = 0; ci < ALL.length; ci++) {
    if (CHAR_ID[ALL[ci]] === undefined) {
      CHAR_ID[ALL[ci]] = CHARS.length;
      CHARS.push(ALL[ci]);
    }
  }
  function ramp(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) out.push(CHAR_ID[str[i]]);
    return out;
  }
  var RL = ramp(R_LEAF);
  var RT = ramp(R_TINSEL);
  var RBA = ramp(R_BAUBLE);
  var RLI = ramp(R_LIGHT);
  var RG = ramp(R_GIFT);
  var RS = ramp(R_STAR);
  var RTR = ramp(R_TRUNK);
  var RSN = ramp(R_SNOW);
  var C_BAR = CHAR_ID["|"];
  var C_SL = CHAR_ID["/"];
  var C_BS = CHAR_ID["\\"];
  var C_DASH = CHAR_ID[DASH];
  var C_DOT = CHAR_ID[DOT];

  function rgb(r, g, b) {
    r = r < 0 ? 0 : r > 255 ? 255 : r | 0;
    g = g < 0 ? 0 : g > 255 ? 255 : g | 0;
    b = b < 0 ? 0 : b > 255 ? 255 : b | 0;
    return (r << 16) | (g << 8) | b;
  }

  var GOLD = [255, 196, 90];
  var RED = [214, 52, 52];

  // ---------------------------------------------------------------------
  // seeded random numbers, so the tree looks the same every visit
  // ---------------------------------------------------------------------

  var seed = 20261225;
  function rand() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function between(a, b) {
    return a + (b - a) * rand();
  }
  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }
  function smooth(v) {
    v = clamp01(v);
    return v * v * (3 - 2 * v);
  }
  function popScale(dt) {
    var u = clamp01(dt / 0.45);
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
  }

  // tree radius at height y
  function envelope(y) {
    var u = y / H;
    if (u >= 1) return 0.01;
    var r = (0.118 + 0.322 * (1 - u)) * Math.pow(Math.min(1, (1 - u) / 0.2), 0.35);
    var f = (u * TIERS) % 1;
    return r * (0.94 + 0.08 * Math.pow(1 - f, 1.6));
  }

  // pick a height on the tree, weighted by how much tree is there
  function areaHeight(lo, hi) {
    for (;;) {
      var y = between(lo, hi);
      if (rand() * RB < envelope(y)) return y;
    }
  }

  // ---------------------------------------------------------------------
  // build the point cloud
  // ---------------------------------------------------------------------

  var K_LEAF = 0;
  var K_TRUNK = 1;
  var K_TINSEL = 2;
  var K_BAUBLE = 3;
  var K_LIGHT = 4;
  var K_GIFT = 5;

  var pts = {
    x: [],
    y: [],
    z: [],
    nx: [],
    ny: [],
    nz: [],
    k: [],
    g: [],
    p: [],
    j: [],
    c: [],
    t: [],
  };
  var groups = []; // centers for things that pop in

  function addPoint(k, x, y, z, nx, ny, nz, g, p, color, t) {
    var l = Math.hypot(nx, ny, nz) || 1;
    pts.x.push(x);
    pts.y.push(y);
    pts.z.push(z);
    pts.nx.push(nx / l);
    pts.ny.push(ny / l);
    pts.nz.push(nz / l);
    pts.k.push(k);
    pts.g.push(g);
    pts.p.push(p);
    pts.j.push(rand());
    pts.c.push(color);
    pts.t.push(t);
  }

  // branches: points on a layered cone with drooping skirts
  (function () {
    for (var i = 0; i < 27000; i++) {
      var y = areaHeight(0.015, H);
      var a = rand() * Math.PI * 2;
      var u = y / H;
      var tier = Math.floor(u * TIERS);
      var f = (u * TIERS) % 1;
      var branches = 9 + tier;
      var r = envelope(y);
      r *= 1 + 0.06 * Math.sin(a * branches + tier * 1.7);
      r *= 1 - 0.14 * Math.pow(rand(), 2.2);
      var yy = y + between(-0.008, 0.008);
      var ny = 0.35 + 0.35 * (1 - f) + between(-0.2, 0.2);
      addPoint(
        K_LEAF,
        Math.cos(a) * r,
        yy,
        Math.sin(a) * r,
        Math.cos(a) + between(-0.3, 0.3),
        ny,
        Math.sin(a) + between(-0.3, 0.3),
        0,
        rand(),
        0,
        0
      );
    }
    // a short trunk
    for (var t = 0; t < 420; t++) {
      var ta = rand() * Math.PI * 2;
      addPoint(
        K_TRUNK,
        Math.cos(ta) * 0.045,
        between(0, 0.09),
        Math.sin(ta) * 0.045,
        Math.cos(ta),
        0,
        Math.sin(ta),
        0,
        0,
        0,
        0
      );
    }
  })();

  // tinsel: a gold spiral that sags between hanging points
  (function () {
    var n = 3400;
    var turns = 4.6;
    for (var i = 0; i < n; i++) {
      var s = i / (n - 1);
      var a = s * turns * Math.PI * 2 + 0.6;
      var phase = ((a / ((Math.PI * 2) / 5)) % 1 + 1) % 1;
      var y = 0.06 + 0.83 * s - 0.024 * Math.sin(Math.PI * phase);
      var r = envelope(y) * 1.03 + 0.006;
      for (var d = -1; d <= 1; d++) {
        addPoint(
          K_TINSEL,
          Math.cos(a) * r,
          y + d * 0.0105,
          Math.sin(a) * r,
          Math.cos(a),
          0.3,
          Math.sin(a),
          0,
          s,
          0,
          0
        );
      }
    }
  })();

  // ornaments
  var lightCount = 0;
  (function () {
    var sphere = [];
    var n = 70;
    for (var i = 0; i < n; i++) {
      var yy = 1 - (2 * (i + 0.5)) / n;
      var rr = Math.sqrt(1 - yy * yy);
      var th = i * 2.399963;
      sphere.push([Math.cos(th) * rr, yy, Math.sin(th) * rr]);
    }
    var placed = [];
    var tries = 0;
    while (placed.length < 34 && tries < 5000) {
      tries++;
      var y = areaHeight(0.07, 0.88);
      var a = rand() * Math.PI * 2;
      var rad = 0.034 - 0.013 * (y / H);
      var rp = envelope(y) * 0.98 + rad * 0.55;
      var cx = Math.cos(a) * rp;
      var cz = Math.sin(a) * rp;
      var ok = true;
      for (var q = 0; q < placed.length; q++) {
        var d = Math.hypot(placed[q][0] - cx, placed[q][1] - y, placed[q][2] - cz);
        if (d < 0.1) ok = false;
      }
      if (!ok) continue;
      placed.push([cx, y, cz]);
      var pick = rand();
      var color = pick < 0.68 ? 0 : pick < 0.97 ? 1 : 2;
      var g = groups.length;
      var t0 = between(T.baubleStart, T.baubleEnd);
      groups.push([cx, y, cz]);
      for (var s = 0; s < sphere.length; s++) {
        var p = sphere[s];
        addPoint(
          K_BAUBLE,
          cx + p[0] * rad,
          y + p[1] * rad,
          cz + p[2] * rad,
          p[0],
          p[1],
          p[2],
          g,
          0,
          color,
          t0
        );
      }
    }

    // fairy lights
    for (var l = 0; l < 170; l++) {
      var ly = areaHeight(0.03, 0.95);
      var la = rand() * Math.PI * 2;
      var lr = envelope(ly) * 1.02 + 0.004;
      addPoint(
        K_LIGHT,
        Math.cos(la) * lr,
        ly,
        Math.sin(la) * lr,
        Math.cos(la),
        0.2,
        Math.sin(la),
        0,
        rand() * Math.PI * 2,
        rand() < 0.35 ? 0 : 1,
        between(T.lightStart, T.lightEnd)
      );
      lightCount++;
    }
  })();

  // presents around the trunk
  var GIFT_COLORS = [
    [200, 48, 48], // 0 red
    [232, 226, 224], // 1 white
    [46, 82, 196], // 2 blue
    [255, 196, 90], // 3 gold
    [222, 70, 84], // 4 pink red
  ];
  (function () {
    var gifts = [
      // angle, radius, w, h, d, yaw, body, ribbon, stripes, appears
      [42, 0.5, 0.15, 0.12, 0.14, 0.3, 0, 3, false, 10.0],
      [212, 0.5, 0.12, 0.12, 0.12, -0.4, 1, 0, true, 10.45],
      [302, 0.5, 0.14, 0.11, 0.12, 0.6, 0, 1, false, 10.95],
      [258, 0.47, 0.09, 0.08, 0.09, -0.2, 4, 3, false, 11.4],
      [122, 0.52, 0.13, 0.17, 0.12, 0.2, 2, 3, false, 12.6],
    ];
    var step = 0.0085;
    gifts.forEach(function (spec, gi) {
      var ang = (spec[0] * Math.PI) / 180;
      var cx = Math.cos(ang) * spec[1];
      var cz = Math.sin(ang) * spec[1];
      var w = spec[2];
      var h = spec[3];
      var d = spec[4];
      var yaw = spec[5];
      var cyw = Math.cos(yaw);
      var syw = Math.sin(yaw);
      var g = groups.length;
      var t0 = spec[9];
      groups.push([cx, h / 2, cz]);
      function put(lx, ly, lz, nx, ny, nz, isRibbon, stripe) {
        var color = isRibbon ? spec[7] : spec[6];
        if (!isRibbon && spec[8] && stripe) color = 0;
        var x = cx + lx * cyw - lz * syw;
        var z = cz + lx * syw + lz * cyw;
        var nxw = nx * cyw - nz * syw;
        var nzw = nx * syw + nz * cyw;
        addPoint(K_GIFT, x, ly, z, nxw, ny, nzw, g, 0, color, t0);
      }
      var bw = 0.11;
      var u;
      var v;
      // top
      for (u = -w / 2; u <= w / 2; u += step)
        for (v = -d / 2; v <= d / 2; v += step)
          put(u, h, v, 0, 1, 0, Math.abs(u) < w * bw || Math.abs(v) < d * bw,
            ((((u + v) * 14) % 1) + 1) % 1 < 0.45);
      // sides facing +-x
      for (v = -d / 2; v <= d / 2; v += step)
        for (u = 0; u <= h; u += step) {
          var sx = (((v + u) * 14) % 1 + 1) % 1 < 0.45;
          put(w / 2, u, v, 1, 0, 0, Math.abs(v) < d * bw, sx);
          put(-w / 2, u, v, -1, 0, 0, Math.abs(v) < d * bw, sx);
        }
      // sides facing +-z
      for (v = -w / 2; v <= w / 2; v += step)
        for (u = 0; u <= h; u += step) {
          var sz = (((v + u) * 14) % 1 + 1) % 1 < 0.45;
          put(v, u, d / 2, 0, 0, 1, Math.abs(v) < w * bw, sz);
          put(v, u, -d / 2, 0, 0, -1, Math.abs(v) < w * bw, sz);
        }
      // bow
      for (var b = 0; b < 60; b++) {
        var side = b < 30 ? -1 : 1;
        var th = ((b % 30) / 30) * Math.PI * 2;
        var bx = side * (0.018 + 0.016 * Math.cos(th));
        var by = h + 0.014 + 0.012 * Math.sin(th);
        put(bx, by, 0, bx, 0.8, -0.4, true, false);
      }
    });
  })();

  // pack into typed arrays for speed
  var N = pts.x.length;
  var PX = new Float32Array(pts.x);
  var PY = new Float32Array(pts.y);
  var PZ = new Float32Array(pts.z);
  var NX = new Float32Array(pts.nx);
  var NY = new Float32Array(pts.ny);
  var NZ = new Float32Array(pts.nz);
  var PK = new Uint8Array(pts.k);
  var PG = new Uint16Array(pts.g);
  var PP = new Float32Array(pts.p);
  var PJ = new Float32Array(pts.j);
  var PC = new Uint8Array(pts.c);
  var PT = new Float32Array(pts.t);
  pts = null;

  // the snowy cut surface shown while the tree grows
  var DISC = [];
  (function () {
    var lumps = [];
    for (var l = 0; l < 16; l++) {
      var lr = Math.sqrt(rand()) * 0.9;
      var la = rand() * Math.PI * 2;
      lumps.push([Math.cos(la) * lr, Math.sin(la) * lr, between(0.12, 0.24)]);
    }
    var n = 2600;
    for (var i = 0; i < n; i++) {
      var r = Math.sqrt((i + 0.5) / n);
      var th = i * 2.399963;
      var x = Math.cos(th) * r;
      var z = Math.sin(th) * r;
      var lift = 0;
      for (var q = 0; q < lumps.length; q++) {
        var d = Math.hypot(x - lumps[q][0], z - lumps[q][1]) / lumps[q][2];
        if (d < 1) lift = Math.max(lift, 1 - d * d);
      }
      DISC.push(x, z, rand(), lift);
    }
  })();

  // a five-pointed star, puffed out so it catches the light
  var STAR = [];
  (function () {
    var ro = 0.088;
    var ri = 0.037;
    var depth = 0.03;
    var poly = [];
    for (var k = 0; k < 10; k++) {
      var a = Math.PI / 2 + (k * Math.PI) / 5;
      var r = k % 2 ? ri : ro;
      poly.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    function inside(x, y) {
      var c = false;
      for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        var xi = poly[i][0];
        var yi = poly[i][1];
        var xj = poly[j][0];
        var yj = poly[j][1];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
          c = !c;
      }
      return c;
    }
    var step = 0.0042;
    for (var x = -ro; x <= ro; x += step)
      for (var y = -ro; y <= ro; y += step) {
        if (!inside(x, y)) continue;
        var rr = Math.hypot(x, y) / ro;
        var zf = depth * (1 - 0.85 * rr);
        var k2 = 0.9;
        STAR.push(x, y * 0.86, -zf, (x / ro) * k2, (y / ro) * k2, -1, rand());
        STAR.push(x, y * 0.86, zf, (x / ro) * k2, (y / ro) * k2, 1, rand());
      }
  })();

  // small stable hash -> [0, 1), for texture that does not flicker
  function hash(a, b, c) {
    var h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263);
    h = Math.imul(h ^ Math.imul(c | 0, 1274126177), 2246822519);
    h ^= h >>> 13;
    h = Math.imul(h, 3266489917);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  // ---------------------------------------------------------------------
  // a grid of character cells that a scene fills in each frame
  // ---------------------------------------------------------------------

  function Grid(cols) {
    this.cols = cols;
    this.cw = VW / cols;
    this.ch = this.cw * CELL_RATIO;
    this.rows = Math.floor(VH / this.ch);
    this.height = this.rows * this.ch;
    this.cells = cols * this.rows;
    this.zb = new Float32Array(this.cells);
    this.cc = new Uint8Array(this.cells); // char id (0 = empty)
    this.color = new Int32Array(this.cells);
    this.keys = new Int32Array(this.cells);
  }

  function makeFlakes(count, cols, rows, kinds, speed) {
    var flakes = [];
    for (var i = 0; i < count; i++) {
      flakes.push({
        x: rand() * cols,
        y: rand() * rows,
        v: between(speed[0], speed[1]),
        a: between(0, 1.3),
        w: between(0.4, 1.4),
        ph: rand() * 6.283,
        ch: CHAR_ID[kinds[Math.floor(rand() * kinds.length)]],
        b: between(0.55, 1),
      });
    }
    return flakes;
  }

  function drawFlakes(grid, flakes, clock, dim) {
    var cols = grid.cols;
    var rows = grid.rows;
    for (var f = 0; f < flakes.length; f++) {
      var fl = flakes[f];
      var fy = (fl.y + fl.v * clock) % rows;
      var fx = fl.x + Math.sin(clock * fl.w + fl.ph) * fl.a;
      fx = ((fx % cols) + cols) % cols;
      var id = (fy | 0) * cols + (fx | 0);
      if (grid.cc[id]) continue;
      var tw = fl.b * dim * (0.75 + 0.25 * Math.sin(clock * 3 + fl.ph));
      grid.cc[id] = fl.ch;
      grid.color[id] = rgb(225 * tw + 30, 228 * tw + 30, 238 * tw + 30);
    }
  }

  // ---------------------------------------------------------------------
  // scene 1: the tree
  // ---------------------------------------------------------------------

  function TreeScene(grid) {
    var COLS = grid.cols;
    var ROWS = grid.rows;
    var CW = grid.cw;
    var CH = grid.ch;
    var CELLS = grid.cells;
    var ZB = grid.zb;
    var CC = grid.cc;
    var CCOL = grid.color;
    var unit = COLS / 88; // the light rays were sized for 88 columns

    function put(idx, ch, color) {
      CC[idx] = ch;
      CCOL[idx] = color;
    }

    // snowy ground, worked out once
    var GROUND_CH = new Uint8Array(CELLS);
    var GROUND_C = new Int32Array(CELLS);
    var HORIZON = CY - FOCAL * Math.tan(PITCH);
    for (var row = 0; row < ROWS; row++) {
      var py = (row + 0.5) * CH;
      if (py <= HORIZON + 4) continue;
      var dy = -(py - CY) / FOCAL;
      var vy0 = dy * COSP - SINP;
      var vz0 = dy * SINP + COSP;
      var tt = -CAM_Y / vy0;
      var z0 = -CAM_D + tt * vz0;
      var band = Math.floor((z0 + 10) * 6.5);
      var near = clamp01(1.25 - (z0 + 1.2) / 7);
      var fade = clamp01((py - HORIZON) / 60);
      for (var col = 0; col < COLS; col++) {
        if ((col + band) % 2) continue;
        var gid = row * COLS + col;
        GROUND_CH[gid] = band % 2 === 0 ? C_DASH : C_DOT;
        var gk = (0.62 + 0.38 * near) * (0.5 + 0.5 * fade);
        GROUND_C[gid] = rgb(92 * gk + 12, 96 * gk + 13, 118 * gk + 18);
      }
    }

    var flakes = makeFlakes(
      Math.round(CELLS * 0.067), COLS, ROWS,
      "++×+·∗·÷+·", [(0.7 * ROWS) / 70, (2.4 * ROWS) / 70]
    );

    this.loop = false;
    this.compose = function (t, clock) {
      ZB.fill(1e9);
      CC.fill(0);

      var theta = t * SPIN;
      var cs = Math.cos(theta);
      var sn = Math.sin(theta);

      var gx = clamp01((t - T.growStart) / (T.growEnd - T.growStart));
      var grow = H * 1.06 * (0.55 * gx + 0.45 * smooth(gx));
      var growing = grow > 0 && grow < H * 1.05;
      var head = clamp01((t - T.tinselStart) / (T.tinselEnd - T.tinselStart));
      var tinselSpan = T.tinselEnd - T.tinselStart;

      for (var i = 0; i < N; i++) {
        var k = PK[i];
        var x = PX[i];
        var y = PY[i];
        var z = PZ[i];
        var age = 0;
        if (k === K_LEAF || k === K_TRUNK) {
          if (y > grow) continue;
        } else if (k === K_TINSEL) {
          if (PP[i] > head || head <= 0) continue;
        } else {
          age = t - PT[i];
          if (age < 0) continue;
          if (k !== K_LIGHT && age < 0.45) {
            var g = groups[PG[i]];
            var s = popScale(age);
            x = g[0] + (x - g[0]) * s;
            y = g[1] + (y - g[1]) * s;
            z = g[2] + (z - g[2]) * s;
          }
        }

        var xr = x * cs + z * sn;
        var zr = -x * sn + z * cs;
        var vy = y - CAM_Y;
        var vz = zr + CAM_D;
        var yp = vy * COSP + vz * SINP;
        var zp = vz * COSP - vy * SINP;
        var inv = FOCAL / zp;
        var sx = CX + xr * inv;
        var sy = CY - yp * inv;
        if (sx < 0 || sy < 0) continue;
        var col = (sx / CW) | 0;
        var row = (sy / CH) | 0;
        if (col >= COLS || row >= ROWS) continue;
        var idx = row * COLS + col;
        if (zp >= ZB[idx]) continue;
        ZB[idx] = zp;

        var nxr = NX[i] * cs + NZ[i] * sn;
        var nzr = -NX[i] * sn + NZ[i] * cs;
        var ny = NY[i];
        var lam = nxr * LX + ny * LY + nzr * LZ;
        if (lam < 0) lam = 0;
        var j = PJ[i];
        var b;
        var level;

        if (k === K_LEAF) {
          if (growing && y > grow - 0.075) {
            b = 0.62 + 0.38 * lam;
            put(idx, RSN[j < 0.12 ? 0 : j < 0.9 ? 1 : 2], rgb(228 * b + 22, 234 * b + 20, 242 * b + 13));
            continue;
          }
          b = 0.3 + 0.7 * lam;
          level = clamp01(b * 0.82 + (j - 0.5) * 0.42 + 0.03);
          var sh = PP[i];
          var kk = 0.68 + 0.72 * level;
          var hi = level > 0.88 ? (level - 0.88) * 3.5 : 0;
          put(
            idx,
            RL[(level * (RL.length - 0.01)) | 0],
            rgb((22 + 44 * sh) * kk + 70 * hi, (124 + 66 * sh) * kk + 70 * hi, (56 + 36 * sh) * kk + 50 * hi)
          );
        } else if (k === K_TRUNK) {
          b = 0.3 + 0.7 * lam;
          put(idx, RTR[(j * 3) | 0], rgb(120 * b, 78 * b, 45 * b));
        } else if (k === K_TINSEL) {
          var ageT = (head - PP[i]) * tinselSpan;
          var shimmer = 0.5 + 0.5 * Math.sin(clock * 9 + PP[i] * 171 + j * 3);
          b = 0.45 + 0.55 * lam;
          level = clamp01(b * 0.55 + shimmer * 0.5);
          var wht = ageT < 1.0 ? 1 - ageT : 0;
          var tk = 0.62 + 0.6 * level;
          put(
            idx,
            RT[(level * (RT.length - 0.01)) | 0],
            rgb(
              GOLD[0] * tk + (255 - GOLD[0] * tk) * wht,
              GOLD[1] * tk + (250 - GOLD[1] * tk) * wht,
              GOLD[2] * tk + (235 - GOLD[2] * tk) * wht
            )
          );
        } else if (k === K_BAUBLE) {
          var spec = nxr * HX + ny * HY + nzr * HZ;
          spec = spec > 0 ? Math.pow(spec, 18) : 0;
          b = 0.25 + 0.75 * lam;
          var base = PC[i] === 0 ? RED : PC[i] === 1 ? GOLD : [205, 214, 228];
          var flash = age < 0.5 ? 1 - age / 0.5 : 0;
          var bk = 0.35 + 0.85 * b;
          var cr = base[0] * bk + 255 * spec;
          var cg = base[1] * bk + 240 * spec;
          var cb = base[2] * bk + 220 * spec;
          level = clamp01(b * 0.8 + spec + (j - 0.5) * 0.2);
          put(
            idx,
            RBA[(level * (RBA.length - 0.01)) | 0],
            rgb(cr + (255 - cr) * flash, cg + (255 - cg) * flash, cb + (255 - cb) * flash)
          );
        } else if (k === K_LIGHT) {
          var tw = 0.5 + 0.5 * Math.sin(clock * (2.2 + j * 3) + PP[i]);
          tw = tw * tw;
          level = clamp01((0.12 + 0.78 * tw * tw) * clamp01(age / 0.3));
          put(
            idx,
            RLI[(level * (RLI.length - 0.01)) | 0],
            PC[i] === 0
              ? rgb(120 + 135 * level, 110 + 130 * level, 70 + 120 * level)
              : rgb(130 + 125 * level, 110 + 130 * level, 50 + 120 * level)
          );
        } else if (k === K_GIFT) {
          b = 0.3 + 0.7 * lam;
          var gc = GIFT_COLORS[PC[i]];
          var fl = age < 0.55 ? 1 - age / 0.55 : 0;
          var gk2 = 0.4 + 0.75 * b;
          var r2 = gc[0] * gk2;
          var g2 = gc[1] * gk2;
          var b2 = gc[2] * gk2;
          level = clamp01(b * 0.85 + (j - 0.5) * 0.35);
          put(
            idx,
            RG[(level * (RG.length - 0.01)) | 0],
            rgb(r2 + (245 - r2) * fl, g2 + (245 - g2) * fl, b2 + (245 - b2) * fl)
          );
        }
      }

      // the snowy cut surface while growing
      if (growing && grow < H) {
        var rr = envelope(grow) * 0.97;
        for (var d = 0; d < DISC.length; d += 4) {
          var dx = DISC[d] * rr;
          var dz = DISC[d + 1] * rr;
          var xr2 = dx * cs + dz * sn;
          var zr2 = -dx * sn + dz * cs;
          var vy2 = grow + DISC[d + 3] * 0.045 - CAM_Y;
          var vz2 = zr2 + CAM_D;
          var yp2 = vy2 * COSP + vz2 * SINP;
          var zp2 = vz2 * COSP - vy2 * SINP;
          var inv2 = FOCAL / zp2;
          var col2 = ((CX + xr2 * inv2) / CW) | 0;
          var row2 = ((CY - yp2 * inv2) / CH) | 0;
          if (col2 < 0 || row2 < 0 || col2 >= COLS || row2 >= ROWS) continue;
          var id2 = row2 * COLS + col2;
          if (zp2 >= ZB[id2]) continue;
          ZB[id2] = zp2;
          var bb = 0.78 + 0.22 * DISC[d + 2];
          put(id2, RSN[(DISC[d + 2] * 2.4) | 0], rgb(235 * bb, 240 * bb, 246 * bb));
        }
      }

      // the star
      var starRow = -1;
      var starCol = Math.round(CX / CW - 0.5);
      if (t >= T.starStart) {
        var land = clamp01((t - T.starStart) / (T.starLand - T.starStart));
        var drop = 1 - land;
        var sy0 = STAR_Y + 1.25 * drop * drop;
        var yaw = 0.35 * Math.sin(clock * 0.9);
        var syc = Math.cos(yaw);
        var sys = Math.sin(yaw);
        var since = t - T.starLand;
        var white = since < 0 ? 1 : since < 0.9 ? 1 - since / 0.9 : 0;
        var glow = 0.85 + 0.15 * Math.sin(clock * 3.1);
        for (var q = 0; q < STAR.length; q += 7) {
          var lx = STAR[q];
          var ly = STAR[q + 1];
          var lz = STAR[q + 2];
          var xs = lx * syc + lz * sys;
          var zs = -lx * sys + lz * syc;
          var nxs = STAR[q + 3] * syc + STAR[q + 5] * sys;
          var nzs = -STAR[q + 3] * sys + STAR[q + 5] * syc;
          var nys = STAR[q + 4];
          var nl = Math.hypot(nxs, nys, nzs);
          var lam2 = (nxs * LX + nys * LY + nzs * LZ) / nl;
          if (lam2 < 0) lam2 = 0;
          var vy3 = sy0 + ly - CAM_Y;
          var vz3 = zs + CAM_D;
          var yp3 = vy3 * COSP + vz3 * SINP;
          var zp3 = vz3 * COSP - vy3 * SINP;
          var inv3 = FOCAL / zp3;
          var col3 = ((CX + xs * inv3) / CW) | 0;
          var row3 = ((CY - yp3 * inv3) / CH) | 0;
          if (col3 < 0 || row3 < 0 || col3 >= COLS || row3 >= ROWS) continue;
          var id3 = row3 * COLS + col3;
          if (zp3 >= ZB[id3]) continue;
          ZB[id3] = zp3;
          var lv = clamp01(0.35 + 0.65 * lam2 + (STAR[q + 6] - 0.5) * 0.3) * glow;
          var sr = 250 * (0.55 + 0.45 * lv);
          var sg = 222 * (0.55 + 0.45 * lv);
          var sb = 110 * (0.55 + 0.45 * lv) + 20;
          put(
            id3,
            RS[(lv * (RS.length - 0.01)) | 0],
            rgb(sr + (255 - sr) * white, sg + (255 - sg) * white, sb + (245 - sb) * white)
          );
        }
        var vyc = sy0 - CAM_Y;
        var ypc = vyc * COSP + CAM_D * SINP;
        var zpc = CAM_D * COSP - vyc * SINP;
        starRow = Math.round((CY - ypc * (FOCAL / zpc)) / CH - 0.5);

        // light rays and the trail above the star
        var since2 = t - T.starLand;
        var trail = since2 < 0 ? 1 : 0.35 + 0.65 * Math.max(0, 1 - since2 / 4);
        var pulse = 0.55 + 0.45 * Math.sin(clock * 2.4);
        var gap = Math.max(2, Math.round(3 * unit));
        var topRow = Math.min(starRow, ROWS) - gap;
        for (var r0 = 0; r0 <= topRow; r0++) {
          var tid = r0 * COLS + starCol;
          if (CC[tid]) continue;
          var trk = trail * (0.5 + 0.5 * (r0 / Math.max(1, topRow)));
          put(tid, C_BAR, rgb(150 * trk, 128 * trk, 62 * trk));
        }
        if (since2 > 0) {
          var shown = clamp01(since2 / 0.5) * pulse;
          var dl = Math.max(3, Math.round(7 * unit));
          var hl = Math.max(4, Math.round(9 * unit));
          var rays = [
            [-1, -1, C_BS, dl, gap],
            [1, -1, C_SL, dl, gap],
            [-1, 0, C_DASH, hl, gap + 1],
            [1, 0, C_DASH, hl, gap + 1],
          ];
          for (var ra = 0; ra < rays.length; ra++) {
            var rdef = rays[ra];
            for (var st = rdef[4]; st < rdef[4] + rdef[3]; st++) {
              if (rdef[1] === 0 && st % 2) continue;
              var rc = starCol + rdef[0] * st;
              var rrw = starRow + rdef[1] * Math.round(st * 0.75);
              if (rc < 0 || rc >= COLS || rrw < 0) continue;
              var rid = rrw * COLS + rc;
              if (CC[rid]) continue;
              var fk = shown * (1 - (st - rdef[4]) / rdef[3]);
              if (fk < 0.08) continue;
              put(rid, rdef[2], rgb(170 * fk + 20, 145 * fk + 18, 70 * fk + 12));
            }
          }
        }
      }

      drawFlakes(grid, flakes, clock, 1);

      for (var gi = 0; gi < CELLS; gi++) {
        if (!CC[gi] && GROUND_CH[gi]) put(gi, GROUND_CH[gi], GROUND_C[gi]);
      }
    };
  }

  // ---------------------------------------------------------------------
  // scene 2: santa's sleigh flying off to the moon
  // ---------------------------------------------------------------------

  var MOON = { x: 492, y: 214, r: 126 };
  var CRATERS = [
    [-0.36, -0.22, 0.22], [0.28, 0.3, 0.19], [0.08, -0.48, 0.12],
    [0.48, -0.08, 0.11], [-0.18, 0.44, 0.14], [-0.52, 0.26, 0.09],
  ];

  // the flight path, from below left to the middle of the moon
  var PATH = [[-40, 600], [150, 430], [330, 280], [MOON.x, MOON.y]];
  function bezier(v, k) {
    var a = 1 - v;
    return a * a * a * PATH[0][k] + 3 * a * a * v * PATH[1][k] +
      3 * a * v * v * PATH[2][k] + v * v * v * PATH[3][k];
  }

  var FLY = { start: 0.6, end: 9.8, flash: 1.4, period: 13.5, far: 12 };

  // the sleigh team, drawn facing right; units are pixels at full size
  var SPRITE = (function () {
    var s = [];
    var red = [204, 40, 46];
    var gold = [222, 170, 70];
    var white = [240, 241, 245];
    var brown = [150, 98, 58];
    var tan = [208, 178, 128];
    function seg(x1, y1, x2, y2, w, c, r, leg) {
      s.push({ t: "seg", x1: x1, y1: y1, x2: x2, y2: y2, w: w, c: c, r: r, leg: leg });
    }
    function ell(x, y, rx, ry, c, r) {
      s.push({ t: "ell", x: x, y: y, rx: rx, ry: ry, c: c, r: r });
    }
    function poly(p, c, r) {
      s.push({ t: "poly", p: p, c: c, r: r });
    }
    function deer(x, y, phase) {
      // legs behind the body first
      seg(x - 20, y + 8, x - 20, y + 30, 5, brown, R_BROWN, { a: 0.55, ph: phase });
      seg(x + 18, y + 8, x + 18, y + 30, 5, brown, R_BROWN, { a: 0.55, ph: phase + Math.PI });
      ell(x, y, 31, 12, brown, R_BROWN);
      seg(x - 14, y + 8, x - 14, y + 30, 5, brown, R_BROWN, { a: 0.55, ph: phase + Math.PI });
      seg(x + 24, y + 8, x + 24, y + 30, 5, brown, R_BROWN, { a: 0.55, ph: phase });
      ell(x - 31, y - 6, 5, 4, white, R_WHITE);
      seg(x - 4, y - 12, x - 4, y + 12, 4, red, R_RED);
      seg(x + 22, y - 4, x + 34, y - 20, 10, brown, R_BROWN);
      ell(x + 41, y - 24, 11, 7, brown, R_BROWN);
      ell(x + 51, y - 22, 3, 3, [70, 48, 36], R_BROWN);
      seg(x + 36, y - 30, x + 31, y - 48, 3, tan, "ψ");
      seg(x + 33, y - 40, x + 25, y - 48, 3, tan, "ψ");
      seg(x + 43, y - 30, x + 47, y - 48, 3, tan, "ψ");
      seg(x + 46, y - 40, x + 54, y - 47, 3, tan, "ψ");
    }
    // reins
    seg(38, -36, 128, -30, 2, gold, R_GOLD);
    seg(160, -40, 214, -52, 2, gold, R_GOLD);
    deer(236, -50, 0.0);
    deer(152, -30, 1.7);
    // sleigh
    seg(-80, 30, 46, 30, 5, gold, R_GOLD);
    seg(46, 30, 62, 18, 5, gold, R_GOLD);
    seg(62, 18, 60, 6, 5, gold, R_GOLD);
    seg(-80, 30, -88, 22, 5, gold, R_GOLD);
    seg(-50, 30, -50, 14, 4, gold, R_GOLD);
    seg(22, 30, 22, 14, 4, gold, R_GOLD);
    poly([[-72, -14], [30, -14], [50, -2], [42, 16], [-64, 16], [-76, 2]], red, R_RED);
    seg(-72, -14, 30, -14, 4, gold, R_GOLD);
    // sack of presents
    ell(-48, -32, 22, 22, [150, 105, 62], R_BROWN);
    ell(-46, -54, 6, 5, gold, R_GOLD);
    // santa
    ell(2, -34, 18, 22, red, R_RED);
    seg(-15, -28, 19, -28, 4, [44, 32, 32], R_RED);
    ell(10, -64, 10, 10, [238, 196, 165], R_WHITE);
    ell(16, -55, 10, 9, white, R_WHITE);
    poly([[0, -70], [22, -72], [4, -93]], red, R_RED);
    seg(0, -71, 22, -73, 5, white, R_WHITE);
    ell(2, -94, 4, 4, white, R_WHITE);
    seg(14, -42, 34, -36, 7, red, R_RED);
    ell(37, -36, 5, 5, [44, 96, 64], R_PINE);
    // turn each list of characters into ids
    s.forEach(function (p) {
      p.ids = ramp(p.r);
    });
    return s;
  })();

  function SantaScene(grid) {
    var COLS = grid.cols;
    var ROWS = grid.rows;
    var CW = grid.cw;
    var CH = grid.ch;
    var CELLS = grid.cells;
    var CC = grid.cc;
    var CCOL = grid.color;
    var unit = COLS / 88;

    // the still parts: moon, sky, hills, pines and a little house
    var KIND_SKY = 0;
    var KIND_MOON = 1;
    var KIND_HALO = 2;
    var KIND_STAR = 3;
    var KIND_LAND = 4;
    var KIND_WINDOW = 5;
    var kind = new Uint8Array(CELLS);
    var baseCh = new Uint8Array(CELLS);
    var baseColor = new Int32Array(CELLS);
    var twinkle = new Float32Array(CELLS);
    var moonK = new Float32Array(CELLS);

    function far(x) {
      return 612 + 20 * Math.sin(x * 0.011 + 1.0) + 12 * Math.sin(x * 0.027 + 0.3);
    }
    function near(x) {
      return 672 + 24 * Math.sin(x * 0.008 + 2.2) + 10 * Math.sin(x * 0.031 + 1.1);
    }
    var pines = [[54, 46, 30], [104, 64, 38], [606, 58, 34], [662, 40, 26]];
    var house = { x: 250, w: 66, h: 34, roof: 30 };

    var RM = ramp(R_MOON);
    var RP = ramp(R_PINE);
    var RSP = ramp(R_SPARK);
    var C_WIN = CHAR_ID["∎"];
    var C_WALL = CHAR_ID["≡"];
    var C_ROOF = CHAR_ID["∧"];

    for (var row = 0; row < ROWS; row++) {
      for (var col = 0; col < COLS; col++) {
        var id = row * COLS + col;
        var px = (col + 0.5) * CW;
        var py = (row + 0.5) * CH;
        var hsh = hash(col, row, 3);
        var nearY = near(px);
        var farY = far(px);

        // little house on the near hill
        var hy = near(house.x);
        if (Math.abs(px - house.x) < house.w / 2 && py > hy - house.h && py < hy + 6) {
          var win = Math.abs(px - house.x) < 9 && Math.abs(py - (hy - house.h / 2)) < 8;
          kind[id] = win ? KIND_WINDOW : KIND_LAND;
          baseCh[id] = win ? C_WIN : C_WALL;
          baseColor[id] = win ? rgb(255, 204, 110) : rgb(120, 86, 66);
          continue;
        }
        var roofTop = hy - house.h - house.roof;
        if (py > roofTop && py <= hy - house.h + 2) {
          var half = ((py - roofTop) / house.roof) * (house.w / 2 + 8);
          if (Math.abs(px - house.x) < half) {
            kind[id] = KIND_LAND;
            baseCh[id] = C_ROOF;
            baseColor[id] = rgb(226, 234, 244);
            continue;
          }
        }

        // pines
        var onPine = false;
        for (var p = 0; p < pines.length; p++) {
          var pn = pines[p];
          var foot = near(pn[0]) + 8;
          var tip = foot - pn[1];
          if (py > tip && py < foot) {
            var halfW = ((py - tip) / pn[1]) * (pn[2] / 2);
            if (Math.abs(px - pn[0]) < halfW) {
              var pl = clamp01(0.35 + hsh * 0.65);
              kind[id] = KIND_LAND;
              baseCh[id] = RP[(pl * (RP.length - 0.01)) | 0];
              baseColor[id] = rgb(40 + 40 * pl, 110 + 60 * pl, 76 + 30 * pl);
              onPine = true;
              break;
            }
          }
        }
        if (onPine) continue;

        // near hill, covered in snow
        if (py > nearY) {
          kind[id] = KIND_LAND;
          var edge = py - nearY < CH * 1.1;
          if (edge) {
            baseCh[id] = hsh < 0.5 ? CHAR_ID["≈"] : CHAR_ID["="];
            baseColor[id] = rgb(214, 226, 242);
          } else if ((col + row) % 2 === 0) {
            baseCh[id] = hsh < 0.6 ? C_DOT : C_DASH;
            baseColor[id] = rgb(118, 136, 166);
          } else {
            baseCh[id] = 0;
          }
          continue;
        }
        // far hills
        if (py > farY) {
          kind[id] = KIND_LAND;
          if ((col + row) % 2 === 0 || py - farY < CH) {
            baseCh[id] = py - farY < CH ? C_DASH : C_DOT;
            baseColor[id] = rgb(66, 88, 124);
          }
          continue;
        }

        // the moon
        var mx = (px - MOON.x) / MOON.r;
        var my = (py - MOON.y) / MOON.r;
        var md = Math.sqrt(mx * mx + my * my);
        if (md < 1) {
          var mk = 0.6 + 0.4 * Math.sqrt(1 - md * md);
          for (var c = 0; c < CRATERS.length; c++) {
            var cd = Math.hypot(mx - CRATERS[c][0], my - CRATERS[c][1]) / CRATERS[c][2];
            if (cd < 1) mk -= 0.34 * (1 - cd * cd);
          }
          mk += (hsh - 0.5) * 0.12;
          kind[id] = KIND_MOON;
          moonK[id] = clamp01(mk);
          continue;
        }
        if (md < 1.5) {
          kind[id] = KIND_HALO;
          var hk = (1.5 - md) / 0.5;
          if (hsh < 0.6 * hk) {
            baseCh[id] = hsh < 0.3 * hk ? CHAR_ID["∘"] : C_DOT;
            baseColor[id] = rgb(170 * hk + 20, 160 * hk + 20, 116 * hk + 22);
          }
          continue;
        }

        // stars in the sky
        if (py < farY - 40 && hash(col, row, 9) < 0.03) {
          kind[id] = KIND_STAR;
          baseCh[id] = RSP[(hash(col, row, 11) * RSP.length) | 0];
          baseColor[id] = 0;
          twinkle[id] = hash(col, row, 13) * 6.283;
        }
      }
    }

    var flakes = makeFlakes(
      Math.round(CELLS * 0.022), COLS, ROWS,
      "+·∗·+", [(0.5 * ROWS) / 70, (1.3 * ROWS) / 70]
    );

    // where the sleigh is at time t: position, size, heading
    function sleighAt(t, clock) {
      var u = clamp01((t - FLY.start) / (FLY.end - FLY.start));
      // move along the path while getting smaller, as if flying away
      var zfar = 1 + (FLY.far - 1) * Math.pow(u, 2.3);
      var v = 1 - Math.pow(1 - u, 1.35);
      var x = bezier(v, 0);
      var y = bezier(v, 1);
      var v2 = Math.min(1, v + 0.01);
      var ang = Math.atan2(bezier(v2, 1) - y, bezier(v2, 0) - x + 1e-6);
      ang = Math.max(-0.62, Math.min(0.1, ang)) * 0.5;
      var s = 1.2 / zfar;
      y += Math.sin(clock * 3.2) * 7 * s;
      return { x: x, y: y, s: s, a: ang, u: u };
    }

    function shade(p, lx, ly) {
      return clamp01(0.62 + 0.38 * hash(Math.round(lx), Math.round(ly), 5) - ly * 0.0012);
    }

    function drawSprite(sl, clock) {
      var cs = Math.cos(sl.a);
      var sn = Math.sin(sl.a);
      var inv = 1 / sl.s;
      for (var i = 0; i < SPRITE.length; i++) {
        var p = SPRITE[i];
        var x1, y1, x2, y2, pad;
        if (p.t === "seg") {
          x1 = p.x1; y1 = p.y1; x2 = p.x2; y2 = p.y2;
          if (p.leg) {
            var swing = p.leg.a * Math.sin(clock * 11 + p.leg.ph);
            var len = y2 - y1;
            x2 = x1 + Math.sin(swing) * len;
            y2 = y1 + Math.cos(swing) * len;
          }
          pad = p.w;
        }
        // bounding box in local units
        var bx0, by0, bx1, by1;
        if (p.t === "seg") {
          bx0 = Math.min(x1, x2) - pad; bx1 = Math.max(x1, x2) + pad;
          by0 = Math.min(y1, y2) - pad; by1 = Math.max(y1, y2) + pad;
        } else if (p.t === "ell") {
          bx0 = p.x - p.rx; bx1 = p.x + p.rx; by0 = p.y - p.ry; by1 = p.y + p.ry;
        } else {
          bx0 = 1e9; by0 = 1e9; bx1 = -1e9; by1 = -1e9;
          for (var q = 0; q < p.p.length; q++) {
            bx0 = Math.min(bx0, p.p[q][0]); bx1 = Math.max(bx1, p.p[q][0]);
            by0 = Math.min(by0, p.p[q][1]); by1 = Math.max(by1, p.p[q][1]);
          }
        }
        // screen box (rotation can grow it, so take the corners)
        var sx0 = 1e9, sy0 = 1e9, sx1 = -1e9, sy1 = -1e9;
        var corners = [[bx0, by0], [bx1, by0], [bx0, by1], [bx1, by1]];
        for (var cI = 0; cI < 4; cI++) {
          var cx0 = sl.x + (corners[cI][0] * cs - corners[cI][1] * sn) * sl.s;
          var cy0 = sl.y + (corners[cI][0] * sn + corners[cI][1] * cs) * sl.s;
          sx0 = Math.min(sx0, cx0); sx1 = Math.max(sx1, cx0);
          sy0 = Math.min(sy0, cy0); sy1 = Math.max(sy1, cy0);
        }
        var c0 = Math.max(0, Math.floor(sx0 / CW));
        var c1 = Math.min(COLS - 1, Math.floor(sx1 / CW));
        var r0 = Math.max(0, Math.floor(sy0 / CH));
        var r1 = Math.min(ROWS - 1, Math.floor(sy1 / CH));
        for (var r = r0; r <= r1; r++) {
          for (var c = c0; c <= c1; c++) {
            var dx = (c + 0.5) * CW - sl.x;
            var dy = (r + 0.5) * CH - sl.y;
            var lx = (dx * cs + dy * sn) * inv;
            var ly = (-dx * sn + dy * cs) * inv;
            var hit = false;
            if (p.t === "ell") {
              var ex = (lx - p.x) / p.rx;
              var ey = (ly - p.y) / p.ry;
              hit = ex * ex + ey * ey <= 1;
            } else if (p.t === "seg") {
              var vx = x2 - x1;
              var vy = y2 - y1;
              var tt = clamp01(((lx - x1) * vx + (ly - y1) * vy) / (vx * vx + vy * vy || 1));
              var qx = x1 + vx * tt - lx;
              var qy = y1 + vy * tt - ly;
              // keep thin parts at least one cell wide
              var reach = Math.max(p.w / 2, CW * 0.5 * inv);
              hit = qx * qx + qy * qy <= reach * reach;
            } else {
              var inside = false;
              for (var a = 0, b = p.p.length - 1; a < p.p.length; b = a++) {
                var xa = p.p[a][0], ya = p.p[a][1], xb = p.p[b][0], yb = p.p[b][1];
                if (ya > ly !== yb > ly && lx < ((xb - xa) * (ly - ya)) / (yb - ya) + xa)
                  inside = !inside;
              }
              hit = inside;
            }
            if (!hit) continue;
            var id = r * COLS + c;
            var lv = shade(p, lx, ly);
            var ch = p.ids[(lv * (p.ids.length - 0.01)) | 0];
            CC[id] = ch;
            if (kind[id] === KIND_MOON || kind[id] === KIND_HALO) {
              // a dark shape against the bright moon
              CCOL[id] = rgb(24, 32, 54);
            } else {
              var k = 0.7 + 0.45 * lv;
              CCOL[id] = rgb(p.c[0] * k, p.c[1] * k, p.c[2] * k);
            }
          }
        }
      }
    }

    this.loop = true;
    this.period = FLY.period;
    this.compose = function (t, clock) {
      var arrive = t - FLY.end;
      var flash = arrive >= 0 && arrive < FLY.flash ? 1 - arrive / FLY.flash : 0;

      for (var i = 0; i < CELLS; i++) {
        var kd = kind[i];
        if (kd === KIND_MOON) {
          var mk = clamp01(moonK[i] * (1 + 0.18 * flash));
          CC[i] = RM[(mk * (RM.length - 0.01)) | 0];
          CCOL[i] = rgb(248 * mk + 6, 238 * mk + 6, 204 * mk + 10);
        } else if (kd === KIND_STAR) {
          var tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(clock * 2.1 + twinkle[i]));
          CC[i] = baseCh[i];
          CCOL[i] = rgb(220 * tw + 20, 224 * tw + 20, 236 * tw + 20);
        } else if (kd === KIND_WINDOW) {
          var wk = 0.82 + 0.18 * Math.sin(clock * 4.3 + i);
          CC[i] = baseCh[i];
          CCOL[i] = rgb(255 * wk, 200 * wk, 108 * wk);
        } else {
          CC[i] = baseCh[i];
          CCOL[i] = baseColor[i];
        }
      }

      drawFlakes(grid, flakes, clock, 0.8);

      // sparkles left behind the sleigh
      if (t > FLY.start && t < FLY.end + 1.2) {
        for (var k = 1; k <= 22; k++) {
          var tk = t - k * 0.07;
          if (tk < FLY.start || tk > FLY.end) continue;
          var past = sleighAt(tk, clock);
          var back = -92 * past.s;
          var spx = past.x + Math.cos(past.a) * back + (hash(k, Math.floor(tk * 14), 21) - 0.5) * 30 * past.s;
          var spy = past.y + Math.sin(past.a) * back + 24 * past.s + (hash(k, Math.floor(tk * 14), 23) - 0.5) * 30 * past.s;
          var sc = (spx / CW) | 0;
          var sr = (spy / CH) | 0;
          if (sc < 0 || sr < 0 || sc >= COLS || sr >= ROWS) continue;
          var sid = sr * COLS + sc;
          var fade = 1 - k / 23;
          CC[sid] = RSP[(fade * (RSP.length - 0.01)) | 0];
          CCOL[sid] = kind[sid] === KIND_MOON
            ? rgb(200 * fade, 150 * fade, 60 * fade)
            : rgb(255 * fade + 30, 214 * fade + 26, 120 * fade + 20);
        }
      }

      // the sleigh itself
      if (t >= FLY.start && t < FLY.end) {
        var sl = sleighAt(t, clock);
        if (sl.s > 0.11) {
          drawSprite(sl, clock);
        } else {
          var dc = (sl.x / CW) | 0;
          var dr = (sl.y / CH) | 0;
          if (dc >= 0 && dr >= 0 && dc < COLS && dr < ROWS) {
            var did = dr * COLS + dc;
            CC[did] = CHAR_ID["∗"];
            CCOL[did] = rgb(24, 32, 54);
          }
        }
      }

      // a ring of light when santa reaches the moon
      if (flash > 0) {
        var ring = 12 + (1 - flash) * MOON.r * 1.25;
        var cMin = Math.max(0, Math.floor((MOON.x - ring - CW) / CW));
        var cMax = Math.min(COLS - 1, Math.ceil((MOON.x + ring + CW) / CW));
        var rMin = Math.max(0, Math.floor((MOON.y - ring - CH) / CH));
        var rMax = Math.min(ROWS - 1, Math.ceil((MOON.y + ring + CH) / CH));
        for (var rr = rMin; rr <= rMax; rr++) {
          for (var cc = cMin; cc <= cMax; cc++) {
            var ddx = (cc + 0.5) * CW - MOON.x;
            var ddy = (rr + 0.5) * CH - MOON.y;
            var dist = Math.sqrt(ddx * ddx + ddy * ddy);
            if (Math.abs(dist - ring) > CW * 0.75) continue;
            if (hash(cc, rr, 31) > 0.7) continue;
            var rid = rr * COLS + cc;
            CC[rid] = RSP[(flash * (RSP.length - 0.01)) | 0];
            CCOL[rid] = rgb(255 * flash + 40, 226 * flash + 36, 150 * flash + 30);
          }
        }
      }
    };
  }

  // ---------------------------------------------------------------------
  // drawing a grid onto a canvas
  // ---------------------------------------------------------------------

  // monospace fonts that also carry the math symbols
  var FONT_STACK =
    '"DejaVu Sans Mono", Menlo, Consolas, "Roboto Mono", "Noto Sans Mono", ' +
    '"Segoe UI Symbol", "Cambria Math", "Noto Sans Math", monospace';

  var COLOR_STR = [];
  function colorString(key) {
    var s = COLOR_STR[key];
    if (!s) {
      var r = ((key >> 10) & 31) * 8 + 4;
      var g = ((key >> 5) & 31) * 8 + 4;
      var b = (key & 31) * 8 + 4;
      s = COLOR_STR[key] = "rgb(" + r + "," + g + "," + b + ")";
    }
    return s;
  }

  function paint(grid, ctx, scale) {
    var w = ctx.canvas.width;
    var h = ctx.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#04050c";
    ctx.fillRect(0, 0, w, h);

    var n = 0;
    var CC = grid.cc;
    var CCOL = grid.color;
    var KEYS = grid.keys;
    for (var i = 0; i < grid.cells; i++) {
      if (!CC[i]) continue;
      var c = CCOL[i];
      var key = (((c >> 19) & 31) << 10) | (((c >> 11) & 31) << 5) | ((c >> 3) & 31);
      KEYS[n++] = (key << 13) | i;
    }
    var keys = KEYS.subarray(0, n);
    keys.sort();

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.font = "700 " + (grid.ch * 1.1).toFixed(2) + "px " + FONT_STACK;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var last = -1;
    var cols = grid.cols;
    for (var q = 0; q < n; q++) {
      var kv = keys[q];
      var ck = kv >> 13;
      var id = kv & 8191;
      if (ck !== last) {
        ctx.fillStyle = colorString(ck);
        last = ck;
      }
      var row = (id / cols) | 0;
      var col = id - row * cols;
      ctx.fillText(CHARS[CC[id]], (col + 0.5) * grid.cw, (row + 0.5) * grid.ch);
    }
  }

  // ---------------------------------------------------------------------
  // a panel: canvas, glow layer and its own clock
  // ---------------------------------------------------------------------

  function Panel(host, Scene, label) {
    host.className = "xmas-panel";
    host.innerHTML = "";
    host.title = "클릭하면 처음부터 다시 재생돼요";
    var canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", label);
    var glow = document.createElement("canvas");
    glow.className = "xmas-glow";
    glow.setAttribute("aria-hidden", "true");
    host.appendChild(canvas);
    host.appendChild(glow);
    var ctx = canvas.getContext("2d");
    var gctx = glow.getContext("2d");

    var self = this;
    var grid = null;
    var scene = null;
    var scale = 1;
    var show = 0;
    var clock = 0;

    this.size = function (width) {
      var cols = Math.max(34, Math.min(88, Math.round(width / 6.2)));
      if (!grid || grid.cols !== cols) {
        grid = new Grid(cols);
        scene = new Scene(grid);
      }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cssH = (width * grid.height) / VW;
      host.style.width = width + "px";
      canvas.style.height = cssH + "px";
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(cssH * dpr);
      scale = canvas.width / VW;
      glow.width = Math.max(1, Math.round(width / 3));
      glow.height = Math.max(1, Math.round(cssH / 3));
      return cssH;
    };

    this.draw = function () {
      if (!scene) return;
      var t = scene.loop ? show % scene.period : show;
      scene.compose(t, clock);
      paint(grid, ctx, scale);
      gctx.globalCompositeOperation = "copy";
      gctx.drawImage(canvas, 0, 0, glow.width, glow.height);
    };

    this.tick = function (dt) {
      show += dt;
      clock += dt;
    };

    this.restart = function () {
      show = 0;
    };

    host.addEventListener("click", function () {
      self.restart();
    });

    // lets a test set the size and draw any moment of the show
    host.xmasSize = function (w) {
      self.size(w);
    };
    host.xmasRenderAt = function (t) {
      show = t;
      clock = t;
      self.draw();
    };
  }

  // ---------------------------------------------------------------------
  // place the panels in the page's side margins
  // ---------------------------------------------------------------------

  var PAGE = 1080; // width of the page's text column
  var MIN_SCREEN = 1200; // narrower screens have no room for the panels
  var RAIL_MIN = 240; // margin kept free on each side when panels show

  var STYLE = [
    "main{position:relative}",
    ".xmas-rail{position:absolute;top:0;bottom:0;z-index:2;display:none;pointer-events:none}",
    ".xmas-rail.left{left:0}",
    ".xmas-rail.right{right:0}",
    ".xmas-on .xmas-rail{display:block}",
    ".xmas-stick{position:sticky;display:flex;justify-content:center;padding:28px 0}",
    ".xmas-panel{position:relative;border-radius:14px;overflow:hidden;background:#04050c;box-shadow:0 18px 40px -18px #04050ccc;pointer-events:auto;cursor:pointer}",
    ".xmas-panel canvas{display:block;width:100%}",
    ".xmas-panel canvas.xmas-glow{position:absolute;left:0;top:0;height:100%;pointer-events:none;filter:blur(3px);mix-blend-mode:screen;opacity:.75}",
    "body.xmas-on main>section{padding-left:var(--xmas-rail);padding-right:var(--xmas-rail)}",
  ].join("\n");

  function init() {
    var treeHost = document.getElementById("xmas-tree");
    var santaHost = document.getElementById("xmas-santa");
    var main = document.querySelector("main");
    if ((!treeHost && !santaHost) || !main || main.dataset.xmas) return;
    main.dataset.xmas = "true";

    var style = document.createElement("style");
    style.textContent = STYLE;
    document.head.appendChild(style);

    var panels = [];
    var sticks = [];
    function rail(side, host, Scene, label) {
      if (!host) return;
      var r = document.createElement("div");
      r.className = "xmas-rail " + side;
      var stick = document.createElement("div");
      stick.className = "xmas-stick";
      stick.appendChild(host);
      r.appendChild(stick);
      main.appendChild(r);
      panels.push(new Panel(host, Scene, label));
      sticks.push({ rail: r, stick: stick });
    }
    rail("left", santaHost, SantaScene, "썰매를 타고 달까지 날아가는 산타를 수학 기호로 그린 애니메이션");
    rail("right", treeHost, TreeScene, "수학 기호로 그려져 자라나며 장식되는 3D 크리스마스 트리 애니메이션");

    var on = false;
    function layout() {
      var vw = document.documentElement.clientWidth;
      on = vw >= MIN_SCREEN;
      document.body.classList.toggle("xmas-on", on);
      if (!on) return;
      var side = Math.max((vw - PAGE) / 2, RAIL_MIN);
      document.body.style.setProperty("--xmas-rail", side + "px");
      var width = Math.min(side - 32, 330);
      var tallest = 0;
      for (var i = 0; i < panels.length; i++) tallest = Math.max(tallest, panels[i].size(width));
      for (var j = 0; j < sticks.length; j++) {
        sticks[j].rail.style.width = side + "px";
        sticks[j].stick.style.top = Math.max(16, (window.innerHeight - tallest) / 2 - 28) + "px";
      }
      for (var k = 0; k < panels.length; k++) panels[k].draw();
    }
    layout();

    var visible = true;
    var running = false;
    var lastNow = 0;
    var lastDraw = 0;
    function frame(now) {
      if (!on || !visible || document.hidden) {
        running = false;
        return;
      }
      var dt = lastNow ? Math.min((now - lastNow) / 1000, 0.1) : 0;
      lastNow = now;
      for (var i = 0; i < panels.length; i++) panels[i].tick(dt);
      if (now - lastDraw >= 31) {
        lastDraw = now;
        for (var j = 0; j < panels.length; j++) panels[j].draw();
      }
      requestAnimationFrame(frame);
    }
    function go() {
      if (running || !on) return;
      running = true;
      lastNow = 0;
      requestAnimationFrame(frame);
    }

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) go();
      }).observe(main);
    }
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) go();
    });
    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        layout();
        go();
      }, 120);
    });
    go();
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
