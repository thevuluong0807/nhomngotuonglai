// Trang Kinh Dịch: hỏi -> gieo sáu hào -> đọc quẻ gốc, hào động, quẻ biến; duyệt cả 64 quẻ. Tính toán: kinhdich-core.js; chữ giao diện: kinhdich-i18n.js; lời quẻ: data/kinhdich/*.json, tải khi cần, thiếu thì ẩn.
// sessionStorage nntl_kinhdich = {q, m, nums, lines:[6|7|8|9…]} (chưa đủ 6 hào = đang gieo dở; Tự nhập có thể có null). Câu hỏi không bao giờ rời trình duyệt.
// history.state.nn chỉ là mã màn: ask | cast | read|primary|all | look|h5|nuclear|all. Quẻ đã gieo và câu hỏi không nằm trong đó, địa chỉ trang không đổi.
// Mâm đồng xếp 64 quẻ theo vòng Tiên Thiên (Phục Hy): biết thêm một hào từ dưới lên thì cung còn sáng thu lại một nửa, 64 -> 32 -> … -> 1.
(function () {
  "use strict";
  const { $, $$, el, t } = nntl, K = KINHDICH, D = document.documentElement, KEY = "nntl_kinhdich", TRI = K.TRIGRAMS, TABS = ["all", "love", "work", "decision", "shadow", "advice"];
  const lang = () => D.lang === "en" ? "en" : "vi", F = (k, v) => t(k).replace(/\{(\w+)\}/g, (_, x) => v[x]), tx = v => !v ? "" : typeof v === "string" ? v : v[lang()] || "";
  const store = { get() { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } }, set(v) { try { v ? sessionStorage.setItem(KEY, JSON.stringify(v)) : sessionStorage.removeItem(KEY); } catch (e) { /* bị chặn: chỉ mất phần nhớ trong phiên */ } } };
  const btn = (cls, txt, fn) => { const b = el("button", cls, txt); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };
  const han = (txt, cls) => { const s = el("span", "but" + (cls ? " " + cls : ""), txt); s.lang = "zh-Hant"; s.setAttribute("aria-hidden", "true"); return s; };
  const NS = "http://www.w3.org/2000/svg", mk = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
  const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches, yang = v => v === 7 || v === 9 || v === 1, moves = v => v === 6 || v === 9;

  // ===== Tên =====
  const TN = { vi: "Càn Đoài Ly Chấn Tốn Khảm Cấn Khôn".split(" "), en: "Qián Duì Lí Zhèn Xùn Kǎn Gèn Kūn".split(" ") }, NAT = { vi: "Trời Đầm Lửa Sấm Gió Nước Núi Đất".split(" "), en: "Heaven Lake Fire Thunder Wind Water Mountain Earth".split(" ") }, HV = "Thiên Trạch Hỏa Lôi Phong Thủy Sơn Địa".split(" ");
  const tri = id => TRI.indexOf(id), tName = id => TN[lang()][tri(id)], tNat = id => NAT[lang()][tri(id)], name = n => K.NAMES[n - 1][lang() === "en" ? "pinyin" : "vi"], id = n => "h" + n;
  // Thủy Lôi Truân, Thuần Càn; tiếng Anh: Water over Thunder
  const full = h => lang() === "en" ? tNat(h.upper) + " over " + tNat(h.lower) : h.upper === h.lower ? F("kd.pure", { name: name(h.n) }) : [HV[tri(h.upper)], HV[tri(h.lower)], name(h.n)].join(" ");
  const posHan = (v, i) => { const x = yang(v) ? "九" : "六"; return i === 0 ? "初" + x : i === 5 ? "上" + x : x + "二三四五"[i - 1]; };
  const lineSay = v => t(yang(v) ? "kd.yang" : "kd.yin") + (moves(v) ? " " + t("kd.moving") : "");

  // ===== Trạng thái =====
  let kd = store.get(), view = "ask", who = "primary", tab = "all", look = null, rel = "", run = 0, skipWait = null, fresh = false;
  if (!kd || !Array.isArray(kd.lines) || kd.lines.length > 6 || kd.lines.some(v => v !== null && ![6, 7, 8, 9].includes(v)) || !["coins", "yarrow", "numbers", "manual"].includes(kd.m)) kd = null;
  const done = () => !!kd && kd.lines.length === 6 && kd.lines.every(Boolean);

  // ===== Hình quẻ =====
  // Một nét vẽ cho cả quẻ: dùng ở vòng 64 quẻ, lưới, thẻ nhỏ. lines dưới -> trên.
  const strokes = (lines, x, y, w, step) => lines.map((v, i) => { const Y = +(y - i * step).toFixed(2); return yang(v) ? `M${x} ${Y}h${w}` : `M${x} ${Y}h${+(w * .4).toFixed(2)}m${+(w * .2).toFixed(2)} 0h${+(w * .4).toFixed(2)}`; }).join("");
  const mini = (lines, cls) => mk("svg", { class: "mini " + (cls || ""), viewBox: `0 0 24 ${lines.length * 5 - 1}`, "aria-hidden": "true" }, mk("path", { d: strokes(lines, 1, lines.length * 5 - 3, 22, 5) }));
  // Bó thẻ tre: mỗi hào một thẻ, hào 1 dưới cùng, buộc bằng dây da. Hào động mang dấu cổ: ○ lão dương, × lão âm.
  function slip(v, i, isNew) {
    const s = el("div", "slip" + (isNew ? " new" : "")); s.dataset.i = i + 1; if (!v) { s.classList.add("blank"); return s; }
    s.dataset.v = v; const bar = el("span", "yao"); bar.append(el("i"), el("i")); s.append(han(posHan(v, i), "pos"), bar, el("span", "mk")); return s;
  }
  function mat(lines, o = {}) {
    const m = el("div", "mat " + (o.cls || "")), ls = Array.from({ length: 6 }, (_, i) => lines[i]); m.setAttribute("role", "img");
    const l = ls.filter(Boolean).map(lineSay).join(", "); m.setAttribute("aria-label", o.n ? F("kd.mat", { n: o.n, name: name(o.n), l }) : l ? F("kd.mat.part", { l }) : t("kd.mat.none"));
    m.append(...ls.map((v, i) => slip(v, i, o.isNew === i)).reverse()); return m;
  }

  // ===== Mâm đồng =====
  const pol = (a, r) => { const q = a * Math.PI / 180; return [+(r * Math.sin(q)).toFixed(2), +(-r * Math.cos(q)).toFixed(2)]; };
  const wedge = (a, b, r0, r1) => `M${pol(a, r0)}L${pol(a, r1)}A${r1} ${r1} 0 0 1 ${pol(b, r1)}L${pol(b, r0)}A${r0} ${r0} 0 0 0 ${pol(a, r0)}Z`;
  const disc = (() => {
    const g = mk("g", { class: "turn" }), hex = [], tr = [], SL = 360 / 64;
    for (let i = 0; i < 64; i++) {   // hào dưới là bit lớn nhất, dương trước: nửa trái (ngược kim đồng hồ từ đỉnh) là hào 1 dương, nửa phải là hào 1 âm
      const ls = [5, 4, 3, 2, 1, 0].map(b => 1 - (i >> b & 1)), a = i < 32 ? -(i + .5) * SL : (i - 31.5) * SL;
      const e = mk("g", { class: "hx" }, mk("path", { class: "cell", d: wedge(a - SL / 2, a + SL / 2, 72, 91.5) }), mk("path", { class: "gl", transform: `rotate(${a})`, d: strokes(ls, -2.7, -74.6, 5.4, 2.85) })); hex.push({ e, ls, a }); g.append(e);
    }
    TRI.forEach((id, k) => {
      const a = k < 4 ? -(k + .5) * 45 : (k - 3.5) * 45, tx = mk("text", { y: -55.9, class: "but" }); tx.textContent = K.TRIGRAM_HAN[k];
      const e = mk("g", { class: "tr" }, mk("path", { class: "cell", d: wedge(a - 22.5, a + 22.5, 54, 71) }), mk("g", { transform: `rotate(${a})` }, tx, mk("path", { class: "gl", d: strokes([...K.TRIGRAM_BITS[k]].map(Number), -6, -65.2, 12, 2.3) }))); tr.push({ e, bits: K.TRIGRAM_BITS[k] }); g.append(e);
    });
    // hoa văn trống đồng: răng lược và vòng tròn chấm giữa nối tiếp tuyến
    let rings = ""; for (let i = 0; i < 40; i++) { const [x, y] = pol(i * 9, 51), [u, v] = pol(i * 9 + 9, 51); rings += `M${x - 1.5} ${y}a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0M${x} ${y}h.01M${pol(i * 9 + 1.6, 52.3)}L${pol(i * 9 + 7.4, 49.7)}`; }
    const svg = mk("svg", { viewBox: "-100 -100 200 200" }, mk("circle", { r: 98.6, class: "rim" }), mk("circle", { r: 94.6, class: "teeth" }), ...[92.2, 71.5, 53.8, 48.2].map(r => mk("circle", { r, class: "ln" })), mk("path", { class: "dong", d: rings }), g, mk("path", { class: "point", d: "M-4 -100.5h8L0 -92Z" }));
    $("#disc").append(el("div", "metal"), svg);
    let rot = 0;
    return {
      // known: 6 ô, null/undefined = chưa biết. spin: số vòng quay thêm. Trả về số quẻ còn lại.
      lit(known, spin = 0) {
        const any = known.some(v => v != null), on = hex.filter(h => known.every((v, i) => v == null || yang(v) === !!h.ls[i])); svg.classList.toggle("some", any); svg.classList.toggle("one", on.length === 1);
        hex.forEach(h => h.e.classList.toggle("on", any && on.includes(h))); tr.forEach(x => x.e.classList.toggle("on", any && on.some(h => h.ls.slice(0, 3).join("") === x.bits)));
        const run = any && on.length < 64 && Math.abs(on[0].a - on.at(-1).a) < 181 && known[0] != null ? -(on[0].a + on.at(-1).a) / 2 : any ? rot % 360 : 0; let d = (run - rot) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; rot += d + spin * 360; g.style.transform = `rotate(${rot}deg)`; return on.length;
      }
    };
  })();

  // ===== Lòng mâm: Hà Đồ, đồng xu, cỏ thi, số =====
  const well = $("#well");
  const hatu = (() => {   // Hà Đồ: 1-6 dưới, 2-7 trên, 3-8 trái, 4-9 phải, 5-10 giữa; lẻ = chấm rỗng (dương), chẵn = chấm đặc (âm)
    const s = mk("svg", { class: "hatu", viewBox: "-50 -50 100 100" }), row = (n, r, side) => {
      const st = n > 5 ? 5.2 : 6.4, pts = Array.from({ length: n }, (_, i) => { const u = (i - (n - 1) / 2) * st; return { b: [u, r], t: [u, -r], l: [-r, u], r: [r, u] }[side]; });
      s.append(mk("path", { d: "M" + pts.map(p => p.join(" ")).join("L") }), ...pts.map(([x, y]) => mk("circle", { cx: x, cy: y, r: 1.9, class: n % 2 ? "duong" : "am" })));
    };
    row(1, 21, "b"); row(6, 32, "b"); row(2, 21, "t"); row(7, 32, "t"); row(3, 21, "l"); row(8, 34, "l"); row(4, 21, "r"); row(9, 34, "r"); row(5, 12, "t"); row(5, 12, "b");
    s.append(mk("path", { d: "M-6 0H6M0 -6V6" }), ...[[0, 0], [-6, 0], [6, 0], [0, -6], [0, 6]].map(([x, y]) => mk("circle", { cx: x, cy: y, r: 1.9, class: "duong" }))); return s;
  })();
  let coins = [], stalks = [];
  function fillWell(kind) {
    coins = []; stalks = []; well.className = "well " + (kind || ""); well.replaceChildren(hatu);
    if (kind === "coins") for (let i = 0; i < 3; i++) { const c = el("div", "coin c" + i), s = el("div", "spin"); s.append(el("i", "edge e1"), el("i", "edge e2"), el("i", "edge e3"), el("i", "face"), el("i", "face back")); s.style.transform = pose(1, i); c.append(el("div", "shade"), s); well.append(c); coins.push(c); }
    if (kind === "yarrow") { for (let i = 0; i < 50; i++) { const s = el("i", "stalk"); well.append(s); stalks.push(s); } bundle(); }
    if (kind === "numbers") well.append(el("div", "dial"));
  }
  const TILT = [-14, 9, 22], pose = (up, i, turns = 0) => `translateZ(0) rotateX(${turns * 360 + (up ? 0 : 180)}deg) rotateZ(${TILT[i]}deg)`;
  const rnd = n => crypto.getRandomValues(new Uint8Array(1))[0] % n;   // chỉ để chọn đồng nào ngửa trong hình; tổng ba đồng do KINHDICH.cast quyết
  const wait = ms => calm() ? Promise.resolve() : new Promise(r => { skipWait = r; setTimeout(r, ms); });
  async function toss(v, fast) {
    const T = fast ? 760 : 1350, heads = v - 6, off = rnd(3), up = [0, 1, 2].map(i => (i + off) % 3 < heads), from = coins.map(c => c.lastChild.style.transform);
    coins.forEach((c, i) => {
      const s = c.lastChild, n = fast ? 2 : 4 + i % 2; s.style.transform = pose(up[i], i); if (calm()) return;
      s.animate([{ transform: from[i], easing: "cubic-bezier(.2,.7,.4,1)" }, { transform: `translateY(-40%) translateZ(${190 + i * 34}px) rotateX(${n * 180}deg) rotateZ(${TILT[i] + 90}deg)`, offset: .42, easing: "cubic-bezier(.6,0,.9,.5)" }, { transform: pose(up[i], i, n), offset: .78, easing: "ease-out" }, { transform: `translateZ(22px) rotateX(${n * 360 + (up[i] ? 0 : 180) + 14}deg) rotateZ(${TILT[i]}deg)`, offset: .87, easing: "ease-in" }, { transform: pose(up[i], i, n) }], { duration: T, delay: i * (fast ? 40 : 90), fill: "backwards" });
      c.firstChild.animate([{ opacity: .75, scale: 1 }, { opacity: .16, scale: 1.7, offset: .42 }, { opacity: .75, scale: 1, offset: .8 }, { opacity: .75, scale: 1 }], { duration: T, delay: i * (fast ? 40 : 90) });
    });
    setTimeout(ripple, T * .8); await wait(T + (fast ? 120 : 260)); return up.map(u => u ? 3 : 2).join(" + ");
  }
  const ripple = () => { if (calm() || view !== "cast") return; const r = el("div", "ripple"); well.append(r); r.addEventListener("animationend", () => r.remove()); };
  const put = (i, x, y, a, o = 1) => { const s = stalks[i]; s.style.transform = `translate(${x}cqi,${y}cqi) rotate(${a}deg)`; s.style.opacity = o; };
  const bundle = () => stalks.forEach((_, i) => i === 49 ? put(i, 0, -33, 90) : put(i, (i - 24) * .42, 4 + (i * 7 % 5) - 2, (i - 24) * .62 + (i * 13 % 7) - 3));
  async function sort(v, fast) {   // một cọng để riêng; chia đôi, đếm bốn, ba lần; số cọng còn lại = v nhóm bốn
    const keep = v * 4, U = fast ? .5 : 1, T = [44, 40, keep]; bundle(); await wait(260 * U);
    for (let k = 0; k < 3; k++) {
      const live = k ? T[k - 1] : 49, cut = Math.round(live * [.44, .57, .49][k]), tag = run;
      for (let i = 0; i < live; i++) { const L = i < cut, j = L ? i - cut / 2 : i - cut - (live - cut) / 2; put(i, (L ? -21 : 21) + j * .34, 4, j * .5 + (L ? -7 : 7)); } await wait(430 * U); if (tag !== run) return;
      for (let i = T[k]; i < live; i++) put(i, (i - T[k] - (live - T[k]) / 2) * 1.1 + (k - 1) * 12, 35, 82 + i % 5 * 3, .5);   // cọng kẹp tay, gác sang một bên
      if (k < 2) for (let i = 0; i < T[k]; i++) put(i, (i - T[k] / 2) * .4, 4, (i - T[k] / 2) * .5); await wait(330 * U); if (tag !== run) return;
    }
    for (let i = 0; i < keep; i++) { const g = i >> 2; put(i, (g - (v - 1) / 2) * (68 / v) + (i % 4 - 1.5) * 1.5, 2, 0); } ripple(); await wait(640 * U); return keep;
  }
  async function turnDial(sym, label, known, spin) {
    const d = $(".dial", well), tag = run; disc.lit(known, spin); if (!calm()) for (let i = 0; i < 9; i++) { d.replaceChildren(mini([...K.TRIGRAM_BITS[(i * 3 + rnd(8)) % 8]].map(Number), "big")); await wait(60 + i * 14); if (tag !== run) return; }
    d.replaceChildren(sym, el("b", "", label)); ripple(); await wait(1000);
  }

  // ===== Gieo =====
  const slots = () => $("#mat"), sayE = $("#say");
  const kindTxt = v => t("kd.k" + v);
  function castView() {
    run++; sayE.classList.remove("big"); const m = kd.m, n = kd.lines.length; $("#h-cast").textContent = kd.q || t("kd.cast"); $("#h-cast").classList.toggle("own", !!kd.q);
    fillWell(m === "manual" ? "" : m); disc.lit(kd.lines);
    if (m === "manual") chooser(); else slots().replaceChildren(mat(kd.lines));
    if (done()) finish(false); else { sayE.textContent = t(m === "coins" || m === "yarrow" ? "kd.say0" : "kd.say0." + m); if (n && m !== "manual") sayE.textContent = F("kd.say.more", { n: 6 - n }); acts(); }
  }
  function acts(busy) {
    const m = kd.m, ok = done() && !busy, b = $("#throw"); b.textContent = ok ? t("kd.read") : m === "numbers" ? t("kd.spin") : F("kd.throw", { n: Math.min(6, kd.lines.length + (busy ? 0 : 1)) });
    b.hidden = m === "manual" && !ok; b.setAttribute("aria-disabled", !!busy); $("#all").hidden = ok || busy === "all" || m === "numbers" || m === "manual"; $("#skip").hidden = ok || m === "manual"; $("#all").setAttribute("aria-disabled", !!busy);
  }
  async function one(fast) {   // hào được quyết và lưu trước, hình chạy sau: rời trang giữa chừng không mất hào
    const tag = run, i = kd.lines.length, v = K.cast(kd.m).lines[i]; kd.lines.push(v); store.set(kd); acts(fast ? "all" : true);
    const r = await (kd.m === "coins" ? toss : sort)(v, fast); if (tag !== run) return false;
    slots().replaceChildren(mat(kd.lines, { isNew: i })); disc.lit(kd.lines); sayE.textContent = F(kd.m === "coins" ? "kd.say.coins" : "kd.say.yarrow", { n: i + 1, s: r, v, k: kindTxt(v) });
    if (i === 5) { await wait(fast ? 700 : 1000); if (tag !== run) return false; finish(true); } else if (fast) await wait(280); else acts(); return tag === run;
  }
  async function numbers() {
    const tag = run, a = kd.nums, r = K.cast("numbers", null, a), sum = a.reduce((x, y) => x + y, 0), L = r.lines, sym = id => mini([...K.TRIGRAM_BITS[tri(id)]].map(Number), "big"), still = v => v === 9 ? 7 : v === 6 ? 8 : v, up = [, , , ...L.slice(3).map(still)], all = L.map(still);
    kd.lines = L; store.set(kd); acts("all");
    const tell = (k, v) => { sayE.textContent = F(k, v); }, tl = id => tName(id) + ", " + tNat(id);
    tell("kd.say.up", { a: a[0], r: a[0] % 8, t: tl(r.upper) }); await turnDial(sym(r.upper), tName(r.upper), [null, null, null, ...L.slice(3)], 1); if (tag !== run) return; slots().replaceChildren(mat(up)); $$(".slip:not(.blank)", slots()).forEach(s => s.classList.add("new")); await wait(500); if (tag !== run) return;
    tell("kd.say.low", { a: a[1], r: a[1] % 8, t: tl(r.lower) }); await turnDial(sym(r.lower), tName(r.lower), L, 1); if (tag !== run) return; slots().replaceChildren(mat(all)); $$(".slip", slots()).slice(3).forEach(s => s.classList.add("new")); await wait(700); if (tag !== run) return;
    tell("kd.say.mv", { a: sum, r: sum % 6, n: r.movingPos }); slots().replaceChildren(mat(L, { isNew: r.movingPos - 1 })); ripple(); await wait(1500); if (tag !== run) return; finish(true);
  }
  function finish(anim) {   // chỉ còn một quẻ sáng trên mâm: tên quẻ hiện trong lòng mâm
    const h = K.hexOf(kd.lines), nm = han(K.NAMES[h.n - 1].han, "born" + (K.NAMES[h.n - 1].han.length > 1 ? " duo" : "") + (anim ? " fx" : "")); well.className = "well end"; coins = []; stalks = []; well.replaceChildren(nm); ripple(); disc.lit(kd.lines);
    if (kd.m !== "manual") slots().replaceChildren(mat(kd.lines, { n: h.n })); sayE.textContent = F("kd.say.done", { n: h.n, name: name(h.n) }); sayE.classList.add("big"); fresh = true; acts();
  }
  function chooser() {
    const box = el("div", "pick"), ls = kd.lines;
    for (let i = 5; i >= 0; i--) {
      const f = el("fieldset"), lg = el("legend", "", F("kd.line", { n: i + 1 })), row = el("div", "opts"); f.append(lg, row);
      for (const v of [6, 7, 8, 9]) { const l = el("label", "opt"), r = el("input"); r.type = "radio"; r.name = "h" + i; r.value = v; r.checked = ls[i] === v; r.setAttribute("aria-label", `${v}, ${kindTxt(v)}, ${t("kd.c" + v)}`); const s = slip(v, i); s.firstChild.remove(); l.append(r, s, el("b", "", v)); l.title = kindTxt(v) + ", " + t("kd.c" + v); row.append(l); }
      f.addEventListener("change", e => { ls[i] = +e.target.value; store.set(kd); const left = ls.filter(x => !x).length; disc.lit(ls); if (!left) finish(true); else { sayE.textContent = F("kd.line", { n: i + 1 }) + ": " + kindTxt(ls[i]) + ". " + F("kd.say.more", { n: left }); acts(); } }); box.append(f);
    }
    slots().replaceChildren(box);
  }
  $("#throw").addEventListener("click", e => { if (e.currentTarget.getAttribute("aria-disabled") === "true") return; if (done()) go("read"); else if (kd.m === "numbers") numbers(); else one(); });
  $("#all").addEventListener("click", async e => { if (e.currentTarget.getAttribute("aria-disabled") === "true") return; $("#throw").focus({ preventScroll: true }); while (kd.lines.length < 6) if (!await one(true)) return; });
  $("#skip").addEventListener("click", () => { run++; if (skipWait) skipWait(); if (kd.m === "numbers") kd.lines = K.cast("numbers", null, kd.nums).lines; else while (kd.lines.length < 6) kd.lines.push(K.cast(kd.m).lines[0]); store.set(kd); go("read"); });

  // ===== Lời quẻ =====
  const got = {}, file = p => got[p] = got[p] || fetch("/data/kinhdich/" + p + ".json").then(r => { if (!r.ok) throw new Error(p + " " + r.status); return r.json(); }).then(j => j.data).catch(e => { delete got[p]; throw e; });
  // Kho theo khối 16 quẻ. Trả về mục, null nếu tệp có mà thiếu quẻ, undefined nếu tải hỏng.
  const words = n => file("hexagrams-0" + Math.ceil(n / 16)).then(a => a.find(x => x.n === n) || null, () => undefined), trig = tid => file("trigrams").then(a => a.find(x => x.id === tid) || null, () => undefined);
  const paras = v => tx(v).split(/\n{2,}/).filter(Boolean).map(p => el("p", "", p));
  const jian = s => { const d = el("div", "jian"); d.lang = "zh-Hant"; d.textContent = s; return d; };   // nguyên văn viết dọc, mỗi cột chữ là một thẻ tre
  const YONG = { 1: "見群龍無首，吉。", 2: "利永貞。" };
  // Khối lời: thẻ tre bên trái, tên, câu dịch và phần giải bên phải.
  function verse(o) { const d = el("article", "verse " + (o.cls || "")), b = el("div", "v-b"); if (o.head) b.append(o.head); if (o.text) b.append(el("p", "v-t", tx(o.text))); if (o.more) b.append(...paras(o.more)); d.append(o.han ? jian(o.han) : "", b); return d; }
  const tone = x => ["favorable", "mixed", "difficult"].includes(x) ? el("span", "tone " + x, t("kd." + x)) : "";
  const base = () => { if (view === "look") return { n: look, lines: K.linesOf(look).map(v => v ? 7 : 8) }; return { n: K.hexOf(kd.lines).n, lines: kd.lines }; };
  let R = null;
  const cur = () => view === "read" && who === "relating" && R.relating ? R.relating : R.primary;

  function fig(h, lines, label, H, opt) {
    const f = el("div", "fig " + (opt || "")), c = el("div", "cap"), en = el("span", "en"); f.append(mat(lines, { n: h.n, cls: opt === "to" ? "rel" : "" }));
    const nm = el(H, "nm", name(h.n)); if (H === "h1") { nm.id = "h-p"; nm.tabIndex = -1; } const hd = el("div", "hd"); hd.append(nm, han(K.NAMES[h.n - 1].han)); c.append(el("p", "lb", F(label ? "kd.lb" : "kd.num", { w: label, n: h.n })), hd, el("p", "fl", full(h)), en);
    if (lang() === "en") words(h.n).then(w => { if (w) en.textContent = w.name.en; }); f.append(c); return f;
  }
  function altar() {
    const a = $("#altar"), b = base(), out = []; if (view === "read" && kd.q) { const q = el("p", "asked own", kd.q); q.dataset.private = ""; q.setAttribute("aria-label", t("kd.asked") + ": " + kd.q); out.push(q); }
    const row = el("div", "figs"); row.append(fig(R.primary, b.lines, view === "read" ? t("kd.primary") : "", "h1"));
    if (view === "read" && R.relating) {
      const to = b.lines.map(v => v === 6 ? 7 : v === 9 ? 8 : v), f = fig(R.relating, to, t("kd.relating"), "h2", "to"), S = $$(".slip", f).reverse(); b.lines.forEach((v, i) => moves(v) && S[i].classList.add("was")); row.append(el("div", "flow"), f); row.classList.add("two");
      if (fresh && !calm()) { const tag = run; f.classList.add("pre"); S.forEach((s, i) => { s.dataset.v = b.lines[i]; }); setTimeout(() => { if (tag !== run) return; f.classList.remove("pre"); let k = 0; S.forEach((s, i) => { if (moves(b.lines[i])) setTimeout(() => { s.dataset.v = to[i]; s.classList.add("flip"); }, 420 + 230 * k++); }); }, 900); }
      else S.forEach((s, i) => { s.dataset.v = to[i]; });
    }
    out.push(row); if (view === "read" && !R.relating) out.push(el("p", "dim still", t("kd.still"))); a.classList.toggle("fresh", fresh && !calm()); a.replaceChildren(...out); fresh = false;
  }
  const WHO = { primary: "kd.primary", relating: "kd.relating" };
  async function focus() {
    const box = $("#focus"); box.hidden = view !== "read"; if (box.hidden) return; const F0 = R.focus, key = stateKey(), k = F0.count, own = k === 6 && R.primary.n < 3 ? "6." + R.primary.n : String(k), alt = R.focusAlt[0];
    const h = el("h2", "", t("kd.focus")); h.id = "h-focus"; const rule = el("p", "rule"); rule.append(el("b", "", t("kd.zhu")), " " + (lang() === "en" ? t("kd.r" + own) : F0.rule));
    const list = el("div", "verses"); list.append(el("p", "dim", t("kd.wait"))); box.replaceChildren(h, rule, list, el("p", "fine alt", lang() === "en" ? t("kd.a" + own) : own.length > 1 ? alt.text : F("kd.alt", { s: alt.school, t: alt.text })));
    const W = await Promise.all(F0.targets.map(x => words(x.n))); if (view !== "read" || key.split("|")[0] !== "read" || !list.isConnected) return;
    list.replaceChildren(...F0.targets.map((x, i) => {
      const w = W[i], ln = w && x.kind === "line" ? w.lines.find(l => l.pos === x.pos) : null, hd = el("header"), h3 = el("h3", "", x.kind === "yong" ? t("kd.t.yong" + x.n) : F("kd.t." + x.kind, { n: x.pos, who: t(WHO[x.from]).toLowerCase(), name: name(x.n) }));
      if (F0.targets.length > 1) hd.append(el("small", "", t("kd." + x.role))); hd.append(h3, ln ? tone(ln.tone) : "");
      return verse({ cls: x.role, head: hd, han: x.kind === "yong" ? YONG[x.n] : ln ? ln.han : w && w.judgmentHan, text: ln && ln.text, more: ln ? ln.meaning : w && (x.kind === "yong" ? w.special : w.judgment) });
    }), ...(W.some(w => w === undefined) ? [fail()] : W.every(w => !w) ? [el("p", "dim", t("kd.none"))] : []));
  }
  const fail = () => { const p = el("p", "dim fail", t("kd.fail") + " "); p.append(btn("link", t("kd.retry"), () => { focus(); book(); })); return p; };

  function book() {
    const h = cur(), box = $("#book"), bar = el("div", "bar2"), nav = el("nav", "tabs"), body = el("div", "leaf"); nav.setAttribute("aria-label", t("kd.tabs"));
    if (view === "read" && R.relating) { const w = el("div", "whos"); w.setAttribute("role", "group"); w.setAttribute("aria-label", t("kd.who")); for (const k of ["primary", "relating"]) { const b = btn("", "", () => { who = k; tell(); book(); sync(true); $(`.whos [data-k=${k}]`).focus({ preventScroll: true }); }); b.dataset.k = k; b.setAttribute("aria-pressed", who === k); b.append(mini(K.linesOf(R[k].n)), el("span", "", t(WHO[k])), el("b", "", name(R[k].n))); w.append(b); } bar.append(w); }
    TABS.forEach(k => { const b = btn("", t("kd.tab." + k), () => { tab = k; leaf(); sync(true); }); b.dataset.k = k; nav.append(b); }); bar.append(nav); box.replaceChildren(bar, body, el("div", "six")); leaf(); six(h);
  }
  async function leaf() {
    const h = cur(), body = $("#book .leaf"), k = tab; $$("#book .tabs button").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === tab)); if (!body.firstChild) body.append(el("p", "dim", t("kd.wait")));
    const w = await words(h.n); if (!body.isConnected || cur() !== h || tab !== k) return; const out = [], inFocus = view === "read" && R.focus.targets.some(x => x.n === h.n && x.kind === "judgment");
    if (w && k === "all") {
      out.push(...paras(w.image)); if (!inFocus) out.push(verse({ head: el("h3", "", t("kd.judgment")), han: w.judgmentHan, more: w.judgment })); out.push(...paras(w.essence)); out.push(verse({ head: el("h3", "", t("kd.image")), han: w.imageHan, more: w.imageText }));
      if (w.special && !(view === "read" && R.focus.targets.some(x => x.kind === "yong"))) out.push(verse({ head: el("h3", "", t("kd.t.yong" + h.n)), han: YONG[h.n], more: w.special }));
    } else if (w) out.push(...paras(w[k])); else out.push(w === null ? el("p", "dim", t("kd.none")) : fail());
    if (k === "all" || !w) out.push(quai(h.upper, "up"), quai(h.lower, "low"));
    body.className = "leaf t-" + k; body.replaceChildren(...out);
  }
  function quai(tid, at) {   // quái trên / quái dưới, mở ra mới tải
    const d = el("details", "quai"), s = el("summary"); s.append(mini([...K.TRIGRAM_BITS[tri(tid)]].map(Number)), F("kd." + at, { t: tName(tid), n: tNat(tid) }), han(K.TRIGRAM_HAN[tri(tid)])); d.append(s);
    d.addEventListener("toggle", async () => { if (!d.open) return; tell({ label: tName(tid), ctx: { page: "kinhdich", kind: "trigram", id: tid } }); if (d.childElementCount > 1) return; const w = await trig(tid); if (d.childElementCount > 1) return; const b = el("div"); b.append(...(w ? [...paras(at === "up" ? w.asUpper : w.asLower), ...paras(w.essence)] : [el("p", "dim", t("kd.fail"))])); d.append(b); if (!w) d.addEventListener("toggle", () => b.remove(), { once: true }); }); return d;
  }
  async function six(h) {
    const box = $("#book .six"), w = await words(h.n); if (!w || !box.isConnected || cur() !== h) return; const own = view === "read" && who === "primary", ls = K.linesOf(h.n), hd = el("h2", "", F("kd.six", { name: name(h.n) }));
    box.replaceChildren(hd, ...w.lines.map(l => {
      const mv = own && R.moving.includes(l.pos), v = mv ? kd.lines[l.pos - 1] : ls[l.pos - 1] ? 7 : 8, d = el("details", "yaol" + (mv ? " mv" : "")), s = el("summary"), head = el("span", "", F("kd.line", { n: l.pos })), sl = slip(v, l.pos - 1); s.append(sl, head, mv ? el("em", "", t("kd.moving")) : "", tone(l.tone));
      d.append(s, verse({ han: l.han, text: l.text, more: l.meaning })); d.open = mv && !R.focus.targets.some(x => x.kind === "line" && x.from === "primary" && x.pos === l.pos);
      s.addEventListener("click", () => { if (!d.open) tell(lineCtx(h.n, l.pos, own ? "primary" : view === "read" ? "relating" : rel)); }); return d;
    }).reverse());
  }
  function kin() {
    const box = $("#kin"), h = el("h2", "", t("kd.kin")), row = el("div", "kins"), me = R.primary.n; h.id = "h-kin";
    for (const k of ["nuclear", "inverse", "reverse"]) { const n = R[k].n, b = btn("kinc", "", () => { if (n !== me) go("look", { n, rel: k }); }), d = el("span"); d.append(el("small", "", t("kd." + k)), el("b", "", name(n)), el("i", "", n === me ? t("kd.same") : t("kd." + k + ".p"))); b.disabled = n === me; b.append(mini(K.linesOf(n)), d); row.append(b); }
    box.replaceChildren(h, row);
  }

  // ===== Lưới 64 quẻ và cách gieo =====
  function grid() {
    const g = $("#grid"), R0 = done() ? K.reading(kd.lines) : null, head = tid => { const d = el("span", "th"); d.append(mini([...K.TRIGRAM_BITS[tri(tid)]].map(Number)), el("small", "", tName(tid))); d.setAttribute("aria-hidden", "true"); return d; };
    g.replaceChildren(el("span", "th"), ...TRI.map(head), ...TRI.flatMap((lo, l) => [head(lo), ...TRI.map((_, u) => {
      const n = K.KING_WEN[u][l], b = btn("", "", () => go("look", { n, rel: "" })), mine = R0 && (R0.primary.n === n || R0.relating && R0.relating.n === n); b.setAttribute("aria-label", F("kd.num", { n }) + ", " + name(n) + (mine ? ", " + t("kd.lib.yours") : "")); if (mine) b.classList.add("mine"); if (view === "look" && look === n) b.setAttribute("aria-current", "true"); b.append(mini(K.linesOf(n)), el("small", "", n), el("b", "", name(n))); return b;
    })]));
  }
  async function how() {
    if (!$("#how").open) return; const box = $("#how-in"); let m; try { m = await file("method"); } catch (e) { box.replaceChildren(el("p", "dim", t("kd.fail"))); return; }
    const sec = (h, ...v) => { const s = el("section"); s.append(el("h3", "", h), ...v.flatMap(paras)); return s; }, xs = m.methods || [];
    box.replaceChildren(...paras(m.intro), sec(t("kd.how.ask"), m.ask, m.limits), sec(t("kd.how.values"), m.lineValues), ...xs.map(x => sec(tx(x.name), x.how, x.odds)), sec(t("kd.how.coins"), m.coinVsYarrow), sec(t("kd.how.rules"), m.movingRules), ...(m.schools || []).map(x => sec(tx(x.name), x.text)), sec(t("kd.how.kin"), m.relations));
  }
  $("#how").addEventListener("toggle", how);

  // ===== Trợ lý: chỉ mã quẻ và hào, chỉ khi đang ở khung đọc. Câu hỏi không bao giờ được phát. =====
  const lineCtx = (n, pos, r) => ({ label: name(n) + ", " + F("kd.line", { n: pos }).toLowerCase(), ctx: { page: "kinhdich", kind: "line", id: id(n), line: pos, ...(r ? { rel: r } : {}) } });
  function tell(c) {
    const on = view === "read" || view === "look", h = on && cur(), r = view === "read" ? who : rel;
    document.dispatchEvent(new CustomEvent("nntl:ctx", { detail: on ? c || { label: name(h.n), ctx: { page: "kinhdich", kind: "hexagram", id: id(h.n), ...(r ? { rel: r } : {}) } } : null }));
    const d = on && done() ? (x => ({ page: "kinhdich", hex: id(x.primary.n), relating: x.relating ? id(x.relating.n) : null, moving: x.moving }))(K.reading(kd.lines)) : null;
    if (JSON.stringify(d) === JSON.stringify(window.__nntlChart || null)) return; window.__nntlChart = d; document.dispatchEvent(new CustomEvent("nntl:chart", { detail: d }));
  }

  // ===== Màn =====
  const up = $("#up");
  function draw() {
    run++; if (skipWait) skipWait(); const reading = view === "read" || view === "look"; document.body.dataset.view = view; $("#hero").hidden = reading; $("#out").hidden = !reading; $("#ask").hidden = view !== "ask"; $("#rite").hidden = view !== "cast"; $("#lib").hidden = $("#how").hidden = view === "cast";
    up.hidden = view === "ask"; up.textContent = view === "ask" ? "" : t("kd.up." + (view === "look" && !done() ? "look0" : view)); $("#wipe").hidden = view !== "read"; $("#skip").hidden = true;
    if (view === "ask") { fillWell(""); disc.lit([]); method(); } if (view === "cast") castView();
    if (reading) { R = K.reading(base().lines); if (!R.relating) who = "primary"; altar(); focus(); book(); kin(); } if (view !== "cast") grid(); how(); tell();
  }
  const HEAD = { ask: "#h-ask", cast: "#h-cast", read: "#h-p", look: "#h-p" }, stateKey = () => view === "read" ? `read|${who}|${tab}` : view === "look" ? `look|${id(look)}|${rel}|${tab}` : view;
  const sync = replace => history[replace ? "replaceState" : "pushState"]({ nn: stateKey() }, "");
  function show(y) {   // mâm đồng trượt từ chỗ cũ sang chỗ mới, phần còn lại hiện dần
    const b = $("#bronze"), a = b.getBoundingClientRect(); draw(); scrollTo({ top: y || 0, behavior: "instant" }); $(HEAD[view]).focus({ preventScroll: true }); if (calm()) return; const z = b.getBoundingClientRect();
    if (a.width && z.width) b.animate([{ transform: `translate(${a.x + a.width / 2 - z.x - z.width / 2}px,${a.y + a.height / 2 - z.y - z.height / 2}px) scale(${a.width / z.width})` }, { transform: "none" }], { duration: 700, easing: "cubic-bezier(.3,.1,.2,1)" });
    $$("#ask,#rite,#out,#lib").forEach(x => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease-out" }));
  }
  function go(v, o = {}) { history.replaceState({ ...history.state, y: Math.round(scrollY) }, ""); view = v; tab = "all"; who = "primary"; if (v === "look") { look = o.n; rel = o.rel || ""; } sync(); show(); }
  function apply(nn) {   // đọc mã màn; mã không còn hợp lệ (đã xóa, đã gieo quẻ khác) thì về màn hỏi
    const p = String(nn || "").split("|"), T = x => TABS.includes(x) ? x : "all", n = +(p[1] || "").slice(1); view = "ask"; tab = "all"; who = "primary";
    if (p[0] === "cast" && kd) view = "cast"; else if (p[0] === "read" && done()) { view = "read"; who = p[1] === "relating" ? "relating" : "primary"; tab = T(p[2]); } else if (p[0] === "look" && n >= 1 && n <= 64 && Number.isInteger(n)) { view = "look"; look = n; rel = ["nuclear", "inverse", "reverse"].includes(p[2]) ? p[2] : ""; tab = T(p[3]); }
  }
  addEventListener("popstate", e => { if (!e.state || typeof e.state.nn !== "string") return; apply(e.state.nn); show(e.state.y); });
  up.addEventListener("click", () => { if (view === "look" && done()) go("read"); else go("ask"); });
  $("#wipe").addEventListener("click", () => { kd = null; store.set(null); form.reset(); ["altar", "focus", "book", "kin", "mat", "say", "h-cast"].forEach(i => $("#" + i).replaceChildren()); go("ask"); });

  // ===== Màn hỏi =====
  const form = $("#form"), m0 = () => form.elements.m.value;
  function method() { const m = m0(); $("#m-p").textContent = t(`kd.m.${m}.p`); $("#nums").hidden = m !== "numbers"; $("#go").textContent = t(m === "manual" ? "kd.go.manual" : "kd.go"); }
  form.addEventListener("change", e => { if (e.target.name === "m") { $("#err").textContent = ""; method(); } });
  form.addEventListener("input", e => { if (/^n\d$/.test(e.target.name)) { e.target.value = e.target.value.replace(/\D/g, ""); $("#err").textContent = ""; } });
  form.addEventListener("submit", e => {
    e.preventDefault(); const m = m0(), c = { q: form.elements.q.value.trim().replace(/\s+/g, " "), m, lines: m === "manual" ? Array(6).fill(null) : [] };
    if (m === "numbers") { const v = ["n1", "n2", "n3"].map(k => form.elements[k].value), bad = v.findIndex((x, i) => x === "" ? i < 2 : +x < 1); if (bad >= 0) { $("#err").textContent = t("kd.n.err"); form.elements["n" + (bad + 1)].focus(); return; } c.nums = v.filter(Boolean).map(Number); }
    kd = c; store.set(kd); go("cast");
  });
  $("#q").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });

  // ===== Khởi động =====
  addEventListener("langchange", () => { draw(); });
  if (kd) { form.elements.q.value = ""; form.elements.m.value = kd.m; }
  if (history.state && history.state.nn) apply(history.state.nn); else if (done()) view = "read";
  draw(); sync(true);
})();
