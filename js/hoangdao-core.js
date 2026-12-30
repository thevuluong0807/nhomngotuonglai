// Cung Hoàng Đạo (tropical): cung mặt trời từ ngày sinh dương lịch. Kinh độ Mặt Trời theo Meeus ch.25 (sai số < 0.01°), lấy lúc 12:00 UT.
// cusp = Mặt Trời đổi cung trong khoảng ±14 giờ quanh 12:00 UT của ngày đó (múi giờ nào đó có thể rơi sang cung kia); cần giờ + nơi sinh mới chắc.
(function (root) {
  const ID = ["aries", "taurus", "gemini", "cancer", "leo", "virgo", "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces"], R = Math.PI / 180, mod = x => ((x % 360) + 360) % 360;
  function jd(y, m, d, h) { if (m <= 2) { y--; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5 + h / 24; }
  function sunLon(J) {
    const T = (J - 2451545) / 36525, L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T,
      C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * R) + (0.019993 - 0.000101 * T) * Math.sin(2 * M * R) + 0.000289 * Math.sin(3 * M * R), om = 125.04 - 1934.136 * T;
    return mod(L0 + C - 0.00569 - 0.00478 * Math.sin(om * R));
  }
  const valid = (y, m, d) => Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d) && y >= 1 && y <= 9999 && m >= 1 && m <= 12 && d >= 1 && d <= new Date(y, m, 0).getDate();
  function sign(y, m, d) {
    if (!valid(y, m, d)) return null;
    const J = jd(y, m, d, 12), lon = sunLon(J), i = Math.floor(lon / 30), speed = mod(sunLon(J + 1) - lon) || 1, into = lon - i * 30, toNext = 30 - into, win = speed * 14 / 24;
    const cusp = into <= win || toNext <= win;
    return { id: ID[i], index: i, lon, cusp, other: cusp ? ID[(i + (toNext <= win ? 1 : 11)) % 12] : null };
  }
  const T = { sign, valid, ID, sunLon, jd };
  if (typeof module !== "undefined") module.exports = T; else root.HOANGDAO = T;
})(typeof self !== "undefined" ? self : this);
