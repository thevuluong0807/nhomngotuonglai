// Thần số học: số chủ đạo, ngày sinh, thái độ, năm cá nhân. Hàm thuần, chỉ cần ngày sinh dương lịch.
// Quy ước (resources/research/thanso.md): rút gọn RIÊNG tháng, ngày, năm (giữ 11/22/33), cộng, rút gọn tiếp, giữ 11/22/33 ở tổng cuối.
(function (root) {
  const MASTER = [11, 22, 33], digits = n => [...String(n)].reduce((a, c) => a + +c, 0);
  const reduce = n => { while (n > 9 && !MASTER.includes(n)) n = digits(n); return n; };
  const reduce9 = n => { while (n > 9) n = digits(n); return n; };
  const dim = (y, m) => new Date(y, m, 0).getDate();
  function valid(y, m, d) { return Number.isInteger(y) && Number.isInteger(m) && Number.isInteger(d) && y >= 1 && y <= 9999 && m >= 1 && m <= 12 && d >= 1 && d <= dim(y, m); }
  // karmic: tổng trung gian có rơi vào 13/14/16/19 không (chỉ ghi chú nhẹ, không phải tính năng riêng)
  function chart(y, m, d, year) {
    if (!valid(y, m, d)) return null;
    const parts = { month: reduce(m), day: reduce(d), year: reduce(y) }, sum = parts.month + parts.day + parts.year,
      all = reduce(digits(y) + digits(m) + digits(d)), lifePath = reduce(sum), cy = year || new Date().getFullYear();
    return {
      lifePath, parts, sum, lifePathAllDigits: all, differs: all !== lifePath,
      base: lifePath > 9 ? reduce9(lifePath) : lifePath,                       // 11/2, 22/4, 33/6
      karmic: [13, 14, 16, 19].includes(sum) ? sum : [13, 14, 16, 19].includes(d) ? d : 0,
      birthday: reduce(d), attitude: reduce(m + d),
      personalYear: reduce9(digits(m) + digits(d) + digits(cy)), year: cy
    };
  }
  const T = { chart, reduce, valid, MASTER };
  if (typeof module !== "undefined") module.exports = T; else root.THANSO = T;
})(typeof self !== "undefined" ? self : this);
