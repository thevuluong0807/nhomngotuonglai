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
  const glyph = id => mk("svg", { class: "ic", "aria-hidden": "true" }, mk("use", { href: `/assets/hoangdao/icons.svg#${id}` })), calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

  // ===== Tên gọi =====
  const N = {
    stem: { vi: "Giáp Ất Bính Đinh Mậu Kỷ Canh Tân Nhâm Quý", en: "Jia Yi Bing Ding Wu Ji Geng Xin Ren Gui" },
    branch: { vi: "Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi", en: "Zi Chou Yin Mao Chen Si Wu Wei Shen You Xu Hai" },
    animal: { vi: "Chuột Trâu Hổ Mèo Rồng Rắn Ngựa Dê Khỉ Gà Chó Heo", en: "Rat Ox Tiger Rabbit Dragon Snake Horse Goat Monkey Rooster Dog Pig" },
    el: { vi: "Mộc Hỏa Thổ Kim Thủy", en: "Wood Fire Earth Metal Water" },
    god: { vi: "Tỉ Kiên,Kiếp Tài,Thực Thần,Thương Quan,Thiên Tài,Chính Tài,Thất Sát,Chính Quan,Thiên Ấn,Chính Ấn", en: "Friend,Rob Wealth,Eating God,Hurting Officer,Indirect Wealth,Direct Wealth,Seven Killings,Direct Officer,Indirect Resource,Direct Resource" },
    stage: { vi: "Trường Sinh,Mộc Dục,Quan Đới,Lâm Quan,Đế Vượng,Suy,Bệnh,Tử,Mộ,Tuyệt,Thai,Dưỡng", en: "Birth,Bathing,Crowning,Office,Peak,Decline,Sickness,Death,Tomb,Severance,Embryo,Nurture" },
    sha: { vi: "Thiên Ất Quý Nhân,Đào Hoa,Dịch Mã,Hoa Cái,Lộc Thần,Dương Nhẫn,Không Vong", en: "Heavenly Noble,Peach Blossom,Travelling Horse,Canopy,Prosperity Star,Goat Blade,Void" },
    jie: { vi: "Lập Xuân,Kinh Trập,Thanh Minh,Lập Hạ,Mang Chủng,Tiểu Thử,Lập Thu,Bạch Lộ,Hàn Lộ,Lập Đông,Đại Tuyết,Tiểu Hàn", en: "Start of Spring,Awakening of Insects,Clear and Bright,Start of Summer,Grain in Ear,Minor Heat,Start of Autumn,White Dew,Cold Dew,Start of Winter,Major Snow,Minor Cold" },
    qi: { vi: "Vũ Thủy,Xuân Phân,Cốc Vũ,Tiểu Mãn,Hạ Chí,Đại Thử,Xử Thử,Thu Phân,Sương Giáng,Tiểu Tuyết,Đông Chí,Đại Hàn", en: "Rain Water,Spring Equinox,Grain Rain,Grain Buds,Summer Solstice,Major Heat,End of Heat,Autumn Equinox,Frost Descent,Minor Snow,Winter Solstice,Major Cold" }
  }, IDS = { stem: B.STEMS, branch: B.BRANCHES, animal: B.BRANCHES, el: EL, god: B.TEN_GODS, stage: B.STAGES, sha: ["thien_at", "dao_hoa", "dich_ma", "hoa_cai", "loc_than", "duong_nhan", "khong_vong"], jie: "lichun jingzhe qingming lixia mangzhong xiaoshu liqiu bailu hanlu lidong daxue xiaohan".split(" "), qi: B.QI.map(q => q.id) };
  // Chữ khắc trên ấn. Chỉ dùng chữ có trong assets/batu/kai.woff2 (thêm chữ thì dựng lại font bằng dev/team/artifacts/batu2/build_assets.py).
  const HAN = { el: "木 火 土 金 水", god: "比肩 劫財 食神 傷官 偏財 正財 七殺 正官 偏印 正印", stage: "長生 沐浴 冠帶 臨官 帝旺 衰 病 死 墓 絕 胎 養", sha: "天乙 桃花 驛馬 華蓋 祿神 羊刃 空亡", rel: { combine6: "六合", clash6: "六沖", trine: "三合", season: "三會", punish: "相刑", harm6: "六害", break6: "相破" } };
  const hz = (kind, id) => HAN[kind].split(" ")[IDS[kind].indexOf(id)] || "";
  const seal = (s, cls) => { const x = el("span", "seal" + (cls ? " " + cls : "") + (s.length > 1 ? " duo" : ""), s); x.setAttribute("aria-hidden", "true"); return x; }, elSeal = e => { const s = seal(hz("el", e), "ofel"); s.dataset.el = e; return s; };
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

  // ===== Chữ cọ =====
  // brush.json: mỗi chữ là danh sách [viền nét, đường đi của bút]. wet: từng nét hiện theo đường bút (nét to chạy trong khuôn viền nét).
  let INK = null, inkId = 0; const dry = [];
  function han(c, wet) { const s = el("b", "han", c); if (INK) ink(s, c, wet); else dry.push([s, c]); return s; }
  function ink(s, c, wet) {
    const S = INK[c]; if (!S) return; const g = mk("g", { transform: "matrix(1 0 0 -1 0 900)" });
    S.forEach(([edge, path], i) => { if (!wet) { g.append(mk("path", { d: edge })); return; } const id = "ink" + ++inkId, p = mk("path", { d: path, pathLength: 1, class: "pen", "clip-path": `url(#${id})` }); p.style.setProperty("--n", i); p.style.setProperty("--of", S.length); g.append(mk("clipPath", { id }, mk("path", { d: edge })), p); });
    s.classList.add("inked"); s.replaceChildren(el("span", "sr", c), mk("svg", { viewBox: "0 0 1024 1024", "aria-hidden": "true" }, g));
  }
  fetch("/assets/batu/brush.json").then(r => r.ok ? r.json() : Promise.reject(new Error("brush " + r.status))).then(j => { INK = j; dry.splice(0).forEach(x => ink(...x)); $("#title-ink").replaceChildren(han("八", !calm()), han("字", !calm())); }).catch(e => console.warn("batu:", e.message)); // hỏng thì giữ chữ in

  // ===== Bốn trụ: bốn cuộn trục treo =====
  // mode: live = bấm được, "pv" = xem trước khi nhập (có thể mới biết mỗi chi), "rite" = trong nghi thức
  function shaft(k, p, mode, wet) {
    const live = mode === "live", c = el("div", "shaft" + (p ? "" : " bare") + (k === "day" ? " own" : "")), part = (key, cls) => { if (!live || !p) return el("span", cls); const b = btn(cls, "", () => show(key)); b.dataset.key = key; return b; };
    const sign = (ch, e) => { const g = el("span", "sign"); if (e) g.dataset.el = e; if (ch) g.append(el("i", "bloom"), han(ch, wet)); return g; };
    c.dataset.p = k; c.append(el("span", "cap", mode === "pv" ? short(k) : t("bt." + k))); const god = part("s:" + k, "stem"), low = part("b:" + k, "branch"), S = p && p.stem, dm = k === "day";
    if (mode !== "pv") { const g = el("span", "god"); if (p) g.append(seal(dm ? "日主" : hz("god", p.tenGod)), el("span", "", dm ? t("bt.dm") : nm("god", p.tenGod))); god.append(g); }
    god.append(sign(S && hanS(S), S && p.stemEl), el("span", "nm", S ? nm("stem", S) : "")); low.append(sign(p && hanB(p.branch), p && elB(p.branch)), el("span", "nm", p ? nm("branch", p.branch) : live ? t("bt.nohour") : ""));
    if (mode !== "pv") { god.append(el("span", "sub", S ? nm("el", p.stemEl) + " " + t("bt." + p.yinyang) : "")); low.append(el("span", "sub", p ? nm("animal", p.branch) + ", " + nm("el", p.branchEl) : "")); }
    c.append(god, low); return c;
  }
  // Chỉ hồng nối bốn trục cuộn, nút thắt ở trụ ngày.
  const thread = () => { const x = el("span", "thread"), cord = mk("svg", { viewBox: "0 0 400 44", preserveAspectRatio: "none" }, ...[50, 150, 250, 350].map(c => mk("path", { class: "cord", d: `M${c - 26} 44L${c} 20L${c + 26} 44` })), mk("path", { d: "M50 20Q100 46 150 20Q200 46 250 20Q300 46 350 20" })); x.setAttribute("aria-hidden", "true"); x.append(cord, mk("svg", { class: "knot", viewBox: "-12 -14 24 44" }, mk("path", { d: "M0-11L11 0L0 11L-11 0ZM-5.500-5.500L5.500 5.500M5.500-5.500L-5.500 5.500M0-11C-9-15-15-9-11 0M0-11C9-15 15-9 11 0M0 11V16M-2.500 28L-1.500 16H1.500L2.500 28M0 16V29" }))); return x; };
  function hall(host, P, mode, wet) { const row = el("div", "shafts"); row.append(...P4.map(k => shaft(k, P[k], mode, wet))); host.replaceChildren(thread(), row); }

  // ===== Lạc Bàn =====
  // Mặt đế đứng yên (24 sơn, Hậu Thiên Bát Quái, Nam ở trên); ba vòng quay (24 tiết, 12 chi, 10 can) đưa ô cần đọc lên vạch chuẩn ở đỉnh; kim chỉ sơn của chi giờ.
  const TERMS = [...B.JIE, ...B.QI].sort((a, b) => (a.lon + 45) % 360 - (b.lon + 45) % 360), termAt = ms => Math.floor((B.sunLon(B.jdOfMs(ms)) + 45) % 360 / 15) % 24, termName = q => nm("jie", q.id) || nm("qi", q.id);
  function luopan() {
    const box = el("div", "pan"), layer = (cls, ...k) => { const s = mk("svg", { class: cls, viewBox: "-500 -500 1000 1000" }, ...k); box.append(s); return s; }, ring = (a, b, cls) => mk("circle", { r: (a + b) / 2, "stroke-width": a - b, class: "band " + (cls || "") });
    const put = (deg, ...k) => mk("g", { transform: `rotate(${deg})` }, ...k), ch = (c, r, size) => mk("text", { y: -r, dy: ".35em", "font-size": size }, c), cuts = (n, a, b, off) => mk("path", { class: "cut", d: Array.from({ length: n }, (_, i) => { const q = (i + (off || 0)) * 2 * Math.PI / n, x = Math.sin(q), y = -Math.cos(q); return `M${(x * a).toFixed(1)} ${(y * a).toFixed(1)}L${(x * b).toFixed(1)} ${(y * b).toFixed(1)}`; }).join("") });
    layer("base", ring(500, 476, "rim"), cuts(120, 494, 484), cuts(24, 497, 479), ring(396, 344, "mid"), cuts(24, 396, 344, .5), ...[..."子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬"].map((c, i) => put(180 + i * 15, ch(c, 370, 30))),
      ring(230, 180, "mid"), ...["010", "001", "100", "011", "101", "000", "110", "111"].map((q, i) => put(180 + i * 45, mk("path", { class: "gua", d: [...q].map((l, n) => { const y = -191 - n * 13; return l === "1" ? `M-24 ${y}H24` : `M-24 ${y}H-5M5 ${y}H24`; }).join("") }))));
    const rings = { term: layer("spin", ring(476, 396), cuts(24, 476, 396, .5), ...TERMS.map((q, i) => put(i * 15, ch(q.han[0], 455, 32), ch(q.han[1], 418, 32)))), branch: layer("spin", ring(344, 286), cuts(12, 344, 286, .5), ...[...B.BRANCH_HAN].map((c, i) => put(i * 30, ch(c, 314, 44)))), stem: layer("spin", ring(286, 230, "deep"), cuts(10, 286, 230, .5), ...[...B.STEM_HAN].map((c, i) => put(i * 36, ch(c, 257, 40))), mk("circle", { r: 168, class: "yang" }), mk("path", { class: "yin", d: "M0-168A168 168 0 0 1 0 168A84 84 0 0 1 0 0A84 84 0 0 0 0-168Z" }), mk("circle", { cy: -84, r: 24, class: "yin" }), mk("circle", { cy: 84, r: 24, class: "yang" })) };
    const needle = layer("spin needle", mk("path", { d: "M0-348L13-300L0-314L-13-300Z" })); layer("fix", mk("path", { class: "red", d: "M0-500V-180M0 180V500M-500 0H-180M180 0H500" }), mk("path", { class: "gate", d: "M-46-396L-61-472A476 476 0 0 1 61-472L46-396" }), mk("path", { class: "gate tipp", d: "M-13-500H13L0-478Z" }));
    const turn = new Map(), spin = (s, deg, extra) => { const was = turn.get(s) || 0, to = deg + 360 * Math.round((was - deg) / 360) + (extra || 0) * 360; turn.set(s, to); s.style.transform = `rotate(${to}deg)`; };
    // v: {term, stem, branch, hour} là chỉ số ô, thiếu thì vòng đó đứng yên
    const dial = (v, extra) => { for (const [k, n] of [["term", 24], ["branch", 12], ["stem", 10]]) if (v[k] != null) { spin(rings[k], -v[k] * 360 / n, (k === "branch" ? -1 : 1) * (extra || 0)); $$("g", rings[k]).forEach((g, i) => g.classList.toggle("on", i === v[k])); } if (v.hour != null) { spin(needle, 180 + v.hour * 30); needle.classList.add("on"); } };
    return { box, dial, rest: () => { $$(".on", box).forEach(g => g.classList.remove("on")); } };
  }
  const slot = p => p ? { stem: p.stem ? B.STEMS.indexOf(p.stem) : null, branch: B.BRANCHES.indexOf(p.branch) } : {};
  // Dòng chữ dưới Lạc Bàn: tiết khí đang ứng và giờ chi.
  function tellPan(host, term, hour) { const out = []; if (term != null) out.push(el("b", "", termName(TERMS[term]))); if (hour != null) out.push(el("span", "", F("bt.pan.hour", { b: nm("branch", B.BRANCHES[hour]), a: (hour * 2 + 23) % 24, z: hour * 2 + 1 }))); host.replaceChildren(...out); }

  // ===== Nghi thức dựng trụ =====
  // Lớp phủ khoảng 4 giây: Lạc Bàn khóa tiết khí, rồi quay tới can chi của từng trụ, cuộn mở, chữ viết từng nét, ấn đóng xuống; xong thì bốn cuộn bay về chỗ thật. Giảm chuyển động thì bỏ hẳn.
  const T0 = 850, GAP = 520; let stopRite = null;
  function rite() {
    if (calm()) return $("#h-four").focus({ preventScroll: true });
    const box = el("div", "rite"), pan = luopan(), h = el("div", "hall"), cap = el("div", "tell"), T = [], at = (ms, f) => T.push(setTimeout(f, ms)), P = C.pillars, main = $("#main"), term = termAt(C.utcMs), out = $("#out"); hall(h, P, "rite", true); [pan.box, h, cap].forEach(x => x.setAttribute("aria-hidden", "true"));
    $$(".shaft", h).forEach((s, i) => s.style.setProperty("--at", T0 + i * GAP + "ms")); box.style.setProperty("--end", T0 + 4 * GAP + "ms"); out.classList.add("fresh"); $$(".seen", out).forEach(x => x.classList.remove("seen")); document.body.classList.add("riting");
    const end = (fly, quiet) => {
      if (!stopRite) return; stopRite = null; T.forEach(clearTimeout); const off = () => { box.remove(); document.body.classList.remove("riting"); }; main.inert = false; if (!quiet) $("#h-four").focus({ preventScroll: true }); if (C && !quiet) watch(); if (!fly) return off();
      const a = h.getBoundingClientRect(), b = $("#hall").getBoundingClientRect(); box.classList.add("leave"); h.animate([{ transform: "none" }, { transform: `translate(${b.left - a.left}px,${b.top - a.top}px) scale(${b.width / a.width},${b.height / a.height})` }], { duration: 620, easing: "cubic-bezier(.5,0,.15,1)", fill: "forwards" }).finished.then(off, off);
    };
    const skip = btn("btn ghost", t("bt.skip"), () => end(false)); box.append(pan.box, h, cap, skip); box.addEventListener("keydown", e => { if (e.key === "Escape") end(false); }); document.body.append(box); main.inert = true; skip.focus({ preventScroll: true }); stopRite = () => end(false, true);
    at(30, () => { pan.dial({ term, stem: 0, branch: 0 }, 1); tellPan(cap, term); });
    P4.forEach((k, i) => { if (P[k]) at(T0 + i * GAP - 260, () => { pan.dial({ ...slot(P[k]), hour: k === "hour" ? slot(P[k]).branch : null }); box.classList.add("fast"); if (k === "hour") tellPan(cap, term, slot(P[k]).branch); }); });
    at(T0 + 4 * GAP + 1050, () => end(true));
  }
  // Sau nghi thức: ngũ hành chảy vào vòng và Đại Vận mở như cuộn giấy khi cuộn tới.
  const eye = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("seen"); eye.unobserve(e.target); } }), { rootMargin: "0px 0px -22%" }), watch = () => [$("#out .wuxing"), $("#slips")].forEach(x => eye.observe(x));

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
    s.append(mk("circle", { class: "orbit", cx: 150, cy: 150, r: 104 }), mk("circle", { class: "orbit flow", cx: 150, cy: 150, r: 104 })); EL.forEach((e, i) => s.append(seg(i, (i + 2) % 5, "khac", 5)));
    EL.forEach((e, i) => { const mid = (i + .5) * 2 * Math.PI / 5, x = 150 + 104 * Math.sin(mid), y = 150 - 104 * Math.cos(mid), d = mid * 180 / Math.PI; s.append(mk("path", { class: "sinh", d: "M-4-5L4 0L-4 5", transform: `translate(${f(x)} ${f(y)}) rotate(${f(d)})` })); });
    EL.forEach((e, i) => { const [x, y] = at(i), r = R(e), n = level(C, e, pct[e]), g = mk("g", { class: "node" + (n === "none" ? " off" : "") + (e === dm ? " dm" : ""), "data-el": e }, mk("circle", { cx: f(x), cy: f(y), r: f(r) })); if (e === dm) g.append(mk("circle", { class: "halo", cx: f(x), cy: f(y), r: f(r + 4) })); g.append(mk("text", { class: "eh", x: f(x), y: f(y), dy: ".35em", "font-size": f(r * 1.15) }, hz("el", e))); g.style.setProperty("--i", i); g.addEventListener("click", () => show("e:" + e)); s.append(g); });
    $("#ring").replaceChildren(s);
    const max = Math.max(...Object.values(pct));
    $("#els").replaceChildren(...EL.map(e => { const k = btn("elrow", "", () => show("e:" + e)), n = C.elements.counts[e], bar = el("i", "bar"), fill = el("i"); k.dataset.key = "e:" + e; k.dataset.el = e; fill.style.width = pct[e] / max * 100 + "%"; bar.append(fill);
      const a = el("span", "en"); a.append(el("b", "", nm("el", e)), el("small", "", e === dm ? t("bt.dm") : t("bt.g." + GROUP[relEl(dm, e)]))); const z = el("span", "ev"); z.append(el("b", "", t("bt.lv." + level(C, e, pct[e]))), el("small", "", F("bt.five.n", { n, t: C.elements.total }) + ", " + t("bt.st." + STATE[(EL.indexOf(e) - EL.indexOf(C.pillars.month.branchEl) + 5) % 5]))); k.append(elSeal(e), a, bar, z); return k; }));
    yong(b);
  }
  function yong(b) {
    const dm = C.dayMaster, s = nm("el", dm.el), r = nm("el", el5(dm.el, 4)), E = e => nm("el", e), rows = [
      ["ph", b.ph, F("bt.ph." + (b.ph ? b.strong ? "strong" : "weak" : "even"), { s, r, n: pc(b.side), x: b.ph && E(b.ph) })],
      ["dh", elOf(b.dh[0]), F(["at", "dinh"].includes(dm.stem) && C.pillars.month.branch === "suu" ? "bt.dh.t0" : "bt.dh.t", { s: stemEl(dm.stem), b: nm("branch", C.pillars.month.branch), a: stemEl(b.dh[0]), c: b.dh[1] ? F("bt.dh.then", { x: b.dh.slice(1).map(stemEl).join(", ") }) : "" })],
      ["tq", b.tq && b.tq.x, b.tq ? F("bt.tq.t", { a: E(b.tq.a), b: E(b.tq.b), x: E(b.tq.x), n: pc(b.pct[b.tq.a]), o: pc(b.pct[b.tq.b]) }) : t("bt.tq.no")]];
    $("#yong").replaceChildren(...rows.map(([k, e, txt]) => { const d = el("div", e ? "" : "off"), dt = el("dt"), pick = e ? btn("pick", "", () => show("e:" + e)) : el("span", "pick", t("bt.pick.none")); dt.append(el("b", "", t("bt." + k)), el("small", "", t("bt." + k + ".q"))); if (e) { pick.dataset.el = e; pick.append(elSeal(e), el("b", "", E(e))); } const dd = el("dd"); dd.append(el("p", "", txt)); d.append(dt, pick, dd); return d; }));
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
    box.replaceChildren(...L.cycles.map(c => { const b = btn("slip" + (c === done ? " now" : ""), "", () => show("k:" + c.n)); b.dataset.key = "k:" + c.n; const h = el("span", "vh"); h.setAttribute("aria-hidden", "true"); [[hanS(c.stem), elOf(c.stem)], [hanB(c.branch), elB(c.branch)]].forEach(([x, e]) => { const q = han(x); q.dataset.el = e; h.append(q); });
      b.append(el("span", "ag", F("bt.age", { a: c.ageFrom, b: c.ageFrom + 9 })), el("span", "yr", c.yearFrom + "–" + (c.yearFrom + 10)), h, el("b", "nm", pairOf(c.stem, c.branch)), el("span", "gd", nm("god", c.tenGod)), el("span", "ls", nm("stage", c.lifeStage))); if (c === done) b.append(el("em", "", t("bt.now"))); b.style.setProperty("--i", c.n - 1); return b; }));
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
    const bs = R.map(([k, h], i) => { const b = btn("", "", () => set(i, true)); b.append(glyph(ICON[k] || k), el("span", "", t(h))); b.id = id + k; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", id); return b; });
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
  function sealOf(key) { const [a, x, i] = key.split(":"), p = C.pillars[x]; return { s: () => x === "day" ? hanS(p.stem) : hz("god", p.tenGod), h: () => hz("god", p.hidden[i].tenGod), p: () => p.han, m: () => hanB(C.pillars.month.branch) + "月", b: () => hanB(p.branch), n: () => hz("el", p.nayin.el), l: () => hz("stage", p.lifeStage), v: () => "空亡", x: () => hz("sha", x), e: () => hz("el", x), k: () => C.luck.cycles[x - 1].han, r: () => HAN.rel[C.rel[x].type] }[a](); }
  async function read(slot, go) {
    const key = open[slot], box = $("#r-" + slot), run = runs[slot] = (runs[slot] || 0) + 1; mark(); box.hidden = !key; if (!key) { box.replaceChildren(); return; }
    if (!box.firstChild) box.append(el("p", "dim", t("bt.wait")));
    let v, bad = false; try { const [a, ...z] = key.split(":"); v = await VIEW[a](...z); } catch (e) { console.warn("batu:", e.message); bad = true; }
    if (run !== runs[slot] || !C) return;
    const head = el("header", "rh2"), h = el("h3", "", v ? v.h : ""); h.tabIndex = -1; h.id = "h-" + slot; box.setAttribute("aria-labelledby", h.id);
    if (v) { box.dataset.el = v.el; head.append(seal(sealOf(key), "big")); } head.append(h); if (slot !== "board") { const x = btn("x", "×", () => { open[slot] = ""; last = open.board; read(slot); sync(); tell(); const b = $(`[data-key="${key}"]`); if (b) b.focus({ preventScroll: true }); }); x.setAttribute("aria-label", t("bt.close")); head.append(x); }
    const body = el("div", "body"); if (bad) body.append(el("p", "", t("bt.err")), btn("btn ghost", t("bt.retry"), () => read(slot))); else body.append(...(v.body && v.body.length ? v.body : [el("p", "dim", t("bt.none"))]));
    box.replaceChildren(head, body); box.dataset.key = key; if (v && key === last) { ctx = { label: v.h, ctx: { page: "batu", ...v.ctx } }; tell(); }
    if (go) reach(box, h);
  }
  // Đưa khung đọc vào tầm nhìn nếu tiêu đề của nó đang nằm ngoài màn hình.
  function reach(box, h) { const y = h.getBoundingClientRect().top, soft = !calm(); if (y < 130 || y > innerHeight * .62) scrollTo({ top: scrollY + box.getBoundingClientRect().top - 132, behavior: soft ? "smooth" : "instant" }); h.focus({ preventScroll: true }); }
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
    if (stopRite) stopRite(); $("#out").classList.remove("fresh");
    const on = !!C; document.body.dataset.view = on ? "read" : "form"; $("#intro").hidden = on; $("#out").hidden = $("#up").hidden = $("#mine").hidden = !on; if (!on) { ctx = null; tell(); return; }
    $("#mine-date").textContent = lang() === "en" ? new Date(Date.UTC(birth.y, birth.m - 1, birth.d)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }) : [birth.d, birth.m, birth.y].join("/");
    $("#mine-at").textContent = [birth.h == null ? t("bt.noh") : birth.h + ":" + String(birth.mi).padStart(2, "0"), birth.p ? birth.p.name[lang()] : t("bt.place.ph")].join(", ");
    hall($("#hall"), C.pillars, "live"); steps(); flags(); five(); luck(); ties();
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
    birth = b; if (!cast()) { birth = null; say({ k: "bt.e.calc" }); return; } say(null); store.set(KEY, birth); open = { board: "s:day", five: "", luck: "", ties: "" }; last = "s:day"; draw(); sync();
    $("#live").textContent = F("bt.live", { s: stemEl(C.dayMaster.stem) }); scrollTo({ top: 0, behavior: "instant" }); rite();
  });
  // Lạc Bàn và bốn cuộn xem trước trả lời từng ô đang gõ. at: ô vừa đổi, để vòng can chi quay tới đúng trụ của ô đó.
  const disc = luopan(); $("#stage").prepend(disc.box);
  function hint(at) {
    const y = +inp("y").value, m = +inp("m").value, d = +inp("d").value, yes = inp("y").value.length === 4 && y >= 1900, b = dateOf(), h = inp("h").value, hOk = !inp("nt").checked && h && +h < 24 && +inp("mi").value < 60; let P = {}, term = null;
    $("#vn").hidden = !(inp("y").value.length === 4 && isVN(y));
    if (!b.k) { const c = B.chart(inputOf({ ...b, h: hOk ? +h : null, mi: +inp("mi").value || 0, zi: form.elements.zi.value, p: city, tst: inp("tst").checked && city, off: isVN(y) && +form.elements.off.value })); if (c.ok) { P = { ...c.pillars }; term = termAt(c.utcMs); } }
    else {
      if (yes) P.year = B.chart({ y, m: 7, d: 1, h: null, tzId: "vn" }).pillars.year;
      if (m >= 1 && m <= 12) { const dOk = d >= 1 && d <= new Date(Date.UTC(yes ? y : 2000, m, 0)).getUTCDate(); term = termAt(Date.UTC(yes ? y : 2000, m - 1, dOk ? d : 15, 5)); if (dOk) P.month = { branch: B.BRANCHES[(2 + (term >> 1)) % 12] }; }  // chưa đủ ngày tháng năm: tiết theo năm 2000, lệch tối đa một ngày
    }
    if (!P.hour && hOk) P.hour = { branch: B.BRANCHES[Math.floor((+h + 1) % 24 / 2)] };
    const host = $("#preview"); if (!host.firstChild) hall(host, {}, "pv"); $$(".shaft", host).forEach((old, i) => { const p = P[P4[i]], id = p ? (p.stem || "") + p.branch : "", k = id + lang(); if (old.dataset.k === k) return; const n = shaft(P4[i], p, "pv", !!id && old.dataset.id !== id && !calm()); n.dataset.k = k; n.dataset.id = id; old.replaceWith(n); });
    const near = P[{ y: "year", m: "month", d: "day", h: "hour", mi: "hour" }[at]] || P.hour || P.day || P.month || P.year, hour = P.hour ? B.BRANCHES.indexOf(P.hour.branch) : null; disc.rest(); disc.dial({ term, ...slot(near), hour }); tellPan($("#tell"), term, hour);
  }
  form.addEventListener("input", e => {
    const i = e.target; if (errKey) say(null); if (i.name === "nt") inp("h").disabled = inp("mi").disabled = i.checked;
    if (["d", "m", "y", "h", "mi"].includes(i.name)) { const v = i.value = i.value.replace(/\D/g, ""), typed = e.inputType && e.inputType.startsWith("insert"), next = { d: v.length === 2 || +v > 3 ? "m" : "", m: v.length === 2 || +v > 1 ? "y" : "", y: v.length === 4 && !inp("h").disabled ? "h" : "", h: v.length === 2 || +v > 2 ? "mi" : "" }[i.name]; if (typed && next) inp(next).focus();
      if (v && !calm()) i.parentNode.animate([{ opacity: .85, scale: .1 }, { opacity: 0, scale: 1 }], { duration: 900, easing: "ease-out", pseudoElement: "::after" }); }        // giọt mực loang trong ô vừa điền
    hint(i.name);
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
