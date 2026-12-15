/*
  animated 3d christmas tree drawn with math symbols.
  it appears wherever a page has <div id="xmas-tree"></div>.
  click the tree to play it again from the start.
  to take it down after the holidays, delete this file.
*/

(function () {
  "use strict";

  var MESSAGE = "MERRY CHRISTMAS 2026";
  var CAPTION =
    "과학계산연구실이 따뜻한 성탄절과 행복한 새해를 기원합니다";

  // ---------------------------------------------------------------------
  // layout: everything is drawn on a virtual 720-wide grid, then scaled
  // ---------------------------------------------------------------------

  var COLS = 88;
  var ROWS = 78;
  var VW = 720;
  var CW = VW / COLS;
  var CH = 10.8;
  var VH = ROWS * CH;
  var SCENE_ROWS = 73; // rows below this hold the readout text
  var MSG_ROW = 70;

  // camera (world units: tree is 1 tall, ground is y = 0)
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

  // timeline, in seconds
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
    msgStart: 12.6,
    msgEnd: 16.4,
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
  var R_LEAF = "\u00b7\u2218\u2212+\u00f7=\u00d7\u00b1\u2248e\u03c0\u03bb\u221a\u2202\u222b\u221e\u2211"; // · ∘ − + ÷ = × ± ≈ e π λ √ ∂ ∫ ∞ ∑
  var R_TINSEL = "\u2212=\u2248\u221e\u2211"; // − = ≈ ∞ ∑
  var R_BAUBLE = "\u2218e\u03b8\u03c6\u0398\u03a6"; // ∘ e θ φ Θ Φ
  var R_LIGHT = "\u00b7\u2218+\u00d7\u2217\u03c0"; // · ∘ + × ∗ π
  var R_GIFT = "\u2212\u00f7\u00d7\u00b1\u2261\u220f\u2211"; // − ÷ × ± ≡ ∏ ∑
  var R_STAR = "\u2217\u03c0\u03c0\u2211"; // ∗ π π ∑
  var R_TRUNK = "|\u222b\u222b"; // | ∫ ∫
  var R_SNOW = "=\u2261\u221e"; // = ≡ ∞
  var DASH = "\u2212";
  var DOT = "\u00b7";
  var ALL = " " + R_LEAF + R_TINSEL + R_BAUBLE + R_LIGHT + R_GIFT + R_STAR +
    R_TRUNK + R_SNOW + "|/\\" + DASH + DOT + "+\u00d7\u00f7\u2217" + MESSAGE;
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
  var GREEN_TXT = [110, 205, 120];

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

  // falling snow (in grid cells)
  var FLAKES = [];
  (function () {
    var kinds = "++\u00d7+\u00b7\u2217\u00b7\u00f7+\u00b7"; // + × · ∗ ÷
    for (var i = 0; i < 430; i++) {
      FLAKES.push({
        x: rand() * COLS,
        y: rand() * SCENE_ROWS,
        v: between(0.7, 2.4),
        a: between(0, 1.3),
        w: between(0.4, 1.4),
        ph: rand() * 6.283,
        ch: CHAR_ID[kinds[Math.floor(rand() * kinds.length)]],
        b: between(0.55, 1),
      });
    }
  })();

  // snowy ground, worked out once
  var GROUND_CH = new Uint8Array(COLS * ROWS);
  var GROUND_C = new Int32Array(COLS * ROWS);
  var HORIZON = CY - FOCAL * Math.tan(PITCH);
  (function () {
    for (var row = 0; row < SCENE_ROWS; row++) {
      var py = (row + 0.5) * CH;
      if (py <= HORIZON + 4) continue;
      var dy = -(py - CY) / FOCAL;
      var vy = dy * COSP - SINP;
      var vz = dy * SINP + COSP;
      var t = -CAM_Y / vy;
      var z = -CAM_D + t * vz;
      var band = Math.floor((z + 10) * 6.5);
      var near = clamp01(1.25 - (z + 1.2) / 7);
      var fade = clamp01((py - HORIZON) / 60);
      for (var col = 0; col < COLS; col++) {
        if ((col + band) % 2) continue;
        var idx = row * COLS + col;
        var dash = band % 2 === 0;
        GROUND_CH[idx] = dash ? C_DASH : C_DOT;
        var k = (0.62 + 0.38 * near) * (0.5 + 0.5 * fade);
        GROUND_C[idx] = rgb(92 * k + 12, 96 * k + 13, 118 * k + 18);
      }
    }
  })();

  // ---------------------------------------------------------------------
  // drawing
  // ---------------------------------------------------------------------

  var CELLS = COLS * ROWS;
  var ZB = new Float32Array(CELLS);
  var CC = new Uint8Array(CELLS); // char id (0 = empty)
  var CCOL = new Int32Array(CELLS);
  var KEYS = new Int32Array(CELLS);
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

  function put(idx, ch, color) {
    CC[idx] = ch;
    CCOL[idx] = color;
  }

  // compose one frame into the cell grid. t = seconds into the show,
  // clock = seconds since the page opened (for snow and twinkles)
  function compose(t, clock) {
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
    var lights = 0;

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
        if (k === K_LIGHT) lights++;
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
      if (col >= COLS || row >= SCENE_ROWS) continue;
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
        level = b * 0.82 + (j - 0.5) * 0.42 + 0.03;
        level = clamp01(level);
        var sh = PP[i];
        var kk = 0.68 + 0.72 * level;
        var gr = 22 + 44 * sh;
        var gg = 124 + 66 * sh;
        var gb = 56 + 36 * sh;
        var hi = level > 0.88 ? (level - 0.88) * 3.5 : 0;
        put(
          idx,
          RL[(level * (RL.length - 0.01)) | 0],
          rgb(gr * kk + 70 * hi, gg * kk + 70 * hi, gb * kk + 50 * hi)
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
        var gk = 0.62 + 0.6 * level;
        put(
          idx,
          RT[(level * (RT.length - 0.01)) | 0],
          rgb(
            GOLD[0] * gk + (255 - GOLD[0] * gk) * wht,
            GOLD[1] * gk + (250 - GOLD[1] * gk) * wht,
            GOLD[2] * gk + (235 - GOLD[2] * gk) * wht
          )
        );
      } else if (k === K_BAUBLE) {
        var spec = nxr * HX + ny * HY + nzr * HZ;
        spec = spec > 0 ? Math.pow(spec, 18) : 0;
        b = 0.25 + 0.75 * lam;
        var base =
          PC[i] === 0 ? RED : PC[i] === 1 ? GOLD : [205, 214, 228];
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
        var on = clamp01(age / 0.3);
        level = clamp01((0.12 + 0.78 * tw * tw) * on);
        var warm = PC[i] === 0;
        put(
          idx,
          RLI[(level * (RLI.length - 0.01)) | 0],
          warm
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
        if (col2 < 0 || row2 < 0 || col2 >= COLS || row2 >= SCENE_ROWS) continue;
        var id2 = row2 * COLS + col2;
        if (zp2 >= ZB[id2]) continue;
        ZB[id2] = zp2;
        var bb = 0.78 + 0.22 * DISC[d + 2];
        put(id2, RSN[(DISC[d + 2] * 2.4) | 0], rgb(235 * bb, 240 * bb, 246 * bb));
      }
    }

    // the star
    var starRow = -1;
    var starCol = -1;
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
        if (col3 < 0 || row3 < 0 || col3 >= COLS || row3 >= SCENE_ROWS) continue;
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
      // where the star sits on screen, for the light rays
      var vyc = sy0 - CAM_Y;
      var ypc = vyc * COSP + CAM_D * SINP;
      var zpc = CAM_D * COSP - vyc * SINP;
      starCol = Math.round(CX / CW - 0.5);
      starRow = Math.round((CY - ypc * (FOCAL / zpc)) / CH - 0.5);
    }

    // light rays and the trail above the star
    if (t >= T.starStart) {
      var since2 = t - T.starLand;
      var trail = since2 < 0 ? 1 : 0.35 + 0.65 * Math.max(0, 1 - since2 / 4);
      var pulse = 0.55 + 0.45 * Math.sin(clock * 2.4);
      var topRow = Math.min(starRow, SCENE_ROWS) - 3;
      for (var r0 = 0; r0 <= topRow; r0++) {
        var tid = r0 * COLS + starCol;
        if (CC[tid]) continue;
        var tk = trail * (0.5 + 0.5 * (r0 / Math.max(1, topRow)));
        put(tid, C_BAR, rgb(150 * tk, 128 * tk, 62 * tk));
      }
      if (since2 > 0) {
        var show = clamp01(since2 / 0.5) * pulse;
        var rays = [
          [-1, -1, C_BS, 7, 3],
          [1, -1, C_SL, 7, 3],
          [-1, 0, C_DASH, 9, 4],
          [1, 0, C_DASH, 9, 4],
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
            var fk = show * (1 - (st - rdef[4]) / rdef[3]);
            if (fk < 0.08) continue;
            put(rid, rdef[2], rgb(170 * fk + 20, 145 * fk + 18, 70 * fk + 12));
          }
        }
      }
    }

    // falling snow in the empty spaces
    for (var f = 0; f < FLAKES.length; f++) {
      var fl2 = FLAKES[f];
      var fy = (fl2.y + fl2.v * clock) % SCENE_ROWS;
      var fx = fl2.x + Math.sin(clock * fl2.w + fl2.ph) * fl2.a;
      fx = ((fx % COLS) + COLS) % COLS;
      var fid = (fy | 0) * COLS + (fx | 0);
      if (CC[fid]) continue;
      var tw2 = fl2.b * (0.75 + 0.25 * Math.sin(clock * 3 + fl2.ph));
      put(fid, fl2.ch, rgb(225 * tw2 + 30, 228 * tw2 + 30, 238 * tw2 + 30));
    }

    // ground
    for (var gi = 0; gi < CELLS; gi++) {
      if (!CC[gi] && GROUND_CH[gi]) put(gi, GROUND_CH[gi], GROUND_C[gi]);
    }

    // message, typed one letter at a time
    var letters = MESSAGE.length;
    var typed = Math.floor(
      (letters + 1) * clamp01((t - T.msgStart) / (T.msgEnd - T.msgStart))
    );
    var start = Math.round((COLS - (letters * 3 - 2)) / 2);
    if (typed > 0)
      for (var mc = start - 2; mc < start + letters * 3; mc++)
        CC[MSG_ROW * COLS + mc] = 0;
    var li = 0;
    for (var m = 0; m < letters && m < typed; m++) {
      var chm = MESSAGE[m];
      var mid = MSG_ROW * COLS + start + m * 3;
      if (chm === " ") continue;
      var pal = [GOLD, RED, GREEN_TXT][li % 3];
      li++;
      var typedAt = T.msgStart + (m / (letters + 1)) * (T.msgEnd - T.msgStart);
      var fresh = clamp01(1 - (t - typedAt) / 0.35);
      var wave = 0.86 + 0.14 * Math.sin(clock * 2.6 - m * 0.45);
      put(
        mid,
        CHAR_ID[chm],
        rgb(
          pal[0] * wave + (255 - pal[0] * wave) * fresh,
          pal[1] * wave + (255 - pal[1] * wave) * fresh,
          pal[2] * wave + (255 - pal[2] * wave) * fresh
        )
      );
    }

    return { theta: theta, lights: lights };
  }

  // ---------------------------------------------------------------------
  // page setup
  // ---------------------------------------------------------------------

  // monospace fonts that also carry the math symbols
  var FONT_STACK =
    '"DejaVu Sans Mono", Menlo, Consolas, "Roboto Mono", "Noto Sans Mono", ' +
    '"Segoe UI Symbol", "Cambria Math", "Noto Sans Math", monospace';

  var STYLE = [
    ".xmas-tree{max-width:720px;margin:30px auto;border-radius:14px;overflow:hidden;background:#04050c;box-shadow:0 12px 32px rgba(0,0,0,.3)}",
    ".xmas-tree .xmas-stage{position:relative;cursor:pointer}",
    ".xmas-tree canvas{display:block;width:100%}",
    ".xmas-tree canvas.xmas-glow{position:absolute;left:0;top:0;height:100%;pointer-events:none;filter:blur(3px);mix-blend-mode:screen;opacity:.75}",
    ".xmas-tree p.xmas-caption{margin:0;padding:2px 16px 18px;color:#c9d2e3;text-align:center;font-size:.95em;line-height:1.5;word-break:keep-all}",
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
    host.innerHTML = "";
    var stage = document.createElement("div");
    stage.className = "xmas-stage";
    stage.title = "클릭하면 처음부터 다시 재생돼요";
    var canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", "수학 기호로 그려져 자라나며 장식되는 3D 크리스마스 트리 애니메이션");
    // a small copy of the picture, blurred by the browser, gives the glow
    var glow = document.createElement("canvas");
    glow.className = "xmas-glow";
    glow.setAttribute("aria-hidden", "true");
    var caption = document.createElement("p");
    caption.className = "xmas-caption";
    caption.textContent = CAPTION;
    stage.appendChild(canvas);
    stage.appendChild(glow);
    host.appendChild(stage);
    host.appendChild(caption);

    var ctx = canvas.getContext("2d");
    var gctx = glow.getContext("2d");
    var scale = 1;
    var dpr = 1;

    function resize() {
      var w = host.clientWidth || VW;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cssH = (w * VH) / VW;
      canvas.style.height = cssH + "px";
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(cssH * dpr);
      scale = canvas.width / VW;
      glow.width = Math.max(1, Math.round(w / 3));
      glow.height = Math.max(1, Math.round(cssH / 3));
    }
    resize();

    function draw(t, clock) {
      var info = compose(t, clock);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#04050c";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // group cells by color so the color only changes a few hundred times
      var n = 0;
      var count = 0;
      for (var i = 0; i < CELLS; i++) {
        if (!CC[i]) continue;
        var c = CCOL[i];
        var key = (((c >> 19) & 31) << 10) | (((c >> 11) & 31) << 5) | ((c >> 3) & 31);
        KEYS[n++] = (key << 13) | i;
        count++;
      }
      var keys = KEYS.subarray(0, n);
      keys.sort();

      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.font = "700 " + (CH * 1.1).toFixed(2) + "px " + FONT_STACK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var last = -1;
      for (var q = 0; q < n; q++) {
        var kv = keys[q];
        var ck = kv >> 13;
        var id = kv & 8191;
        if (ck !== last) {
          ctx.fillStyle = colorString(ck);
          last = ck;
        }
        var row = (id / COLS) | 0;
        var col = id - row * COLS;
        ctx.fillText(CHARS[CC[id]], (col + 0.5) * CW, (row + 0.5) * CH);
      }

      // soft glow (the readouts below are drawn after, so they stay crisp)
      gctx.globalCompositeOperation = "copy";
      gctx.drawImage(canvas, 0, 0, glow.width, glow.height);

      // readouts
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.font = "400 " + (CH * 0.95).toFixed(2) + "px " + FONT_STACK;
      ctx.textAlign = "left";
      ctx.fillStyle = "rgb(96,104,122)";
      var deg = (((info.theta * 180) / Math.PI) % 360).toFixed(2);
      ctx.fillText("rotation " + deg + "°", CW * 1.5, (ROWS - 3.6) * CH);
      ctx.fillText("lights · " + info.lights, CW * 23, (ROWS - 3.6) * CH);
      ctx.fillText(
        "letters " + count.toLocaleString("en-US"),
        CW * 1.5,
        (ROWS - 1.8) * CH
      );
      ctx.textAlign = "right";
      var stamp = t < 10 ? "0" + t.toFixed(2) : t.toFixed(2);
      ctx.fillStyle = "rgb(210,186,140)";
      ctx.fillText("t " + stamp + "s", VW - CW * 1.2, CH * 1.4);
      if (Math.floor(clock * 1.4) % 2 === 0) {
        ctx.fillStyle = "rgb(255,196,90)";
        ctx.beginPath();
        ctx.arc(VW - CW * 11.4, CH * 1.4, CH * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // clocks only move while the tree is on screen
    var show = 0;
    var clock = 0;
    var lastNow = 0;
    var lastDraw = 0;
    var visible = true;
    var running = false;

    function frame(now) {
      if (!visible || document.hidden) {
        running = false;
        return;
      }
      var dt = lastNow ? Math.min((now - lastNow) / 1000, 0.1) : 0;
      lastNow = now;
      show += dt;
      clock += dt;
      if (now - lastDraw >= 31) {
        lastDraw = now;
        draw(show, clock);
      }
      requestAnimationFrame(frame);
    }

    function go() {
      if (running) return;
      running = true;
      lastNow = 0;
      requestAnimationFrame(frame);
    }

    stage.addEventListener("click", function () {
      show = 0;
      go();
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) go();
      }).observe(host);
    }
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden) go();
    });
    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        resize();
        draw(show, clock);
      }, 120);
    });

    // lets a test draw any moment of the show
    host.xmasRenderAt = function (t) {
      draw(t, t);
    };

    draw(0, 0);
    go();
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
})();
