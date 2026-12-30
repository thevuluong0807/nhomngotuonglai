// battu-core.js — Bát Tự (Tứ Trụ). UMD: module.exports hoặc root.BATTU. Tự viết, không fetch.
// Phụ thuộc duy nhất (chỉ khi dùng tzId IANA): hoangdao-astro.js (HOANGDAO_ASTRO.localToUTC). Chi tiết API: dev/team/battu-engine.md
(function (root) {
  "use strict";
  const AST = typeof module !== "undefined" && module.exports ? (() => { try { return require("./hoangdao-astro.js"); } catch (e) { return null; } })() : root.HOANGDAO_ASTRO;
  const R = Math.PI / 180, mod = (x, m) => ((x % m) + m) % m;

  // ===== Bảng danh định (id ổn định theo hợp đồng) =====
  const STEMS = ["giap", "at", "binh", "dinh", "mau", "ky", "canh", "tan", "nham", "quy"], STEM_HAN = "甲乙丙丁戊己庚辛壬癸";
  const BRANCHES = ["ty", "suu", "dan", "mao", "thin", "ti", "ngo", "mui", "than", "dau", "tuat", "hoi"], BRANCH_HAN = "子丑寅卯辰巳午未申酉戌亥";
  const STEM_EL = ["moc", "moc", "hoa", "hoa", "tho", "tho", "kim", "kim", "thuy", "thuy"];
  const BRANCH_EL = ["thuy", "tho", "moc", "moc", "tho", "hoa", "hoa", "tho", "kim", "kim", "tho", "thuy"];
  const EL_ORDER = ["moc", "hoa", "tho", "kim", "thuy"]; // tương sinh theo thứ tự
  // Tàng Can bảng mặc định B8: [bản khí, trung khí, dư khí]
  const HIDDEN = [[9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 6, 4], [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]];
  const TEN_GODS = ["ty_kien", "kiep_tai", "thuc_than", "thuong_quan", "thien_tai", "chinh_tai", "that_sat", "chinh_quan", "thien_an", "chinh_an"];
  const STAGES = ["truong_sinh", "moc_duc", "quan_dai", "lam_quan", "de_vuong", "suy", "benh", "tu", "mo", "tuyet", "thai", "duong"];
  const STAGE_START = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]; // chi Trường Sinh theo Can (Dương thuận, Âm nghịch)
  const NAYIN = ["海中金|Hải Trung Kim", "炉中火|Lô Trung Hỏa", "大林木|Đại Lâm Mộc", "路旁土|Lộ Bàng Thổ", "剑锋金|Kiếm Phong Kim", "山头火|Sơn Đầu Hỏa", "涧下水|Giản Hạ Thủy", "城头土|Thành Đầu Thổ", "白蜡金|Bạch Lạp Kim", "杨柳木|Dương Liễu Mộc", "泉中水|Tuyền Trung Thủy", "屋上土|Ốc Thượng Thổ", "霹雳火|Tích Lịch Hỏa", "松柏木|Tùng Bách Mộc", "长流水|Trường Lưu Thủy", "沙中金|Sa Trung Kim", "山下火|Sơn Hạ Hỏa", "平地木|Bình Địa Mộc", "壁上土|Bích Thượng Thổ", "金箔金|Kim Bạch Kim", "覆灯火|Phúc Đăng Hỏa", "天河水|Thiên Hà Thủy", "大驿土|Đại Dịch Thổ", "钗钏金|Thoa Xuyến Kim", "桑柘木|Tang Đố Mộc", "大溪水|Đại Khê Thủy", "沙中土|Sa Trung Thổ", "天上火|Thiên Thượng Hỏa", "石榴木|Thạch Lựu Mộc", "大海水|Đại Hải Thủy"]
    .map((s, i) => { const [han, vi] = s.split("|"); return { id: "nayin-" + i, han, vi, el: { "金": "kim", "火": "hoa", "木": "moc", "土": "tho", "水": "thuy" }[han[2]] }; });
  // 12 tiết (đổi tháng) và 12 trung khí; lon = kinh độ Mặt Trời; branch = chi tháng của tiết
  const JIE = [["lichun", "Lập Xuân", "立春", 315], ["jingzhe", "Kinh Trập", "驚蟄", 345], ["qingming", "Thanh Minh", "清明", 15], ["lixia", "Lập Hạ", "立夏", 45], ["mangzhong", "Mang Chủng", "芒種", 75], ["xiaoshu", "Tiểu Thử", "小暑", 105],
    ["liqiu", "Lập Thu", "立秋", 135], ["bailu", "Bạch Lộ", "白露", 165], ["hanlu", "Hàn Lộ", "寒露", 195], ["lidong", "Lập Đông", "立冬", 225], ["daxue", "Đại Tuyết", "大雪", 255], ["xiaohan", "Tiểu Hàn", "小寒", 285]]
    .map((a, k) => ({ id: a[0], vi: a[1], han: a[2], lon: a[3], k, kind: "jie", branch: (2 + k) % 12 }));
  const QI = [["yushui", "Vũ Thủy", "雨水", 330], ["chunfen", "Xuân Phân", "春分", 0], ["guyu", "Cốc Vũ", "穀雨", 30], ["xiaoman", "Tiểu Mãn", "小滿", 60], ["xiazhi", "Hạ Chí", "夏至", 90], ["dashu", "Đại Thử", "大暑", 120],
    ["chushu", "Xử Thử", "處暑", 150], ["qiufen", "Thu Phân", "秋分", 180], ["shuangjiang", "Sương Giáng", "霜降", 210], ["xiaoxue", "Tiểu Tuyết", "小雪", 240], ["dongzhi", "Đông Chí", "冬至", 270], ["dahan", "Đại Hàn", "大寒", 300]]
    .map((a, k) => ({ id: a[0], vi: a[1], han: a[2], lon: a[3], k, kind: "qi" }));

  // ===== Thiên văn: kinh độ biểu kiến Mặt Trời = Meeus ch.25 + hiệu chỉnh fit JPL Horizons 1900-2100 (<=0.001° ~ 90 s) =====
  const FIT = {"TB":[[485,324.96,1934.136],[203,337.23,32964.467],[199,342.08,20.186],[182,27.85,445267.112],[156,73.14,45036.886],[136,171.52,22518.443],[77,222.54,65928.934],[74,296.72,3034.906],[70,243.58,9037.513],[58,119.81,33718.147],[52,297.17,150.678],[50,21.02,2281.226],[45,247.54,29929.562],[44,325.15,31555.956],[29,60.93,4443.417],[18,155.12,67555.328],[17,288.79,4562.452],[16,198.04,62894.029],[14,199.76,31436.921],[12,95.39,14577.848],[12,287.11,31931.756],[12,320.81,34777.259],[9,227.73,1222.114],[8,15.45,16859.074]],"c":[0.00000169182,0.00000637777,-0.00200514,0.00000134984,0.0053573,-0.0340149,-0.0017967,-0.00000210888,-0.00153313,-5.21273e-7,-0.00134181,1.88692e-7,-0.000760271,0.00000145887,-0.00072505,0.00000110038,-0.000684542,-0.0000037579,-0.000568998,0.00000219519,-0.000186297,0.000296871,-0.000496181,0.00000429998,-0.000448805,1.59724e-7,-0.000431396,0.00000166729,-0.000270773,-0.00000564326,-0.000189103,-0.00000177617,-0.000119506,0.0000130169,-0.000154573,2.16478e-7,-0.000140678,0.00000115074,-0.000118549,0.00000152421,-0.000116421,4.10003e-7,-0.000115445,8.60971e-7,-0.0000785758,0.00000260085,-0.0000780557,-2.47976e-7,0.0000218846,-0.000173574,-0.0174632,0.00929519]};
  function deltaT(y) { let t; if (y < 1920) { t = y - 1900; return -2.79 + t * (1.494119 + t * (-0.0598939 + t * (0.0061966 - t * 0.000197))); } if (y < 1941) { t = y - 1920; return 21.2 + t * (0.84493 + t * (-0.0761 + t * 0.0020936)); } if (y < 1961) { t = y - 1950; return 29.07 + t * (0.407 + t * (-1 / 233 + t / 2547)); } if (y < 1986) { t = y - 1975; return 45.45 + t * (1.067 + t * (-1 / 260 - t / 718)); } if (y < 2005) { t = y - 2000; return 63.86 + t * (0.3345 + t * (-0.060374 + t * (0.0017275 + t * (0.000651814 + t * 0.00002373599)))); } if (y < 2050) { t = y - 2000; return 62.92 + t * (0.32217 + t * 0.005589); } t = (y - 1820) / 100; return -20 + 32 * t * t - 0.5628 * (2150 - y); }
  function sunLon(jd) { // jd theo UT
    const T = (jd + deltaT(2000 + (jd - 2451545) / 365.25) / 86400 - 2451545) / 36525, M = 357.52911 + T * (35999.05029 - .0001537 * T);
    const C = (1.914602 - T * (.004817 + .000014 * T)) * Math.sin(M * R) + (.019993 - .000101 * T) * Math.sin(2 * M * R) + .000289 * Math.sin(3 * M * R);
    let L = 280.46646 + T * (36000.76983 + .0003032 * T) + C - .00569 - .00478 * Math.sin((125.04 - 1934.136 * T) * R);
    const Tj = (jd - 2451545) / 36525, c = FIT.c; let k = 0;
    for (const [, b, cc] of FIT.TB) { const a = (b + cc * Tj) * R; L += c[k++] * Math.cos(a) + c[k++] * Math.sin(a); }
    const m = (357.52911 + 35999.05029 * Tj) * R; L += c[48] * Math.sin(m) + c[49] * Math.cos(m) + c[50] + c[51] * Tj;
    return mod(L, 360);
  }
  const jdOfMs = ms => ms / 864e5 + 2440587.5, msOfJd = jd => (jd - 2440587.5) * 864e5;
  // JD (UT) khi Mặt Trời đạt kinh độ target, tìm quanh jdNear ± half ngày (chia đôi)
  function solveLon(target, jdNear, half) {
    let a = jdNear - (half || 20), b = jdNear + (half || 20);
    for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (mod(sunLon(m) - target + 180, 360) - 180 < 0) a = m; else b = m; }
    return (a + b) / 2;
  }
  const jdn = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5) + 2440588;   // JDN của ngày dương lịch (Gregorian)
  const dayIdx = (y, m, d) => mod(jdn(y, m, d) + 49, 60);                          // 0 = Giáp Tý; 2000-01-01 = Mậu Ngọ (54)
  const addDay = (y, m, d, n) => { const t = new Date(Date.UTC(y, m - 1, d + n)); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
  const lichunMs = Y => msOfJd(solveLon(315, jdn(Y, 2, 4) - 0.5));
  // tiết (jie) trước và sau khoảnh khắc ms
  function jieAround(ms) {
    const jd = jdOfMs(ms), k = Math.floor(mod(sunLon(jd) - 315, 360) / 30);
    const mk = (kk, near) => { const j = JIE[mod(kk, 12)]; return { id: j.id, vi: j.vi, han: j.han, k: j.k, lon: j.lon, utcMs: msOfJd(solveLon(j.lon, near, 25)) }; };
    return { k, prev: mk(k, jd - 15), next: mk(k + 1, jd + 15) };
  }
  // 24 tiết khí (12 tiết + 12 trung khí) trong năm dương lịch year, theo thứ tự thời gian
  function terms(year) {
    const j0 = jdn(year, 1, 1) - 0.5;
    return JIE.concat(QI).map(t => ({ id: t.id, vi: t.vi, han: t.han, kind: t.kind, lon: t.lon, utcMs: msOfJd(solveLon(t.lon, j0 + mod(t.lon - 280, 360) * 365.2422 / 360, 20)) })).sort((a, b) => a.utcMs - b.utcMs);
  }
  // phương trình thời gian (phút), Wikipedia "Equation of time"
  const eot = jd => { const D = 6.24004077 + 0.01720197 * (jd - 2451545); return -7.659 * Math.sin(D) + 9.863 * Math.sin(2 * D + 3.5932); };

  // ===== Múi giờ =====
  // Việt Nam: [giờ tường (UTC-as-wall) bắt đầu, phút lệch]. Nguồn: Wikipedia "Time in Vietnam" + IANA Asia/Ho_Chi_Minh (mục A2 battu.md).
  const W = (y, m, d, h) => Date.UTC(y, m - 1, d, h || 0);
  const VN_COMMON = [[-Infinity, 420], [W(1906, 7, 1), 426.5], [W(1911, 5, 1), 420], [W(1942, 12, 31, 23), 480], [W(1945, 3, 14, 23), 540], [W(1945, 9, 2), 420]];
  const VN = {
    south: VN_COMMON.concat([[W(1947, 4, 1), 480], [W(1955, 7, 1), 420], [W(1959, 12, 31, 23), 480], [W(1975, 6, 13), 420]]),
    north: VN_COMMON.concat([[W(1947, 4, 1), 480], [W(1954, 10, 11), 420]]) // ponytail: miền Bắc 1947-04..1954-10 chưa có nguồn rõ (+8 theo Nam), luôn gắn cờ vn-clock-ambiguous
  };
  const vnOffset = (region, wall) => { let o = 420; for (const [t, m] of VN[region]) if (wall >= t) o = m; return o; };
  const VN_IDS = { vn: 1, "vn-north": "north", "vn-south": "south", "Asia/Ho_Chi_Minh": "south", "Asia/Saigon": "south", "Asia/Hanoi": "north" };

  function offsetAtMs(ms, tz) { return AST.offsetAt(ms, tz); }
  // Giờ tường (y,m,d,h,mi) + nơi → { ms, offsetMin, stdOffsetMin, status, src, flags[] }
  function resolveClock(i) {
    const wall = Date.UTC(i.y, i.m - 1, i.d, i.h, i.mi), fl = [];
    if (typeof i.offsetMin === "number") return { ms: wall - i.offsetMin * 6e4, offsetMin: i.offsetMin, stdOffsetMin: typeof i.stdOffsetMin === "number" ? i.stdOffsetMin : i.offsetMin, status: "fixed", src: "manual", flags: fl };
    const tz = i.tzId || "vn";
    if (VN_IDS[tz] || tz === "vn") {
      let region = i.region || (VN_IDS[tz] !== 1 ? VN_IDS[tz] : null), explicit = !!i.region;
      if (!explicit && typeof i.lat === "number") { region = i.lat >= 17 ? "north" : "south"; }
      if (!region) region = "north";
      const o = vnOffset(region, wall), oo = vnOffset(region === "north" ? "south" : "north", wall);
      if ((!explicit && o !== oo) || (region === "north" && wall < W(1954, 10, 11) && wall >= W(1947, 4, 1))) fl.push({ id: "vn-clock-ambiguous", region, offsetMin: o, otherOffsetMin: oo });
      return { ms: wall - o * 6e4, offsetMin: o, stdOffsetMin: o, status: fl.length ? "vn-ambiguous" : "vn-table", src: "vn-table:" + region, flags: fl };
    }
    if (!AST) return { error: "tzId IANA cần hoangdao-astro.js" };
    const r = AST.localToUTC(i.y, i.m, i.d, i.h, i.mi, tz);
    const yr = new Date(r.ms).getUTCFullYear(), std = Math.min(offsetAtMs(Date.UTC(yr, 0, 1), tz), offsetAtMs(Date.UTC(yr, 6, 1), tz), r.offsetMin);
    if (r.status !== "ok") fl.push({ id: r.status === "gap" ? "clock-gap" : "clock-overlap" });
    return { ms: r.ms, offsetMin: r.offsetMin, stdOffsetMin: std, status: r.status, src: "iana:" + tz, flags: fl };
  }

  // ===== Trụ =====
  const idx60 = (s, b) => { for (let i = s; i < 60; i += 10) if (i % 12 === b) return i; return -1; };
  const fromWall = ms => { const t = new Date(ms); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() }; };
  const fmt = c => `${c.y}-${String(c.m).padStart(2, "0")}-${String(c.d).padStart(2, "0")} ${String(c.h).padStart(2, "0")}:${String(c.mi).padStart(2, "0")}`;
  // năm + tháng theo khoảnh khắc tuyệt đối (Lập Xuân đổi năm, 12 tiết đổi tháng, ngũ hổ độn)
  function yearMonth(ms, offMin) {
    const yy = new Date(ms + offMin * 6e4).getUTCFullYear(), Y = ms < lichunMs(yy) ? yy - 1 : yy, ys = mod(Y - 4, 10);
    const k = Math.floor(mod(sunLon(jdOfMs(ms)) - 315, 360) / 30);
    return { Y, ys, k, year: mod(Y - 4, 60), month: idx60(mod(2 * ys + 2 + k, 10), (2 + k) % 12) };
  }
  // ngày + giờ theo đồng hồ cl={y,m,d,h}; zi "early23" (23h đổi ngày, mặc định) | "late0" (0h đổi ngày); h=null → chỉ ngày
  function dayHour(cl, zi) {
    if (cl.h == null) return { day: dayIdx(cl.y, cl.m, cl.d), hour: null, late: false };
    const late = cl.h >= 23, nx = addDay(cl.y, cl.m, cl.d, 1), dn = dayIdx(...nx), ds = dayIdx(cl.y, cl.m, cl.d);
    const hb = Math.floor(((cl.h + 1) % 24) / 2);
    return { day: late && zi !== "late0" ? dn : ds, hour: idx60(mod(2 * mod(late ? dn : ds, 10) + hb, 10), hb), late };
  }
  const tenGodOf = (dm, s) => {
    const rel = mod(EL_ORDER.indexOf(STEM_EL[s]) - EL_ORDER.indexOf(STEM_EL[dm]), 5), same = dm % 2 === s % 2;
    return TEN_GODS[rel * 2 + (same ? 0 : 1)];
  };
  const lifeStageOf = (dm, b) => STAGES[mod(dm % 2 === 0 ? b - STAGE_START[dm] : STAGE_START[dm] - b, 12)];
  const xunOf = i => { const x = Math.floor(i / 10), v = mod(10 - 2 * x, 12); return { xun: STEMS[0] + "-" + BRANCHES[mod(x * 10, 12)], branches: [BRANCHES[v], BRANCHES[(v + 1) % 12]] }; };
  function mkPillar(i, dm, isDay) {
    const s = i % 10, b = i % 12, hid = HIDDEN[b], role = ["main", "mid", "resid"], xk = xunOf(i);
    return { idx: i, id: STEMS[s] + "-" + BRANCHES[b], han: STEM_HAN[s] + BRANCH_HAN[b], stem: STEMS[s], branch: BRANCHES[b], stemEl: STEM_EL[s], branchEl: BRANCH_EL[b],
      yinyang: s % 2 ? "yin" : "yang", branchYinyang: b % 2 ? "yin" : "yang",
      hidden: hid.map((h, n) => ({ stem: STEMS[h], el: STEM_EL[h], tenGod: tenGodOf(dm, h), role: role[n] })),
      tenGod: isDay ? null : tenGodOf(dm, s), nayin: NAYIN[i >> 1], lifeStage: lifeStageOf(dm, b), xunKong: xk.branches, xun: xk.xun };
  }
  // Thần sát (bảng B12, chỉ 7 sao có nguồn). Mỗi mục: {id, basis, from, targets, hits:[{pillar,branch}]}, chỉ liệt kê mục có hit.
  const g = (s) => s.split(" ").map(x => BRANCHES.indexOf(x));
  const TIAN_YI = [g("suu mui"), g("than ty"), g("dau hoi"), g("dau hoi"), g("suu mui"), g("than ty"), g("suu mui"), g("dan ngo"), g("mao ti"), g("mao ti")];
  const GROUP = b => [[2, 6, 10], [8, 0, 4], [11, 3, 7], [5, 9, 1]].findIndex(a => a.includes(b)); // 0 Dần-Ngọ-Tuất, 1 Thân-Tý-Thìn, 2 Hợi-Mão-Mùi, 3 Tỵ-Dậu-Sửu
  const TAO_HUA = [3, 9, 0, 6], DICH_MA = [8, 2, 5, 11], HOA_CAI = [10, 4, 7, 1];
  const LOC = [2, 3, 5, 5, 6, 6, 8, 9, 11, 0], NHAN = [3, null, 6, null, 6, null, 9, null, 0, null];
  function shensha(P, idxs) {
    const out = [], names = ["year", "month", "day", "hour"];
    const hits = (targets, skip) => names.filter((n, k) => idxs[k] != null && k !== skip && targets.includes(idxs[k] % 12)).map(n => ({ pillar: n, branch: BRANCHES[idxs[names.indexOf(n)] % 12] }));
    const add = (id, basis, from, targets, skip) => { const h = hits(targets, skip); if (h.length) out.push({ id, basis, from, targets: targets.map(t => BRANCHES[t]), hits: h }); };
    const dS = idxs[2] % 10, yS = idxs[0] % 10;
    add("thien_at", "day", STEMS[dS], TIAN_YI[dS]); add("thien_at", "year", STEMS[yS], TIAN_YI[yS]);
    add("loc_than", "day", STEMS[dS], [LOC[dS]]);
    if (NHAN[dS] != null) add("duong_nhan", "day", STEMS[dS], [NHAN[dS]]);
    [["day", 2], ["year", 0]].forEach(([basis, k]) => { const b = idxs[k] % 12, gr = GROUP(b);
      add("dao_hoa", basis, BRANCHES[b], [TAO_HUA[gr]], k); add("dich_ma", basis, BRANCHES[b], [DICH_MA[gr]], k); add("hoa_cai", basis, BRANCHES[b], [HOA_CAI[gr]], k); });
    [["day", 2], ["year", 0]].forEach(([basis, k]) => add("khong_vong", basis, xunOf(idxs[k]).xun, xunOf(idxs[k]).branches.map(x => BRANCHES.indexOf(x)), k));
    return out;
  }
  const WEIGHTS = [[1], [.7, .3], [.6, .3, .1]];
  function elements(P) {
    const counts = { moc: 0, hoa: 0, tho: 0, kim: 0, thuy: 0 }, weighted = { moc: 0, hoa: 0, tho: 0, kim: 0, thuy: 0 };
    for (const p of P) if (p) { counts[p.stemEl]++; counts[p.branchEl]++; weighted[p.stemEl]++; const w = WEIGHTS[p.hidden.length - 1]; p.hidden.forEach((h, n) => weighted[h.el] += w[n]); }
    for (const k in weighted) weighted[k] = Math.round(weighted[k] * 100) / 100;
    return { counts, weighted, missing: EL_ORDER.filter(e => !counts[e]), total: P.filter(Boolean).length * 2 };
  }

  // ===== chart =====
  function chart(inp) {
    inp = inp || {};
    const flags = [], hUnknown = inp.h == null || inp.h === "";
    const num = v => typeof v === "number" && isFinite(v);
    if (![inp.y, inp.m, inp.d].every(Number.isInteger) || inp.m < 1 || inp.m > 12 || inp.d < 1 || inp.d > new Date(Date.UTC(inp.y, inp.m, 0)).getUTCDate()) return { ok: false, error: "ngày không hợp lệ" };
    if (!hUnknown && !(Number.isInteger(inp.h) && inp.h >= 0 && inp.h <= 23)) return { ok: false, error: "giờ không hợp lệ" };
    const mi = hUnknown ? 0 : (Number.isInteger(inp.mi) ? inp.mi : 0), h = hUnknown ? 12 : inp.h;
    if (mi < 0 || mi > 59) return { ok: false, error: "phút không hợp lệ" };
    const zi = inp.zi === "late0" ? "late0" : "early23", sex = inp.sex === "m" || inp.sex === "f" ? inp.sex : null;
    const clk = resolveClock({ y: inp.y, m: inp.m, d: inp.d, h, mi, tzId: inp.tzId, offsetMin: inp.offsetMin, stdOffsetMin: inp.stdOffsetMin, region: inp.region, lat: inp.lat });
    if (clk.error) return { ok: false, error: clk.error };
    clk.flags.forEach(f => flags.push(f));
    if (clk.offsetMin !== clk.stdOffsetMin) flags.push({ id: "dst-applied", minutes: clk.offsetMin - clk.stdOffsetMin });
    const ms = clk.ms, std = fromWall(ms + clk.stdOffsetMin * 6e4);
    if (hUnknown) { std.h = null; flags.push({ id: "hour-unknown" }); }
    const lon = num(inp.lon) ? inp.lon : null, mode = inp.tst === "lon" ? "lon" : inp.tst ? "eot" : null;
    let tstC = null, tstAdj = null;
    if (lon != null && !hUnknown) {
      const tms = ms + (lon * 4 + (mode === "lon" ? 0 : eot(jdOfMs(ms)))) * 6e4;
      tstC = fromWall(tms); tstAdj = Math.round((tms - ms - clk.offsetMin * 6e4) / 6000) / 10; // phút so với đồng hồ tường
    } else if (mode && !hUnknown) flags.push({ id: "tst-no-lon" });
    const useTst = !!(mode && tstC), cl = useTst ? tstC : std, other = useTst ? std : tstC;
    if (num(inp.lat) && inp.lat < 0) flags.push({ id: "southern-hemisphere" });
    const yr = new Date(ms).getUTCFullYear(); if (yr < 1900 || yr > 2100) flags.push({ id: "out-of-range" });

    const ym = yearMonth(ms, clk.offsetMin), dh = dayHour(cl, zi), dm = dh.day % 10;
    const idxs = [ym.year, ym.month, dh.day, dh.hour], P = idxs.map((v, n) => v == null ? null : mkPillar(v, dm, n === 2));
    const jie = jieAround(ms), alt = {};

    // cờ biên
    if (dh.late) { flags.push({ id: "late-zi", clock: useTst ? "tst" : "std" }); const o = dayHour(cl, zi === "late0" ? "early23" : "late0"); alt.lateZiDay = { zi: zi === "late0" ? "early23" : "late0", pillars: { day: mkPillar(o.day, o.day % 10, true), hour: mkPillar(o.hour, o.day % 10, false) } }; }
    if (other) {
      const o = dayHour(other, zi);
      const sh = { pillars: { day: mkPillar(o.day, o.day % 10, true), hour: mkPillar(o.hour, o.day % 10, false) }, clock: fmt(other) };
      alt[useTst ? "clock" : "tst"] = sh;
      if (o.hour !== dh.hour) flags.push({ id: "tst-changes-hour", from: P[3].han, to: sh.pillars.hour.han });
      if (o.day !== dh.day) flags.push({ id: "tst-changes-day", from: P[2].han, to: sh.pillars.day.han });
    }
    const side = (j, atMs) => { const t = j.utcMs + (atMs < j.utcMs ? 1000 : -1000), y2 = yearMonth(t, clk.offsetMin); return { side: atMs < j.utcMs ? "after" : "before", jie: j.id, pillars: { year: mkPillar(y2.year, dm, false).han, month: mkPillar(y2.month, dm, false).han } }; };
    const dNext = (jie.next.utcMs - ms) / 6e4, dPrev = (ms - jie.prev.utcMs) / 6e4, near = dNext < dPrev ? jie.next : jie.prev, dn = Math.min(dNext, dPrev);
    if (hUnknown) {
      const sameDay = [jie.prev, jie.next].find(j => { const c = fromWall(j.utcMs + clk.stdOffsetMin * 6e4); return c.y === std.y && c.m === std.m && c.d === std.d; });
      if (sameDay) { flags.push({ id: "jie-same-day", jie: sameDay.id, utcMs: sameDay.utcMs }); alt.otherSideOfJie = side(sameDay, ms); }
    } else if (dn < 15) {
      flags.push({ id: "near-jie", minutes: Math.round(dn * 10) / 10, jie: near.id, side: near === jie.next ? "before" : "after" });
      if (near.id === "lichun") flags.push({ id: "near-lichun", minutes: Math.round(dn * 10) / 10 });
      alt.otherSideOfJie = side(near, ms);
    }

    // Đại Vận
    const ysYang = ym.ys % 2 === 0, dir = inp.luckDir === "fwd" || inp.luckDir === "back" ? inp.luckDir : sex ? (ysYang === (sex === "m") ? "fwd" : "back") : null;
    let luck = { dir, start: null, startDate: null, jieDays: null, cycles: [] };
    if (dir) {
      const jd = jdOfMs(ms), t = dir === "fwd" ? solveLon(jie.next.lon, jd + 15, 25) : solveLon(jie.prev.lon, jd - 15, 25), days = Math.abs(t - jd), yrs = days / 3;
      let Yv = Math.floor(yrs), Mv = Math.floor((yrs - Yv) * 12), Dv = Math.round(((yrs - Yv) * 12 - Mv) * 30);
      if (Dv >= 30) { Dv = 0; Mv++; } if (Mv >= 12) { Mv -= 12; Yv++; }
      const sd = new Date(Date.UTC(std.y + Yv, std.m - 1 + Mv, std.d + Dv)), sy = sd.getUTCFullYear(), sg = dir === "fwd" ? 1 : -1;
      luck = { dir, start: { years: Yv, months: Mv, days: Dv }, jieDays: Math.round(days * 1e4) / 1e4, startDate: `${sy}-${String(sd.getUTCMonth() + 1).padStart(2, "0")}-${String(sd.getUTCDate()).padStart(2, "0")}`, cycles: [] };
      for (let n = 1; n <= 8; n++) { const p = mkPillar(mod(ym.month + sg * n, 60), dm, false);
        luck.cycles.push({ n, ageFrom: Yv + 10 * (n - 1), yearFrom: sy + 10 * (n - 1), idx: p.idx, id: p.id, han: p.han, stem: p.stem, branch: p.branch, tenGod: p.tenGod, branchTenGod: p.hidden[0].tenGod, lifeStage: p.lifeStage, nayin: p.nayin.id }); }
    }
    return { ok: true, version: 1, input: { y: inp.y, m: inp.m, d: inp.d, h: hUnknown ? null : inp.h, mi: hUnknown ? null : mi, zi, tst: mode, sex },
      utcMs: ms, clockUsed: { offsetMin: clk.offsetMin, stdOffsetMin: clk.stdOffsetMin, status: clk.status, src: clk.src, dst: clk.offsetMin !== clk.stdOffsetMin },
      clock: { std: fmt(std), tst: tstC ? fmt(tstC) : null, tstAdjustMinutes: tstAdj, used: useTst ? "tst" : "std" },
      pillars: { year: P[0], month: P[1], day: P[2], hour: P[3] }, han: P.map(p => p ? p.han : "").join(" "),
      dayMaster: { stem: STEMS[dm], el: STEM_EL[dm], yinyang: dm % 2 ? "yin" : "yang" }, yearBasis: ym.Y, monthK: ym.k,
      elements: elements(P), jie: { prev: jie.prev, next: jie.next }, luck, shensha: shensha(P, idxs), alt, flags };
  }

  const API = { chart, sunLon, solveLon, jieAround, terms, lichunMs, dayIdx, jdn, jdOfMs, msOfJd, eot, resolveClock, yearMonth, dayHour, mkPillar, tenGodOf, lifeStageOf,
    STEMS, BRANCHES, STEM_HAN, BRANCH_HAN, STEM_EL, BRANCH_EL, HIDDEN, TEN_GODS, STAGES, NAYIN, JIE, QI };
  if (typeof module !== "undefined" && module.exports) module.exports = API; else root.BATTU = API;
})(typeof self !== "undefined" ? self : this);
