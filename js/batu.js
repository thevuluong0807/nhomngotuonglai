// Trang Bát tự: ngày giờ + nơi sinh -> bốn trụ (battu-core.js), ngũ hành, Dụng Thần theo ba phương pháp, Đại Vận, quan hệ các chi, thần sát. Chữ giao diện: batu-i18n.js; lời đọc: data/batu/*.json, tải khi cần, thiếu tệp hay trường nào thì ẩn phần đó.
// sessionStorage nntl_batu = {y,m,d,h,mi,sex,zi,tst,off,p} (h null = không rõ giờ), hoặc false sau khi Xóa. Chưa có thì điền sẵn ô nhập từ nntl_birth (Tử vi), không ghi vào khoá đó.
// Mục đang đọc là một mã VỊ TRÍ, không phải nội dung lá số: s|p|m:day nhật chủ, nhật trụ, mùa sinh; s:year thập thần của can; h:year:0 can ẩn; b:year chi; l, n, v:year trường sinh, nạp âm, không vong; e:hoa; k:3 vận; r:0 quan hệ; x:dao_hoa thần sát.
(function () {
  "use strict";
  const { $, $$, el, t } = nntl, B = BATTU, D = document.documentElement, P4 = ["year", "month", "day", "hour"], EL = ["moc", "hoa", "tho", "kim", "thuy"], KEY = "nntl_batu";
  const lang = () => D.lang === "en" ? "en" : "vi", F = (k, v) => t(k).replace(/\{(\w+)\}/g, (_, x) => v[x]), tx = v => !v ? "" : typeof v === "string" ? v : v[lang()] || "";
  const store = { get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bị chặn: chỉ mất phần nhớ trong phiên */ } } };
  const btn = (cls, txt, fn) => { const b = el("button", cls, txt); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };
  const NS = "http://www.w3.org/2000/svg", mk = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
  const glyph = (id, file) => mk("svg", { class: "ic", "aria-hidden": "true" }, mk("use", { href: `/assets/${file || "batu"}/icons.svg#${id}` }));

  // ===== Tên gọi =====
  const N = {
    stem: { vi: "Giáp Ất Bính Đinh Mậu Kỷ Canh Tân Nhâm Quý", en: "Jia Yi Bing Ding Wu Ji Geng Xin Ren Gui" },
    branch: { vi: "Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi", en: "Zi Chou Yin Mao Chen Si Wu Wei Shen You Xu Hai" },
    animal: { vi: "Chuột Trâu Hổ Mèo Rồng Rắn Ngựa Dê Khỉ Gà Chó Heo", en: "Rat Ox Tiger Rabbit Dragon Snake Horse Goat Monkey Rooster Dog Pig" },
    el: { vi: "Mộc Hỏa Thổ Kim Thủy", en: "Wood Fire Earth Metal Water" },
    god: { vi: "Tỉ Kiên,Kiếp Tài,Thực Thần,Thương Quan,Thiên Tài,Chính Tài,Thất Sát,Chính Quan,Thiên Ấn,Chính Ấn", en: "Friend,Rob Wealth,Eating God,Hurting Officer,Indirect Wealth,Direct Wealth,Seven Killings,Direct Officer,Indirect Resource,Direct Resource" },
    stage: { vi: "Trường Sinh,Mộc Dục,Quan Đới,Lâm Quan,Đế Vượng,Suy,Bệnh,Tử,Mộ,Tuyệt,Thai,Dưỡng", en: "Birth,Bathing,Crowning,Office,Peak,Decline,Sickness,Death,Tomb,Severance,Embryo,Nurture" },
    sha: { vi: "Thiên Ất Quý Nhân,Đào Hoa,Dịch Mã,Hoa Cái,Lộc Thần,Dương Nhẫn,Không Vong", en: "Heavenly Noble,Peach Blossom,Travelling Horse,Canopy,Prosperity Star,Goat Blade,Void" },
    jie: { vi: "Lập Xuân,Kinh Trập,Thanh Minh,Lập Hạ,Mang Chủng,Tiểu Thử,Lập Thu,Bạch Lộ,Hàn Lộ,Lập Đông,Đại Tuyết,Tiểu Hàn", en: "Start of Spring,Awakening of Insects,Clear and Bright,Start of Summer,Grain in Ear,Minor Heat,Start of Autumn,White Dew,Cold Dew,Start of Winter,Major Snow,Minor Cold" }
  }, IDS = { stem: B.STEMS, branch: B.BRANCHES, animal: B.BRANCHES, el: EL, god: B.TEN_GODS, stage: B.STAGES, sha: ["thien_at", "dao_hoa", "dich_ma", "hoa_cai", "loc_than", "duong_nhan", "khong_vong"], jie: "lichun jingzhe qingming lixia mangzhong xiaoshu liqiu bailu hanlu lidong daxue xiaohan".split(" ") };
  const nm = (kind, id) => N[kind][lang()].split(N[kind].vi.includes(",") ? "," : " ")[IDS[kind].indexOf(id)] || "";
  const elOf = s => B.STEM_EL[B.STEMS.indexOf(s)], elB = b => B.BRANCH_EL[B.BRANCHES.indexOf(b)], hanS = s => B.STEM_HAN[B.STEMS.indexOf(s)], hanB = b => B.BRANCH_HAN[B.BRANCHES.indexOf(b)];
  const stemEl = s => nm("stem", s) + " " + nm("el", elOf(s)), short = p => t("bt.short." + p), pairOf = (s, b) => nm("stem", s) + " " + nm("branch", b);
  const pairHan = h => pairOf(B.STEMS[B.STEM_HAN.indexOf(h[0])], B.BRANCHES[B.BRANCH_HAN.indexOf(h[1])]);
  const el5 = (e, k) => EL[(EL.indexOf(e) + k) % 5];                                                   // k: 0 cùng, 1 ta sinh, 2 ta khắc, 3 khắc ta, 4 sinh ta
  const relEl = (from, to) => (EL.indexOf(to) - EL.indexOf(from) + 5) % 5, GROUP = ["self", "out", "wealth", "officer", "res"];

  let birth = null, C = null, open = { board: "s:day", five: "", luck: "", ties: "" }, last = "s:day", sex = "", errKey = null;

  // ===== Lời đọc =====
  const cache = {}, data = f => cache[f] = cache[f] || fetch("/data/batu/" + f + ".json").then(r => { if (r.status === 404) return null; if (!r.ok) throw new Error(f + " " + r.status); return r.json(); }).then(j => j && Object.assign(j, { by: Object.fromEntries((Array.isArray(j.data) ? j.data : []).map(x => [x.id, x])) })).catch(e => { delete cache[f]; throw e; });
  const item = (f, id) => data(f).then(j => j && j.by[id] || null);

  // ===== Quan hệ giữa các chi =====
  // Thứ tự từng cặp trùng thứ tự relations.<loại>.forEach trong branches.json (check.mjs trong dev/team/artifacts/batu so tên từng cặp).
  const REL = { combine6: "0-1 2-11 3-10 4-9 5-8 6-7", clash6: "0-6 1-7 2-8 3-9 4-10 5-11", trine: "8-0-4 11-3-7 2-6-10 5-9-1", season: "2-3-4 5-6-7 8-9-10 11-0-1", punish: "2-5-8 1-10-7 0-3 self", harm6: "0-7 1-6 2-5 3-4 8-11 9-10", break6: "0-9 1-4 2-11 3-6 5-8 7-10" };
  function relations(P) {
    const br = P4.map(k => P[k] ? B.BRANCHES.indexOf(P[k].branch) : -1), out = [], add = (type, n, at, tag) => out.push({ type, n, at, tag: tag || "" });
    for (const type in REL) REL[type].split(" ").forEach((g, n) => {
      if (g === "self") { [4, 6, 9, 11].forEach(b => { const at = P4.filter((k, i) => br[i] === b); if (at.length > 1) add(type, n, at, "self"); }); return; }
      const set = g.split("-").map(Number), at = P4.filter((k, i) => set.includes(br[i])), have = new Set(at.map(k => br[P4.indexOf(k)]));
      if (have.size === set.length) add(type, n, at);
      else if (set.length === 3 && have.size === 2 && type === "punish") add(type, n, at, "halfp");
      else if (type === "trine" && have.size === 2 && have.has(set[1])) add(type, n, at, "half");       // bán hợp: phải có chi giữa (vượng)
    });
    return out;
  }

  // ===== Ngũ hành và Dụng Thần =====
  // Can Cùng Thông Bảo Giám thường lấy, rút từ season.json (needs): mỗi hàng một nhật chủ Giáp..Quý, mỗi ô một tháng Tý..Hợi, chữ số = chỉ số can theo thứ tự ưu tiên.
  const TIAO = "362 63 29 643 68 9368 936 369 36 326 3896 632|2 2 29 29 92 927 92 29 529 928 97 24|84 805 86 85 806 86 89 86 849 89 08 046|046 06 685 60 06 06 806 08 062 068 06 60|20 20 209 209 029 029 802 920 290 29 092 02|20 20 24 092 290 92 92 92 927 239 092 20|302 230 203 30 03 842 89 30 302 302 08 302|82 284 582 806 806 894 859 860 806 86 80 82|42 230 624 476 062 876 96 709 430 06 02 426|27 23 72 673 270 768 687 67 30 72 70 67".split("|").map(r => r.split(" "));
  const STATE = ["vuong", "tuong", "tuu", "tu", "huu"];                                                 // hành so với hành của tháng: cùng, tháng sinh nó, tháng khắc nó, nó khắc tháng, nó sinh tháng
  // ponytail: thang vượng nhược chỉ cộng tỉ trọng, tháng tính gấp đôi, ngưỡng 40/50%; muốn chính xác hơn phải xét thông căn, hợp hóa.
  function balance(c) {
    const w = { ...c.elements.weighted }, m = c.pillars.month, wt = [[1], [.7, .3], [.6, .3, .1]][m.hidden.length - 1]; m.hidden.forEach((h, i) => { w[h.el] += wt[i]; });
    const sum = EL.reduce((a, e) => a + w[e], 0), pct = Object.fromEntries(EL.map(e => [e, w[e] / sum])), dm = c.dayMaster.el, g = GROUP.map((_, i) => pct[el5(dm, i)]), side = g[0] + g[4];
    let ph = null;
    if (side >= .5) ph = g[4] > g[0] ? 2 : g[3] > 0 ? 3 : 1; else if (side <= .4) ph = g[2] > Math.max(g[1], g[3]) ? 0 : 4;
    const dh = [...TIAO[B.STEMS.indexOf(c.dayMaster.stem)][B.BRANCHES.indexOf(m.branch)]].map(i => B.STEMS[i]), top = [...EL].sort((a, b) => pct[b] - pct[a]).slice(0, 2);
    const [a, b] = relEl(top[0], top[1]) === 2 ? top : relEl(top[1], top[0]) === 2 ? [top[1], top[0]] : [], tq = a && pct[a] >= .25 && pct[b] >= .25 ? { a, b, x: el5(a, 1) } : null;
    return { pct, side, strong: side >= .5, ph: ph === null ? null : el5(dm, ph), dh, tq };
  }
  const pc = x => Math.round(x * 100), level = (c, e, pct) => c.elements.counts[e] ? pct >= .32 ? "many" : pct <= .1 ? "few" : "mid" : c.elements.weighted[e] ? "hid" : "none";

  // ===== Hình bốn cột =====
  function shaft(k, p, live, dm) {
    const c = el("div", "shaft" + (p ? "" : " bare") + (k === "day" ? " own" : "")), part = (tag, key, cls) => { if (!live || !p) return el("span", cls); const b = btn(cls, "", () => show(key)); b.dataset.key = key; return b; };
    c.dataset.p = k; c.append(el("span", "cap", t("bt." + k)));
    const god = part("b", "s:" + k, "stem"), low = part("b", "b:" + k, "branch");
    const orb = el("span", "orb"), sq = el("span", "sq");
    if (p) {
      orb.dataset.el = p.stemEl; sq.dataset.el = p.branchEl; orb.append(el("b", "han", hanS(p.stem))); sq.append(el("b", "han", hanB(p.branch)));
      god.append(el("span", "god", k === "day" ? t("bt.dm") : dm ? nm("god", p.tenGod) : ""), orb, el("span", "nm", nm("stem", p.stem)), el("span", "sub", nm("el", p.stemEl) + " " + t("bt." + p.yinyang)));
      low.append(sq, el("span", "nm", nm("branch", p.branch)), el("span", "sub", nm("animal", p.branch) + ", " + nm("el", p.branchEl)));
    } else { god.append(el("span", "god", ""), orb, el("span", "nm", ""), el("span", "sub", "")); low.append(sq, el("span", "nm", live ? t("bt.nohour") : ""), el("span", "sub", "")); }
    c.append(god, low, el("span", "foot-l")); return c;
  }
  function hall(host, P, live, dm) { const row = el("div", "shafts"); row.append(...P4.map(k => shaft(k, P[k], live, dm))); host.replaceChildren(el("span", "beam"), row); }

  let nayEn = null;                                                                                     // tên Nạp Âm tiếng Anh nằm trong nayin.json
  function steps() {
    const row = (k, cells) => { const r = el("div", "row"), h = el("p", "rh"); h.append(el("b", "", t("bt.r." + k)), " ", el("span", "", t("bt.r." + k + ".p"))); const g = el("div", "cells"); g.append(...P4.map(p => { const c = el("div", "cell" + (p === "day" ? " own" : "")); if (C.pillars[p]) c.append(...cells(C.pillars[p], p)); else c.append(el("span", "nil", "–")); return c; })); r.append(h, g); return r; };
    const chip = (key, cls, ...kids) => { const b = btn(cls, "", () => show(key)); b.dataset.key = key; b.append(...kids); b.setAttribute("aria-label", [...kids].map(x => x.textContent || x).join(" ") + ", " + t("bt." + key.split(":")[1])); return b; };
    const nay = p => lang() === "en" && nayEn && nayEn[p.nayin.id] ? tx(nayEn[p.nayin.id].name) : p.nayin.vi;
    $("#steps").replaceChildren(
      row("hid", (p, k) => p.hidden.map((h, i) => { const b = chip("h:" + k + ":" + i, "hid " + h.role, el("b", "", nm("stem", h.stem)), el("span", "", nm("god", h.tenGod))); b.dataset.el = h.el; return b; })),
      row("life", (p, k) => [chip("l:" + k, "", el("b", "", nm("stage", p.lifeStage)))]),
      row("nayin", (p, k) => { const b = chip("n:" + k, "", el("b", "", nay(p))); b.dataset.el = p.nayin.el; return [b]; }),
      ...(!voids().length ? [] : [row("void", (p, k) => voids().includes(k) ? [chip("v:" + k, "", el("b", "", t("bt.void.y")))] : [el("span", "nil", t("bt.void.n"))])]));
    if (lang() === "en" && !nayEn) data("nayin").then(j => { nayEn = j ? j.by : {}; if (C) { steps(); mark(); } }).catch(() => {});
  }
  const voids = () => [...new Set(C.shensha.filter(s => s.id === "khong_vong").flatMap(s => s.hits.map(h => h.pillar)))];

  // ===== Thẻ ca biên: một thẻ, chỉ nêu cờ đang có =====
  function flags() {
    const has = id => C.flags.find(f => f.id === id), out = [], o = C.alt.otherSideOfJie, P = C.pillars;
    const two = (mine, other) => { const d = el("div", "two"); d.append(...[["bt.this", mine], ["bt.other", other]].map(([k, v]) => { const s = el("p"); s.append(el("span", "", t(k)), el("b", "", v)); return s; })); return d; };
    const diff = (alt, keys) => keys.filter(k => P[k] && alt[k] && P[k].han !== (alt[k].han || alt[k])), names = (alt, ks) => [ks.map(k => t("bt." + k) + " " + pairHan(P[k].han)).join(", "), ks.map(k => t("bt." + k) + " " + pairHan(alt[k].han || alt[k])).join(", ")];
    const add = (h, p, cmp) => { const s = el("div", "flag"); s.append(el("h3", "", t(h)), el("p", "", p)); if (cmp && cmp[0]) s.append(two(...cmp)); out.push(s); };
    const hm = s => s.slice(11), nj = has("near-jie"), sd = has("jie-same-day");
    if (nj && o) add("bt.f.jie", F("bt.f.jie.p", { j: nm("jie", nj.jie), n: Math.max(1, Math.round(nj.minutes)) }), names(o.pillars, diff(o.pillars, ["year", "month"])));
    if (sd && o) add("bt.f.jieday", F("bt.f.jieday.p", { j: nm("jie", sd.jie), h: new Date(sd.utcMs + C.clockUsed.offsetMin * 6e4).toISOString().slice(11, 16) }), names(o.pillars, diff(o.pillars, ["year", "month"])));
    if (has("late-zi")) { const a = C.alt.lateZiDay.pillars; add("bt.f.zi", t(C.input.zi === "late0" ? "bt.f.zi.0" : "bt.f.zi.23"), names(a, diff(a, ["day", "hour"]))); }
    if (has("tst-changes-hour") || has("tst-changes-day")) { const k = C.alt.tst ? "tst" : "clock", a = C.alt[k]; add("bt.f." + k, F("bt.f." + k + ".p", { h: hm(a.clock) }), names(a.pillars, diff(a.pillars, ["day", "hour"]))); }
    if (has("clock-gap")) add("bt.f.gap", t("bt.f.gap.p")); if (has("clock-overlap")) add("bt.f.over", t("bt.f.over.p"));
    if (has("dst-applied")) add("bt.f.dst", F("bt.f.dst.p", { n: has("dst-applied").minutes }));
    if (has("vn-clock-ambiguous")) add("bt.f.vn", F("bt.f.vn.p", { u: utc(C.clockUsed.offsetMin) }));
    $("#flags").replaceChildren(...out); $("#flags").hidden = !out.length;
  }
  const utc = m => "UTC" + (m < 0 ? "−" : "+") + Math.floor(Math.abs(m) / 60) + (m % 60 ? ":" + String(Math.abs(m) % 60).padStart(2, "0") : "");

  // ===== Năm hành =====
  function five() {
    const b = balance(C), pct = b.pct, dm = C.dayMaster.el, at = i => { const a = i * 2 * Math.PI / 5; return [150 + 104 * Math.sin(a), 150 - 104 * Math.cos(a)]; }, R = e => 17 + Math.sqrt(pct[e]) * 38;
    const s = mk("svg", { viewBox: "0 0 300 300" }), f = n => n.toFixed(1), seg = (i, j, cls, trim) => { const [x1, y1] = at(i), [x2, y2] = at(j), L = Math.hypot(x2 - x1, y2 - y1), u = (x2 - x1) / L, v = (y2 - y1) / L, a = R(EL[i]) + trim, z = L - R(EL[j]) - trim; if (z - a < 6) return ""; const px = x1 + u * z, py = y1 + v * z; return mk("g", { class: cls }, mk("path", { d: `M${f(x1 + u * a)} ${f(y1 + v * a)}L${f(px)} ${f(py)}` }), mk("path", { class: "tipp", d: `M${f(px - u * 6 - v * 4)} ${f(py - v * 6 + u * 4)}L${f(px)} ${f(py)}L${f(px - u * 6 + v * 4)} ${f(py - v * 6 - u * 4)}` })); };
    s.append(mk("circle", { class: "orbit", cx: 150, cy: 150, r: 104 })); EL.forEach((e, i) => s.append(seg(i, (i + 2) % 5, "khac", 5)));
    EL.forEach((e, i) => { const mid = (i + .5) * 2 * Math.PI / 5, x = 150 + 104 * Math.sin(mid), y = 150 - 104 * Math.cos(mid), d = mid * 180 / Math.PI; s.append(mk("path", { class: "sinh", d: "M-4-5L4 0L-4 5", transform: `translate(${f(x)} ${f(y)}) rotate(${f(d)})` })); });
    EL.forEach((e, i) => { const [x, y] = at(i), r = R(e), n = level(C, e, pct[e]), g = mk("g", { class: "node" + (n === "none" ? " off" : "") + (e === dm ? " dm" : ""), "data-el": e }, mk("circle", { cx: f(x), cy: f(y), r: f(r) })); if (e === dm) g.append(mk("circle", { class: "halo", cx: f(x), cy: f(y), r: f(r + 4) })); g.append(mk("use", { href: "/assets/batu/icons.svg#" + e, x: f(x - r * .6), y: f(y - r * .6), width: f(r * 1.2), height: f(r * 1.2) })); g.addEventListener("click", () => show("e:" + e)); s.append(g); });
    $("#ring").replaceChildren(s);
    const max = Math.max(...Object.values(pct));
    $("#els").replaceChildren(...EL.map(e => { const k = btn("elrow", "", () => show("e:" + e)), n = C.elements.counts[e], bar = el("i", "bar"), fill = el("i"); k.dataset.key = "e:" + e; k.dataset.el = e; fill.style.width = pct[e] / max * 100 + "%"; bar.append(fill);
      const a = el("span", "en"); a.append(el("b", "", nm("el", e)), el("small", "", e === dm ? t("bt.dm") : t("bt.g." + GROUP[relEl(dm, e)]))); const z = el("span", "ev"); z.append(el("b", "", t("bt.lv." + level(C, e, pct[e]))), el("small", "", F("bt.five.n", { n, t: C.elements.total }) + ", " + t("bt.st." + STATE[(EL.indexOf(e) - EL.indexOf(C.pillars.month.branchEl) + 5) % 5]))); k.append(glyph(e), a, bar, z); return k; }));
    yong(b);
  }
  function yong(b) {
    const dm = C.dayMaster, s = nm("el", dm.el), r = nm("el", el5(dm.el, 4)), E = e => nm("el", e), rows = [
      ["ph", b.ph, F("bt.ph." + (b.ph ? b.strong ? "strong" : "weak" : "even"), { s, r, n: pc(b.side), x: b.ph && E(b.ph) })],
      ["dh", elOf(b.dh[0]), F(["at", "dinh"].includes(dm.stem) && C.pillars.month.branch === "suu" ? "bt.dh.t0" : "bt.dh.t", { s: stemEl(dm.stem), b: nm("branch", C.pillars.month.branch), a: stemEl(b.dh[0]), c: b.dh[1] ? F("bt.dh.then", { x: b.dh.slice(1).map(stemEl).join(", ") }) : "" })],
      ["tq", b.tq && b.tq.x, b.tq ? F("bt.tq.t", { a: E(b.tq.a), b: E(b.tq.b), x: E(b.tq.x), n: pc(b.pct[b.tq.a]), o: pc(b.pct[b.tq.b]) }) : t("bt.tq.no")]];
    $("#yong").replaceChildren(...rows.map(([k, e, txt]) => { const d = el("div", e ? "" : "off"), dt = el("dt"), pick = e ? btn("pick", "", () => show("e:" + e)) : el("span", "pick", t("bt.pick.none")); dt.append(el("b", "", t("bt." + k)), el("small", "", t("bt." + k + ".q"))); if (e) { pick.dataset.el = e; pick.append(glyph(e), el("b", "", E(e))); } const dd = el("dd"); dd.append(el("p", "", txt)); d.append(dt, pick, dd); return d; }));
    const got = rows.filter(x => x[1]), set = [...new Set(got.map(x => x[1]))]; $("#yong-sum").textContent = got.length < 2 ? F("bt.one", { x: E(set[0]) }) : F(set.length === 1 ? "bt.agree" : "bt.differ", { x: set.length === 1 ? E(set[0]) : got.map(x => t("bt." + x[0]) + " " + E(x[1])).join(", ") });
  }

  // ===== Đại Vận =====
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x, i) => String(x).padStart(i ? 2 : 4, "0")).join("-"); };
  const nowCycle = L => L.startDate ? L.cycles.filter(c => c.yearFrom + L.startDate.slice(4) <= today()).pop() : null;
  function luck() {
    const L = C.luck, ask = $("#luck-ask"), box = $("#slips"); ask.hidden = !!L.dir; box.hidden = !L.dir;
    if (!L.dir) { $("#luck-p").textContent = t("bt.luck.ask"); ask.replaceChildren(...["m", "f"].map(s => btn("", t("bt.sex." + s), () => { sex = birth.sex = s; store.set(KEY, birth); cast(); draw(); $("#h-luck").scrollIntoView({ block: "nearest" }); const b = $("#slips .now") || $("#slips button"); if (b) b.focus({ preventScroll: true }); }))); box.replaceChildren(); return; }
    const cur = nowCycle(L), done = cur && cur.n === 8 && today() >= cur.yearFrom + 10 + L.startDate.slice(4) ? null : cur;
    $("#luck-p").textContent = F("bt.luck.p", { a: F(L.start.years + L.start.months ? "bt.ymd" : "bt.days", { y: L.start.years, m: L.start.months, n: L.start.days }), d: t(L.dir === "fwd" ? "bt.fwd" : "bt.back2") }) + (cur ? "" : " " + t("bt.luck.before"));
    box.replaceChildren(...L.cycles.map(c => { const b = btn("slip" + (c === done ? " now" : ""), "", () => show("k:" + c.n)); b.dataset.key = "k:" + c.n; const h = el("span", "vh"); h.setAttribute("aria-hidden", "true"); [[hanS(c.stem), elOf(c.stem)], [hanB(c.branch), elB(c.branch)]].forEach(([x, e]) => { const q = el("b", "han", x); q.dataset.el = e; h.append(q); });
      b.append(el("span", "ag", F("bt.age", { a: c.ageFrom, b: c.ageFrom + 9 })), el("span", "yr", c.yearFrom + "–" + (c.yearFrom + 10)), h, el("b", "nm", pairOf(c.stem, c.branch)), el("span", "gd", nm("god", c.tenGod)), el("span", "ls", nm("stage", c.lifeStage))); if (c === done) b.append(el("em", "", t("bt.now"))); return b; }));
    const n = $(".now", box); requestAnimationFrame(() => { box.scrollLeft = n ? n.offsetLeft - (box.clientWidth - n.offsetWidth) / 2 : 0; });
  }

  // ===== Quan hệ, thần sát =====
  const dots = at => { const s = mk("svg", { class: "dots", viewBox: "0 0 92 34", "aria-hidden": "true" }), x = k => 10 + P4.indexOf(k) * 24; for (let i = 1; i < at.length; i++) { const a = x(at[i - 1]), b = x(at[i]); s.append(mk("path", { d: `M${a} 24Q${(a + b) / 2} ${b - a > 30 ? -8 : 4} ${b} 24` })); } P4.forEach(k => s.append(mk("circle", { class: at.includes(k) ? "on" : "", cx: x(k), cy: 24, r: at.includes(k) ? 5 : 3 }))); return s; };
  const relName = r => t("bt.rel." + r.type) + (r.tag ? ` (${t("bt." + r.tag)})` : ""), relWho = r => [...new Set(r.at.map(k => nm("branch", C.pillars[k].branch)))].join(", ");
  function relRow(r) { const i = C.rel.indexOf(r), b = btn("tie " + r.type, "", () => show("r:" + i)); b.dataset.key = "r:" + i; const x = el("span"); x.append(el("b", "", relWho(r)), el("small", "", r.at.map(short).join(", "))); b.append(dots(r.at), x, el("em", "", relName(r))); return b; }
  const stars = () => IDS.sha.map(id => ({ id, at: P4.filter(k => C.shensha.some(s => s.id === id && s.hits.some(h => h.pillar === k))) }));
  function ties() {
    $("#ties").replaceChildren(...(C.rel.length ? C.rel.map(relRow) : [el("p", "dim", t("bt.ties.none"))]));
    const st = stars(), no = st.filter(s => !s.at.length); $("#sha").replaceChildren(...st.filter(s => s.at.length).map(s => { const b = btn("tie", "", () => show("x:" + s.id)); b.dataset.key = "x:" + s.id; const x = el("span"); x.append(el("b", "", nm("sha", s.id)), el("small", "", s.at.map(short).join(", "))); b.append(dots(s.at), x); return b; }));
    $("#sha-no").textContent = no.length === 7 ? t("bt.sha.none") : no.length ? F("bt.sha.no", { x: no.map(s => nm("sha", s.id)).join(", ") }) : "";
  }

  // ===== Khung đọc =====
  const cut = s => s.split(/(?<=[.!?]['"”’]?)\s+/), paras = s => { const out = [""]; cut(s).forEach(x => { if (out[out.length - 1].length > 330) out.push(""); out[out.length - 1] += (out[out.length - 1] ? " " : "") + x; }); if (out.length > 1 && out[out.length - 1].length < 90) out.splice(-2, 2, out.slice(-2).join(" ")); return out.map(p => el("p", "", p)); };
  const lead = v => { const s = cut(tx(v)); return s[0] ? [el("p", "lead", s[0]), ...(s[1] ? paras(s.slice(1).join(" ")) : [])] : []; };
  const block = (k, v, cls) => { const s = tx(v); if (!s) return []; const d = el("section", "blk" + (cls ? " " + cls : "")); d.append(el("h4", "", F(k, {})), ...paras(s)); return [d]; };
  const poles = (...rows) => { const r = rows.filter(x => tx(x[1])); if (!r.length) return []; const d = el("div", "poles"); d.append(...r.flatMap(x => block(...x))); return [d]; };
  let uid = 0, face = "";
  function tabs(...rows) {
    const R = rows.filter(r => tx(r[2])); if (R.length < 2) return R.flatMap(r => block(r[1], r[2]));
    const id = "f" + ++uid, bar = el("div", "fbar"), box = el("div", "fbox"), ICON = { social: "friends", work: "career" };
    const set = (n, go) => { bs.forEach((b, i) => { b.setAttribute("aria-selected", i === n); b.tabIndex = i === n ? 0 : -1; }); box.replaceChildren(...paras(tx(R[n][2]))); box.setAttribute("aria-labelledby", bs[n].id); if (go) { face = R[n][0]; bs[n].focus({ preventScroll: true }); } };
    const bs = R.map(([k, h], i) => { const b = btn("", "", () => set(i, true)); b.append(glyph(ICON[k] || k, "hoangdao"), el("span", "", t(h))); b.id = id + k; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", id); return b; });
    bar.setAttribute("role", "tablist"); box.id = id; box.setAttribute("role", "tabpanel"); box.tabIndex = 0; bar.append(...bs); bar.dataset.n = R.length;
    bar.addEventListener("keydown", e => { const i = bs.indexOf(e.target), n = bs.length, to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); set(to, true); } });
    set(Math.max(0, R.findIndex(r => r[0] === face)), false); const w = el("div", "faces"); w.append(bar, box); return [w];
  }
  const life = x => tabs(["family", "bt.s.family", x.family], ["love", "bt.s.love", x.love], ["social", "bt.s.social", x.social], ["work", "bt.s.work", x.work], ["press", "bt.s.press", x.underPressure], ["example", "bt.s.example", x.example]);
  const tag = s => s ? [el("p", "tag", s)] : [], many = v => tx(v) ? block("bt.s.school", v, "school") : [];
  const relText = (r, j) => { const x = j && j.relations && j.relations[r.type]; return x ? [x, x.forEach && x.forEach[r.n]] : []; };
  // Mỗi hàm trả {h: tiêu đề, el: hành để nhuộm khung, ctx: mã cho trợ lý, body: [nút DOM]}
  const VIEW = {
    async s(k) {
      const p = C.pillars[k];
      if (k === "day") { const x = await item("stems", p.stem), nmx = x && tx(x.name).split(" · "); return { h: nmx ? nmx[0] : stemEl(p.stem), el: p.stemEl, ctx: { kind: "stem", id: p.stem }, body: x && [...tag(nmx[1]), ...lead(x.image), ...paras(tx(x.essence)), ...poles(["bt.s.good", x.strengths], ["bt.s.shadow", x.shadow]), ...life(x), ...poles(["bt.s.sw", x.strongWeak], ["bt.s.seasons", x.bestSeasons])] }; }
      return god(p.tenGod, k, p.stemEl);
    },
    h(k, i) { const p = C.pillars[k], h = p.hidden[+i]; return god(h.tenGod, k, h.el, h.stem); },
    async p() { const p = C.pillars.day, x = await item("day-pillars", p.id); return { h: t("bt.q.p") + " " + pairOf(p.stem, p.branch), el: p.stemEl, ctx: { kind: "pillar", id: p.id }, body: x && [...lead(x.essence), ...block("bt.s.spouse", x.spousePalace), ...block("bt.s.special", x.special, "school"), ...poles(["bt.s.work", x.work], ["bt.s.shadow", x.shadow]), ...block("bt.s.tip", x.tip, "tip")] }; },
    async m() { const s = C.dayMaster.stem, b = C.pillars.month.branch, x = await item("season", s + "-" + b); return { h: F("bt.at.m", { s: stemEl(s), b: nm("branch", b) }), el: elB(b), ctx: { kind: "season", id: s + "-" + b }, body: x && [...lead(x.essence), ...block("bt.s.needs", x.needs, "tip"), ...tabs(["love", "bt.s.love", x.love], ["work", "bt.s.work", x.work], ["shadow", "bt.s.shadow", x.shadow])] }; },
    async b(k) {
      const p = C.pillars[k], x = await item("branches", p.branch), rel = C.rel.filter(r => r.at.includes(k)), own = x && x["as" + k[0].toUpperCase() + k.slice(1) + "Branch"], links = [];
      if (rel.length) { const d = el("section", "blk"), l = el("div", "list"); l.append(...rel.map(relRow)); d.append(el("h4", "", t("bt.s.ties")), l); links.push(d); }
      return { h: F("bt.at.b", { x: nm("branch", p.branch), p: short(k) }), el: p.branchEl, ctx: { kind: "branch", id: p.branch, pos: k }, body: x && [...tag([tx(x.animal), nm("el", x.element), x.hour].filter(Boolean).join(", ")), ...lead(own), ...(own ? block("bt.s.bodyp", x.essence) : lead(x.essence)), ...links] };
    },
    async n(k) { const p = C.pillars[k], x = await item("nayin", p.nayin.id); return { h: x ? tx(x.name) : p.nayin.vi, el: p.nayin.el, ctx: { kind: "nayin", id: p.nayin.id, pos: k }, body: x && [...tag(tx(x.image)), ...lead(x.essence), ...block("bt.s.shadow", x.shadow), ...block("bt.s.tip", x.tip, "tip")] }; },
    async l(k) { const p = C.pillars[k], x = await stage(p.lifeStage); return { h: F("bt.at.l", { x: nm("stage", p.lifeStage), p: short(k) }), el: C.dayMaster.el, ctx: { kind: "stage", id: p.lifeStage, pos: k }, body: x && lead(x.essence) }; },
    v(k) { return sha("khong_vong", k); }, x(id) { return sha(id); },
    async e(e) {
      const j = await data("elements"), lv = level(C, e, balance(C).pct[e]), many = j && j.by[e + "-thua"], few = j && j.by[e + "-thieu"], even = j && (j["nhan-dinh"] || []).find(x => x.el === e);
      const x = lv === "many" ? many : lv === "mid" ? even : few, rest = [["bt.s.many", many], ["bt.s.even", even], ["bt.s.few", few]].filter(r => r[1] && r[1] !== x);
      return { h: nm("el", e), el: e, ctx: x && x.id ? { kind: "element", id: x.id } : {}, body: x && [...tag(t("bt.lv." + lv) + ", " + F("bt.five.n", { n: C.elements.counts[e], t: C.elements.total })), ...lead(x.essence), ...tabs(["love", "bt.s.love", x.love], ["work", "bt.s.work", x.work]), ...block("bt.s.tip", x.tip, "tip"), ...rest.flatMap(r => fold(t(r[0]), r[1].essence))] };
    },
    async k(n) {
      const c = C.luck.cycles[n - 1], j = await data("luck"), x = j && j.by[c.tenGod], st = j && (j.lifeStages || []).find(s => s.id === c.lifeStage);
      return { h: F("bt.luck.t", { g: nm("god", c.tenGod), a: c.ageFrom, b: c.ageFrom + 9 }), el: elOf(c.stem), ctx: { kind: "luck", id: c.tenGod, stage: c.lifeStage }, body: x && [...tag(pairOf(c.stem, c.branch) + ", " + c.yearFrom + "–" + (c.yearFrom + 10)), ...lead(x.essence), ...tabs(["family", "bt.s.family", x.family], ["love", "bt.s.love", x.love], ["work", "bt.s.work", x.work], ["press", "bt.s.press", x.underPressure]), ...(st ? block("bt.s.stage", st.essence).map(d => { $("h4", d).textContent = F("bt.s.stage", { x: nm("stage", c.lifeStage) }); return d; }) : []), ...block("bt.s.tip", x.tip, "tip"), ...fold(t("bt.s.howluck"), j.howToRead)] };
    },
    async r(i) { const r = C.rel[i], j = await data("branches"), [x, one] = relText(r, j); return { h: relName(r) + ": " + relWho(r), el: elB(C.pillars[r.at[0]].branch), ctx: { kind: "branch", id: C.pillars[r.at[0]].branch, rel: r.type, with: C.pillars[r.at[1]].branch }, body: x && [...tag(r.at.map(k => t("bt." + k)).join(", ")), ...lead(one), ...fold(F("bt.s.all", { x: t("bt.rel." + r.type) }), x.essence), ...many(x.schoolNote)] }; }
  };
  const stage = id => data("luck").then(j => j && (j.lifeStages || []).find(s => s.id === id));
  const fold = (h, v) => { if (!tx(v)) return []; const d = el("details", "fold"); d.append(el("summary", "", h), ...paras(tx(v))); return [d]; };
  async function god(id, k, e, hid) {
    const x = await item("ten-gods", id), n = nm("god", id);
    return { h: hid ? F("bt.at.h", { x: n, b: nm("branch", C.pillars[k].branch), p: short(k) }) : F("bt.at", { x: n, p: short(k) }), el: e, ctx: { kind: "tengod", id, pos: k, hidden: !!hid }, body: x && [...tag(tx(x.relation)), ...lead(x.positions && x.positions[k]), ...block(hid ? "bt.s.hidden" : "bt.s.stem", hid ? x.asHidden : x.asStem), ...block("bt.s.bodyp", x.essence), ...poles(["bt.s.strong", x.whenStrong], ["bt.s.weak", x.whenWeak]), ...tabs(["family", "bt.s.family", x.family], ["love", "bt.s.love", x.love], ["work", "bt.s.work", x.work], ["social", "bt.s.social", x.social])] };
  }
  async function sha(id, k) {
    const x = await item("shensha", id), at = k ? [k] : stars().find(s => s.id === id).at, pos = x && x.inPositions || {};
    return { h: k ? F("bt.at.v", { p: short(k) }) : nm("sha", id), el: C.dayMaster.el, ctx: { kind: "shensha", id, pos: at.join(",") }, body: x && [...lead(x.essence), ...at.flatMap(p => tx(pos[p]) ? [el("section", "blk")].map(d => { d.append(el("h4", "", t("bt." + p)), ...paras(tx(pos[p]))); return d; }) : []), ...block("bt.s.two", x.balance), ...fold(t("bt.s.how"), x.how)] };
  }

  const SLOT = k => "hbnlvspm".includes(k[0]) ? "board" : k[0] === "e" ? "five" : k[0] === "k" ? "luck" : "ties", valid = k => { const [a, b, c] = k.split(":"); return a === "e" ? EL.includes(b) : a === "k" ? !!C.luck.cycles[b - 1] : a === "r" ? !!C.rel[b] : a === "x" ? stars().some(s => s.id === b && s.at.length) : !!C.pillars[b] && (a !== "h" || !!C.pillars[b].hidden[c]) && (a !== "v" || voids().includes(b)); };
  const runs = {};
  async function read(slot, go) {
    const key = open[slot], box = $("#r-" + slot), run = runs[slot] = (runs[slot] || 0) + 1; mark(); box.hidden = !key; if (!key) { box.replaceChildren(); return; }
    if (!box.firstChild) box.append(el("p", "dim", t("bt.wait")));
    let v, bad = false; try { const [a, ...z] = key.split(":"); v = await VIEW[a](...z); } catch (e) { console.warn("batu:", e.message); bad = true; }
    if (run !== runs[slot] || !C) return;
    const head = el("header", "rh2"), h = el("h3", "", v ? v.h : ""); h.tabIndex = -1; h.id = "h-" + slot; box.setAttribute("aria-labelledby", h.id);
    if (v) { box.dataset.el = v.el; head.append(glyph(v.el)); } head.append(h); if (slot !== "board") { const x = btn("x", "×", () => { open[slot] = ""; last = open.board; read(slot); sync(); tell(); const b = $(`[data-key="${key}"]`); if (b) b.focus({ preventScroll: true }); }); x.setAttribute("aria-label", t("bt.close")); head.append(x); }
    const body = el("div", "body"); if (bad) body.append(el("p", "", t("bt.err")), btn("btn ghost", t("bt.retry"), () => read(slot))); else body.append(...(v.body && v.body.length ? v.body : [el("p", "dim", t("bt.none"))]));
    box.replaceChildren(head, body); box.dataset.key = key; if (v && key === last) { ctx = { label: v.h, ctx: { page: "batu", ...v.ctx } }; tell(); }
    if (go) reach(box, h);
  }
  // Đưa khung đọc vào tầm nhìn nếu tiêu đề của nó đang nằm ngoài màn hình.
  function reach(box, h) { const y = h.getBoundingClientRect().top, soft = !matchMedia("(prefers-reduced-motion:reduce)").matches; if (y < 130 || y > innerHeight * .62) scrollTo({ top: scrollY + box.getBoundingClientRect().top - 132, behavior: soft ? "smooth" : "instant" }); h.focus({ preventScroll: true }); }
  function mark() { $$("#out [data-key]:not(.reader)").forEach(b => b.setAttribute("aria-pressed", Object.values(open).includes(b.dataset.key))); $$("#quick button").forEach(b => b.setAttribute("aria-pressed", b.dataset.key === open.board)); }
  function show(key) { const s = SLOT(key); open[s] = last = key; read(s, true); sync(); }

  // Trợ lý chỉ nhận mã mục đang đọc. Bốn trụ và thập thần đi qua nntl:chart: assistant.js chỉ gửi khi ô đồng ý được bật. Không có ngày giờ, nơi sinh, giới tính.
  let ctx = null;
  function tell() {
    document.dispatchEvent(new CustomEvent("nntl:ctx", { detail: C ? ctx : null }));
    const d = C ? { page: "batu", pillars: P4.map(k => C.pillars[k] && { stem: C.pillars[k].stem, branch: C.pillars[k].branch }), dayMaster: C.dayMaster.stem, tenGods: P4.map(k => C.pillars[k] ? C.pillars[k].tenGod : null), luck: C.luck.dir || "" } : null;
    if (JSON.stringify(d) === JSON.stringify(window.__nntlChart || null)) return; window.__nntlChart = d; document.dispatchEvent(new CustomEvent("nntl:chart", { detail: d }));
  }

  // ===== Màn =====
  const inputOf = b => { const p = b.p, i = { y: b.y, m: b.m, d: b.d, h: b.h, mi: b.mi || 0, sex: b.sex || null, zi: b.zi, tst: !!b.tst }; if (p) Object.assign(i, { lat: p.lat, lon: p.lon, tzId: p.tz }); else i.tzId = "vn"; if (b.off) i.offsetMin = b.off; return i; };
  function cast() { const c = birth && B.chart(inputOf(birth)); C = c && c.ok ? c : null; if (C) C.rel = relations(C.pillars); return C; }
  function draw() {
    const on = !!C; document.body.dataset.view = on ? "read" : "form"; $("#intro").hidden = on; $("#out").hidden = $("#up").hidden = $("#mine").hidden = !on; if (!on) { ctx = null; tell(); return; }
    $("#mine-date").textContent = lang() === "en" ? new Date(Date.UTC(birth.y, birth.m - 1, birth.d)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }) : [birth.d, birth.m, birth.y].join("/");
    $("#mine-at").textContent = [birth.h == null ? t("bt.noh") : birth.h + ":" + String(birth.mi).padStart(2, "0"), birth.p ? birth.p.name[lang()] : t("bt.place.ph")].join(", ");
    hall($("#hall"), C.pillars, true, true); steps(); flags(); five(); luck(); ties();
    $("#quick").replaceChildren(...["s", "p", "m"].map(k => { const b = btn("", t("bt.q." + k), () => show(k + ":day")); b.dataset.key = k + ":day"; return b; }));
    for (const s in open) { if (open[s] && !valid(open[s])) open[s] = s === "board" ? "s:day" : ""; read(s); }
  }
  // Nút Back của trình duyệt: nhập <-> kết quả <-> từng mục đã đọc. Trạng thái chỉ là mã vị trí, không có ngày sinh hay can chi; địa chỉ trang không đổi.
  let seen = null, restoring = false;
  const stateKey = () => C ? "read|" + last : "form";
  function sync() { const k = stateKey(); if (seen === null) history.replaceState({ nn: k }, ""); else if (!restoring && k !== seen) history.pushState({ nn: k }, ""); seen = k; }
  addEventListener("popstate", e => {
    if (!e.state || typeof e.state.nn !== "string") return; restoring = true; const [v, k] = e.state.nn.split("|"), was = !!C;
    if (v === "form" || !birth) { C = null; draw(); scrollTo({ top: 0, behavior: "instant" }); $("#h-intro").focus({ preventScroll: true }); }
    else { if (!was) { cast(); } const s = k && C && valid(k) ? SLOT(k) : "board"; last = k && valid(k) ? k : "s:day"; if (s !== "board") open[s] = last; else { open.board = last; } if (!was) { draw(); scrollTo({ top: 0, behavior: "instant" }); } read(s, was || last !== "s:day"); }
    sync(); restoring = false;
  });

  // ===== Nhập =====
  const form = $("#form"), inp = k => form.elements[k];
  function dateOf() {
    const raw = ["d", "m", "y"].map(k => inp(k).value.trim()), [d, m, y] = raw.map(Number), bad = (k, at) => ({ k, at, v: { d, m, y } }), gap = raw.findIndex(x => !/^\d+$/.test(x));
    if (gap >= 0) return bad("bt.e.empty", "dmy"[gap]); if (m < 1 || m > 12) return bad("bt.e.month", "m"); if (y < 1900) return bad("bt.e.year", "y");
    if (d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) return bad("bt.e.day", "d"); if (new Date(y, m - 1, d) > new Date()) return bad("bt.e.future", "y"); return { d, m, y };
  }
  function check() {
    const b = dateOf(); if (b.k) return b; const h = inp("h").value, mi = inp("mi").value;
    if (inp("nt").checked) b.h = null; else { if (!h || +h > 23) return { k: "bt.e.time", at: "h", v: {} }; if (+mi > 59) return { k: "bt.e.time", at: "mi", v: {} }; b.h = +h; b.mi = +mi; }
    const s = inp("place").value.trim(); if (s && !city) city = guess(s); if (s && !city) return { k: "bt.e.place", at: "place", v: {} };
    if (inp("tst").checked) { if (!city) return { k: "bt.e.tst", at: "place", v: {} }; b.tst = true; }
    if (city) b.p = { id: city.id, name: city.name, lat: city.lat, lon: city.lon, tz: city.tz }; b.zi = form.elements.zi.value; b.sex = sex || null; if (isVN(b.y) && +form.elements.off.value) b.off = +form.elements.off.value; return b;
  }
  const isVN = y => y < 1976 && y >= 1900 && (!inp("place").value.trim() || !!city && city.tz === "Asia/Ho_Chi_Minh");
  function say(e) { errKey = e; $("#err").textContent = e ? F(e.k, e.v || {}) : ""; ["d", "m", "y", "h", "mi", "place"].forEach(k => e && e.at === k ? inp(k).setAttribute("aria-invalid", "true") : inp(k).removeAttribute("aria-invalid")); }
  form.addEventListener("submit", async e => {
    e.preventDefault(); if (place.value.trim() && !cities) await loadCities(); const b = check(); if (b.k) { say(b); inp(b.at).focus(); return; }
    birth = b; if (!cast()) { birth = null; say({ k: "bt.e.calc" }); return; } say(null); store.set(KEY, birth); open = { board: "s:day", five: "", luck: "", ties: "" }; last = "s:day"; rise(); draw(); sync();
    $("#live").textContent = F("bt.live", { s: stemEl(C.dayMaster.stem) }); scrollTo({ top: 0, behavior: "instant" }); $("#h-four").focus({ preventScroll: true });
  });
  function rise() { const h = $("#hall"); h.classList.add("rise"); setTimeout(() => h.classList.remove("rise"), 2200); }
  // Cột ở màn nhập hiện dần theo từng ô đang gõ.
  function hint() {
    const y = +inp("y").value, b = dateOf(), P = {}; $("#vn").hidden = !(inp("y").value.length === 4 && isVN(y));
    if (!b.k) { const h = inp("h").value, ok = !inp("nt").checked && h && +h < 24 && +inp("mi").value < 60, c = B.chart(inputOf({ ...b, h: ok ? +h : null, mi: +inp("mi").value || 0, zi: form.elements.zi.value, p: city, tst: inp("tst").checked && city, off: isVN(y) && +form.elements.off.value })); if (c.ok) Object.assign(P, c.pillars); }
    else if (inp("y").value.length === 4 && y >= 1900) P.year = B.chart({ y, m: 7, d: 1, h: null, tzId: "vn" }).pillars.year;
    const k = P4.map(p => P[p] ? P[p].han : "").join() + lang(); if ($("#preview").dataset.k !== k) { $("#preview").dataset.k = k; hall($("#preview"), P, false, false); }
  }
  form.addEventListener("input", e => {
    const i = e.target; if (errKey) say(null); if (i.name === "nt") inp("h").disabled = inp("mi").disabled = i.checked;
    if (["d", "m", "y", "h", "mi"].includes(i.name)) { const v = i.value = i.value.replace(/\D/g, ""), typed = e.inputType && e.inputType.startsWith("insert"), next = { d: v.length === 2 || +v > 3 ? "m" : "", m: v.length === 2 || +v > 1 ? "y" : "", y: v.length === 4 && !inp("h").disabled ? "h" : "", h: v.length === 2 || +v > 2 ? "mi" : "" }[i.name]; if (typed && next) inp(next).focus(); }
    hint();
  });
  form.addEventListener("focusin", e => { if (e.target.type === "text") e.target.select(); });
  const sexes = () => $$("#sex button").forEach(b => b.setAttribute("aria-pressed", b.dataset.sex === sex));
  $("#sex").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { sex = sex === b.dataset.sex ? "" : b.dataset.sex; sexes(); } });

  // Ô nơi sinh: cùng cách tìm với trang Cung Hoàng Đạo, dùng chung cities.json.
  let cities = null, city = null, asked = null, act = -1, found = [];
  const fd = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
  const ALSO = { "vn-ho-chi-minh-city": "sai gon saigon tphcm hcm", "vn-khanh-hoa": "nha trang", "vn-lam-dong": "da lat dalat", "vn-binh-dinh": "quy nhon", "vn-nghe-an": "vinh", "vn-dong-nai": "bien hoa", "vn-dak-lak": "buon ma thuot", "vn-gia-lai": "pleiku", "vn-quang-ninh": "ha long", "vn-kien-giang": "rach gia phu quoc", "vn-binh-thuan": "phan thiet", "vn-an-giang": "long xuyen chau doc", "vn-phu-tho": "viet tri", "vn-tien-giang": "my tho", "vn-binh-duong": "thu dau mot", "vn-ninh-thuan": "phan rang", "vn-phu-yen": "tuy hoa", "vn-dong-thap": "cao lanh sa dec", "vn-long-an": "tan an" };
  const land = (c, l) => { try { return new Intl.DisplayNames([l || lang()], { type: "region" }).of(c.country); } catch (e) { return c.country; } }, place = inp("place"), menu = $("#places");
  const guess = s => cities && cities.find(c => [c.name.vi, c.name.en].some(n => fd(n) === fd(s))) || null;
  const loadCities = () => asked = asked || fetch("/data/hoangdao/cities.json").then(r => { if (!r.ok) throw new Error("cities " + r.status); return r.json(); }).then(a => { a = a.data || a; a.forEach(c => { c.key = " " + [c.name.vi, c.name.en, ALSO[c.id] || "", land(c, "vi"), land(c, "en")].map(fd).join(" "); }); cities = a; if (document.activeElement === place) list(); }).catch(e => { console.warn("batu:", e.message); asked = null; say({ k: "bt.e.cities" }); });
  function list() {
    if (!cities) return; const q = fd(place.value), rank = c => (fd(c.name[lang()]).startsWith(q) ? 0 : 2) + (c.country === "VN" ? 0 : 1);
    found = cities.filter(c => !q || c.key.includes(" " + q)).map((c, i) => [rank(c), i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 7).map(x => x[2]); act = q && found.length ? 0 : -1;
    menu.replaceChildren(...(found.length ? found.map((c, i) => { const o = el("li"); o.id = "pl-" + i; o.setAttribute("role", "option"); o.append(el("span", "", c.name[lang()]), el("small", "", [c.region && c.region[lang()], land(c)].filter(Boolean).join(", "))); return o; }) : [el("li", "none", t("bt.place.none"))])); menu.hidden = false; aim();
  }
  function aim() { $$("[role=option]", menu).forEach((o, i) => { o.setAttribute("aria-selected", i === act); if (i === act) o.scrollIntoView({ block: "nearest" }); }); place.setAttribute("aria-expanded", !menu.hidden); if (act >= 0 && !menu.hidden) place.setAttribute("aria-activedescendant", "pl-" + act); else place.removeAttribute("aria-activedescendant"); }
  const shut = () => { menu.hidden = true; aim(); }, choose = c => { city = c; place.value = c.name[lang()]; shut(); if (errKey) say(null); hint(); };
  place.addEventListener("focus", () => { loadCities(); list(); }); place.addEventListener("blur", shut); place.addEventListener("click", () => { if (menu.hidden) list(); }); place.addEventListener("input", () => { city = null; list(); });
  place.addEventListener("keydown", e => {
    const on = !menu.hidden, n = found.length; if (e.key === "Escape" && on) { e.preventDefault(); shut(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!on) list(); else if (n) { act = e.key === "ArrowDown" ? (act + 1) % n : (act + n * 2 - (act < 0 ? 0 : 1)) % n; aim(); } }
    else if (e.key === "Enter" && on && act >= 0) { e.preventDefault(); choose(found[act]); } else if (e.key === "Tab" && on && act >= 0 && !city) choose(found[act]);
  });
  menu.addEventListener("pointerdown", e => e.preventDefault()); menu.addEventListener("click", e => { const o = e.target.closest("[role=option]"); if (o) choose(found[+o.id.slice(3)]); });

  function fill(b) {
    ["d", "m", "y"].forEach(k => { inp(k).value = b ? b[k] : ""; }); const known = b && b.h != null; inp("h").value = known ? b.h : ""; inp("mi").value = known ? String(b.mi || 0).padStart(2, "0") : ""; inp("nt").checked = !!b && b.h === null; inp("h").disabled = inp("mi").disabled = inp("nt").checked;
    city = b && b.p || null; place.value = city ? city.name[lang()] : ""; sex = b && b.sex || ""; sexes(); form.elements.zi.value = b && b.zi || "early23"; inp("tst").checked = !!(b && b.tst); form.elements.off.value = b && b.off ? String(b.off) : "auto"; $("#adv").open = !!b && (b.zi === "late0" || !!b.tst || !!b.off); hint();
  }
  function toForm() { C = null; $("#live").textContent = ""; fill(birth); draw(); sync(); scrollTo({ top: 0, behavior: "instant" }); inp("d").focus({ preventScroll: true }); }
  $("#up").addEventListener("click", toForm);
  $("#wipe").addEventListener("click", () => { birth = null; store.set(KEY, false); ["mine-date", "mine-at", "hall", "steps", "flags", "ring", "els", "yong", "yong-sum", "slips", "luck-p", "ties", "sha", "sha-no", "r-board", "r-five", "r-luck", "r-ties"].forEach(i => $("#" + i).replaceChildren()); toForm(); });

  // Cột trái cao hơn màn hình thì bám theo mép dưới thay vì mép trên.
  new ResizeObserver(() => { const l = $(".left"); l.style.setProperty("--stick", Math.min(132, innerHeight - l.offsetHeight - 24) + "px"); }).observe($(".left"));

  // ===== Khởi động =====
  addEventListener("langchange", () => { if (errKey) say(errKey); if (city) place.value = city.name[lang()]; hint(); if (C) draw(); });
  const kept = store.get(KEY), tv = kept === null && store.get("nntl_birth"), sane = b => b && [b.y, b.m, b.d].every(Number.isInteger) && (b.h === null || Number.isInteger(b.h)) && (!b.p || !!b.p.tz && !!b.p.name);
  if (sane(kept)) { birth = kept; if (!cast()) birth = null; else { const [v, k] = String((history.state || {}).nn || "").split("|"); if (v === "form") C = null; else if (k && valid(k)) { open[SLOT(k)] = last = k; } } }
  fill(birth || (tv && Number.isInteger(tv.year) ? { y: tv.year, m: tv.month, d: tv.day, h: tv.exact ? tv.hour : undefined, mi: tv.minute, sex: { male: "m", female: "f" }[tv.gender] } : null));
  draw(); sync();
})();
