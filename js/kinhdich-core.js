// kinhdich-core.js — Kinh Dịch (Chu Dịch): quẻ, gieo, hào động, quẻ biến/hỗ/thác/tống, quy tắc đọc. UMD: module.exports hoặc root.KINHDICH.
// Thuần hàm, không phụ thuộc. API chi tiết: dev/team/kinhdich-engine.md
(function (root) {
  "use strict";
  // ===== Quy ước bit: dương=1, âm=0; hào đánh số 1..6 TỪ DƯỚI LÊN (lines[0] = hào 1 = đáy). =====
  // Mã Bát Quái viết dưới→trên (ký tự đầu = hào dưới): Càn 111, Đoài 110 (dương dương âm), Ly 101, Chấn 100, Tốn 011, Khảm 010, Cấn 001, Khôn 000.
  const TRI = ["qian", "dui", "li", "zhen", "xun", "kan", "gen", "kun"]; // thứ tự Tiên Thiên 1-8
  const TRI_BITS = ["111", "110", "101", "100", "011", "010", "001", "000"]; // dưới→trên
  const TRI_BY_BITS = {}; TRI_BITS.forEach((b, i) => { TRI_BY_BITS[b] = TRI[i]; });
  const TRI_HAN = "乾兌離震巽坎艮坤", TRI_SYM = "☰☱☲☳☴☵☶☷";

  // Bảng Văn Vương. Viết theo [hạ quái][thượng quái] (hàng = hạ, cột = thượng, cùng thứ tự Tiên Thiên), rồi chuyển vị thành KING_WEN[thượng][hạ].
  // Đối chiếu: Wikipedia "List of hexagrams of the I Ching" + tính chất cặp (2k-1,2k) lật ngược/đảo âm dương (kiểm trong test).
  const BY_LOWER = [
    [1, 43, 14, 34, 9, 5, 26, 11], [10, 58, 38, 54, 61, 60, 41, 19], [13, 49, 30, 55, 37, 63, 22, 36], [25, 17, 21, 51, 42, 3, 27, 24],
    [44, 28, 50, 32, 57, 48, 18, 46], [6, 47, 64, 40, 59, 29, 4, 7], [33, 31, 56, 62, 53, 39, 52, 15], [12, 45, 35, 16, 20, 8, 23, 2]];
  const KING_WEN = TRI.map((_, u) => TRI.map((__, l) => BY_LOWER[l][u]));
  const POS = {}; KING_WEN.forEach((row, u) => row.forEach((n, l) => { POS[n] = [u, l]; }));

  // n-1 -> [Hán-Việt, pinyin, Hán]
  const NAMES = ("Càn|Qián|乾,Khôn|Kūn|坤,Truân|Zhūn|屯,Mông|Méng|蒙,Nhu|Xū|需,Tụng|Sòng|訟,Sư|Shī|師,Tỷ|Bǐ|比,Tiểu Súc|Xiǎo Chù|小畜,Lý|Lǚ|履,Thái|Tài|泰,Bĩ|Pǐ|否,Đồng Nhân|Tóng Rén|同人,Đại Hữu|Dà Yǒu|大有,Khiêm|Qiān|謙,Dự|Yù|豫," +
    "Tùy|Suí|隨,Cổ|Gǔ|蠱,Lâm|Lín|臨,Quan|Guān|觀,Phệ Hạp|Shì Kè|噬嗑,Bí|Bì|賁,Bác|Bō|剝,Phục|Fù|復,Vô Vọng|Wú Wàng|无妄,Đại Súc|Dà Chù|大畜,Di|Yí|頤,Đại Quá|Dà Guò|大過,Khảm|Kǎn|坎,Ly|Lí|離,Hàm|Xián|咸,Hằng|Héng|恆," +
    "Độn|Dùn|遯,Đại Tráng|Dà Zhuàng|大壯,Tấn|Jìn|晉,Minh Di|Míng Yí|明夷,Gia Nhân|Jiā Rén|家人,Khuê|Kuí|睽,Kiển|Jiǎn|蹇,Giải|Xiè|解,Tổn|Sǔn|損,Ích|Yì|益,Quải|Guài|夬,Cấu|Gòu|姤,Tụy|Cuì|萃,Thăng|Shēng|升,Khốn|Kùn|困,Tỉnh|Jǐng|井," +
    "Cách|Gé|革,Đỉnh|Dǐng|鼎,Chấn|Zhèn|震,Cấn|Gèn|艮,Tiệm|Jiàn|漸,Quy Muội|Guī Mèi|歸妹,Phong|Fēng|豐,Lữ|Lǚ|旅,Tốn|Xùn|巽,Đoài|Duì|兌,Hoán|Huàn|渙,Tiết|Jié|節,Trung Phu|Zhōng Fú|中孚,Tiểu Quá|Xiǎo Guò|小過,Ký Tế|Jì Jì|既濟,Vị Tế|Wèi Jì|未濟")
    .split(",").map((s) => { const [vi, pinyin, han] = s.split("|"); return { vi, pinyin, han }; });

  const symbol = (n) => String.fromCodePoint(0x4dc0 + n - 1); // ䷀..䷿ theo thứ tự Văn Vương
  const isYang = (v) => v === 7 || v === 9 || v === 1;
  const bitsOf = (lines) => lines.map((v) => (isYang(v) ? "1" : "0")).join("");

  function checkLines(lines) {
    if (!Array.isArray(lines) || lines.length !== 6 || lines.some((v) => ![0, 1, 6, 7, 8, 9].includes(v))) throw new Error("lines phải là 6 số thuộc {6,7,8,9} hoặc {0,1}, dưới→trên");
  }
  // lines[dưới→trên] 6/7/8/9 hoặc 0/1 -> {n, lower, upper}
  function hexOf(lines) {
    checkLines(lines);
    const b = bitsOf(lines), lower = TRI_BY_BITS[b.slice(0, 3)], upper = TRI_BY_BITS[b.slice(3)];
    return { n: KING_WEN[TRI.indexOf(upper)][TRI.indexOf(lower)], lower, upper };
  }
  // 6 số 7/8 (thuần) từ n
  function linesOf(n) { const [u, l] = POS[n]; return (TRI_BITS[l] + TRI_BITS[u]).split("").map((c) => (c === "1" ? 1 : 0)); }

  // ===== Gieo =====
  function defaultRnd() {
    const c = root.crypto || (typeof require !== "undefined" ? require("crypto").webcrypto : null);
    if (!c) throw new Error("Không có crypto.getRandomValues; hãy truyền rnd");
    const a = new Uint32Array(1); return () => { c.getRandomValues(a); return a[0] / 4294967296; };
  }
  const coinLine = (r) => { let s = 0; for (let i = 0; i < 3; i++) s += r() < 0.5 ? 2 : 3; return s; }; // 6:1/8, 7:3/8, 8:3/8, 9:1/8
  const YARROW = [[1 / 16, 6], [6 / 16, 7], [13 / 16, 8], [1, 9]]; // P(6,7,8,9)=1/16,5/16,7/16,3/16
  const yarrowLine = (r) => { const x = r(); return YARROW.find((e) => x < e[0])[1]; };
  const mod8 = (x) => (x % 8) || 8, mod6 = (x) => (x % 6) || 6;
  // method: "coins" | "yarrow" | "numbers" (Mai Hoa: nums=[n1,n2,(n3)]). rnd: hàm 0..1 (mặc định crypto).
  // numbers: thượng quái = n1 mod 8, hạ quái = n2 mod 8 (số quái Tiên Thiên, dư 0 -> 8 = Khôn); hào động = (n1+n2[+n3]) mod 6 (dư 0 -> 6).
  function cast(method, rnd, nums) {
    if (method === "numbers") {
      if (!Array.isArray(nums) || (nums.length !== 2 && nums.length !== 3) || nums.some((x) => !Number.isInteger(x) || x < 1)) throw new Error("numbers: cần 2 hoặc 3 số nguyên dương");
      const u = mod8(nums[0]), l = mod8(nums[1]), mv = mod6(nums.reduce((a, b) => a + b, 0));
      const lines = (TRI_BITS[l - 1] + TRI_BITS[u - 1]).split("").map((c, i) => (c === "1" ? (i + 1 === mv ? 9 : 7) : i + 1 === mv ? 6 : 8));
      return { method, lines, upper: TRI[u - 1], lower: TRI[l - 1], movingPos: mv };
    }
    const r = rnd || defaultRnd(), f = { coins: coinLine, yarrow: yarrowLine }[method];
    if (!f) throw new Error("method phải là coins|yarrow|numbers");
    return { method, lines: [0, 1, 2, 3, 4, 5].map(() => f(r)) };
  }

  // ===== Đọc =====
  const relate = (v) => (v === 6 ? 7 : v === 9 ? 8 : v);
  const inv = (v) => (isYang(v) ? 0 : 1);

  // focus theo Chu Hi (Dịch Học Khải Mông). targets: [{from:"primary"|"relating", kind:"judgment"|"line"|"yong", n, pos?, role:"main"|"aux"}]
  function focusOf(mv, p, rel, lines) {
    const L = (from, n, pos, role) => ({ from, kind: "line", n, pos, role });
    const J = (from, n, role) => ({ from, kind: "judgment", n, role });
    const k = mv.length; let rule, targets, alt;
    if (k === 0) { rule = "Không hào động: đọc Thoán từ quẻ gốc."; targets = [J("primary", p, "main")];
      alt = [{ school: "Kinh Phòng / Nạp Giáp", text: "Không hào động thì xem Thế-Ứng và lục thân của quẻ tĩnh, không dựa vào lời Thoán." }]; }
    else if (k === 1) { rule = "Một hào động: đọc hào từ của hào đó (quẻ gốc)."; targets = [L("primary", p, mv[0], "main")];
      alt = [{ school: "Mai Hoa Dịch Số", text: "Hào động chỉ định quẻ biến; xét Thể-Dụng (thượng/hạ quái) và hỗ quái hơn là câu hào từ." }]; }
    else if (k === 2) { rule = "Hai hào động: đọc cả hai hào từ ở quẻ gốc, lấy hào trên làm chính."; targets = [L("primary", p, mv[1], "main"), L("primary", p, mv[0], "aux")];
      alt = [{ school: "Trình Di / một số phái nghĩa lý", text: "Có phái lấy hào dưới làm chính, hoặc chỉ đọc hào âm/dương hợp ngữ cảnh." }]; }
    else if (k === 3) { rule = "Ba hào động: đọc Thoán từ quẻ gốc và quẻ biến, lấy quẻ gốc làm chính."; targets = [J("primary", p, "main"), J("relating", rel, "aux")];
      alt = [{ school: "Phái trước/sau (Lai Tri Đức, nhiều thầy hiện đại)", text: "Ba hào động: quẻ gốc là 'trước', quẻ biến là 'sau'; có phái lấy quẻ biến làm chính vì diễn biến đã đi tới đó, hoặc đọc hai hào động giữa." }]; }
    else if (k === 4) { const st = [1, 2, 3, 4, 5, 6].filter((i) => !mv.includes(i)); rule = "Bốn hào động: đọc hai hào bất động của quẻ biến, hào dưới làm chính."; targets = [L("relating", rel, st[0], "main"), L("relating", rel, st[1], "aux")];
      alt = [{ school: "Một số phái", text: "Có phái lấy hào bất động trên làm chính, hoặc đọc Thoán từ quẻ biến." }]; }
    else if (k === 5) { const st = [1, 2, 3, 4, 5, 6].find((i) => !mv.includes(i)); rule = "Năm hào động: đọc hào bất động duy nhất của quẻ biến."; targets = [L("relating", rel, st, "main")];
      alt = [{ school: "Một số phái", text: "Có phái đọc Thoán từ quẻ biến thay vì hào bất động." }]; }
    else if (p === 1) { rule = "Sáu hào động quẻ Càn: đọc Dụng Cửu."; targets = [{ from: "primary", kind: "yong", n: 1, role: "main" }]; alt = [{ school: "Quẻ Càn/Khôn", text: "Hầu hết các phái đồng ý dùng Dụng Cửu; vài phái đọc thêm Thoán từ quẻ Khôn." }]; }
    else if (p === 2) { rule = "Sáu hào động quẻ Khôn: đọc Dụng Lục."; targets = [{ from: "primary", kind: "yong", n: 2, role: "main" }]; alt = [{ school: "Quẻ Càn/Khôn", text: "Hầu hết các phái đồng ý dùng Dụng Lục; vài phái đọc thêm Thoán từ quẻ Càn." }]; }
    else { rule = "Sáu hào động: đọc Thoán từ quẻ biến."; targets = [J("relating", rel, "main")]; alt = [{ school: "Một số phái", text: "Có phái đọc Thoán từ quẻ gốc, hoặc đọc cả hai quẻ." }]; }
    return { count: k, rule, targets, focusAlt: alt };
  }
  // ponytail: focusAlt là mô tả văn bản ngắn, không phải bộ quy tắc máy đọc; thêm schema nếu UI cần chuyển đổi phái.

  function reading(lines) {
    checkLines(lines);
    const primary = hexOf(lines), moving = [];
    lines.forEach((v, i) => { if (v === 6 || v === 9) moving.push(i + 1); });
    const relating = moving.length ? hexOf(lines.map(relate)) : null;
    const nuc = hexOf([lines[1], lines[2], lines[3], lines[2], lines[3], lines[4]]); // hạ hỗ: hào 2-3-4; thượng hỗ: hào 3-4-5
    const focusFull = focusOf(moving, primary.n, relating && relating.n, lines);
    return {
      primary, moving, relating, nuclear: nuc, inverse: hexOf(lines.map(inv)), reverse: hexOf(lines.slice().reverse()),
      focus: { count: focusFull.count, rule: focusFull.rule, targets: focusFull.targets }, focusAlt: focusFull.focusAlt,
    };
  }

  root.KINHDICH = { TRIGRAMS: TRI, TRIGRAM_BITS: TRI_BITS, TRIGRAM_HAN: TRI_HAN, TRIGRAM_SYMBOLS: TRI_SYM, KING_WEN, NAMES, symbol, hexOf, linesOf, cast, reading };
  if (typeof module !== "undefined" && module.exports) module.exports = root.KINHDICH;
})(typeof globalThis !== "undefined" ? globalThis : this);
