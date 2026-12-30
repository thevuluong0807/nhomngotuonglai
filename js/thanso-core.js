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
  // ===== Số từ họ tên (vòng 2): Sứ mệnh, Linh hồn, Nhân cách, Trưởng thành =====
  // Pythagoras A..I=1..9, J..R=1..9, S..Z=1..8. Bỏ dấu tiếng Việt (đ -> d), không xét dấu thanh. Từng từ rút về 1..9, cộng, giữ 11/22/33 ở tổng cuối.
  // Y: nguyên âm khi từ không có nguyên âm khác (Vy, Ly); phụ âm trong Huy, Thúy, Yên. Cách khác (yAlt): Y luôn là nguyên âm trừ khi đứng đầu từ trước nguyên âm.
  const val = c => (c.charCodeAt(0) - 65) % 9 + 1, VOW = "AEIOU";
  const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toUpperCase().replace(/[^A-Z ]+/g, " ").trim().split(/\s+/).filter(Boolean);
  function isVowel(w, i, yMode) {
    const c = w[i]; if (VOW.includes(c)) return true; if (c !== "Y") return false;
    if (yMode === "alt") return !(i === 0 && w.length > 1 && VOW.includes(w[1]));
    // Decoz: nguyên âm khi là nguyên âm duy nhất của âm tiết. Y trước nguyên âm (Yên, Tanya, Maya) là phụ âm trừ khi chưa có nguyên âm nào đứng trước trong từ (Bryan, Wyatt); Y sau nguyên âm (Huy, Kay) là phụ âm.
    const before = [...w.slice(0, i)].some(x => VOW.includes(x)), next = i + 1 < w.length && VOW.includes(w[i + 1]), prev = i > 0 && VOW.includes(w[i - 1]);
    return next ? i > 0 && !before : !prev;
  }
  function names(full, birth) {
    const words = norm(full || ""); if (!words.length || words.join("").length > 80) return null;
    const pick = (which, yMode) => { const tot = words.map(w => [...w].reduce((a, c, i) => a + (which === "all" || isVowel(w, i, yMode) === (which === "v") ? val(c) : 0), 0)); return tot.map(reduce9); },
      three = yMode => ({ expression: reduce(pick("all", yMode).reduce((a, b) => a + b, 0)), soul: reduce(pick("v", yMode).reduce((a, b) => a + b, 0)), personality: reduce(pick("c", yMode).reduce((a, b) => a + b, 0)) }),
      whole = yMode => { const all = words.join(""), sum = f => [...all].reduce((a, c, i) => a + f(c, i), 0); return { expression: reduce(sum(c => val(c))), soul: 0, personality: 0 }; };
    const main = three("main"), res = { normalized: words.join(" "), ...main, wholeName: wholeOf(words, "main") };
    if (words.some(w => w.includes("Y"))) { const alt = three("alt"); res.yAlt = {}; for (const k of ["expression", "soul", "personality"]) if (alt[k] !== main[k]) res.yAlt[k] = alt[k]; if (!Object.keys(res.yAlt).length) delete res.yAlt; }
    if (birth && valid(birth.y, birth.m, birth.d)) { const lp = chart(birth.y, birth.m, birth.d).lifePath, m = reduce(lp + main.expression); res.maturity = m === 33 ? 6 : m; }
    return res;
  }
  function wholeOf(words, yMode) {
    const flat = words.map(w => [...w]), sum = f => flat.reduce((a, w) => a + w.reduce((b, c, i) => b + f(c, w, i), 0), 0);
    return { expression: reduce(sum(c => val(c))), soul: reduce(sum((c, w, i) => isVowel(w.join(""), i, yMode) ? val(c) : 0)), personality: reduce(sum((c, w, i) => isVowel(w.join(""), i, yMode) ? 0 : val(c))) };
  }
  const T = { chart, reduce, valid, MASTER, names };
  if (typeof module !== "undefined") module.exports = T; else root.THANSO = T;
})(typeof self !== "undefined" ? self : this);
