// Cân lượng (xưng cốt): cộng bốn trọng lượng năm, tháng, ngày, giờ âm lịch. Hàm thuần; bảng số và lời đoán ở /data/tuvi/weight.json.
// Trình duyệt: window.TUVI_WEIGHT. Node: require("./tuvi-weight.js"). Kiểm: node resources/tools/tuvi_weight_test.mjs
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(); else root.TUVI_WEIGHT = make();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const PARTS = ["year", "month", "day", "hour"];
  const split = q => ({ luong: Math.floor(q / 10), chi: q % 10 });

  // Vị trí trong bảng (đếm từ 0), lấy từ kết quả TUVI.buildChart. Giờ Tý muộn và tháng nhuận đi theo tuỳ chọn của lá số.
  function indexOf(chart) {
    const { can, chi } = chart.pillars.year;
    return { year: (6 * can - 5 * chi + 60) % 60, month: chart.lunar.monthUsed - 1, day: chart.lunar.day - 1, hour: chart.hourBranch };
  }

  // idx = {year 0-59 từ Giáp Tý, month 0-11, day 0-29, hour 0-11}. Đơn vị: chỉ.
  function sum(data, idx) {
    const parts = PARTS.map(k => {
      const value = (data.tables[k] || [])[idx[k]];
      if (!Number.isInteger(value)) throw new RangeError("invalid-" + k);
      return { key: k, index: idx[k], value };
    });
    const total = parts.reduce((s, p) => s + p.value, 0);
    // ô mà các bảng ghi khác nhau: trị khác, và tổng nếu chỉ đổi riêng ô đó
    const variants = parts.flatMap(p => ((data.variants[p.key] || {})[p.index] || []).map(v => ({ key: p.key, index: p.index, value: v.value, total: total - p.value + v.value })));
    return { total, ...split(total), parts, variants };
  }

  function weigh(chart, data) {
    const flags = [];
    if (chart.lunar.year !== chart.input.year) flags.push("lunar-year-differs");      // sinh trước Tết: tính theo năm âm cũ
    if (chart.lunar.leap) flags.push("leap-month");
    if (chart.flags.includes("late-zi-applied")) flags.push("late-zi-next-day");
    return { ...sum(data, indexOf(chart)), flags };
  }

  return { PARTS, split, indexOf, sum, weigh };
});
