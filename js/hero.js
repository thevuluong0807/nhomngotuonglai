// HERO FX: rèm chữ Hán + sương mực (Đông), bầu sao + chòm hoàng đạo (Tây), màn mở cổng.
// Hợp đồng DOM/biến màu: dev/team/decisions.md. Canvas 2D thuần, không thư viện.
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var hero = $("#hero"), eastC = $("#east-fx"), westC = $("#west-fx"), wheel = $(".wheel");
  if (!hero || !eastC || !westC || !eastC.getContext) return;
  var root = document.documentElement, layers = [$(".layer.far"), $(".layer.mid"), $(".layer.near")];
  var still = matchMedia("(prefers-reduced-motion: reduce)"), small = matchMedia("(max-width:760px)");
  var ec = eastC.getContext("2d"), wc = westC.getContext("2d");
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var smooth = function (a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  var TAU = Math.PI * 2, dpr = 1, lowQ = false, dark = true, C = {};

  // ===== Màu theo chế độ (đọc từ CSS var) =====
  function readColors() {
    var cs = getComputedStyle(root);
    dark = root.dataset.theme !== "light";
    ["mist", "ink", "glyph", "glyph-hi", "star", "link"].forEach(function (k) {
      var h = cs.getPropertyValue("--fx-" + k).trim(), n = parseInt(h.slice(1), 16);
      C[k] = { css: h, r: n >> 16, g: n >> 8 & 255, b: n & 255 };
    });
  }
  function rgba(c, a) { return "rgba(" + c.r + "," + c.g + "," + c.b + "," + a + ")"; }
  function canvas(w, h) { var c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  function glowSprite(size, c, stops) {
    var s = canvas(size, size), x = s.getContext("2d"), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(function (p) { g.addColorStop(p[0], rgba(c, p[1])); });
    x.fillStyle = g; x.fillRect(0, 0, size, size); return s;
  }

  // ===== Con trỏ dùng chung =====
  var ptr = { x: -9999, y: -9999, ox: 0, oy: 0, vx: 0, vy: 0, on: false }, par = { x: 0, y: 0 }, heroBox = { left: 0, top: 0, width: 1, height: 1 };
  function onMove(e) {
    heroBox = hero.getBoundingClientRect();
    var x = e.clientX - heroBox.left, y = e.clientY - heroBox.top;
    if (!ptr.on) { ptr.ox = x; ptr.oy = y; }
    ptr.x = x; ptr.y = y; ptr.on = true;
  }
  function onLeave() { ptr.on = false; ptr.vx = ptr.vy = 0; }

  // =====================================================================
  // ĐÔNG
  // =====================================================================
  // Mỗi dây rèm là một cụm có nghĩa (không ghép chữ bừa). Bát quái theo thứ tự Tiên Thiên.
  var PHRASES = ["乾坤陰陽", "紫微斗數", "金木水火土", "天地人", "福祿壽", "乾兌離震巽坎艮坤", "日月星辰", "風水", "命運", "安心靜悟", "龍鳳", "山川", "八字", "易道", "吉"];
  var CHARS = Array.from(new Set(PHRASES.join(""))), GI = {}; CHARS.forEach(function (c, i) { GI[c] = i; });
  var CELL = 48, atlas = {}, beadS, lampS, fontReady = false;      // ô sprite 48px (css)
  var E = { w: 0, h: 0 };

  function makeAtlas(color, glow, blur) {
    var s = CELL * dpr, a = canvas(s * CHARS.length, s), x = a.getContext("2d");
    x.font = "500 " + 30 * dpr + 'px "HanSerif",serif'; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = color.css;
    if (glow) { x.shadowColor = rgba(color, glow); x.shadowBlur = blur * dpr; }
    // chữ mờ ở xa: chỉ giữ bóng đổ, đẩy chữ thật ra ngoài khung
    var off = glow === 1 ? 9999 : 0; x.shadowOffsetX = off;
    CHARS.forEach(function (c, i) { x.fillText(c, s * (i + .5) - off, s * .52); });
    return a;
  }
  function makeSprites() {
    readColors();
    atlas.n = makeAtlas(C.glyph, 0, 0); atlas.hi = makeAtlas(C["glyph-hi"], dark ? .85 : .35, dark ? 9 : 5); atlas.far = makeAtlas(C.glyph, 1, 5);
    beadS = canvas(16 * dpr, 16 * dpr); var x = beadS.getContext("2d"), r = 8 * dpr, g = x.createRadialGradient(r * .7, r * .6, 0, r, r, r * .9);
    var a = dark ? ["#fff3cf", "#c99a45", "#5c3f18"] : ["#e0675a", "#a3231f", "#541210"];     // tối: hạt đồng, sáng: hạt chu sa
    g.addColorStop(0, a[0]); g.addColorStop(.45, a[1]); g.addColorStop(1, a[2]); x.fillStyle = g; x.beginPath(); x.arc(r, r, r * .86, 0, TAU); x.fill();
    lampS = glowSprite(256, C.link, [[0, .34], [.25, .16], [.6, .04], [1, 0]]);
    starS = dark ? glowSprite(48, C.star, [[0, 1], [.09, .95], [.18, .34], [.45, .08], [1, 0]]) : glowSprite(48, C.star, [[0, 1], [.13, 1], [.2, .12], [.5, .04], [1, 0]]);
    goldS = glowSprite(48, C.link, [[0, 1], [.12, .95], [.22, .38], [.5, .1], [1, 0]]);
    flareS = makeFlare();
  }

  // ----- Rèm: chuỗi verlet treo từ trên -----
  var SEG = 24, strands = [], gust = 0;      // gust: luồng gió khi hai cánh cổng mở
  function buildStrands() {
    strands = [];
    var gap = small.matches ? 34 : 43, k = 0;
    for (var plane = 0; plane < 2; plane++) {
      var z = plane ? 1 : .72, step = gap * (plane ? 1 : 1.25);
      for (var x = plane ? gap * .4 : gap * .9; x < E.w; x += step) {
        var f = x / E.w, L = small.matches ? .17 + .17 * Math.pow(Math.abs(2 * f - 1), 1.6)
          : .19 + .34 * (1 - smooth(0, .42, f));        // rủ dài ở mép trái, thu ngắn về phía tiêu đề
        var seg = SEG * z, n = Math.max(4, Math.round(E.h * L * rnd(.72, 1.08) / seg)), ph = Array.from(PHRASES[k++ % PHRASES.length]);
        var s = { z: z, seg: seg, n: n, ax: x, x: new Float32Array(n), y: new Float32Array(n), px: new Float32Array(n), py: new Float32Array(n), g: new Int16Array(n), a: new Float32Array(n), ph: rnd(0, 9) };
        for (var i = 0; i < n; i++) {
          s.x[i] = s.px[i] = x; s.y[i] = s.py[i] = 28 + i * seg; s.a[i] = 1;
          // hạt - chữ - hạt - chữ; hết cụm thì thêm một nhịp hạt rồi lặp
          var c = i < 2 ? -1 : (i - 2) % (ph.length * 2 + 2);
          s.g[i] = c >= 0 && c < ph.length * 2 && c % 2 === 0 ? GI[ph[c / 2]] : -1;
        }
        strands.push(s);
      }
    }
  }
  function stepStrands(t) {
    var R = small.matches ? 80 : 125, R2 = R * R, sp = Math.min(40, Math.hypot(ptr.vx, ptr.vy));
    gust *= .965;
    for (var q = 0; q < strands.length; q++) {
      var s = strands[q], n = s.n, X = s.x, Y = s.y, PX = s.px, PY = s.py;
      var ax = s.ax + par.x * -7 * s.z;
      for (var i = 1; i < n; i++) {
        var x = X[i], y = Y[i], vx = (x - PX[i]) * .975, vy = (y - PY[i]) * .975;
        PX[i] = x; PY[i] = y;
        // gió: sóng chậm lan theo x, dây xa trễ pha
        var fx = Math.sin(t * .55 + s.ax * .006 + i * .12) * .012 + Math.sin(t * 1.3 + s.ph + i * .3) * .006 - gust * s.z, fy = .30;
        if (ptr.on) {
          var dx = x - ptr.x, dy = y - ptr.y, d2 = dx * dx + dy * dy;
          if (d2 < R2) {
            var d = Math.sqrt(d2) + .01, w = 1 - d / R; w *= w * s.z;
            fx += (dx > 0 ? 1 : -1) * w * 1.5 + ptr.vx * w * .05; fy += dy / d * w * .5 + ptr.vy * w * .02;
            // quét nhanh làm chữ đứt dây, rơi lả tả
            if (sp > 13 && s.g[i] >= 0 && s.a[i] > .9 && Math.random() < w * .05) { shed(s, i, ptr.vx * .1, ptr.vy * .05); }
          }
        }
        X[i] = x + vx + fx; Y[i] = y + vy + fy;
        if (s.a[i] < 1) s.a[i] = Math.min(1, s.a[i] + (s.a[i] < 0 ? .0028 : .012));        // mọc lại sau khi rơi
      }
      X[0] = ax; Y[0] = 28;
      for (var it = 0; it < 7; it++) for (i = 1; i < n; i++) {
        var ex = X[i] - X[i - 1], ey = Y[i] - Y[i - 1], l = Math.sqrt(ex * ex + ey * ey) + 1e-4, m = (l - s.seg) / l;
        if (i === 1) { X[1] -= ex * m; Y[1] -= ey * m; }
        else { m *= .5; X[i] -= ex * m; Y[i] -= ey * m; X[i - 1] += ex * m; Y[i - 1] += ey * m; }
      }
    }
  }
  function shed(s, i, vx, vy) {
    s.a[i] = -1; spawnLeaf(s.x[i], s.y[i], vx + (s.x[i] - s.px[i]) * .4, vy, s.z, s.g[i], false);
  }
  function drawStrands() {
    var glyph = 27, i, s, q;
    for (var plane = 0; plane < 2; plane++) {
      var z = plane ? 1 : .72, base = plane ? .92 : .4;
      ec.beginPath(); ec.lineWidth = plane ? .8 : .6; ec.strokeStyle = rgba(C.glyph, plane ? .38 : .2);
      for (q = 0; q < strands.length; q++) {
        s = strands[q]; if (s.z !== z) continue;
        ec.moveTo(s.x[0], s.y[0]); for (i = 1; i < s.n; i++) ec.lineTo(s.x[i], s.y[i]);
      }
      ec.stroke();
      for (q = 0; q < strands.length; q++) {
        s = strands[q]; if (s.z !== z) continue;
        for (i = 1; i < s.n; i++) {
          if (s.a[i] <= 0) continue;
          var x = s.x[i], y = s.y[i], al = base * s.a[i];
          if (s.g[i] < 0) {
            var b = (i === s.n - 1 ? 11 : 6.5) * z; ec.globalAlpha = al; ec.drawImage(beadS, x - b / 2, y - b / 2, b, b); continue;
          }
          var S = CELL * glyph / 40 * z, ang = Math.atan2(s.x[i - 1] - x, y - s.y[i - 1]), hot = 0;
          if (ptr.on) { var dx = x - ptr.x, dy = y - ptr.y; hot = clamp(1 - Math.sqrt(dx * dx + dy * dy) / 210, 0, 1) * z; }
          stamp(atlas.n, s.g[i], x, y, S, S, ang, al * (.78 - .4 * hot));
          if (hot > .03) stamp(atlas.hi, s.g[i], x, y, S, S, ang, hot * s.a[i]);
        }
      }
    }
    ec.globalAlpha = 1;
  }
  function stamp(a, g, x, y, w, h, ang, al) {
    var s = CELL * dpr, c = Math.cos(ang), n = Math.sin(ang);
    ec.globalAlpha = al; ec.setTransform(dpr * c, dpr * n, -dpr * n, dpr * c, x * dpr, y * dpr);
    ec.drawImage(a, g * s, 0, s, s, -w / 2, -h / 2, w, h); ec.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ----- Chữ rơi: hồ cố định, lật như lá -----
  var leaves = [];
  function buildLeaves() {
    leaves = []; var amb = small.matches ? 12 : 26, pool = small.matches ? 18 : 60;
    for (var i = 0; i < amb + pool; i++) leaves.push({ on: false, amb: i < amb, x: 0, y: 0, vx: 0, vy: 0, z: 1, g: 0, r: 0, vr: 0, f: 0, vf: 0, ph: 0, life: 0 });
    for (i = 0; i < amb; i++) resetAmbient(leaves[i], rnd(0, E.h * .8));
  }
  function resetAmbient(p, y) {
    var z = Math.pow(Math.random(), 1.6) * 1.15 + .35;
    if (z > 1.2) z = 1.2; setLeaf(p, rnd(0, E.w), y, 0, 0, z, Math.random() * CHARS.length | 0); p.life = y > 0 ? 60 : 0;
  }
  function setLeaf(p, x, y, vx, vy, z, g) {
    p.on = true; p.x = x; p.y = y; p.vx = vx; p.vy = vy; p.z = z; p.g = g; p.r = 0; p.vr = rnd(-.012, .012); p.f = 0; p.vf = rnd(.012, .032); p.ph = rnd(0, TAU); p.life = 0;
  }
  function spawnLeaf(x, y, vx, vy, z, g) {
    for (var i = 0; i < leaves.length; i++) if (!leaves[i].on && !leaves[i].amb) { setLeaf(leaves[i], x, y, vx, vy, z, g); leaves[i].life = 60; return; }
  }
  function stepLeaves(t) {
    for (var i = 0; i < leaves.length; i++) {
      var p = leaves[i]; if (!p.on) continue;
      var c = (clamp(p.y / cs | 0, 0, GH - 1)) * GW + clamp(p.x / cs | 0, 0, GW - 1);
      var tx = Math.sin(t * .9 + p.ph) * .55 * p.z + u[c] * cs * .75, ty = (.42 + .5 * p.z) * (1 + .25 * Math.sin(p.f * 2)) + v[c] * cs * .5;
      if (ptr.on) {
        var dx = p.x - ptr.x, dy = p.y - ptr.y, d = Math.sqrt(dx * dx + dy * dy) + .01;
        if (d < 130) { var w = 1 - d / 130; w *= w * 1.4 * p.z; p.vx += dx / d * w; p.vy += dy / d * w * .6; }
      }
      p.vx += (tx - p.vx) * .035; p.vy += (ty - p.vy) * .035;
      p.x += p.vx; p.y += p.vy; p.r += p.vr + p.vx * .003; p.f += p.vf + Math.abs(p.vx) * .006; p.life++;
      if (p.y > E.h * .97 || p.x < -60 || p.x > E.w + 60) { if (p.amb) resetAmbient(p, -30); else p.on = false; }
    }
  }
  function drawLeaves(near) {
    for (var i = 0; i < leaves.length; i++) {
      var p = leaves[i]; if (!p.on || (p.z > .72) !== near) continue;
      var fade = Math.min(1, p.life / 50) * (1 - smooth(E.h * .66, E.h * .95, p.y)), S = CELL * (.42 + .42 * p.z), k = Math.cos(p.f), w = S * (Math.abs(k) * .82 + .18);
      if (fade <= 0) continue;
      stamp(p.z < .6 ? atlas.far : atlas.n, p.g, p.x, p.y, w, S, Math.sin(p.r) * .6, fade * (.22 + .5 * p.z) * (.65 + .35 * Math.abs(k)));
    }
    ec.globalAlpha = 1;
  }

  // ----- Sương & mực: chất lỏng 2D trên lưới thô (~9px/ô), phóng mượt lên canvas -----
  var GW = 0, GH = 0, cs = 10, u, v, u2, v2, pr, dv, mist, mist2, ink, ink2, src, NW = 128, NH = 64, noise, fimg, fcan, fctx, bandY;
  function buildNoise() {
    noise = new Float32Array(NW * NH);
    for (var o = 0, a = .5; o < 4; o++, a *= .5) {
      var gw = 6 << o, gh = 5 << o, g = new Float32Array(gw * (gh + 2)); for (var i = 0; i < g.length; i++) g[i] = Math.random();
      for (var y = 0; y < NH; y++) for (var x = 0; x < NW; x++) {
        var fx = x / NW * gw, fy = y / NH * gh, ix = fx | 0, iy = fy | 0, sx = smooth(0, 1, fx - ix), sy = smooth(0, 1, fy - iy), n = (ix + 1) % gw;
        noise[y * NW + x] += a * ((g[iy * gw + ix] * (1 - sx) + g[iy * gw + n] * sx) * (1 - sy) + (g[(iy + 1) * gw + ix] * (1 - sx) + g[(iy + 1) * gw + n] * sx) * sy);
      }
    }
  }
  function buildFluid() {
    cs = Math.max(9, E.w / (lowQ ? 60 : 96)); GW = Math.ceil(E.w / cs); GH = Math.ceil(E.h / cs); var n = GW * GH;
    u = new Float32Array(n); v = new Float32Array(n); u2 = new Float32Array(n); v2 = new Float32Array(n); pr = new Float32Array(n); dv = new Float32Array(n);
    mist = new Float32Array(n); mist2 = new Float32Array(n); ink = new Float32Array(n); ink2 = new Float32Array(n);
    bandY = new Float32Array(GH);
    for (var j = 0; j < GH; j++) { var f = j / GH; bandY[j] = Math.exp(-Math.pow((f - .74) / .15, 2)) + .3 * Math.exp(-Math.pow((f - .5) / .1, 2)); }
    fcan = canvas(GW, GH); fctx = fcan.getContext("2d"); fimg = fctx.createImageData(GW, GH);
    for (j = 0; j < GH; j++) for (var i = 0; i < GW; i++) mist[j * GW + i] = mistAt(i, j, 0);
  }
  function mistAt(i, j, off) {
    var x = i / GW * 70 + off, a = x | 0, f = x - a, y = (j / GH * 60 | 0) * NW, n = noise[y + a % NW] * (1 - f) + noise[y + (a + 1) % NW] * f;
    return bandY[j] * clamp((n - .34) * 3.6, 0, 1);
  }
  function advect(dst, q, k) {
    for (var j = 1; j < GH - 1; j++) for (var i = 1; i < GW - 1; i++) {
      var c = j * GW + i, x = i - u[c], y = j - v[c];
      x = x < .5 ? .5 : x > GW - 1.5 ? GW - 1.5 : x; y = y < .5 ? .5 : y > GH - 1.5 ? GH - 1.5 : y;
      var a = x | 0, b = y | 0, fx = x - a, fy = y - b, o = b * GW + a;
      dst[c] = k * ((q[o] * (1 - fx) + q[o + 1] * fx) * (1 - fy) + (q[o + GW] * (1 - fx) + q[o + GW + 1] * fx) * fy);
    }
  }
  function splat(x, y, vx, vy, rad, amt, clear) {
    var gx = x / cs, gy = y / cs, r = Math.ceil(rad * 2);
    for (var j = Math.max(1, gy - r | 0); j < Math.min(GH - 1, gy + r); j++) for (var i = Math.max(1, gx - r | 0); i < Math.min(GW - 1, gx + r); i++) {
      var d = ((i - gx) * (i - gx) + (j - gy) * (j - gy)) / (rad * rad), w = Math.exp(-d), c = j * GW + i;
      u[c] += vx * w; v[c] += vy * w; ink[c] = Math.min(1, ink[c] + amt * w); mist[c] *= 1 - clear * w;
    }
  }
  function stepFluid(t) {
    var c, i, j, tmp;
    if (ptr.on && ptr.x < E.w + 60) {
      var sp = Math.hypot(ptr.vx, ptr.vy), n = Math.min(6, 1 + sp / (cs * 1.5) | 0), k = clamp(sp / 26, 0, 1);
      for (i = 0; i < n; i++) splat(ptr.x - ptr.vx * i / n, ptr.y - ptr.vy * i / n, ptr.vx / cs * .16 / n, ptr.vy / cs * .16 / n, 3.6, .11 * k / n * 2.4, .16 / n + .10 * k);
    }
    var off = t * .55;
    for (j = 1; j < GH - 1; j++) for (i = 1; i < GW - 1; i++) {
      c = j * GW + i;
      v[c] -= ink[c] * .012;                                               // khói nhẹ, bốc lên
      u[c] += (.035 - u[c]) * .006;                                        // gió nền
      mist[c] += (mistAt(i, j, off) - mist[c]) * .012;
    }
    advect(u2, u, .988); advect(v2, v, .988); tmp = u; u = u2; u2 = tmp; tmp = v; v = v2; v2 = tmp;
    for (j = 1; j < GH - 1; j++) for (i = 1; i < GW - 1; i++) { c = j * GW + i; dv[c] = -.5 * (u[c + 1] - u[c - 1] + v[c + GW] - v[c - GW]); }
    for (var it = 0; it < 10; it++) for (j = 1; j < GH - 1; j++) for (i = 1; i < GW - 1; i++) { c = j * GW + i; pr[c] = (dv[c] + pr[c - 1] + pr[c + 1] + pr[c - GW] + pr[c + GW]) * .25; }
    for (j = 1; j < GH - 1; j++) for (i = 1; i < GW - 1; i++) { c = j * GW + i; u[c] -= .5 * (pr[c + 1] - pr[c - 1]); v[c] -= .5 * (pr[c + GW] - pr[c - GW]); }
    advect(mist2, mist, 1); tmp = mist; mist = mist2; mist2 = tmp;
    advect(ink2, ink, .984); tmp = ink; ink = ink2; ink2 = tmp;
  }
  function drawFluid() {
    var d = fimg.data, M = C.mist, K = C.ink, ma = dark ? .46 : .82, ka = dark ? .42 : .5;
    for (var c = 0, o = 0; c < mist.length; c++, o += 4) {
      var a = mist[c] * ma, b = ink[c] * ka, s = a + b - a * b;
      if (s < .004) { d[o + 3] = 0; continue; }
      var w = b / s, z = 1 - w;
      d[o] = M.r * z + K.r * w; d[o + 1] = M.g * z + K.g * w; d[o + 2] = M.b * z + K.b * w; d[o + 3] = s * 255;
    }
    fctx.putImageData(fimg, 0, 0);
    ec.imageSmoothingQuality = "high"; ec.drawImage(fcan, 0, 0, GW * cs, GH * cs);
  }
  function drawEast() {
    ec.setTransform(dpr, 0, 0, dpr, 0, 0); ec.clearRect(0, 0, E.w, E.h);
    drawFluid();
    if (ptr.on && dark && ptr.x < E.w) { ec.globalAlpha = .55; ec.drawImage(lampS, ptr.x - 210, ptr.y - 210, 420, 420); ec.globalAlpha = 1; }
    if (!fontReady) return;
    drawLeaves(false); drawStrands(); drawLeaves(true);
  }

  // =====================================================================
  // TÂY
  // =====================================================================
  // Sao sáng của 12 cung [xích kinh (giờ), xích vĩ (độ), độ sáng 1-3] và các nét nối.
  var SIGNS = [
    [[2.83,27.3,2,2.12,23.5,3,1.91,20.8,2,1.89,19.3,1], "0-1-2-3"],
    [[4.60,16.5,3,4.48,15.9,1,4.33,15.6,2,4.38,17.5,1,4.48,19.2,2,5.44,28.6,3,5.63,21.1,2,4.01,12.5,1,3.41,9,1], "8-7-2-1-0-6 2-3-4-5"],
    [[7.58,31.9,3,7.76,28,3,6.63,16.4,2,6.38,22.5,2,6.73,25.1,2,6.25,22.5,1,7.34,22,2,7.07,20.6,1,7.19,30.2,1,7.74,24.4,1,7.60,26.9,1,7.30,16.5,1], "0-8-4-3-5 8-10-1 10-6-7-2 10-9 6-11"],
    [[8.97,11.9,2,8.74,18.2,2,8.72,21.5,2,8.78,28.8,2,8.28,9.2,3], "3-2-1-0 1-4"],
    [[10.14,12,3,10.12,16.8,2,10.33,19.8,3,10.28,23.4,2,9.88,26,2,9.76,23.8,2,11.24,20.5,2,11.24,15.4,2,11.82,14.6,3], "5-4-3-2-1-0-7-8-6-2 6-7"],
    [[13.42,-11.2,3,13.17,-5.5,1,12.69,-1.4,3,12.93,3.4,2,13.04,11,2,12.33,-.7,1,11.84,1.8,2,13.58,-.6,2,14.03,1.5,1,14.77,1.9,1,14.27,-6,1,14.72,-5.7,1], "6-5-2-1-0-10-11 2-3-4 3-7-8-9"],
    [[14.85,-16,3,15.28,-9.4,3,15.59,-14.8,2,15.07,-25.3,2,15.62,-28.1,1,15.64,-29.8,1], "3-0-1-2-0 2-4-5"],
    [[16.09,-19.8,2,16.01,-22.6,2,15.98,-26.1,2,16.35,-25.6,1,16.49,-26.4,3,16.6,-28.2,1,16.84,-34.3,2,16.87,-38,1,16.91,-42.4,1,17.2,-43.2,1,17.62,-43,2,17.79,-40.1,1,17.71,-39,2,17.56,-37.1,3], "0-1-2 1-3-4-5-6-7-8-9-10-11-12-13"],
    [[18.1,-30.4,2,18.35,-29.8,2,18.4,-34.4,3,18.47,-25.4,2,18.76,-27,1,18.92,-26.3,3,19.04,-29.9,2,19.12,-27.7,1], "0-1-2-0 1-3-4-1 4-5-7-6-4 6-2"],
    [[20.3,-12.5,2,20.35,-14.8,3,20.77,-25.3,1,20.86,-26.9,1,21.44,-22.4,2,21.78,-16.1,3,21.67,-16.7,2,21.37,-16.8,1,21.1,-17.2,1], "0-1-2-3-4-5-6-7-8-1"],
    [[20.79,-9.5,1,21.53,-5.6,3,22.1,-.3,3,22.36,-1.4,2,22.48,0,2,22.59,-.1,1,22.88,-7.6,2,22.91,-15.8,2,22.28,-7.8,1,22.11,-13.9,1,23.16,-21.2,1], "0-1-2-3-4-5 2-8-6-7-10 1-9"],
    [[2.03,2.8,2,1.52,15.3,3,1.76,9.2,1,1.05,7.9,1,.81,7.6,1,-.01,6.9,2,-.33,5.6,1,-.53,6.4,1,-.71,3.3,2,-.55,1.3,1,-.3,1.8,1,1.32,27.3,1,1.19,30.1,1,1.23,24.6,1], "12-11-13-1-2-0-3-4-5-6-7-8-9-10-6 13-12"]
  ].map(function (s) {
    var a = s[0], p = [], x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, dec = 0, i;
    for (i = 1; i < a.length; i += 3) dec += a[i]; dec /= a.length / 3;
    for (i = 0; i < a.length; i += 3) {      // nhìn từ mặt đất: xích kinh tăng về bên trái
      var x = -a[i] * 15 * Math.cos(dec * Math.PI / 180), y = -a[i + 1]; p.push({ x: x, y: y, m: a[i + 2], at: 9 });
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    var k = 2 / Math.hypot(x1 - x0, y1 - y0); p.forEach(function (q) { q.x = (q.x - (x0 + x1) / 2) * k; q.y = (q.y - (y0 + y1) / 2) * k; });
    var L = []; s[1].split(" ").forEach(function (c) { c = c.split("-"); for (var i = 1; i < c.length; i++) L.push([+c[i - 1], +c[i]]); });
    // thời điểm mỗi sao sáng lên = lúc nét vẽ chạm tới
    L.forEach(function (l, i) { p[l[0]].at = Math.min(p[l[0]].at, i / L.length); p[l[1]].at = Math.min(p[l[1]].at, (i + 1) / L.length); });
    return { p: p, l: L };
  });
  window.nntl = window.nntl || {}; window.nntl.signs = SIGNS; window.nntl.sunSign = sunSign;      // cards.js dùng lại
  function sunSign() {     // cung mặt trời hôm nay: nơi bánh xe bắt đầu
    var d = new Date(), k = (d.getMonth() + 1) * 100 + d.getDate(), s = [321, 420, 521, 621, 723, 823, 923, 1023, 1122, 1222, 120, 219];
    for (var i = 11; i >= 10; i--) if (k >= s[i] && k < 321) return i;
    if (k < 120) return 9;
    for (i = 9; i >= 0; i--) if (k >= s[i]) return i;
    return 0;
  }
  var W = { w: 0, h: 0, x0: 0, y0: 0 }, stars = [], starS, goldS, flareS, sign = sunSign(), rot = sign * 30, signT = 0, meteor = { on: false, next: 5 }, disc = { x: 0, y: 0, r: 0 };
  function makeFlare() {     // sao sáng nhất: bốn tia mảnh kiểu bản đồ khắc
    var s = canvas(96, 96), x = s.getContext("2d"), g, i; x.translate(48, 48);
    x.drawImage(starS, -24, -24);
    for (i = 0; i < 4; i++) {
      g = x.createLinearGradient(0, 0, 44, 0); g.addColorStop(0, rgba(C.star, dark ? .8 : .95)); g.addColorStop(1, rgba(C.star, 0));
      x.fillStyle = g; x.beginPath(); x.moveTo(0, -1.7); x.lineTo(44, 0); x.lineTo(0, 1.7); x.fill(); x.rotate(Math.PI / 2);
    }
    return s;
  }
  function buildStars() {
    stars = []; var n = Math.round(clamp(W.w * W.h / 4600, 50, 210) * (lowQ ? .6 : 1));
    for (var i = 0; i < n; i++) {
      var z = Math.pow(Math.random(), 1.8), x, y, tries = 0, ok;
      do {     // rải thưa đều để nét nối đẹp
        x = rnd(0, W.w); y = rnd(0, W.h); ok = true;
        for (var j = 0; j < stars.length && ok; j++) if (Math.abs(stars[j].bx - x) + Math.abs(stars[j].by - y) < 34) ok = false;
      } while (!ok && ++tries < 12);
      stars.push({ bx: x, by: y, x: x, y: y, z: z, s: 5 + z * 13, ph: rnd(0, TAU), sp: rnd(.5, 1.7), h: 0, big: z > .8, gold: Math.random() < .2 });
    }
  }
  function setSign(i) { sign = (i + 12) % 12; rot += 30; signT = -1.3; wheel.style.setProperty("--rot", rot + "deg"); }
  function lineSeg(a, b) { wc.moveTo(a.x, a.y); wc.lineTo(b.x, b.y); }

  function drawWest(t, dt) {
    wc.setTransform(dpr, 0, 0, dpr, 0, 0); wc.clearRect(0, 0, W.w, W.h);
    if (dark) wc.globalCompositeOperation = "lighter";
    var mx = ptr.x - W.x0, my = ptr.y - W.y0, on = ptr.on && mx > -40 && my > -40, R = small.matches ? 130 : 200, i, j, s;
    // quầng sáng con trỏ
    if (on) { wc.globalAlpha = dark ? .8 : .5; wc.drawImage(lampS, mx - 230, my - 230, 460, 460); }
    // tim bánh xe
    wc.globalAlpha = dark ? .5 : .35; var hr = disc.r * 1.5; wc.drawImage(lampS, disc.x - hr, disc.y - hr, hr * 2, hr * 2);

    for (i = 0; i < stars.length; i++) {
      s = stars[i]; var dep = 6 + s.z * 26;
      s.x = s.bx - par.x * dep; s.y = s.by - par.y * dep;
      var near = 0; if (on) { var dx = s.x - mx, dy = s.y - my; near = clamp(1 - Math.sqrt(dx * dx + dy * dy) / R, 0, 1); }
      s.h += (near - s.h) * Math.min(1, dt * (near > s.h ? 7 : 2.2));      // sáng nhanh, tắt chậm: để lại vệt chòm sao
      var tw = .55 + .45 * Math.sin(t * s.sp + s.ph), sz = s.s * (1 + s.h * .7);
      wc.globalAlpha = clamp((.32 + .5 * s.z) * tw + s.h * .8, 0, 1);
      if (s.big) { sz *= 2.3; wc.drawImage(flareS, s.x - sz / 2, s.y - sz / 2, sz, sz); }
      else wc.drawImage(s.gold || s.h > .25 ? goldS : starS, s.x - sz / 2, s.y - sz / 2, sz, sz);
    }
    // nối các sao đang "nóng" thành chòm
    wc.strokeStyle = C.link.css; wc.lineWidth = .9;
    for (i = 0; i < stars.length; i++) {
      s = stars[i]; if (s.h < .04) continue;
      for (j = i + 1; j < stars.length; j++) {
        var q = stars[j]; if (q.h < .04) continue;
        var d = Math.hypot(s.x - q.x, s.y - q.y); if (d > 112) continue;
        wc.globalAlpha = Math.min(.85, 2.2 * Math.sqrt(s.h * q.h) * (1 - d / 112)); wc.beginPath(); lineSeg(s, q); wc.stroke();
      }
      if (on && s.h > .45) { wc.globalAlpha = (s.h - .45) * .8; wc.beginPath(); wc.moveTo(mx, my); wc.lineTo(s.x, s.y); wc.stroke(); }
    }

    drawSign(dt); drawMeteor(t, dt);
    wc.globalAlpha = 1; wc.globalCompositeOperation = "source-over";
  }
  function drawSign(dt) {
    signT += dt; if (signT > 10.5 && !still.matches) setSign(sign + 1);
    var S = SIGNS[sign], pr = still.matches ? 1 : clamp(signT / 3, 0, 1), out = 1 - smooth(9.3, 10.4, signT), n = S.l.length, i;
    pr = pr * pr * (3 - 2 * pr);
    var k = disc.r * .74, ox = disc.x - par.x * 20, oy = disc.y - par.y * 20, P = S.p;
    // kim chỉ cung đang đọc ở đỉnh bánh xe
    wc.globalAlpha = .9; wc.fillStyle = C.link.css; var ty = disc.y - disc.r * 1.0 + 6; wc.beginPath(); wc.moveTo(disc.x + par.x * 4, ty - 12); wc.lineTo(disc.x - 5 + par.x * 4, ty); wc.lineTo(disc.x + 5 + par.x * 4, ty); wc.fill();
    if (pr <= 0) return;
    wc.lineWidth = 1.2; wc.strokeStyle = C.link.css; wc.globalAlpha = .75 * out; wc.beginPath();
    for (i = 0; i < n; i++) {
      var f = clamp(pr * n - i, 0, 1); if (!f) break;
      var a = P[S.l[i][0]], b = P[S.l[i][1]], ax = ox + a.x * k, ay = oy + a.y * k;
      wc.moveTo(ax, ay); wc.lineTo(ax + (b.x - a.x) * k * f, ay + (b.y - a.y) * k * f);
    }
    wc.stroke();
    for (i = 0; i < P.length; i++) {
      var g = still.matches ? 1 : clamp((pr - P[i].at) * n + .4, 0, 1); if (!g) continue;
      var z = (10 + P[i].m * 9) * (1 + .5 * Math.sin(g * Math.PI)); wc.globalAlpha = g * out;
      wc.drawImage(goldS, ox + P[i].x * k - z / 2, oy + P[i].y * k - z / 2, z, z);
      if (P[i].m === 3) { z *= 1.7; wc.globalAlpha *= .8; wc.drawImage(flareS, ox + P[i].x * k - z / 2, oy + P[i].y * k - z / 2, z, z); }
    }
  }
  function drawMeteor(t, dt) {
    var m = meteor;
    if (!m.on) { if (t < m.next || still.matches) return; m.on = true; m.p = 0; m.x = rnd(W.w * .35, W.w * 1.05); m.y = rnd(-20, W.h * .22); m.a = rnd(2.45, 2.75); m.L = rnd(260, 430); }
    m.p += dt / 1.15; if (m.p >= 1) { m.on = false; m.next = t + rnd(6, 13); return; }
    var e = 1 - Math.pow(1 - m.p, 2.2), hx = m.x + Math.cos(m.a) * m.L * e, hy = m.y + Math.sin(m.a) * m.L * e, tl = m.L * .42 * Math.sin(m.p * Math.PI);
    var tx = hx - Math.cos(m.a) * tl, tY = hy - Math.sin(m.a) * tl, g = wc.createLinearGradient(hx, hy, tx, tY);
    g.addColorStop(0, rgba(C.star, .95)); g.addColorStop(1, rgba(C.star, 0));
    wc.globalAlpha = Math.sin(m.p * Math.PI); wc.strokeStyle = g; wc.lineWidth = 1.6; wc.lineCap = "round"; wc.beginPath(); wc.moveTo(hx, hy); wc.lineTo(tx, tY); wc.stroke();
    wc.drawImage(starS, hx - 9, hy - 9, 18, 18);
  }

  // =====================================================================
  // Vòng lặp, kích thước, sự kiện
  // =====================================================================
  function resize() {
    heroBox = hero.getBoundingClientRect(); dpr = lowQ ? 1 : Math.min(2, window.devicePixelRatio || 1);
    [[eastC, E], [westC, W]].forEach(function (p) {
      p[1].w = p[0].clientWidth; p[1].h = p[0].clientHeight; p[0].width = Math.round(p[1].w * dpr); p[0].height = Math.round(p[1].h * dpr);
    });
    W.x0 = westC.getBoundingClientRect().left - heroBox.left; W.y0 = westC.getBoundingClientRect().top - heroBox.top;
    // tâm bánh xe trong toạ độ canvas (offset* bỏ qua transform nghiêng)
    disc.r = wheel.offsetWidth * .285; disc.x = wheel.offsetLeft + wheel.offsetWidth - westC.offsetLeft; disc.y = wheel.offsetTop - westC.offsetTop;
    makeSprites(); buildFluid(); buildStrands(); buildLeaves(); buildStars();
  }
  function parallax() {
    var x = par.x, y = par.y;
    layers[0].style.transform = "translate3d(" + -x * 8 + "px," + -y * 4 + "px,0)";
    layers[1].style.transform = "translate3d(" + -x * 18 + "px," + -y * 8 + "px,0)";
    layers[2].style.transform = "translate3d(" + -x * 34 + "px," + -y * 12 + "px,0)";
    wheel.style.transform = "perspective(1100px) rotateX(" + -y * 13 + "deg) rotateY(" + x * 13 + "deg)";
  }
  var raf = 0, last = 0, T = 0, acc = 0, odd = 0, visible = true, slow = 0, frames = 0, wall = 0, tier = 0, skip = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var real = (now - last) / 1000 || .016, dt = clamp(real, 0, .05); last = now; T += dt; wall += real;
    // máy yếu: đo theo thời gian THẬT (dt bị cắt ở 0,05s nên không dùng được). Bậc 1: hạ DPR + số sao. Bậc 2: vẽ mỗi 2 khung, vật lý vẫn chạy đủ.
    if (wall > 1.5 && tier < 2) { frames++; if (real > .024) slow++; if (frames === 40) { if (slow > 20) { tier++; root.dataset.lowq = ""; if (tier === 1) { lowQ = true; resize(); } } frames = slow = 0; } }
    // không có chuột (cảm ứng / rời trang): máy quay tự trôi
    var tx = ptr.on ? (ptr.x / heroBox.width - .5) * 2 : Math.sin(T * .23) * .55, ty = ptr.on ? (ptr.y / heroBox.height - .5) * 2 : Math.sin(T * .31 + 1) * .4, k = 1 - Math.exp(-dt * 2.6);
    par.x += (tx - par.x) * k; par.y += (ty - par.y) * k;
    acc = Math.min(acc + dt * 60, 3);
    if (acc >= 1) {      // vật lý bước cố định 60Hz, chất lỏng 30Hz
      var n = acc | 0; acc -= n;
      var vx = (ptr.x - ptr.ox) / n, vy = (ptr.y - ptr.oy) / n; ptr.ox = ptr.x; ptr.oy = ptr.y;
      ptr.vx = ptr.on ? ptr.vx * .5 + clamp(vx, -60, 60) * .5 : 0; ptr.vy = ptr.on ? ptr.vy * .5 + clamp(vy, -60, 60) * .5 : 0;
      while (n--) {
        stepStrands(T); stepLeaves(T); if ((odd ^= 1)) stepFluid(T);
        if (Math.random() < .006) { var s = strands[Math.random() * strands.length | 0], i = Math.random() * s.n | 0; if (s.g[i] >= 0 && s.a[i] >= 1) shed(s, i, 0, 0); }
      }
    }
    if (tier > 1 && (skip ^= 1)) return;
    parallax(); drawEast(); drawWest(T, dt);
  }
  function drawStill() {      // giảm chuyển động: một khung hình đã "chín"
    par.x = par.y = 0; ptr.on = false;
    for (var i = 0; i < 40; i++) stepFluid(i * .03);
    leaves.forEach(function (p) { p.f = rnd(-.7, .7); p.life = 60; });
    signT = 5; parallax(); drawEast(); drawWest(2, 0);
  }
  function play() {
    if (still.matches) { cancelAnimationFrame(raf); raf = 0; drawStill(); return; }
    var go = visible && !document.hidden;
    if (go && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  // ===== Màn mở cổng: ổ khoá thái cực xoay, hai cánh la kinh | hoàng đạo tách ra =====
  function intro() {
    delete root.dataset.intro;      // cờ boot.js đặt sớm để không nháy trang trước khi JS này tải xong
    if (still.matches || window.scrollY > 80 || location.hash || !hero.animate) return;
    hero.classList.add("intro"); signT = -1.6;
    var cur = $(".curtain"), key = cur.querySelector(".emblem"), home = $(".hero-center .emblem"), E1 = "cubic-bezier(.22,.8,.2,1)", GATE = "cubic-bezier(.7,0,.16,1)", all = [], done = false;
    var a = home.getBoundingClientRect(), dx = a.left + a.width / 2 - innerWidth / 2, dy = a.top + a.height / 2 - innerHeight / 2, sc = a.width / 96;
    function an(el, kf, o) { if (el) { o.fill = "both"; all.push(el.animate(kf, o)); } }
    an(key, [{ opacity: 0, transform: "scale(.5) rotate(-90deg)", easing: E1 }, { opacity: 1, transform: "scale(1.5) rotate(0deg)", offset: .4, easing: GATE }, { opacity: 1, transform: "translate(" + dx + "px," + dy + "px) scale(" + sc + ") rotate(360deg)" }], { duration: 2150 });
    an(cur.querySelector(".cl"), [{ transform: "none" }, { transform: "translateX(-101%)" }], { delay: 950, duration: 1250, easing: GATE });
    an(cur.querySelector(".cr"), [{ transform: "none" }, { transform: "translateX(101%)" }], { delay: 950, duration: 1250, easing: GATE });
    an(home, [{ opacity: 0 }, { opacity: 0 }], { duration: 2150 });
    an($("#hero-title"), [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], { delay: 1500, duration: 900, easing: E1 });
    ["#east", "#west"].forEach(function (s, g) {
      Array.prototype.forEach.call(document.querySelectorAll(s + " .half-copy>*"), function (n, i) { an(n, [{ opacity: 0, translate: "0 24px" }, { opacity: n.classList.contains("lede") ? .88 : 1, translate: "0 0" }], { delay: 1540 + i * 70 + g * 60, duration: 620, easing: E1 }); });
    });
    stampSeal(1750, all);
    setTimeout(function () { gust = .16; }, 1050);
    setTimeout(function () { var s = $(".seal"); if (s) splat(s.offsetLeft + 26, s.offsetTop + 26, 0, -.12, 3.4, .75, .3); }, 2050);      // mực toé quanh dấu
    function end() {
      if (done) return; done = true; hero.classList.remove("intro"); all.forEach(function (x) { x.cancel(); });
      removeEventListener("keydown", end); cur.removeEventListener("pointerdown", end);
    }
    addEventListener("keydown", end); cur.addEventListener("pointerdown", end);
    all[0].finished.then(function () { hero.classList.remove("intro"); }, function () {});
    Promise.all(all.map(function (x) { return x.finished; })).then(end, function () {});
    setTimeout(end, 4000);      // phòng khi tab ẩn làm animation treo
  }
  // con dấu nện xuống
  function stampSeal(delay, list) {
    var s = $(".seal"); if (!s || !s.animate) return;
    list.push(s.animate([{ opacity: 0, scale: 2.3, filter: "blur(5px)" }, { opacity: 1, scale: .93, filter: "blur(0)", offset: .55, easing: "ease-out" }, { scale: 1.03, offset: .75 }, { opacity: 1, scale: 1, filter: "blur(0)" }], { delay: delay, duration: 520, easing: "cubic-bezier(.6,0,.9,.4)", fill: "both" }));
  }

  // ===== Khởi động =====
  buildNoise(); resize(); intro();
  if (document.fonts && document.fonts.load) document.fonts.load('500 30px "HanSerif"', CHARS.join("")).then(ready, ready); else ready();
  function ready() { fontReady = true; makeSprites(); if (still.matches) drawStill(); }
  var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (eastC.clientWidth !== E.w || Math.abs(eastC.clientHeight - E.h) > 2) { resize(); play(); } }, 120); });
  addEventListener("themechange", function () { makeSprites(); if (still.matches) drawStill(); });
  hero.addEventListener("pointermove", onMove, { passive: true });
  hero.addEventListener("pointerdown", onMove, { passive: true });
  hero.addEventListener("pointerleave", onLeave);
  hero.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") onLeave(); });
  hero.addEventListener("pointercancel", onLeave);
  // bấm vào lòng bánh xe: xoay sang cung kế tiếp
  $("#west").addEventListener("click", function (e) {
    if (e.target.closest("a") || still.matches) return;
    var b = westC.getBoundingClientRect(); if (Math.hypot(e.clientX - b.left - disc.x, e.clientY - b.top - disc.y) < disc.r * 1.7) setSign(sign + 1);
  });
  document.addEventListener("visibilitychange", play);
  still.addEventListener("change", play);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { visible = es[es.length - 1].isIntersecting; play(); }).observe(hero);
  wheel.style.setProperty("--rot", rot + "deg");
  play();
})();
