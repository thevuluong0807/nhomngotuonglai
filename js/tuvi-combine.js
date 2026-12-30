// Ghép các sao quanh một cung với dữ liệu pairs/helpers, và tính giọng kết luận. Hàm thuần: không DOM, không mạng.
// Quy tắc điểm: dev/team/tuvi-panel2.md. Kiểm: node resources/tools/tuvi_tone_test.mjs
(function (root, make) { if (typeof module === "object" && module.exports) module.exports = make(); else root.TUVI_COMBINE = make(); })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  // Cách nhận từng cụm. "cung" = đủ mặt trong cung, "hoi" = tính cả cung đối và tam hợp, "giap" = hai mã đầu ở hai cung liền kề, mã thứ ba (nếu có) ở giữa.
  // `members` trong dữ liệu chỉ liệt kê sao, không nói "một trong" hay "đủ cả", nên ghi rõ ở đây; cụm lạ dùng scope/members của dữ liệu.
  const RULE = {
    khoi_viet_dong_cung: { scope: "cung|hoi" }, khong_kiep_dong_cung: { scope: "cung|hoi" }, hoa_linh_giap: { scope: "cung|giap" }, song_loc: { scope: "hoi" }, khoi_viet_xuong_khuc: { scope: "hoi" },
    hoa_tham: { members: ["hoa-linh", "tham_lang"] }, ky_sat_tinh: { members: ["hoa-ky", "sat"] }, loc_ma_giao_tri: { scope: "cung|hoi", members: ["loc", "thien_ma"] }, hong_dao_hy: { scope: "hoi" }      // Hồng Loan, Thiên Hỷ luôn xung chiếu nhau
  };
  const norm = x => String(x).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/-/g, "_");      // dữ liệu ghi "ta-huu", "mã"; lõi ghi ta_phu
  const GROUP = {
    ta_huu: ["ta_phu", "huu_bat"], xuong_khuc: ["van_xuong", "van_khuc"], khoi_viet: ["thien_khoi", "thien_viet"], loc_ton: ["loc_ton"], kinh_da: ["kinh_duong", "da_la"],
    hoa_linh: ["hoa_tinh", "linh_tinh"], khong_kiep: ["dia_khong", "dia_kiep"], ma: ["thien_ma"], dao_hy: ["hong_loan", "thien_hy"]
  };
  const HOA = { hoa_loc: "loc", hoa_quyen: "quyen", hoa_khoa: "khoa", hoa_ky: "ky", hoa_ki: "ky" };
  const SAT = [...GROUP.kinh_da, ...GROUP.hoa_linh, ...GROUP.khong_kiep], CAT = [...GROUP.ta_huu, ...GROUP.xuong_khuc, ...GROUP.khoi_viet, "loc_ton"];
  const LIGHT = { M: 2, V: 2, D: 1, L: 0, B: 0, BD: -1, H: -1 };
  const NEAR = [0, 6, 4, 8];      // cung đang xem, cung đối, hai cung tam hợp
  const at = (chart, p, d) => chart.palaces[(p.index + d + 12) % 12], majors = p => p.stars.filter(s => s.kind === "major");
  // các sao trong cung q khớp một mã: id sao, id nhóm, "sat", "loc" (Lộc Tồn hoặc Hóa Lộc), hoặc "hoa-…"
  function find(q, key) { const k = norm(key), ids = k === "sat" ? SAT : GROUP[k] || [k]; return q.stars.filter(s => k === "loc" ? s.id === "loc_ton" || s.siHua === "loc" : HOA[k] ? s.siHua === HOA[k] : ids.includes(s.id)); }

  function tone(chart, p) {
    const own = majors(p), good = [], bad = [];
    NEAR.forEach(d => at(chart, p, d).stars.forEach(s => {
      if (CAT.includes(s.id)) good.push({ id: s.id, d }); if (SAT.includes(s.id)) bad.push({ id: s.id, d });
      if (s.siHua) (s.siHua === "ky" ? bad : good).push({ id: s.id, hoa: s.siHua, d });
    }));
    const sum = l => l.reduce((n, x) => n + (x.d ? .5 : 1), 0), light = own.length ? own.reduce((n, s) => n + (LIGHT[s.brightness] || 0), 0) / own.length : 0, g = sum(good), b = sum(bad), score = light + g - b;
    const id = !own.length ? "trong" : score < 0 || light < 0 && score < 1 ? "thu-thach" : light >= 1 && (b >= 1.5 || bad.some(x => !x.d)) ? "sang-co-bien" : light >= 0 && score >= 2 ? "ho-tro" : "can-bang";
    return { id, score, light, g, b, good, bad };
  }

  // -> [{type, row, stars:[{s, d}], lent}] xếp theo mức quan trọng. d = khoảng cách cung (0 trong cung, 6 đối, 4/8 tam hợp, ±1 giáp)
  function mix(chart, p, data) {
    const own = majors(p), lent = !own.length, lead = own.length ? own : majors(at(chart, p, 6)), base = lent ? 6 : 0, out = [], tag = d => s => ({ s, d });
    (data.pairs || []).forEach(row => { const st = row.stars.map(id => lead.find(s => s.id === norm(id))); if (st.length > 1 && st.every(Boolean)) out.push({ type: "pair", row, lent, stars: st.map(tag(base)), rank: 0 }); });
    (data.clusters || []).forEach(row => {
      const id = norm(row.id), rule = RULE[id] || {}, scopes = (rule.scope || row.scope || (/giap/.test(id) ? "giap" : /hoi|giao_tri/.test(id) ? "hoi" : "cung")).split("|"), m = rule.members || row.members || []; let hit = null;
      if (m.length < 2) return;
      for (const k of scopes) {
        if (hit) break;
        if (k === "giap") { const core = m[2] ? find(p, m[2]) : []; if (m.length === 2 || core.length) for (const [x, y] of [[-1, 1], [1, -1]]) { const a = find(at(chart, p, x), m[0]), b = find(at(chart, p, y), m[1]); if (!hit && a.length && b.length) hit = [...a.map(tag(x)), ...b.map(tag(y)), ...core.map(tag(0))]; } }
        else { const l = m.map(key => { for (const d of k === "hoi" ? NEAR : [0]) { const f = find(at(chart, p, d), key); if (f.length) return f.map(tag(d)); } return []; }); if (l.every(f => f.length)) hit = l.flat(); }
      }
      if (!hit) return; const seen = new Set(), stars = hit.filter(x => !seen.has(x.s.id) && seen.add(x.s.id)); out.push({ type: "cluster", row, stars, rank: stars.every(x => !x.d) ? 1 : stars.some(x => !x.d) ? 2 : 4 });
    });
    lead.forEach(s => (data.helpers || []).forEach(row => {
      const [a, g] = row.id.split("~"); if (norm(a) !== s.id || !g) return;
      for (const d of NEAR) { const f = find(at(chart, p, d), g); if (f.length) { const self = f.some(x => x === s); out.push({ type: "helper", row, lent, stars: [{ s, d: base }, ...f.filter(x => x !== s).map(tag(d))], hoa: HOA[norm(g)], rank: self && !lent ? 1.5 : d === 0 ? 3 : d === 6 ? 5 : 6 }); break; } }
    }));
    return out.sort((x, y) => x.rank - y.rank);
  }
  return { norm, GROUP, HOA, tone, mix };
});
