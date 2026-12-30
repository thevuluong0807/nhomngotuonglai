// hoangdao-astro-ref.js — kinh độ Mặt Trăng (Meeus ch.47) + Cung Mọc (Meeus ch.13/14). Tự viết, không phụ thuộc. Độ, tropical, apparent (có nutation).
(function (root) {
  const R = Math.PI / 180, mod = x => ((x % 360) + 360) % 360, sin = x => Math.sin(x * R), cos = x => Math.cos(x * R);
  // [D, M, M', F, Σl (1e-6 độ)] — 60 hạng bảng 47.A (cột kinh độ). Hạng có |M|=1 nhân E, |M|=2 nhân E².
  const TA = [
[0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],
[0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],
[2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],
[0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],
[4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],
[2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],
[2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],
[2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],
[0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],
[2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],
[2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],
[2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537],
[4,-1,0,0,520],[1,0,-2,0,-487],[2,1,0,-2,-399],[0,0,2,-2,-381],
[1,1,1,0,351],[3,0,-2,0,-340],[4,0,-3,0,330],[2,-1,2,0,327],
[0,2,1,0,-323],[1,1,-1,0,299],[2,0,3,0,294],[2,0,-1,-2,0]
  ];
  function jd(y, m, d, h) { if (m <= 2) { y--; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 + (h || 0) / 24; }
  // ΔT = TD − UT (giây), đa thức Espenak–Meeus; ngoài 1900-2150 chỉ là xấp xỉ parabol (sai vài chục giây = ~0.01-0.1° cho Mặt Trăng).
  function deltaT(y) {
    let t; if (y < 1900) { t = (y - 1820) / 100; return -20 + 32 * t * t; }
    if (y < 1920) { t = y - 1900; return -2.79 + 1.494119 * t - 0.0598939 * t ** 2 + 0.0061966 * t ** 3 - 0.000197 * t ** 4; }
    if (y < 1941) { t = y - 1920; return 21.20 + 0.84493 * t - 0.0761 * t ** 2 + 0.0020936 * t ** 3; }
    if (y < 1961) { t = y - 1950; return 29.07 + 0.407 * t - t * t / 233 + t ** 3 / 2547; }
    if (y < 1986) { t = y - 1975; return 45.45 + 1.067 * t - t * t / 260 - t ** 3 / 718; }
    if (y < 2005) { t = y - 2000; return 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5; }
    if (y < 2050) { t = y - 2000; return 62.92 + 0.32217 * t + 0.005589 * t * t; }
    t = (y - 1820) / 100; return -20 + 32 * t * t - 0.5628 * (2150 - y);
  }
  const yearOf = J => 2000 + (J - 2451545) / 365.25;
  // nutation rút gọn (Meeus ch.22, 4 hạng chính; sai số < 0.0005°): trả [Δψ, Δε] độ
  function nutation(T) {
    const om = 125.04452 - 1934.136261 * T, Ls = 280.4665 + 36000.7698 * T, Lm = 218.3165 + 481267.8813 * T;
    return [(-17.20 * sin(om) - 1.32 * sin(2 * Ls) - 0.23 * sin(2 * Lm) + 0.21 * sin(2 * om)) / 3600,
            (9.20 * cos(om) + 0.57 * cos(2 * Ls) + 0.10 * cos(2 * Lm) - 0.09 * cos(2 * om)) / 3600];
  }
  // Kinh độ biểu kiến của Mặt Trăng; jd = JD theo UT. nTerms: số hạng bảng 47.A dùng (mặc định 60 = đủ).
  function moonLon(J, nTerms) {
    const T = (J + deltaT(yearOf(J)) / 86400 - 2451545) / 36525;
    const L = mod(218.3164477 + 481267.88123421 * T - 0.0015786 * T * T + T ** 3 / 538841 - T ** 4 / 65194000),
      D = mod(297.8501921 + 445267.1114034 * T - 0.0018819 * T * T + T ** 3 / 545868 - T ** 4 / 113065000),
      M = mod(357.5291092 + 35999.0502909 * T - 0.0001536 * T * T + T ** 3 / 24490000),
      Mp = mod(134.9633964 + 477198.8675055 * T + 0.0087414 * T * T + T ** 3 / 69699 - T ** 4 / 14712000),
      F = mod(93.272095 + 483202.0175233 * T - 0.0036539 * T * T - T ** 3 / 3526000 + T ** 4 / 863310000),
      A1 = 119.75 + 131.849 * T, A2 = 53.09 + 479264.29 * T, E = 1 - 0.002516 * T - 0.0000074 * T * T;
    let s = 3958 * sin(A1) + 1962 * sin(L - F) + 318 * sin(A2);
    for (const [d, m, mp, f, c] of TA.slice(0, nTerms || 60)) s += c * sin(d * D + m * M + mp * Mp + f * F) * (m ? (Math.abs(m) === 1 ? E : E * E) : 1);
    return mod(L + s / 1e6 + nutation(T)[0]);
  }
  // Thời gian thiên văn Greenwich biểu kiến (độ), Meeus 12.4 + phương trình điểm phân
  function gast(J) {
    const T = (J - 2451545) / 36525, g = 280.46061837 + 360.98564736629 * (J - 2451545) + 0.000387933 * T * T - T ** 3 / 38710000, [dp, de] = nutation(T);
    return mod(g + dp * cos(23.4392911 - 0.0130042 * T + de));
  }
  // Cung Mọc (kinh độ hoàng đạo, độ). lat bắc +, lon đông +. Công thức Meeus ch.14: atan2 dùng cả dấu nên đúng góc phần tư.
  function ascLon(J, lat, lon) {
    const T = (J - 2451545) / 36525, eps = 23.4392911 - 0.0130042 * T + nutation(T)[1], th = gast(J) + lon; // RAMC
    return mod(Math.atan2(cos(th), -(sin(th) * cos(eps) + Math.tan(lat * R) * sin(eps))) / R);
  }
  const midheaven = (J, lon) => { const T = (J - 2451545) / 36525, eps = 23.4392911 - 0.0130042 * T + nutation(T)[1], th = gast(J) + lon; return mod(Math.atan2(sin(th), cos(th) * cos(eps)) / R); };
  const signIndex = x => Math.floor(mod(x) / 30);
  // Giờ địa phương (đồng hồ tường) + tên IANA -> UTC ms. Xử lý giờ không tồn tại (gap) và trùng (overlap).
  function offsetAt(ms, tz) { // phút lệch (UTC+) tại thời điểm ms
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
    return (Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000) / 60000;
  }
  function localToUTC(y, mo, d, h, mi, tz) {
    const wall = Date.UTC(y, mo - 1, d, h, mi), offs = [...new Set([offsetAt(wall - 864e5, tz), offsetAt(wall + 864e5, tz)])];
    const ok = offs.filter(o => offsetAt(wall - o * 6e4, tz) === o); // offset nhất quán với chính nó
    if (ok.length === 1) return { ms: wall - ok[0] * 6e4, offsetMin: ok[0], status: "ok" };
    if (ok.length === 2) return { ms: wall - Math.max(ok[0], ok[1]) * 6e4, offsetMin: Math.max(ok[0], ok[1]), status: "overlap" }; // giờ trùng: lấy lần đầu (offset lớn hơn = giờ mùa hè), cảnh báo
    return { ms: wall - offs[0] * 6e4, offsetMin: offs[0], status: "gap" }; // giờ không tồn tại: dùng offset trước chuyển, cảnh báo
  }
  const jdOfMs = ms => ms / 864e5 + 2440587.5;
  const T = { moonLon, ascLon, midheaven, gast, deltaT, jd, jdOfMs, localToUTC, offsetAt, signIndex, TA };
  if (typeof module !== "undefined") module.exports = T; else root.HOANGDAO_ASTRO = T;
})(typeof self !== "undefined" ? self : this);
