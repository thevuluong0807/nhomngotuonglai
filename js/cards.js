// Minh hoạ động của 9 bộ môn. Mỗi thẻ một canvas; chỉ thẻ đang chọn (và thẻ vừa rời, đang lắng xuống) mới được vẽ lại.
// Mỗi hàm vẽ nhận: c (context, gốc ở giữa khung 232x230), a (0 nghỉ → 1 sống), t (giây từ lúc chọn), mx/my (-1..1), s (trạng thái riêng).
(function () {
  "use strict";
  var root = document.documentElement, cards = [], byEl = new Map(), P = {}, TAU = Math.PI * 2, PI = Math.PI;
  var still = matchMedia("(prefers-reduced-motion: reduce)"), swipe = matchMedia("(max-width:760px)");
  var sin = Math.sin, cos = Math.cos, abs = Math.abs;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function wrap(x) { return x - TAU * Math.round(x / TAU); }      // góc về [-π,π] để tháo xoay êm khi rời thẻ

  function palette() {
    var d = root.dataset.theme !== "light";
    P = d ? { ink: "#efe3c4", gold: "#d9b865", hi: "#fff0c4", red: "#d8513f", star: "#cfd4ff", paper: "#100f17", tarot: "#15153f", back: "#23236a", card: "#efe6d0", cink: "#201d33", cred: "#b0232d",
      el: { "木": "#5fa679", "火": "#d8513f", "土": "#c99a45", "金": "#d8d4c6", "水": "#5a8fc8" } }
      : { ink: "#2b251c", gold: "#94701f", hi: "#6b4a08", red: "#b3262e", star: "#26347c", paper: "#fbf6ea", tarot: "#fffaf0", back: "#2c3a7a", card: "#fffdf6", cink: "#23203a", cred: "#b3262e",
      el: { "木": "#3f7d55", "火": "#b3362a", "土": "#a5741c", "金": "#7d7b74", "水": "#2c5f98" } };
    P.dark = d; P.wheel = null;
    var im = new Image(); im.onload = function () {      // raster hoá một lần, tránh vẽ SVG mỗi khung
      var o = document.createElement("canvas"); o.width = o.height = 720; o.getContext("2d").drawImage(im, 0, 0, 720, 720); P.wheel = o; paintAll();
    };
    im.src = "assets/" + (d ? "dark" : "light") + "/hero-zodiac.svg";
  }

  // ----- nét vẽ dùng chung -----
  function line(c, x0, y0, x1, y1) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); }
  function pen(c, col, w, al) { c.strokeStyle = col; c.lineWidth = w; c.globalAlpha = al; }
  function dot(c, x, y, r, col, al) { c.fillStyle = col; c.globalAlpha = al; circ(c, x, y, r); c.fill(); }
  function glow(c, x, y, r, col, al) { if (al <= 0) return; var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + "00"); c.fillStyle = g; c.globalAlpha = al; circ(c, x, y, r); c.fill(); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function text(c, s, x, y, px, col, al, han) { c.font = "500 " + px + 'px "' + (han ? "HanSerif" : "Cormorant Garamond") + '",serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = col; c.globalAlpha = al;
    if (!han) { var m = c.measureText(s); y += (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; }      // số kiểu cổ cao thấp khác nhau: canh theo nét thật
    c.fillText(s, x, y); }
  function star(c, x, y, r, n, k, col, al, rot) { c.beginPath(); for (var i = 0; i < n * 2; i++) { var q = i % 2 ? r * k : r, g = i * PI / n - PI / 2 + (rot || 0); c.lineTo(x + q * cos(g), y + q * sin(g)); } c.closePath(); c.fillStyle = col; c.globalAlpha = al; c.fill(); }
  // vẽ dần một đường: k 0..1
  function trace(c, len, k, f) { c.setLineDash([len, len]); c.lineDashOffset = len * (1 - k); c.beginPath(); f(c); c.stroke(); c.setLineDash([]); }

  var ART = {
    // Lá số 12 cung: con trỏ chọn cung Mệnh, tam hợp (+4,+8) và xung chiếu (+6) sáng lên nối nhau
    tuvi: function (c, a, t, mx, my, s) {
      var S = 46, i, k; s.h = s.h || new Float32Array(12);
      if (!s.p) { s.p = []; for (i = 0; i < 12; i++) { var q = i < 4 ? [i, 0] : i < 6 ? [3, i - 3] : i < 10 ? [9 - i, 3] : [0, 12 - i]; s.p.push([(q[0] - 1.5) * S, (q[1] - 1.5) * S]); } s.sel = 0; s.k = 1; }
      var sel = s.auto ? Math.floor(t / 1.5) % 12 : s.sel, best = -9;
      if (!s.auto) for (i = 0; i < 12; i++) { var v = (s.p[i][0] * mx + s.p[i][1] * my) / Math.hypot(s.p[i][0], s.p[i][1]); if (v > best + 1e-6) { best = v; sel = i; } }
      if (sel !== s.sel) { s.sel = sel; s.k = 0; } s.k = Math.min(1, s.k + s.dt * 2.4);
      for (i = 0; i < 12; i++) {
        k = (i - sel + 12) % 12; k = k === 0 ? 1 : k === 4 || k === 8 || k === 6 ? .5 : 0; s.h[i] += (k * a - s.h[i]) * Math.min(1, s.dt * 9);
        var x = s.p[i][0], y = s.p[i][1]; c.fillStyle = P.gold; c.globalAlpha = .05 + s.h[i] * .3; rr(c, x - S / 2 + 2, y - S / 2 + 2, S - 4, S - 4, 3); c.fill();
        pen(c, P.gold, 1, .4 + .6 * s.h[i]); c.stroke();
        for (var j = 0; j < 1 + i * 7 % 3; j++) {      // sao trong cung
          var sx = x - 11 + (i * 13 + j * 17) % 23, sy = y - 10 + (i * 7 + j * 11) % 21, tw = 1 + .3 * a * sin(t * 3 + i + j * 2);
          star(c, sx, sy, (j ? 3 : 4.6) * tw + s.h[i] * 2.4, 4, .28, s.h[i] > .3 ? P.hi : P.ink, .5 + .5 * s.h[i]);
        }
      }
      c.lineCap = "round"; pen(c, P.hi, 1.3, a * .9);
      var m = s.p[sel], kk = sm(s.k); [4, 8, 6].forEach(function (o) { var n = s.p[(sel + o) % 12]; line(c, m[0], m[1], mix(m[0], n[0], kk), mix(m[1], n[1], kk)); });
      if (kk > .5) { var A = s.p[(sel + 4) % 12], B = s.p[(sel + 8) % 12]; c.globalAlpha = a * (kk - .5) * 1.4; line(c, A[0], A[1], B[0], B[1]); }
      c.save(); c.rotate(wrap(t * .5) * a); c.scale(1 + a * .06, 1 + a * .06); taiji(c, 27); c.restore();
    },
    // Tứ trụ trồi lên lần lượt; ngũ hành quay quanh chân trụ
    batu: function (c, a, t, mx, my, s) {
      var E = ["木", "火", "土", "金", "水"], T = [["木", "火"], ["土", "金"], ["水", "木"], ["火", "土"]], i, orbs = []; s.l = s.l || [0, 0, 0, 0];
      for (i = 0; i < 5; i++) { var g = i * TAU / 5 - PI / 2 + wrap(t * .7) * a; orbs.push([cos(g) * 98, 72 + sin(g) * 25, sin(g), E[i]]); }
      pen(c, P.gold, 1, .45); c.beginPath(); c.ellipse(0, 72, 98, 25, 0, 0, TAU); c.stroke();
      c.globalAlpha = .22 + .4 * a; c.beginPath(); for (i = 0; i <= 5; i++) { var q = orbs[i * 2 % 5]; c.lineTo(q[0], q[1]); } c.stroke();      // vòng tương khắc (sao năm cánh)
      function orb(o) { var r = 10 + o[2] * 2.5; glow(c, o[0], o[1], r * 2.6, P.el[o[3]], .4 * a); dot(c, o[0], o[1], r, P.paper, 1); dot(c, o[0], o[1], r, P.el[o[3]], .3 + .5 * a); pen(c, P.el[o[3]], 1.1, 1); circ(c, o[0], o[1], r); c.stroke(); text(c, o[3], o[0], o[1] + .5, r * 1.15, a > .5 && !P.dark ? "#fff" : P.ink, .9, true); }
      orbs.forEach(function (o) { if (o[2] < 0) orb(o); });
      for (i = 0; i < 4; i++) {
        var x = -66 + i * 44, near = s.auto ? (Math.floor(t / 1.1) % 4 === i ? 1 : 0) : clamp(1 - abs(mx * 98 - x) / 34, 0, 1); s.l[i] += (near * a - s.l[i]) * Math.min(1, s.dt * 8);
        var up = sm(Math.min(t * 1.5 - i * .3, 1)) * a, y = 60 - [104, 116, 110, 100][i] * mix(.82, 1.12, up) - s.l[i] * 12, h = 50;
        if (s.l[i] > .02) glow(c, x, y + 50, 60, P.gold, s.l[i] * .4);
        pen(c, P.ink, 1.2, .55 + .45 * up); c.beginPath(); c.moveTo(x - 21, y - 5); c.quadraticCurveTo(x, y - 11, x + 21, y - 5); c.stroke();
        for (var j = 0; j < 2; j++) {
          var e = T[i][j], yy = y + j * (h + 4); c.fillStyle = P.paper; c.globalAlpha = 1; rr(c, x - 17, yy, 34, h, 3); c.fill();
          c.fillStyle = P.el[e]; c.globalAlpha = .1 + .75 * up; c.fill(); pen(c, up > .5 ? P.el[e] : P.ink, 1.1, .6 + .4 * up); c.stroke();
          text(c, e, x, yy + h / 2, 22, up > .5 ? (P.dark ? "#14121c" : "#fffaf0") : P.ink, .55 + .45 * up, true);
        }
      }
      orbs.forEach(function (o) { if (o[2] >= 0) orb(o); });
    },
    // Ba đồng xu tung, sáu hào lật từ dưới lên thành quẻ khác
    kinhdich: function (c, a, t, mx, my, s) {
      if (!s.cur) { s.cur = [1, 0, 1, 1, 0, 1]; s.next = [1, 1, 1, 0, 0, 0]; s.n = 0; }
      var CY = 5, n = Math.floor(t / CY), u = t % CY, i; if (t === 0) s.n = 0;
      if (n > s.n) { s.n = n; s.cur = s.next; s.next = s.cur.map(function () { return Math.random() < .5 ? 1 : 0; }); if (s.next.join() === s.cur.join()) s.next[2] ^= 1; }
      for (i = 0; i < 6; i++) {
        var p = sm((u - .25 - i * .5) / .5); p = mix(Math.round(p), p, a);
        var v = p < .5 ? s.cur[i] : s.next[i], k = Math.max(.06, abs(cos(p * PI))), y = 34 - i * 21, w = 66 + a * 6, hot = 1 - abs(p - .5) * 2, H = 9 * k, dx = mx * a * (i - 2.5) * 1.6;
        if (hot > .02) glow(c, dx, y, 78, P.gold, hot * .5);
        c.fillStyle = hot > .1 ? P.red : a > .5 ? P.hi : P.ink; c.globalAlpha = .82 + .18 * a;
        if (v) { rr(c, dx - w, y - H / 2, w * 2, H, H / 2 * .5); c.fill(); }
        else { rr(c, dx - w, y - H / 2, w - 11, H, H / 2 * .5); c.fill(); rr(c, dx + 11, y - H / 2, w - 11, H, H / 2 * .5); c.fill(); }
      }
      for (i = 0; i < 3; i++) {      // đồng xu lỗ vuông
        var beat = u < 3.2 ? 1 : 0, ph = (u * 2 - .1) % 1, sp = beat * a * ph * PI * 4 + i * a * .3 * beat, kx = cos(sp), R = 17, X = -46 + i * 46, Y = 82 - beat * a * abs(sin(ph * PI)) * (15 + i * 3);
        c.save(); c.translate(X, Y); c.scale(Math.max(.1, abs(kx)), 1); dot(c, 0, 0, R, P.gold, .16 + .2 * a); pen(c, P.gold, 1.5, .95); circ(c, 0, 0, R); c.stroke(); c.lineWidth = .8; circ(c, 0, 0, R - 3); c.stroke();
        c.fillStyle = P.paper; c.globalAlpha = 1; c.fillRect(-4.5, -4.5, 9, 9); pen(c, P.gold, 1.3, 1); c.strokeRect(-4.5, -4.5, 9, 9);
        if (kx > 0) for (var q = 0; q < 4; q++) { c.rotate(PI / 2); line(c, -2.5, -9.5, 2.5, -9.5); } c.restore();
      }
    },
    // La kinh: kim dao động có quán tính rồi chỉ theo con trỏ, các vành xoay ngược nhau
    phongthuy: function (c, a, t, mx, my, s) {
      var i, k, tg = s.auto ? sin(t * .6) * 2 : Math.atan2(mx, -my); s.w = s.w || 0; s.v = s.v || 0;
      if (t === 0) { s.w = 0; s.v = 6; } var dt = Math.min(s.dt, .033); s.v += (wrap(tg * (a > .5 ? 1 : 0) - s.w) * 46 - s.v * 3.6) * dt; s.w += s.v * dt;
      pen(c, P.ink, 1.1, .5); rr(c, -103, -103, 206, 206, 10); c.stroke(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { dot(c, q[0] * 91, q[1] * 91, 2.4, P.gold, .8); });
      c.fillStyle = P.gold; c.globalAlpha = .06 + .06 * a; circ(c, 0, 0, 97); c.fill();
      c.save(); c.rotate(wrap(sin(t * .35) * 1.2 + t * .12) * a); pen(c, P.gold, 1.4, .95); circ(c, 0, 0, 97); c.stroke(); c.lineWidth = .8; circ(c, 0, 0, 84); c.stroke();
      c.beginPath(); for (i = 0; i < 72; i++) { k = i * TAU / 72; var l = i % 3 ? 4 : i % 9 ? 8 : 13; c.moveTo(97 * sin(k), -97 * cos(k)); c.lineTo((97 - l) * sin(k), -(97 - l) * cos(k)); } c.globalAlpha = .75; c.stroke(); c.restore();
      // tám quẻ Tiên Thiên: Càn trên, ngược chiều kim đồng hồ tới Chấn; Tốn → Khôn theo chiều kim đồng hồ
      c.save(); c.rotate(-wrap(sin(t * .3) * .9 + t * .16) * a);
      for (i = 0; i < 8; i++) { var val = [7, 3, 2, 1, 0, 4, 5, 6][i]; c.save(); c.rotate(i * TAU / 8); pen(c, P.ink, 2.4, .65 + .35 * a); for (k = 0; k < 3; k++) { var y = -58 - k * 7; if (val >> (2 - k) & 1) line(c, -11, y, 11, y); else { line(c, -11, y, -3, y); line(c, 3, y, 11, y); } } c.restore(); }
      c.restore(); pen(c, P.gold, 1, .8); circ(c, 0, 0, 48); c.stroke();
      pen(c, P.red, .8, .35 + .3 * a); line(c, -97, 0, 97, 0); line(c, 0, -97, 0, 97);      // thiên tâm thập đạo
      glow(c, 0, 0, 46, P.gold, .22 * a); c.save(); c.rotate(s.w * Math.min(1, a * 1.4));
      c.globalAlpha = 1; c.fillStyle = P.red; c.beginPath(); c.moveTo(0, -42); c.lineTo(6, 0); c.lineTo(-6, 0); c.fill(); c.fillStyle = P.ink; c.beginPath(); c.moveTo(0, 42); c.lineTo(6, 0); c.lineTo(-6, 0); c.fill(); c.restore();
      dot(c, 0, 0, 5, P.paper, 1); pen(c, P.gold, 1.4, 1); circ(c, 0, 0, 5); c.stroke();
    },
    // Gương mặt nhìn theo con trỏ, tam đình + các cung trên mặt; bàn tay hiện dần đường chỉ tay
    nhantuong: function (c, a, t, mx, my, s) {
      var k = Math.min(a, sm(t * .8)), i; c.lineCap = c.lineJoin = "round";
      c.save(); c.translate(-40, -6);
      pen(c, P.ink, 1.5, .85); c.beginPath(); c.moveTo(-41, -30); c.bezierCurveTo(-42, -92, 42, -92, 41, -30); c.bezierCurveTo(41, 12, 30, 44, 0, 58); c.bezierCurveTo(-30, 44, -41, 12, -41, -30); c.stroke();
      c.lineWidth = 1.2; c.beginPath(); c.moveTo(-41, -20); c.bezierCurveTo(-54, -28, -52, 12, -38, 10); c.moveTo(41, -20); c.bezierCurveTo(54, -28, 52, 12, 38, 10); c.stroke();
      c.beginPath(); c.moveTo(-41, -34); c.bezierCurveTo(-34, -58, -14, -62, 0, -66); c.bezierCurveTo(14, -62, 34, -58, 41, -34); c.moveTo(-14, -76); c.bezierCurveTo(-18, -98, 18, -98, 14, -76); c.stroke();
      c.beginPath(); c.moveTo(-31, -25); c.quadraticCurveTo(-19, -35, -7, -27); c.moveTo(31, -25); c.quadraticCurveTo(19, -35, 7, -27); c.lineWidth = 2; c.stroke();
      c.lineWidth = 1.3; c.beginPath(); c.moveTo(-4, -20); c.bezierCurveTo(-4, -2, -9, 6, -9, 12); c.quadraticCurveTo(-5, 18, 0, 17); c.quadraticCurveTo(5, 18, 9, 12); c.stroke();
      c.beginPath(); c.moveTo(-14, 32); c.quadraticCurveTo(-5, 27, 0, 30); c.quadraticCurveTo(5, 27, 14, 32); c.quadraticCurveTo(0, 42, -14, 32); c.moveTo(-14, 32); c.quadraticCurveTo(0, 35, 14, 32); c.stroke();
      var open = mix(.42, 1, k) * (a > .5 && t % 4 > 3.85 ? .15 : 1);      // mắt khép hờ → mở, thỉnh thoảng chớp
      [-19, 19].forEach(function (x) {
        c.save(); c.beginPath(); c.moveTo(x - 12, -13); c.quadraticCurveTo(x, -13 - 11 * open, x + 12, -13); c.quadraticCurveTo(x, -13 + 9 * open, x - 12, -13); c.closePath(); pen(c, P.ink, 1.4, 1); c.stroke(); c.clip();
        var ex = x + mx * 5 * k, ey = -13 + my * 2.4 * k; dot(c, ex, ey, 5, P.gold, .9); dot(c, ex, ey, 2.4, P.ink, 1); c.restore();
      });
      if (k > .01) {
        pen(c, P.gold, .9, k * .85); c.setLineDash([3, 3]); [-64, -28, 14, 58].forEach(function (y) { line(c, -58 * k, y, 58 * k, y); }); c.setLineDash([]);
        [[0, -54], [0, -28], [0, 9], [-28, 4], [28, 4], [0, 47], [-27, -44], [27, -44]].forEach(function (q, i) { var on = sm(t * 1.6 - .3 - i * .22) * a, pu = 1 + .25 * sin(t * 2.4 - i * .8); glow(c, q[0], q[1], 9, P.gold, on * .55); star(c, q[0], q[1], 4.2 * pu, 4, .3, P.hi, on); });
      }
      c.restore();
      // bàn tay: hợp các nét dày rồi khoét ruột để được đường viền liền
      var o = s.hand; if (!o || s.handC !== P.ink) { o = s.hand = hand(); s.handC = P.ink; }
      c.save(); c.translate(56, 30); c.rotate(.07 - a * .05 + mx * a * .05); c.globalAlpha = .9; c.drawImage(o, -55, -80, 110, 150);
      var L = [[90, function (c) { c.moveTo(25, 8); c.bezierCurveTo(12, 16, -8, 12, -12, -5); }], [90, function (c) { c.moveTo(-23, 10); c.bezierCurveTo(-6, 10, 10, 20, 21, 30); }], [90, function (c) { c.moveTo(-23, 7); c.bezierCurveTo(-2, 6, 2, 28, -6, 50); }], [70, function (c) { c.moveTo(4, 48); c.bezierCurveTo(8, 34, 5, 20, 7, 4); }]];
      for (i = 0; i < 4; i++) { pen(c, P.ink, 1, .35); if (i < 3) { c.beginPath(); L[i][1](c); c.stroke(); } pen(c, i === 2 ? P.red : P.gold, 2, a); if (a > .01) trace(c, L[i][0], sm(t * .9 - .2 - i * .35), L[i][1]); }
      c.restore();
    },
    // Ba lá úp xoè ra rồi lần lượt lật: Ngôi sao XVII, Mặt trời XIX, Mặt trăng XVIII
    tarot: function (c, a, t, mx, my, s) {
      s.l = s.l || [0, 0, 0]; c.scale(1.12, 1.12);
      [0, 2, 1].forEach(function (i) {
        var o = i - 1, near = s.auto ? (Math.floor(t / 1.4) % 3 === i ? 1 : 0) : clamp(1.3 - abs(mx * 100 - o * 66) / 34, 0, 1); s.l[i] += (near * a - s.l[i]) * Math.min(1, s.dt * 7);
        var p = sm(t * 1.25 - .3 - [0, 1, 2][i] * .38) * a, x = o * mix(20, 70, a), y = mix(abs(o) * 5, abs(o) * 9, a) - s.l[i] * 13 - (i === 1 ? 4 : 0), k = cos(p * PI);
        c.save(); c.translate(x, y); c.rotate(o * mix(.13, .1, a)); c.scale((abs(k) < .03 ? .03 : abs(k)) * (1 + s.l[i] * .06), 1 + s.l[i] * .06);
        if (s.l[i] > .02) glow(c, 0, 0, 84, P.gold, s.l[i] * .35);
        c.fillStyle = k > 0 ? P.back : P.tarot; c.globalAlpha = 1; rr(c, -32, -56, 64, 112, 6); c.fill(); pen(c, P.gold, 1.3, 1); c.stroke(); c.lineWidth = .7; rr(c, -28, -52, 56, 104, 4); c.stroke();
        if (k > 0) tarotBack(c); else FACE[i](c, t, a); c.restore();
      });
    },
    // Quạt bài đủ bốn chất và lá hình; con trỏ rút từng lá lên
    baibai: function (c, a, t, mx, my, s) {
      var D = [["10", "d"], ["J", "c"], ["Q", "h"], ["A", "s"], ["K", "d"], ["9", "c"], ["7", "h"]], N = D.length, i, step = mix(.105, .205, sm(a)); s.l = s.l || new Float32Array(N);
      var f = s.auto ? (sin(t * .8) * .5 + .5) * (N - 1) : (Math.atan2(mx * 105, 150) / .205) + (N - 1) / 2; f = clamp(Math.round(f), 0, N - 1);
      for (i = 0; i < N; i++) {
        s.l[i] += ((i === f ? a : 0) - s.l[i]) * Math.min(1, s.dt * 9); var g = (i - (N - 1) / 2) * step;
        c.save(); c.translate(0, 134); c.rotate(g + sin(t * 1.4 + i * .5) * .008 * a); c.translate(0, -146 - s.l[i] * 22 - a * 6);
        if (s.l[i] > .02) glow(c, 0, 0, 78, P.gold, s.l[i] * .4);
        c.fillStyle = P.card; c.globalAlpha = 1; rr(c, -31, -46, 62, 92, 5); c.fill(); pen(c, P.cink, .8, .45); c.stroke();
        var col = D[i][1] === "h" || D[i][1] === "d" ? P.cred : P.cink; text(c, D[i][0], -22, -34, 16, col, 1); suit(c, D[i][1], -22, -20, 5, col);
        c.save(); c.rotate(PI); text(c, D[i][0], -22, -34, 16, col, 1); suit(c, D[i][1], -22, -20, 5, col); c.restore();
        if ("JQK".indexOf(D[i][0]) >= 0) { pen(c, col, .8, .5); c.strokeRect(-13, -28, 26, 56); crown(c, D[i][0], col); suit(c, D[i][1], 0, 10, 10, col); } else suit(c, D[i][1], 0, 1, 17, col);
        c.restore();
      }
    },
    // Chín số trên đồ hình cửu giác; tụ về tâm thành số chủ đạo
    thanso: function (c, a, t, mx, my, s) {
      var R = 88, CY = 5.4, u = t % CY, i, rot = wrap(t * .28) * a, V = [7, 11, 3, 22, 5, 9, 33, 1, 8], q = [], n = Math.floor(t / CY);
      function pt(i) { var g = i * TAU / 9 + rot; return [sin(g) * R, -cos(g) * R]; }
      pen(c, P.gold, 1, .5 + .3 * a); circ(c, 0, 0, R); c.stroke(); c.globalAlpha *= .5; circ(c, 0, 0, 104); c.stroke();
      for (i = 0; i < 36; i++) { var z = i * TAU / 36 - rot * 1.6; dot(c, 104 * sin(z), 104 * cos(z), i % 4 ? .8 : 1.8, P.gold, .7); }
      var out = sm((u - 1.5) / 1.1) * (1 - sm((u - 4.5) / .7)) * a;
      pen(c, P.star, 1, (.38 + .4 * a) * (1 - out * .75)); [[1, 4, 2, 8, 5, 7, 1], [3, 6, 9, 3]].forEach(function (l) { c.beginPath(); l.forEach(function (d) { var p = pt(d); c.lineTo(p[0], p[1]); }); c.stroke(); });
      for (i = 1; i <= 9; i++) {
        var k = sm((u - 1.4 - i * .09) / .75) * (1 - sm((u - 4.5) / .7)) * a, p = pt(i), sw = k * 1.5, x = (p[0] * cos(sw) - p[1] * sin(sw)) * (1 - k), y = (p[0] * sin(sw) + p[1] * cos(sw)) * (1 - k), near = clamp(1 - Math.hypot(mx * 100 - x, my * 100 - y) / 46, 0, 1) * a;
        glow(c, x, y, 24, P.gold, near * .6 + k * (1 - k) * 2); dot(c, x, y, 13.5 + near * 3, P.paper, (1 - k) * .92); pen(c, P.gold, 1, (1 - k) * .75); circ(c, x, y, 13.5 + near * 3); c.stroke();
        text(c, i, x, y + 1, 19 + near * 6, near > .3 ? P.hi : P.ink, 1 - k * k);
      }
      if (out > .3) { var g = (out - .3) / .7, w = clamp((u - 2.5) / 1.4, 0, 1); glow(c, 0, 0, 74, P.gold, g * .55); pen(c, P.gold, 1.2, (1 - w) * g); circ(c, 0, 0, 20 + w * 66); c.stroke(); text(c, V[n % 9], 0, 4, 84 * mix(.6, 1, sm(g)), P.hi, g); }
    },
    // Vành hoàng đạo xoay từng cung, chòm sao của cung đó tự vẽ nét
    hoangdao: function (c, a, t, mx, my, s) {
      var G = window.nntl && window.nntl.signs; if (!G) return; if (s.b == null) { s.b = window.nntl.sunSign(); s.d = []; for (var j = 0; j < 26; j++) s.d.push([(j * 73 % 232) - 116, (j * 127 % 200) - 108, .25 + (j * 37 % 10) / 14]); }
      var CY = 5, n = Math.floor(t / CY), u = t % CY, S = G[(s.b + n) % 12], i, pr = Math.max(sm(u / 2.6), 1 - a * 1.0), out = 1 - sm((u - 4.4) / .5) * a, K = 66, ox = -mx * 7 * a, oy = 14 - my * 6 * a;
      s.d.forEach(function (d, i) { dot(c, d[0] - mx * 14 * d[2] * a, d[1] - my * 10 * d[2] * a, d[2] * 1.5, P.star, (.35 + .4 * d[2]) * (1 - .5 * a * (.5 + .5 * sin(t * 2.6 + i * 2)))); });
      if (P.wheel) { var e = sm((u - (n ? 0 : 9)) / 1.2), r = (s.b + n - (n ? 1 - e : 0)) * PI / 6; c.save(); c.translate(0, 34); c.rotate(r + mx * .06 * a); c.globalAlpha = .55 + .4 * a; c.drawImage(P.wheel, -140, -140, 280, 280); c.restore(); }
      glow(c, 0, oy, 88, P.dark ? "#4757d6" : "#aab4e6", .35 * a); c.lineCap = "round"; pen(c, P.gold, 1.4, (.7 + .3 * a) * out); c.beginPath();
      var m = S.l.length; for (i = 0; i < m; i++) { var f = clamp(pr * m - i, 0, 1); if (!f) break; var A = S.p[S.l[i][0]], B = S.p[S.l[i][1]]; c.moveTo(ox + A.x * K, oy + A.y * K); c.lineTo(ox + mix(A.x, B.x, f) * K, oy + mix(A.y, B.y, f) * K); } c.stroke();
      S.p.forEach(function (q, i) { var g = clamp((pr - q.at) * m + .4, 0, 1) * out; if (!g) return; var x = ox + q.x * K, y = oy + q.y * K, z = 1.8 + q.m * 1.5; glow(c, x, y, z * 4, P.gold, g * (.25 + .4 * a)); star(c, x, y, z * 1.7 * (1 + .18 * a * sin(t * 4 + i)), 4, .32, P.dark ? P.hi : P.star, g); });
    }
  };

  function taiji(c, r) {
    c.globalAlpha = 1; c.fillStyle = P.dark ? P.ink : "#fffaf0"; circ(c, 0, 0, r); c.fill(); c.fillStyle = P.dark ? "#14121c" : P.ink;
    c.beginPath(); c.arc(0, 0, r, PI / 2, PI * 1.5); c.arc(0, -r / 2, r / 2, -PI / 2, PI / 2); c.arc(0, r / 2, r / 2, -PI / 2, PI / 2, true); c.fill();
    dot(c, 0, r / 2, r / 7, P.dark ? "#14121c" : P.ink, 1); dot(c, 0, -r / 2, r / 7, P.dark ? P.ink : "#fffaf0", 1); pen(c, P.gold, 1.3, 1); circ(c, 0, 0, r + 1.5); c.stroke();
  }
  function hand() {
    var k = 3, o = document.createElement("canvas"), F = [[-16, 0, -21, -42, 11], [-5, -4, -6, -56, 11.5], [7, -3, 9, -50, 11.5], [18, 2, 23, -34, 10], [-14, 36, -39, 8, 12]];
    o.width = 110 * k; o.height = 150 * k; var c = o.getContext("2d"); c.scale(k, k); c.translate(55, 80); c.lineCap = c.lineJoin = "round";
    function pass(d) {
      F.forEach(function (f) { c.lineWidth = f[4] + d; line(c, f[0], f[1], f[2], f[3]); }); c.lineWidth = 12 + d;
      c.beginPath(); c.moveTo(-17, 4); c.lineTo(19, 4); c.bezierCurveTo(24, 26, 18, 44, 13, 60); c.lineTo(-11, 60); c.bezierCurveTo(-14, 46, -20, 30, -17, 4); c.closePath(); c.stroke(); c.fill();
    }
    c.strokeStyle = c.fillStyle = P.ink; pass(2.6); c.globalCompositeOperation = "destination-out"; pass(0);
    c.fillRect(-30, 58, 60, 20);      // cổ tay để hở
    return o;
  }
  function tarotBack(c) {
    c.save(); rr(c, -28, -52, 56, 104, 4); c.clip(); pen(c, "#e6c878", .6, .5); for (var i = -8; i < 9; i++) { line(c, i * 14 - 60, -60, i * 14 + 60, 60); line(c, i * 14 + 60, -60, i * 14 - 60, 60); } c.restore();
    dot(c, 0, 0, 15, P.back, 1); pen(c, "#e6c878", 1.1, 1); circ(c, 0, 0, 15); c.stroke(); star(c, 0, 0, 11, 8, .45, "#e6c878", 1);
  }
  var FACE = [
    function (c, t) { text(c, "XVII", 0, -42, 11, P.star, .9); star(c, 0, -10, 21, 8, .42, P.gold, 1, sin(t * .7) * .15); for (var i = 0; i < 7; i++) star(c, [-20, 20, -22, 22, -12, 13, 0][i], [-28, -26, 4, 6, 20, 19, 30][i], 3.6 + sin(t * 3 + i * 2), 4, .3, P.star, .9); pen(c, P.star, 1, .7); for (i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-22, 39 + i * 6); c.bezierCurveTo(-10, 34 + i * 6, 8, 45 + i * 6, 22, 39 + i * 6); c.stroke(); } },
    function (c, t) { text(c, "XIX", 0, -42, 11, P.star, .9); c.save(); c.rotate(t * .25); for (var i = 0; i < 16; i++) { c.rotate(TAU / 16); c.fillStyle = P.gold; c.globalAlpha = 1; c.beginPath(); if (i % 2) { c.moveTo(-1.2, -15); c.lineTo(0, -26); c.lineTo(1.2, -15); } else { c.moveTo(-3, -15); c.lineTo(0, -30); c.lineTo(3, -15); } c.fill(); } c.restore(); dot(c, 0, 0, 13, P.gold, 1); dot(c, 0, 0, 10.5, P.tarot, 1); pen(c, P.gold, 1.1, 1); c.beginPath(); c.arc(-4, -1.5, 2, PI, TAU); c.moveTo(6, -1.5); c.arc(4, -1.5, 2, PI, TAU); c.moveTo(4, 3.5); c.arc(0, 3, 4, .2, PI - .2); c.stroke(); pen(c, P.star, 1, .7); c.beginPath(); c.moveTo(-24, 45); c.quadraticCurveTo(0, 34, 24, 45); c.stroke(); },
    function (c, t) { text(c, "XVIII", 0, -42, 11, P.star, .9); glow(c, 0, -12, 30, P.gold, .35); dot(c, 0, -12, 16, P.gold, 1); dot(c, 6, -15, 13.5, P.tarot, 1); for (var i = 0; i < 6; i++) { var y = (t * 9 + i * 9) % 26; dot(c, -20 + i * 8, 10 + y * .7, 1.4, P.gold, sin(y / 26 * PI)); } pen(c, P.star, 1.1, .85); c.strokeRect(-23, 20, 9, 28); c.strokeRect(14, 20, 9, 28); c.beginPath(); c.moveTo(-4, 48); c.bezierCurveTo(8, 40, -8, 32, 0, 24); c.moveTo(6, 48); c.bezierCurveTo(14, 40, -4, 32, 2, 24); c.stroke(); }
  ];
  function suit(c, k, x, y, r, col) {
    c.save(); c.translate(x, y); c.scale(r, r); c.fillStyle = col; c.globalAlpha = 1; c.beginPath();
    if (k === "d") { c.moveTo(0, -1.1); c.quadraticCurveTo(.3, -.45, .8, 0); c.quadraticCurveTo(.3, .45, 0, 1.1); c.quadraticCurveTo(-.3, .45, -.8, 0); c.quadraticCurveTo(-.3, -.45, 0, -1.1); }
    else if (k === "c") { [[0, -.48], [-.5, .22], [.5, .22]].forEach(function (p) { c.moveTo(p[0] + .46, p[1]); c.arc(p[0], p[1], .46, 0, TAU); }); }
    else { if (k === "s") c.scale(1, -1); var o = k === "s" ? .12 : 0; c.moveTo(0, .95 + o); c.bezierCurveTo(-.5, .45, -1, .1, -1, -.38); c.bezierCurveTo(-1, -1, -.2, -1.05, 0, -.45); c.bezierCurveTo(.2, -1.05, 1, -1, 1, -.38); c.bezierCurveTo(1, .1, .5, .45, 0, .95 + o); if (k === "s") c.scale(1, -1); }
    c.fill(); if (k === "s" || k === "c") { c.beginPath(); c.moveTo(-.1, .1); c.quadraticCurveTo(-.08, .75, -.42, 1); c.lineTo(.42, 1); c.quadraticCurveTo(.08, .75, .1, .1); c.fill(); } c.restore();
  }
  function crown(c, k, col) {      // vua: vương miện nhọn, hoàng hậu: tròn, bồi: mũ lông
    c.fillStyle = col; c.globalAlpha = 1; c.beginPath(); if (k === "J") { c.moveTo(-9, -8); c.quadraticCurveTo(-7, -19, 5, -15); c.quadraticCurveTo(11, -24, 11, -14); c.quadraticCurveTo(9, -9, 9, -8); }
    else { c.moveTo(-10, -8); c.lineTo(-11, -20); c.lineTo(-5, -14); c.lineTo(0, -23); c.lineTo(5, -14); c.lineTo(11, -20); c.lineTo(10, -8); } c.closePath(); c.fill();
    if (k === "Q") [-11, 0, 11].forEach(function (x) { dot(c, x, x ? -21 : -24, 2, col, 1); });
  }

  // ===== Khung chạy =====
  function paint(k) {
    var c = k.ctx, w = k.w, h = k.h; if (!w) return; var z = Math.min(w / 238, h / 236) * k.dpr;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, k.cv.width, k.cv.height); c.setTransform(z, 0, 0, z, w * k.dpr / 2, h * k.dpr / 2 + 2);
    k.draw(c, sm(k.a), k.t, k.mx, k.my, k.s); c.globalAlpha = 1;
  }
  function paintAll() { cards.forEach(function (k) { k.s.dt = 0; paint(k); }); }
  function size() {
    var d = Math.min(2, window.devicePixelRatio || 1);
    cards.forEach(function (k) { k.w = k.cv.clientWidth; k.h = k.cv.clientHeight; k.dpr = d * 1.06; k.cv.width = Math.round(k.w * k.dpr); k.cv.height = Math.round(k.h * k.dpr); paint(k); });
  }
  var cur = null, raf = 0, last = 0;
  function frame(now) {      // now có thể nhỏ hơn performance.now() lúc khởi động: chặn dt âm
    var dt = clamp((now - last) / 1000, 0, .05), busy = false; last = now;
    cards.forEach(function (k) {
      var on = k === cur; if (!on && k.a === 0) return; busy = true;
      k.a = clamp(k.a + dt * (on ? 2.2 : -1.9), 0, 1); k.t += dt; k.s.dt = dt; k.s.auto = !k.ptr;
      var tx = k.ptr ? k.tx : sin(k.t * .9) * .7, ty = k.ptr ? k.ty : cos(k.t * .7) * .5, e = 1 - Math.exp(-dt * 9); if (!on) tx = ty = 0;
      k.mx += (tx - k.mx) * e; k.my += (ty - k.my) * e; paint(k);
      if (!swipe.matches) { k.el.style.setProperty("--ry", (k.mx * 7 * k.a).toFixed(2) + "deg"); k.el.style.setProperty("--rx", (-k.my * 5 * k.a).toFixed(2) + "deg"); }
    });
    raf = busy && !document.hidden ? requestAnimationFrame(frame) : 0;
  }
  function run() { if (!raf && !still.matches) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function pick(k, ptr) {
    if (k) k.ptr = !!ptr; if (k === cur) return;
    if (cur) { cur.el.classList.remove("on"); if (!k || cur.grid !== k.grid) { cur.grid.classList.remove("live"); cur.sec.classList.remove("lit"); } }
    var old = cur; cur = k;
    if (k) {
      if (k.a < .05) k.t = 0;
      k.el.classList.add("on"); k.grid.classList.add("live"); k.sec.classList.add("lit");
      var r = k.el.getBoundingClientRect(), q = k.sec.getBoundingClientRect(); k.sec.style.setProperty("--tint", getComputedStyle(k.el).getPropertyValue("--c").trim()); k.sec.style.setProperty("--tx", clamp((r.left + r.width / 2 - q.left) / q.width * 100, 0, 100).toFixed(1) + "%");
    }
    if (still.matches) { [old, k].forEach(function (x) { if (x) { x.a = x === cur ? 1 : 0; x.t = x === cur ? 3.6 : 0; x.s.dt = .05; x.s.auto = true; for (var i = 0; i < 30; i++) paint(x); } }); }
    else run();
  }
  function keyed() { var f = document.activeElement; return f && f.matches && f.matches(".card:focus-visible") ? byEl.get(f) : null; }

  Array.prototype.forEach.call(document.querySelectorAll(".card"), function (el) {
    var cv = el.querySelector(".art"), k = { el: el, cv: cv, ctx: cv.getContext("2d"), draw: ART[el.dataset.id], grid: el.parentNode, sec: el.closest(".realm"), a: 0, t: 0, mx: 0, my: 0, tx: 0, ty: 0, s: { dt: 0 }, ptr: false };
    if (!k.draw) return; cards.push(k); byEl.set(el, k);
    function at(e) {
      var r = el.getBoundingClientRect(), b = cv.getBoundingClientRect(); k.tx = clamp((e.clientX - b.left) / b.width * 2 - 1, -1, 1); k.ty = clamp((e.clientY - b.top) / b.height * 2 - 1, -1, 1);
      el.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%"); el.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
    }
    el.addEventListener("pointermove", function (e) { if (e.pointerType === "touch" && swipe.matches) return; at(e); if (e.pointerType !== "touch") pick(k, true); }, { passive: true });
    el.addEventListener("focus", function () { if (el.matches(":focus-visible")) pick(k); });
    el.addEventListener("blur", function () { if (cur === k && !k.ptr) pick(null); });
    el.addEventListener("click", function (e) {      // chạm: bật / tắt; ở dải vuốt thì kéo thẻ vào giữa
      if (e.pointerType !== "touch" || el.href) return;      // thẻ đã mở là liên kết: chạm là vào
      if (swipe.matches) { el.scrollIntoView({ inline: "center", block: "nearest", behavior: still.matches ? "auto" : "smooth" }); pick(k); } else pick(cur === k ? null : k);
    });
  });
  if (!cards.length) return;
  // rời cả lưới mới tắt, để khe giữa hai thẻ không làm nháy
  Array.prototype.forEach.call(document.querySelectorAll(".grid"), function (g) { g.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") pick(keyed()); }); });
  document.addEventListener("pointerdown", function (e) { if (cur && e.pointerType === "touch" && !swipe.matches && !e.target.closest(".card")) pick(null); });
  // dải vuốt trên điện thoại: thẻ nằm giữa màn hình tự sống
  if ("IntersectionObserver" in window) {
    var mid = new IntersectionObserver(function (es) { if (swipe.matches) es.forEach(function (e) { var k = byEl.get(e.target); if (e.isIntersecting) pick(k); else if (cur === k) pick(null); }); }, { rootMargin: "-32% -49% -32% -49%" });
    cards.forEach(function (k) { mid.observe(k.el); });
  }
  var rz; addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(size, 120); });
  addEventListener("themechange", function () { palette(); paintAll(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden && cur) run(); });
  palette(); size();
  if (document.fonts) Promise.all(['500 20px "HanSerif"', '500 20px "Cormorant Garamond"'].map(function (f) { return document.fonts.load(f, "木7"); })).then(paintAll, paintAll);
})();
