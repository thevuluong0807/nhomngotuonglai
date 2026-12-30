// Trang Tử vi: nhập giờ sinh → lá số 12 cung. Tính toán ở tuvi-core.js, chữ ở tuvi-i18n.js.
// sessionStorage: nntl_birth = giờ sinh dùng chung cho các môn {v,year,month,day,hour,minute,exact,gender,name} + tuvi:{tuỳ chọn}; nntl_people = các lá số của phiên.
// Không localStorage, không mạng, không đưa giờ sinh vào URL hay tiêu đề.
(function () {
  "use strict";
  const { $, $$, el, t } = nntl, T = TUVI, D = document.documentElement, SVG = "http://www.w3.org/2000/svg";
  const lang = () => D.lang === "en" ? "en" : "vi", nm = x => (x.name || x)[lang()], m12 = i => (i % 12 + 12) % 12;
  const F = (k, o) => t(k).replace(/\{(\w+)\}/g, (_, x) => o[x]);
  const put = (node, ...kids) => { node.append(...kids.filter(k => k || k === 0)); return node; };
  const h = (tag, cls, ...kids) => put(el(tag, cls), ...kids);
  const btn = (cls, ...kids) => { const b = h("button", cls, ...kids); b.type = "button"; return b; };
  const han = x => { const s = el("span", "han", (x.name || x).han); s.lang = "zh-Hant"; return s; };
  const store = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bị chặn hoặc hết chỗ: chỉ mất phần nhớ trong phiên */ } }
  };
  const HOURS = Array.from({ length: 12 }, (_, i) => [(i * 2 + 23) % 24, i * 2 + 1]), RANGE = i => lang() === "en" ? HOURS[i].map(x => String(x).padStart(2, "0")).join("–") : HOURS[i].map(x => x + "h").join("–");
  const LEVELS = Object.keys(T.BRIGHTNESS), MAX_PEOPLE = 6, Y0 = 1900, Y1 = 2100;

  const wide = matchMedia("(min-width:761px)");
  let birth = null, opts = {}, chart = null, step = "birth";
  let view = null, focus = null, star = null, dv = null, year = null;      // cung đang xem, cung đang tô, sao đang xem, đại vận đang chọn, năm lưu niên

  // ===== Bước 1: nhập =====
  const inp = id => document.getElementById(id), form = $("#form"), radio = (n, v) => { const r = form.elements[n]; if (v === undefined) return r.value; [].forEach.call(r, x => { x.checked = x.value === String(v); }); };
  T.BRANCHES.forEach((b, i) => {
    const l = el("label", "hr b" + i), r = el("input"); r.type = "radio"; r.name = "br"; r.value = i;
    $("#dial").append(put(l, r, el("b"), el("small"), han(b))); l.dataset.i = i;
  });

  // Đọc ô nhập. Trả {date, hour, minute, exact, err}: err là khoá câu báo lỗi (hoặc [khoá, tham số]) theo từng nhóm.
  function read() {
    const v = id => inp(id).value.trim(), raw = ["d", "m", "y"].map(v), err = {}, out = { err };
    if (raw.some(x => /\D/.test(x))) err.date = ["tv.e.num"];
    else if (raw.some(x => !x) || raw[2].length < 4) err.date = ["tv.e.empty"];
    else {
      const [d, m, y] = raw.map(Number);
      if (y < Y0 || y > Y1) err.date = ["tv.e.year"]; else if (m < 1 || m > 12) err.date = ["tv.e.month"];
      else if (d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate()) err.date = ["tv.e.day", { d, m, y }];
      else out.date = { year: y, month: m, day: d };
    }
    const hh = v("hh"), mm = v("mm"), br = radio("br"), zi = radio("zi");
    if (hh || mm) {
      if (!/^\d{1,2}$/.test(hh) || !/^\d{0,2}$/.test(mm) || +hh > 23 || +mm > 59) err.hour = ["tv.e.time"];
      else Object.assign(out, { hour: +hh, minute: +mm, exact: true });
    } else if (br === "") err.hour = ["tv.e.hour"];
    else if (br === "0") { if (zi === "") err.hour = ["tv.e.zi"]; else Object.assign(out, { hour: +zi, minute: 0, exact: false }); }
    else Object.assign(out, { hour: br * 2, minute: 0, exact: false });
    if (!radio("sex")) err.sex = ["tv.e.sex"];
    return out;
  }
  const near = b => b && b.exact ? (() => { const x = (b.hour * 60 + b.minute + 60) % 120, d = Math.min(x, 120 - x); return d <= 15; })() : false;      // cách mốc giờ lẻ ≤ 15 phút
  function nearPair(b) { const i = ((b.hour + 1) >> 1) % 12, early = (b.hour * 60 + b.minute + 60) % 120 <= 15; return (early ? [m12(i - 1), i] : [i, m12(i + 1)]).map(k => nm(T.BRANCHES[k])); }

  function preview() {
    const r = read(), box = $("#lunar"), br = r.hour === undefined ? radio("br") : ((r.hour + 1) >> 1) % 12;
    if (r.exact) radio("br", br);
    $("#zi").hidden = !(String(br) === "0" && !r.exact);
    if (br !== "") $("#compass").style.setProperty("--turn", 90 - 30 * br + "deg");
    $$("#compass path").forEach((q, i) => q.classList.toggle("on", br !== "" && i === +br));
    $("#hour-hint").textContent = near(r) ? F("tv.near", (([a, b]) => ({ a, b }))(nearPair(r))) : br === "" ? t("tv.hour.no") : t("tv.hour.p");
    if (!r.date) box.replaceChildren(el("p", "wait", t("tv.l.wait")));
    else {
      const c = T.buildChart({ ...r.date, hour: r.hour ?? 12, minute: r.minute || 0, gender: "male" }, opts), L = c.lunar;
      box.replaceChildren(el("small", "", t("tv.l.head")), el("b", "", F("tv.l.date", { d: L.day, m: L.month, n: L.leap ? t("tv.l.leap") : "" })), el("span", "", F("tv.l.year", { y: nm(c.pillars.year) })),
        put(el("span", "sm"), F("tv.l.day", { d: nm(c.pillars.day) }), r.hour === undefined ? "" : el("br"), r.hour === undefined ? "" : F("tv.l.hour", { h: nm(c.pillars.hour) })),
        c.flags.includes("late-zi-applied") ? el("em", "", t("tv.l.next")) : "");
    }
    return r;
  }
  const say = (id, e) => { const n = $("#e-" + id), x = e ? F(e[0], e[1] || {}) : ""; if (n.textContent !== x) n.textContent = x; $$("#e-" + id + ", [aria-describedby='e-" + id + "']").forEach(i => i.matches("input") && i.setAttribute("aria-invalid", !!e)); };
  form.addEventListener("input", e => {
    if (e.target.name === "br") { inp("hh").value = inp("mm").value = ""; if (e.target.value !== "0") radio("zi", "-"); }      // chọn trên bảng thì bỏ giờ:phút đã gõ
    const r = preview();
    if (!r.err.date || !["tv.e.empty"].includes(r.err.date[0])) say("date", r.err.date); else if (e.target.closest(".dmy")) say("date");
    if (!r.err.hour) say("hour"); if (!r.err.sex) say("sex");
  });
  form.addEventListener("submit", e => {
    e.preventDefault(); const r = preview(); ["date", "hour", "sex"].forEach(k => say(k, r.err[k]));
    const bad = Object.keys(r.err)[0];
    if (bad) { ({ date: () => $$(".dmy input").find(i => !i.value) || inp(r.err.date[0] === "tv.e.year" ? "y" : r.err.date[0] === "tv.e.month" ? "m" : "d"), hour: () => r.err.hour[0] === "tv.e.time" ? inp("hh") : $(r.err.hour[0] === "tv.e.zi" ? "#zi input" : "#dial input"), sex: () => $("[name=sex]") })[bad]().focus(); return; }
    use({ ...r.date, hour: r.hour, minute: r.minute, exact: r.exact, gender: radio("sex"), name: inp("name").value.trim().slice(0, 40) }); go("chart");
  });
  function fill(b) {
    ["d", "m", "y"].forEach((k, i) => { inp(k).value = b ? b[["day", "month", "year"][i]] : ""; });
    inp("hh").value = b && b.exact ? b.hour : ""; inp("mm").value = b && b.exact ? String(b.minute).padStart(2, "0") : "";
    radio("br", b ? ((b.hour + 1) >> 1) % 12 : "-"); radio("zi", b && !b.exact && (b.hour === 0 || b.hour === 23) ? b.hour : "-"); radio("sex", b ? b.gender : "-"); inp("name").value = b && b.name || "";
    ["date", "hour", "sex"].forEach(k => say(k)); preview();
  }

  // ===== Phiên =====
  const same = (a, b) => ["year", "month", "day", "hour", "minute", "gender"].every(k => a[k] === b[k]) && !!a.exact === !!b.exact && (a.name || "") === (b.name || "");
  const build = b => T.buildChart({ ...b, name: b.name || undefined }, opts);
  const valid = b => { try { return !!b && !!build(b); } catch (e) { return false; } };
  const save = () => store.set("nntl_birth", birth && { v: 1, ...birth, tuvi: opts });
  const people = () => (store.get("nntl_people") || []).filter(valid);
  function use(b) {
    birth = b; chart = build(b); view = chart.menh; focus = star = dv = year = null; save();
    store.set("nntl_people", [b, ...people().filter(p => !same(p, b))].slice(0, MAX_PEOPLE));
  }
  const dmy = b => lang() === "en" ? new Date(Date.UTC(b.year, b.month - 1, b.day)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }) : [b.day, b.month].map(x => String(x).padStart(2, "0")).join("/") + "/" + b.year;
  const clock = b => (b.exact ? b.hour + (lang() === "en" ? ":" : "h") + String(b.minute).padStart(2, "0") + ", " : "") + F("tv.i.hr", { h: nm(T.BRANCHES[((b.hour + 1) >> 1) % 12]) });
  function log() {
    const list = people(); $("#log").hidden = !list.length;
    $("#log-list").replaceChildren(...list.map((p, i) => {
      const name = p.name || t("tv.noname"), a = btn("", el("b", "", name), el("small", "", dmy(p) + " · " + clock(p))), x = btn("x", "×");
      a.addEventListener("click", () => { fill(p); use(p); go("chart"); });
      x.setAttribute("aria-label", F("tv.log.x", { n: name })); x.addEventListener("click", () => { const l = people(); l.splice(i, 1); store.set("nntl_people", l); log(); (list.length > 1 ? $("#log-list .x") : $("#h-birth")).focus(); });
      return h("li", "", a, x);
    }));
  }

  // ===== Chuyển bước =====
  function show(s, move) {
    step = s; document.body.dataset.step = s; $$(".step").forEach(n => { n.hidden = n.dataset.step !== s; });
    $$("#phases li").forEach(li => { const me = li.dataset.for === s; me ? li.setAttribute("aria-current", "step") : li.removeAttribute("aria-current"); li.classList.toggle("done", !me && li.dataset.for === "birth"); $("button", li).disabled = me || li.dataset.for === "chart" && !chart; });
    $("#back").hidden = s === "birth"; $("#panel").classList.remove("open");
    $("#opts-" + s).append($("#opts")); $("#o-res").textContent = "";
    if (s === "birth") { log(); preview(); tell(); } else draw();
    if (move) { scrollTo({ top: 0, behavior: "instant" }); $(s === "birth" ? "#h-birth" : "#h-chart").focus({ preventScroll: true }); }
  }
  function go(s) { history.pushState({ tv: s }, ""); show(s, true); if (s === "chart") { const b = $("#board"); b.classList.add("fresh"); setTimeout(() => b.classList.remove("fresh"), 900); } }
  addEventListener("popstate", e => show(e.state && e.state.tv === "chart" && chart ? "chart" : "birth", true));
  const back = () => history.state && history.state.tv === "chart" ? history.back() : show("birth", true);
  $("#back").addEventListener("click", back);
  $("#phases").addEventListener("click", e => { const b = e.target.closest("button"); if (b) b.parentNode.dataset.for === "birth" ? back() : go("chart"); });
  $("#restart").addEventListener("click", () => { birth = chart = null; save(); fill(null); if (step === "chart") back(); else show("birth"); inp("d").focus(); });

  // ===== Bước 2: lá số =====
  const inPalace = i => nm(chart.palaces[i]), hoaTag = (k, pre) => { const s = el("i", "hoa " + k, (pre || "") + t("tv.h." + k)); s.title = nm(T.HOA[k]); return s; };
  const group = s => { const r = T.STARS[s.id].ref; return s.kind !== "aux" ? s.kind : /#22$/.test(r) ? "ring22" : /#23$/.test(r) ? "ring23" : "aux"; };
  function starBtn(s, p, big) {
    const b = btn("st", el("span", "", nm(s))); b.dataset.s = s.id; b.dataset.p = p;
    if (s.brightness && big) b.append(el("em", "", nm(T.BRIGHTNESS[s.brightness]))); if (s.siHua) b.append(hoaTag(s.siHua)); return b;
  }
  function draw() {
    const lunarNow = (() => { const d = new Date(); return T.solarToLunar(Math.min(Y1, d.getFullYear()), d.getMonth() + 1, d.getDate()).ly; })();
    const lo = chart.lunar.year, hi = lo + 120; draw.now = Math.min(hi, Math.max(lo, lunarNow)); draw.lo = lo; draw.hi = hi;
    if (inp("year").value === "" || year === null) inp("year").value = draw.now;
    const sel = $("#dv"), rows = chart.palaces.slice().sort((a, b) => a.daiVan.from - b.daiVan.from);
    sel.replaceChildren(new Option(t("tv.dv.none"), ""), ...rows.map(p => new Option(F("tv.dv.opt", { a: p.daiVan.from, b: p.daiVan.to, p: nm(p) }), p.index)));
    board(); mark(); panel(); flags(); weight(); idle(load);
    const m = $("#info-m"), open = m.firstChild && m.firstChild.open, d = h("details", "opts", el("summary", "", t("tv.i.more")), facts()); d.open = !!open; m.replaceChildren(d);
  }
  function board() {
    const ln = year === null ? null : T.liuNian(chart, year), box = $("#board");
    const svg = document.createElementNS(SVG, "svg"); svg.setAttribute("viewBox", "0 0 200 200"); svg.setAttribute("preserveAspectRatio", "none"); svg.setAttribute("aria-hidden", "true"); svg.append(document.createElementNS(SVG, "path"));
    box.replaceChildren(h("div", "heart", svg, heart()), ...chart.palaces.map((p, i) => {
      const c = el("div", "cell b" + i), id = "c-" + i, by = k => p.stars.filter(s => k.includes(group(s))); c.dataset.i = i; c.setAttribute("role", "group"); c.setAttribute("aria-labelledby", id); c.style.setProperty("--k", m12(i - chart.menh));
      const name = btn("pn", el("span", "", nm(p))); name.id = id; name.setAttribute("aria-pressed", "false"); if (p.isMenh) c.classList.add("menh");
      const mj = h("div", "mj", ...by(["major"]).map(s => starBtn(s, i, true))); if (!mj.firstChild) mj.append(el("span", "none", t("tv.none")));
      put(c, h("div", "top", el("span", "cc", nm(p.canChi)), el("span", "age", p.daiVan.from + "–" + p.daiVan.to)), h("div", "nm", name, p.isThan ? el("i", "than", t("tv.than")) : ""), mj,
        h("div", "mn", ...by(["minor"]).map(s => starBtn(s, i))), h("div", "ax", ...by(["aux"]).map(s => starBtn(s, i))), h("div", "ax ring", ...by(["ring22", "ring23"]).map(s => starBtn(s, i))));
      if (ln) put(c, h("div", "ln", el("b", "", t("tv.ls") + nm(ln.palaces[i])), ...annual(ln, i)));
      return put(c, h("div", "ft", el("span", "ts", nm(p.trangSinh)), p.tuan ? el("i", "void", t("tv.tuan")) : "", p.triet ? el("i", "void", t("tv.triet")) : "", el("span", "rel")));
    }));
    $$(".st", box).forEach(b => { b.tabIndex = -1; });      // bàn phím: vào cung bằng nút tên cung, sao nằm trong khung chi tiết
  }
  function annual(ln, i) {
    const out = [["locTon", "loc_ton"], ["kinhDuong", "kinh_duong"], ["daLa", "da_la"]].filter(x => ln[x[0]] === i).map(x => el("span", "", t("tv.ls") + nm(T.STARS[x[1]])));
    ln.siHua.filter(x => x.palace === i).forEach(x => out.push(h("span", "", nm(T.STARS[x.star]) + " ", hoaTag(x.hoa, t("tv.ls"))))); if (ln.tieuHan === i) out.push(el("i", "th", t("tv.th"))); return out;
  }
  function heart() {
    const P = chart.pillars, box = el("div", "hc"); box.dataset.private = "";
    put(box, el("h3", "", birth.name || t("tv.noname")), el("p", "sub", nm(chart.amDuong) + " · " + nm(chart.cuc)));
    put(box, h("div", "pil", ...["year", "month", "day", "hour"].map(k => h("div", "", el("small", "", t("tv.i." + k)), el("b", "", nm(P[k])), han(P[k])))), facts()); return box;
  }
  function facts() {
    const L = chart.lunar, d = el("dl", "facts"), lunar = F("tv.l.date", { d: L.day, m: L.month, n: L.leap ? t("tv.l.leap") : "" }), at = i => inPalace(i) + ", " + F("tv.i.at", { x: nm(T.BRANCHES[i]) });
    [["solar", dmy(birth) + ", " + clock(birth)], ["lunar", lunar + ", " + F("tv.l.year", { y: nm(chart.pillars.year) })], ["nap", nm(chart.banMenh)], ["cuc", nm(chart.cuc)], ["menh", F("tv.i.at", { x: nm(T.BRANCHES[chart.menh]) })], ["than", at(chart.than)], ["mc", nm(chart.menhChu)], ["tc", nm(chart.thanChu)]]
      .forEach(([k, v]) => { const r = h("div", "", el("dt", "", t("tv.i." + k)), el("dd", "", v)); r.dataset.k = k; d.append(r); }); d.dataset.private = ""; return d;
  }

  // Tô sáng: tam phương tứ chính, đại vận, năm, sao đang xem
  // điểm nối ở mép trong của từng cung, theo khung giữa 200×200 (Tý..Hợi)
  const ANCHOR = [[150, 200], [50, 200], [0, 200], [0, 150], [0, 50], [0, 0], [50, 0], [150, 0], [200, 0], [200, 50], [200, 150], [200, 200]];
  function mark() {
    const box = $("#board"), rel = focus === null ? [] : [m12(focus + 4), m12(focus + 8), m12(focus + 6)];
    box.classList.toggle("focus", focus !== null);
    $$(".cell", box).forEach(c => {
      const i = +c.dataset.i, k = rel.indexOf(i), me = i === focus; c.classList.toggle("me", me); c.classList.toggle("tri", k === 0 || k === 1); c.classList.toggle("opp", k === 2); c.classList.toggle("dv", dv === i);
      $(".rel", c).textContent = k < 0 ? "" : t(k === 2 ? "tv.opp" : "tv.tri"); $(".pn", c).setAttribute("aria-pressed", me);
    });
    $$(".st", box).forEach(b => b.classList.toggle("on", b.dataset.s === star));
    const pt = i => ANCHOR[i].join(" "); $("path", box).setAttribute("d", focus === null ? "" : `M${pt(focus)}L${pt(rel[0])}L${pt(rel[1])}ZM${pt(focus)}L${pt(rel[2])}`);
    $("#dv").value = dv === null ? "" : dv; $("#ln-on").checked = year !== null; $("#yr").classList.toggle("off", year === null); $$("#yr *").forEach(n => { n.disabled = year === null; });
    let msg = t(wide.matches ? "tv.sum.hint" : "tv.sum.hint.s");
    if (year !== null) { const ln = T.liuNian(chart, year); msg = F(ln.daiVan === null ? "tv.sum.ln0" : "tv.sum.ln", { y: year, c: nm(ln.canChi), n: ln.age, d: ln.daiVan === null ? "" : inPalace(ln.daiVan), t: inPalace(ln.tieuHan) }); }
    else if (dv !== null) msg = F("tv.sum.dv", { a: chart.palaces[dv].daiVan.from, b: chart.palaces[dv].daiVan.to, p: inPalace(dv) });
    $("#sel").textContent = focus === null ? "" : F("tv.sel", { p: inPalace(focus), a: inPalace(rel[0]), b: inPalace(rel[1]), c: inPalace(rel[2]) });
    if ($("#sum").textContent !== msg) $("#sum").textContent = msg;
  }
  function pick(i, s) { star = s || null; if (!s && focus === i) focus = null; else focus = i; view = i; mark(); panel();
    const box = $("#panel"); box.classList.add("open");
    if (getComputedStyle(box).position === "fixed") { const c = $("#c-" + i).closest(".cell").getBoundingClientRect(), over = Math.min(c.bottom - box.getBoundingClientRect().top + 14, c.top - 140); if (over > 0) scrollBy({ top: over, behavior: "smooth" }); }      // tấm trượt đáy không che cung vừa chọn
  }
  $("#board").addEventListener("click", e => { const c = e.target.closest(".cell"); if (!c) return; const s = wide.matches && e.target.closest(".st"); pick(+c.dataset.i, s && s.dataset.s); });
  $("#p-close").addEventListener("click", () => { const i = view; clear(); $("#c-" + i).focus({ preventScroll: true }); });
  const clear = () => { focus = star = null; $("#panel").classList.remove("open"); mark(); panel(); };
  addEventListener("keydown", e => { if (e.key === "Escape" && step === "chart" && !e.defaultPrevented && !e.target.closest(".as-panel") && !$("dialog[open]") && (focus !== null || star || $("#panel").classList.contains("open"))) clear(); });

  // ===== Khung chi tiết =====
  const dl = rows => h("dl", "p-dl", ...rows.filter(r => r[1]).map(([k, v]) => h("div", "", el("dt", "", t(k)), h("dd", "", v))));
  // Luận giải: tải lười sau khi lá số vẽ xong (hoặc khi mở lại khung nếu lần trước lỗi mạng). Soạn ở site/data/tuvi/, hợp đồng: dev/team/tuvi-content-contract.md
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 200);
  let book = null, bookLoad = null, bookErr = false;      // bookErr kèm book: chỉ thiếu vài tệp tổ hợp vì lỗi mạng
  function load() {
    if (bookLoad || book && !bookErr) return; bookErr = false;
    const get = f => fetch("/data/tuvi/" + f + ".json").then(r => r.ok ? r.json() : Promise.reject(r.status)), map = l => Object.fromEntries(l.map(x => [x.id.replace(/-/g, "_"), x]));      // cung trong dữ liệu ghi phu-mau, lõi ghi phu_mau
    const soft = f => get(f).catch(e => { if (e !== 404 && !(e instanceof SyntaxError)) bookErr = true; return []; });      // tệp tổ hợp: thiếu thì bỏ qua (Pages trả trang chủ thay cho tệp thiếu, nên JSON hỏng cũng là thiếu)
    bookLoad = Promise.all([...["palaces", "extras", "stars-major", "stars-minor", "stars-more", "stars-thin"].map(get), ...["combos-a", "combos-b", "combos-c", "combos-minor", "pairs", "helpers", "conclusions"].map(soft)]).then(([p, x, ...st]) => { const [pairs, help, end] = st.splice(8), rows = o => Array.isArray(o) ? o : o.helpers || o.pairs || [], ends = Array.isArray(end) ? end : (end.data || []).map(c => ({ sources: end.sources, consensus: end.consensus, ...c })); book = { palace: map(p), star: map(st.slice(0, 4).flat()), combo: map(st.slice(4).flat()), x, pairs, helpers: rows(help), clusters: help.clusters || [], end: Object.fromEntries(ends.map(c => [TUVI_COMBINE.norm(c.palace), c])) }; }, () => { bookErr = true; }).then(() => {
      bookLoad = null; const old = $("#p-body .p-read"); if (!chart || step !== "chart" || !old) return;
      const a = document.activeElement, k = old.contains(a) && ["s", "go"].find(k => a.dataset[k]), sel = k && `[data-${k}="${a.dataset[k]}"]`; old.replaceWith(reading()); foot(); const f = sel && $("#p-body .p-read " + sel); if (f) f.focus({ preventScroll: true });
    });
  }
  const tx = o => o[lang()], para = (o, cls) => o && el("p", cls || "", tx(o)), sec = (key, ...kids) => h("section", "p-t", el("h4", "", t(key)), ...kids);
  const more = (label, ...kids) => h("details", "p-more", el("summary", "", label), ...kids);
  const HK = k => k === "ky" ? "ki" : k;      // Hóa Kỵ: lõi ghi ky, dữ liệu ghi ki
  const LIT = { M: 1, V: 1, D: 1, L: 0, B: 0, BD: -1, H: -1 };
  // sao đang xem: sao trong cung, hoặc giai đoạn Tràng Sinh, Tuần, Triệt (lõi để ở trường riêng)
  const spot = (p, id) => p.stars.find(x => x.id === id) || (p.trangSinh.id === id ? { id, name: p.trangSinh.name, ring: "tv.p.ts", flags: [] } : (id === "tuan" || id === "triet") && p[id] ? { id, name: { vi: I18N.vi["tv." + id], en: I18N.en["tv." + id] }, ring: "tv.p.void", flags: [] } : null);
  const first = (o, n) => tx(o).split(/(?<=[.!?]) /).slice(0, n || 1).join(" ");
  const combo = (id, p) => { const c = book && book.combo[id + "@" + p.id]; return c && c.text && c.text[lang()] ? c : null; };
  const has = o => o && o[lang()];
  // chỉ gắn nhãn ở đúng ô có phái khác nhau và có câu nói rõ khác ở đâu
  const remark = c => c.consensus === "schools-differ" && has(c.note) && h("p", "p-diff", el("b", "", t("tv.d.differ") + ": "), tx(c.note));
  const bare = x => { const y = x.replace(/^(Sáng|Hãm|Bright|Dim|Weak): */, ""); return y[0].toUpperCase() + y.slice(1); };      // vài ô tự ghi "Hãm:", trùng với nhãn độ sáng đứng trước
  // lời của sao ở cung này + câu theo độ sáng thật; sao mượn không xét độ sáng
  function comboText(s, c, lent) { const k = !lent && { 1: "bright", "-1": "weak" }[LIT[s.brightness]]; return [para(c.text), k && has(c[k]) && h("p", "lit", el("b", "", nm(T.BRIGHTNESS[s.brightness]) + ": "), bare(tx(c[k]))), remark(c)]; }
  const across = p => p.stars.some(s => s.kind === "major") ? [] : chart.palaces[m12(p.index + 6)].stars.filter(s => s.kind === "major");      // vô chính diệu: đọc theo chính tinh cung đối

  function reading() {
    const p = chart.palaces[view], s = star && spot(p, star), c = book && (s ? book.star[s.id] : book.palace[p.id]), box = el("div", "p-read");
    const wait = book ? "" : bookErr ? h("div", "soon-box", el("b", "", t("tv.d.err")), el("p", "", t("tv.d.err.p"))) : el("p", "hint", t("tv.d.wait")); if (!book && !bookErr) box.classList.add("wait");
    if (!s) return put(box, ...palaceRead(p, c, wait));
    return put(box, ...(c ? starRead(s, p, c) : [wait || el("p", "note", t("tv.d.no.star"))]));
  }
  function palaceRead(p, c, wait) {
    const mj = p.stars.filter(s => s.kind === "major"), lent = across(p).filter(s => combo(s.id, p)), told = p.stars.filter(s => s.kind !== "major" && combo(s.id, p)), rest = p.stars.filter(s => s.kind !== "major" && !told.includes(s));
    const item = (s, at, away) => { const k = combo(s.id, p), g = book && book.star[s.id]; return h("div", "p-star " + s.kind, h("h5", "", starBtn(s, at, !away), away && el("i", "now", F("tv.d.lent", { p: inPalace(at) }))), ...(k ? comboText(s, k, away) : g ? [el("p", "", first(g.essence))] : [])); };
    return [el("p", "scope", c ? first(c.covers) : t("tv.c." + p.id)), h("section", "p-t p-own", el("h4", "", t("tv.d.own")), wait,
      ...mj.map(s => item(s, p.index)), !mj.length && el("p", "p-none", F(lent.length ? "tv.d.none.lent" : "tv.d.none", { p: inPalace(m12(p.index + 6)) })), ...lent.map(s => item(s, m12(p.index + 6), true)),
      ...told.map(s => item(s, p.index)), rest.length && h("div", "p-rest", el("h5", "", t(mj.length + told.length ? "tv.d.rest" : "tv.d.rest0")), h("div", "", ...rest.map(s => starBtn(s, p.index, true))))), together(p), conclusion(p), c && theory(p, c)];
  }
  // Sao đi cùng nhau + kết luận: tuvi-combine.js ghép và chấm giọng, ở đây chỉ dựng chữ
  const D_AT = { 6: "tv.d.from.opp", 4: "tv.d.from.tri", 8: "tv.d.from.tri", 1: "tv.d.from.side", "-1": "tv.d.from.side" }, spotAt = (p, d) => m12(p.index + d);
  const mixed = p => book ? TUVI_COMBINE.mix(chart, p, book).filter(x => has(x.row.text)) : [];
  const placeText = (x, p) => { const o = Object.entries(x.row.byPalace || {}).find(([k]) => TUVI_COMBINE.norm(k) === p.id); return o && has(o[1]) ? o[1] : null; };
  const mixName = r => { const k = "tv.cl." + r.id; return t(k) !== k ? t(k) : has(r.name) ? tx(r.name) : ""; }, SOFT = { thin: "tv.d.soft.thin", "schools-differ": "tv.d.soft.differ" };
  function mixRow(x, p, brief) {
    const away = [...new Set(x.stars.filter(q => q.d && !(x.lent && q.d === 6 && q === x.stars[0])).map(q => D_AT[q.d]))], at = placeText(x, p), names = x.stars.map(q => starBtn(q.s, spotAt(p, q.d))), title = mixName(x.row), soft = SOFT[x.row.consensus];
    return h("div", "p-mix", title && el("h5", "p-mixn", title), h("div", "p-mixs", ...names.flatMap((b, i) => i ? [el("span", "plus", "+"), b] : [b]), x.lent && x.type === "pair" ? el("i", "now", t("tv.d.from.lent")) : away.length > 0 && el("i", "now", away.map(k => t(k)).join(", ")), !brief && soft && el("i", "soft", t(soft))),
      brief ? el("p", "", first(x.row.text)) : para(x.row.text), at && h("p", "lit", el("b", "", F("tv.d.inp", { p: nm(p) }) + ": "), tx(at)), !brief && remark(x.row));
  }
  const MIX = 6;
  function together(p) { const l = mixed(p).map(x => mixRow(x, p)); return l.length > 0 && h("section", "p-t p-together", el("h4", "", t("tv.d.mix")), ...l.slice(0, MIX), l.length > MIX && more(F("tv.d.mix.more", { n: l.length - MIX }), ...l.slice(MIX))); }
  // Câu "Vì sao": đúng những sao đã vào điểm, sao trong cung nêu trước
  function why(p, r) {
    const own = p.stars.filter(s => s.kind === "major"), lent = across(p), lit = l => l.map(s => nm(s) + (s.brightness ? " (" + nm(T.BRIGHTNESS[s.brightness]) + ")" : "")).join(", ");
    const list = l => { const n = l.map(x => (x.hoa ? F("tv.d.why.hoa", { h: nm(T.HOA[x.hoa]), s: nm(T.STARS[x.id]) }) : nm(T.STARS[x.id])) + (x.d ? " (" + t(x.d === 6 ? "tv.d.why.opp" : "tv.d.why.tri") + ")" : "")); return n.slice(0, 5).join(", ") + (n.length > 5 ? F("tv.d.why.more", { n: n.length - 5 }) : ""); };
    return h("p", "p-why", el("b", "", t("tv.d.why") + " "), [own.length ? F(r.light >= 1 ? "tv.d.why.lit" : r.light < 0 ? "tv.d.why.dim" : "tv.d.why.mid", { s: lit(own) }) : F("tv.d.why.none", { s: lent.map(nm).join(", "), p: inPalace(m12(p.index + 6)) }), r.good.length && F("tv.d.why.good", { l: list(r.good) }), r.bad.length && F("tv.d.why.bad", { l: list(r.bad) })].filter(Boolean).join(" "));
  }
  const verdict = p => { const c = book && book.end[p.id], r = c && TUVI_COMBINE.tone(chart, p), o = r && c.tones && c.tones[r.id]; return o && has(o.lead) ? { c, r, o } : null; };
  function conclusion(p) {
    const v = verdict(p); if (!v) return false; const { c, r, o } = v;
    const box = h("section", "p-t p-end", el("h4", "", F("tv.d.end", { p: nm(p) })), el("p", "p-lead", tx(o.lead)), has(o.body) && para(o.body), has(o.tip) && h("p", "p-tip", el("b", "", t("tv.d.tip") + " "), tx(o.tip)), why(p, r), remark(c)); box.dataset.tone = r.id; return box;
  }
  // Khung sao: các sao cùng cung (bấm để nhảy) và lời ngắn của những tổ hợp trong cung có sao này
  const mates = (s, p) => p.stars.filter(x => x.id !== s.id && (x.kind === "major" || x.kind === "minor"));
  const mixOf = (s, p) => mixed(p).filter(x => !x.lent && x.stars.every(q => !q.d) && x.stars.some(q => q.s.id === s.id)).slice(0, 3);
  function company(s, p, l) {
    const m = mates(s, p); return (m.length > 0 || l.length > 0) && h("section", "p-t p-with", el("h4", "", t("tv.d.with")), m.length > 0 && h("div", "p-mixs", ...m.map(x => starBtn(x, p.index))), ...l.map(x => mixRow(x, p, true)));
  }
  function theory(p, c) {
    const link = k => { const b = btn("lk", inPalace(m12(p.index + k))); b.dataset.go = m12(p.index + k); return b; }, T3 = book.x.tamPhuong, long = tx(c.covers).slice(first(c.covers).length).trim();
    return more(t("tv.d.how"), long && el("p", "", long), para(c.starsMeaning), para(c.balance), para(c.readWith), dl([["tv.tri", h("span", "", link(4), link(8))], ["tv.opp", link(6)]]), para(T3.what), para(T3.why), para(T3.caution));
  }
  function starRead(s, p, c) {
    const lit = LIT[s.brightness], X = book.x, H = s.siHua && X.siHua[HK(s.siHua)], own = H && c.siHua && c.siHua[HK(s.siHua)], k = combo(s.id, p), S = T.STARS[s.id], B = X.brightnessScale, mine = mixOf(s, p), out = [];
    if (k) out.push(h("section", "p-t p-own", el("h4", "", F("tv.d.at", { s: nm(s), p: nm(p) })), ...comboText(s, k)));
    out.push(company(s, p, mine));
    const short = first(c.essence, 2), long = tx(c.essence).slice(short.length).trim(); out.push(k ? sec("tv.d.core", el("p", "", short)) : el("p", "", short));
    const side = q => c[q] && h("section", "p-t side" + (lit ? " on" : ""), h("h4", "", t("tv.d." + q + (s.brightness ? "" : "0"))), para(c[q])), shown = lit === 1 ? ["strong"] : lit === -1 ? ["weak"] : ["strong", "weak"];
    if (lit === 0) out.push(el("p", "hint", t("tv.d.mid"))); out.push(...shown.map(side));
    const faces = ["light", "shadow", "watch"].filter(q => c[q]); if (faces.length) out.push(h("dl", "p-dl", ...faces.map(q => h("div", "", el("dt", "", t("tv.d." + q)), el("dd", "", tx(c[q]))))));
    // sao đi cùng: chỉ nêu khi sao kia có mặt trong cùng cung hoặc tam phương tứ chính
    const rel = [[0, "tv.d.same"], [4, "tv.tri"], [8, "tv.tri"], [6, "tv.opp"]], met = (c.withStars || []).filter(w => !mine.some(x => x.stars.some(q => q.s.id === w.with))).flatMap(w => { const r = rel.find(([d]) => chart.palaces[m12(p.index + d)].stars.some(x => x.id === w.with)); return r ? [h("li", "", h("b", "", nm(T.STARS[w.with])), " ", el("i", "now", r[0] ? t(r[1]) + ": " + inPalace(m12(p.index + r[0])) : t(r[1])), para(w))] : []; });
    if (met.length) out.push(sec("tv.d.met", h("ul", "p-met", ...met)));
    if (H) out.push(h("section", "p-t h-" + s.siHua, el("h4", "", F("tv.d.hoa", { h: nm(T.HOA[s.siHua]) })), ...(own ? [para(own)] : [el("p", "hint", t("tv.d.hoa.none")), para(H.essence)])));
    const deep = [long && el("p", "", long), remark(c), lit && !shown.includes(lit > 0 ? "weak" : "strong") && side(lit > 0 ? "weak" : "strong"), s.brightness && para(B.levels[s.brightness]), s.brightness && para(B.caution), own && para(H.essence), H && para(H.watch), H && H.note && para(H.note), S && dl([["tv.s.by", t("tv.by." + by(s))], ["tv.s.src", [...new Set(S.sources.map(q => t("tv.src." + q)))].join(", ")]])].filter(Boolean);
    if (deep.length) out.push(more(t("tv.d.deep"), ...deep)); return out;
  }
  // Chân khung: một dòng cho cả khung. Cổ thư trong dữ liệu đều là các quyển của một bộ Toàn Thư: tính là 1
  function foot() {
    const p = chart.palaces[view], s = star && spot(p, star); if (!book) return;
    const mix = s ? mixOf(s, p) : mixed(p), told = s ? [s] : [...p.stars, ...across(p)], used = [!s && book.palace[p.id], ...told.flatMap(x => [combo(x.id, p), (s || x.kind === "major" && !combo(x.id, p)) && book.star[x.id]]), ...mix.map(x => x.row), !s && (verdict(p) || {}).c].filter(Boolean), open = used.flatMap(c => c.sources || []).filter(x => x && x.opened);
    const n = new Set(open.filter(x => /^(modern|book|folk)$/.test(x.kind)).map(x => x.id || x.url || x.name)).size;
    const thin = told.filter(x => [combo(x.id, p), s && book.star[x.id]].some(c => c && c.consensus === "thin")).map(nm).join(", ");
    $("#p-body .p-foot").textContent = [t("tv.d.trend"), n ? F(open.some(x => x.kind === "classic") ? "tv.d.src" : "tv.d.src.new", { n }) + "." : used.length ? t("tv.d.src.none") + "." : "", thin && F("tv.d.thin", { s: thin }), t("tv.d.draft")].filter(Boolean).join(" ");
  }
  // mã các sao khác trong cung cho trợ lý ("van_xuong" hoặc "van_xuong:ky"), chính tinh trước, tối đa 12
  const codes = (p, s) => ["major", "minor", "aux"].flatMap(k => p.stars.filter(x => x.kind === k && !(s && x.id === s.id))).slice(0, 12).map(x => x.id + (x.siHua ? ":" + x.siHua : ""));
  // Báo cho trợ lý (assistant.js) đang xem gì; chưa chọn cung hay sao thì null
  // Lá số rút gọn cho trợ lý: chỉ mã/tên sao, độ sáng, Hóa theo 12 cung. KHÔNG có ngày giờ sinh, tên hay giới tính. Người dùng tắt được trong ngăn trợ lý.
  const AUX = new Set("thien_hinh thien_rieu tam_thai bat_toa thien_khoc thien_hu long_tri phuong_cac giai_than thai_phu phong_cao thien_thuong thien_su thien_duc nguyet_duc dau_quan thien_la dia_vong thien_quy an_quang thien_quan thien_phuc thien_tru thien_tai thien_tho co_than qua_tu hoa_cai dao_hoa kiep_sat thien_khong pha_toai thien_y quoc_an duong_phu van_tinh luu_ha thien_giai dia_giai".split(" "));      // bàng tinh có dữ liệu luận giải (stars-more, stars-thin); các sao vòng (Thái Tuế, Bác Sĩ, Tràng Sinh...) không gửi
  const share = () => chart && step === "chart" ? chart.palaces.map(q => ({ p: q.id, n: nm(q), m: q.isMenh ? 1 : 0, t: ((window.TUVI_COMBINE && TUVI_COMBINE.tone(chart, q)) || {}).id || "", s: q.stars.filter(x => x.kind === "major" || x.kind === "minor" || AUX.has(x.id)).slice(0, 24).map(x => [x.id, nm(x), x.brightness ? T.BRIGHTNESS[x.brightness].en : "", x.siHua || ""]) })) : null;
  function tell(p, s) {
    const on = step === "chart" && chart && (s || focus !== null), ctx = on && { page: "tuvi", kind: s ? "star" : "palace", id: s ? s.id : p.id, palace: p.id, ...(s ? { brightness: s.brightness ? T.BRIGHTNESS[s.brightness].en : "", siHua: s.siHua || "" } : {}), others: codes(p, s) };
    window.__nntlChart = share(); document.dispatchEvent(new CustomEvent("nntl:chart", { detail: window.__nntlChart }));
    document.dispatchEvent(new CustomEvent("nntl:ctx", { detail: on ? { label: s ? F("tv.ctx.star", { s: nm(s), p: nm(p) }) : F("tv.p.palace", { p: nm(p) }), ctx } : null }));
  }
  function panel() {
    const p = chart.palaces[view], s = star && spot(p, star), box = $("#p-body"); if (!s) star = null;
    if (bookErr) load();
    box.replaceChildren(...(s ? starView(s, p) : palaceView(p)), el("p", "p-foot")); foot(); $("#panel").scrollTop = 0; tell(p, s);
  }
  function palaceView(p) {
    const ln = year === null ? null : T.liuNian(chart, year), i = p.index, link = (id, x) => { const b = btn("lk", x); b.dataset.s = id; return b; }, voids = ["tuan", "triet"].filter(k => p[k]).map(k => link(k, t("tv." + k)));
    return [h("div", "p-head", h("h3", "", F("tv.p.palace", { p: nm(p) }), " ", han(p), p.isThan ? el("i", "than", t("tv.than")) : "")), reading(),
      h("div", "p-facts", ln ? h("section", "p-g", el("h4", "", t("tv.g.ln") + " " + year), h("div", "ln", el("b", "", t("tv.ls") + nm(ln.palaces[i])), ...annual(ln, i))) : "", dl([["tv.p.cc", nm(p.canChi)], ["tv.p.dv", F("tv.p.dvv", { a: p.daiVan.from, b: p.daiVan.to })], ["tv.p.th", F("tv.p.thv", { n: p.tieuHan.firstAge })], ["tv.p.ts", link(p.trangSinh.id, nm(p.trangSinh))], ["tv.p.void", voids.length && h("span", "", ...voids)]]))];
  }
  const BY = { cuc: "major", can: "loc_ton kinh_duong da_la thien_khoi thien_viet thien_quan thien_phuc thien_tru van_tinh duong_phu quoc_an luu_ha", m: "ta_phu huu_bat thien_hinh thien_rieu thien_y thien_giai dia_giai", h: "van_xuong van_khuc dia_khong dia_kiep thai_phu phong_cao", md: "tam_thai bat_toa", hd: "an_quang thien_quy", chih: "hoa_tinh linh_tinh", mch: "dau_quan", menh: "thien_thuong thien_su", menhc: "thien_tai", thanc: "thien_tho", fix: "thien_la dia_vong" };
  const by = s => { const g = group(s); return g === "major" ? "cuc" : g === "ring23" ? "loc" : Object.keys(BY).find(k => BY[k].split(" ").includes(s.id)) || "chi"; };      // còn lại đều an theo Chi năm
  function starView(s, p) {
    const S = T.STARS[s.id], other = lang() === "en" ? "vi" : "en", g = S && group(s), bk = btn("p-back", F("tv.s.back", { p: nm(p) })), x = el("span", "", s.name[other]); bk.dataset.palace = 1; x.lang = other;
    const note = flagRows().filter(r => r.ids && r.ids.includes(s.id)).map(r => r.txt); if (!note.length && s.altPalace !== undefined) note.push(F("tv.s.alt", { p: inPalace(s.altPalace) }));
    if (s.flags.includes("single-source")) note.push(t("tv.sf.single"));
    return [h("div", "p-head", bk, h("h3", "", nm(s), " ", s.name.han && han(s))), reading(),
      h("div", "p-facts", ...note.map(n => el("p", "note", n)), dl([["tv.s.en", x], ["tv.s.kind", S ? t("tv.g." + g) + ", " + t("tv.g." + g + ".d") : t(s.ring)], ["tv.s.at", nm(p) + ", " + nm(p.canChi)], ...(S ? [["tv.s.bright", s.brightness ? F("tv.s.brightv", { b: nm(T.BRIGHTNESS[s.brightness]), i: LEVELS.indexOf(s.brightness) + 1 }) : t("tv.s.nob")],
        ["tv.s.hoa", s.siHua && h("span", "", nm(T.HOA[s.siHua]), " ", han(T.HOA[s.siHua]))]] : [])]))];
  }
  $("#panel").addEventListener("click", e => {
    const s = e.target.closest("[data-s]"), l = e.target.closest("[data-go]"), b = e.target.closest(".p-back"); if (!s && !l && !b) return;
    if (l) { focus = view = +l.dataset.go; star = null; } else { star = s ? s.dataset.s : null; if (s && s.dataset.p) view = +s.dataset.p; focus = view; }
    mark(); panel(); const f = s ? $(".p-back") : $("#p-body h3"), box = $("#panel"); f.tabIndex = s ? 0 : -1; f.focus({ preventScroll: true });
    if (getComputedStyle(box).position === "static" && box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start" });      // điện thoại: nội dung mới ngắn hơn, đưa về đầu khung
  });

  // ===== Đại vận, lưu niên =====
  function setYear(y) { year = y; if (y !== null) { inp("year").value = y; dv = T.liuNian(chart, y).daiVan; } board(); mark(); panel(); }
  $("#dv").addEventListener("change", e => { const v = e.target.value === "" ? null : +e.target.value; if (year !== null && v !== null) setYear(chart.lunar.year + chart.palaces[v].daiVan.from - 1); else { dv = v; mark(); } });
  $("#ln-on").addEventListener("change", e => { if (!e.target.checked) dv = null; setYear(e.target.checked ? draw.now : null); });
  $("#year").addEventListener("change", e => { const y = /^\d{4}$/.test(e.target.value.trim()) ? +e.target.value : 0; if (y < draw.lo || y > draw.hi) { $("#sum").textContent = F("tv.sum.year", { a: draw.lo, b: draw.hi }); e.target.value = year; } else setYear(y); });
  const bump = d => setYear(Math.min(draw.hi, Math.max(draw.lo, year + d)));
  inp("yr-").addEventListener("click", () => bump(-1)); inp("yr+").addEventListener("click", () => bump(1));

  // ===== Tuỳ chọn =====
  function options() {
    $("#o-grid").replaceChildren(...Object.keys(T.OPTIONS).map(k => {
      const f = h("fieldset", "", el("legend", "", t("tv.o." + k)), el("p", "hint", t("tv.o." + k + ".p"))), row = el("div", "pills"); f.id = "o-" + k;
      T.OPTIONS[k].forEach((v, i) => { const r = el("input"); r.type = "radio"; r.name = "o-" + k; r.value = v; r.checked = (opts[k] || T.OPTIONS[k][0]) === v;
        r.addEventListener("change", () => setOpt(k, v)); row.append(h("label", "pill", r, h("span", "", t("tv.o." + k + "." + v), i ? "" : el("small", "", " (" + t("tv.o.def") + ")")))); });
      return put(f, row);
    }));
  }
  const spots = c => Object.fromEntries(c.palaces.flatMap(p => p.stars.map(s => [s.id, p.index])));
  function setOpt(k, v) {
    opts = { ...opts, [k]: v }; if (step === "birth") preview(); if (!chart) return;
    const old = chart, a = spots(old); chart = build(birth); save(); if (view === old.menh) view = chart.menh; if (year !== null) dv = T.liuNian(chart, Math.max(year, chart.lunar.year)).daiVan;
    if (step !== "chart") return; if (year !== null) year = Math.max(year, chart.lunar.year); draw();
    const b = spots(chart), n = Object.keys(a).filter(s => a[s] !== b[s]).length, hoa = x => x.siHua.map(z => z.star).join(), pil = x => ["year", "month", "day", "hour"].map(q => x.pillars[q].name.vi).join();
    $("#o-res").textContent = old.menh !== chart.menh ? F("tv.r.menh", { x: nm(T.BRANCHES[chart.menh]), n }) : n ? F("tv.r.stars", { n }) : hoa(old) !== hoa(chart) ? t("tv.r.hoa") : pil(old) !== pil(chart) ? t("tv.r.pillar") : t("tv.r.same");
  }

  // ===== Điểm khác nhau giữa các phái: cờ của lõi -> câu cho người đọc. mine = chỉ gắn với lá số này =====
  function flagRows() {
    const f = x => chart.flags.includes(x), st = {}; chart.palaces.forEach(p => p.stars.forEach(s => { st[s.id] = s; }));
    const alt = ids => ids.filter(i => st[i].altPalace !== undefined).map(i => F("tv.f.at", { s: nm(st[i]), p: inPalace(st[i].altPalace) })).join(lang() === "en" ? " and " : " và ");
    const can = chart.pillars.year.can, tz = chart.lunarSource.replace("astro-utc", "UTC"), rows = [], add = (mine, key, o, opt, ids) => rows.push({ mine, txt: F(key, o || {}), opt, ids });      // ids: sao liên quan, để nhắc lại ở khung sao
    if (f("leap-month-ambiguous")) add(1, "tv.f.leap", 0, "leapMode");
    if (f("late-zi-applied")) add(1, "tv.f.late1", 0, "lateZi"); if (f("late-zi-same-day")) add(1, "tv.f.late0", 0, "lateZi");
    if (near(birth)) add(1, "tv.f.near");
    if (f("lunar-vn-cn-differ")) add(1, "tv.f.cal", { tz }); if (f("lunar-historical-calendar")) add(1, "tv.f.cal0");
    if (f("lunar-vn-cn-differ-year") && !f("lunar-vn-cn-differ")) add(1, "tv.f.caly", { y: nm(chart.pillars.year) });
    if (f("lunar-tz-historical-utc8")) add(1, "tv.f.tz8");
    if (f("si-hua-canh-nham-disputed")) add(1, can === 6 ? "tv.f.hoaCanh" : "tv.f.hoaNham", 0, "siHuaTable", can === 6 ? ["thai_am", "thien_dong"] : ["thien_phu", "ta_phu"]);
    if (f("khoi-viet-label-disputed")) add(1, "tv.f.kv", { c: nm(T.STEMS[can]) }, 0, ["thien_khoi", "thien_viet"]); if (f("thien-tru-quy-disputed")) add(1, "tv.f.tru", 0, 0, ["thien_tru"]);
    if (f("trang-sinh-direction-disputed")) add(1, "tv.f.ts", 0, 0, chart.palaces.map(p => p.trangSinh.id)); if (f("than-chu-disputed")) add(1, "tv.f.tc");
    [["hoa-linh-direction-disputed", "tv.f.hl", ["hoa_tinh", "linh_tinh"]], ["thien-quy-disputed", "tv.f.tq", ["thien_quy"]]].forEach(([k, key, ids]) => { if (f(k)) { const x = alt(ids); add(x ? 1 : 0, x ? key : key + "0", { x }, "starVariants", ids); } });
    if (f("pha-toai-disputed")) add(1, "tv.f.pt", { x: alt(["pha_toai"]) }, 0, ["pha_toai"]);
    add(0, f("si-hua-table-vn") ? "tv.f.table.vn" : "tv.f.table.iztro", 0, "siHuaTable");
    add(0, f("brightness-vn") ? "tv.f.bright.vn" : "tv.f.bright", 0, "brightness"); add(0, "tv.f.nd", 0, 0, ["nguyet_duc"]);
    [["no-classical-source", "tv.f.modern"], ["single-source", "tv.f.single"]].forEach(([k, key]) => { const l = Object.values(T.STARS).filter(s => s.flags.includes(k)); add(0, key, { n: l.length, l: l.map(nm).join(", ") }); });
    return rows;
  }
  function flags() {
    const rows = flagRows(), li = r => { const x = h("li", "", r.txt); if (r.opt) { const b = btn("lk", t("tv.f.try")); b.addEventListener("click", () => { $("#opts").open = true; const o = $("#o-" + r.opt); o.scrollIntoView({ block: "center" }); $("input:checked", o).focus({ preventScroll: true }); }); x.append(" ", b); } return x; };
    const mine = rows.filter(r => r.mine), d = $("#flags details"), all = h("details", "", el("summary", "", t("tv.f.all")), h("ul", "", ...rows.filter(r => !r.mine).map(li))); all.open = !!(d && d.open);
    const head = el("h2", "", t("tv.f.h")); head.id = "h-flags";
    $("#flags").replaceChildren(head, el("h3", "", t("tv.f.mine")), mine.length ? h("ul", "", ...mine.map(li)) : el("p", "hint", t("tv.f.none")), all);
  }

  // ===== Cân lượng: bảng và lời đoán chỉ tải khi đã có lá số =====
  let wData = null, wLoad = null;
  function weight() {
    if (!wData) {
      $("#w-box").replaceChildren(el("p", "hint", t("tv.w.wait")));
      wLoad = wLoad || fetch("/data/tuvi/weight.json").then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => { wData = d; if (chart) weight(); }).catch(() => { wLoad = null; $("#w-box").replaceChildren(el("p", "hint", t("tv.w.err"))); });
      return;
    }
    const r = TUVI_WEIGHT.weigh(chart, wData), L = chart.lunar, q = n => { const s = TUVI_WEIGHT.split(n); return s.luong ? F("tv.w.v", { a: s.luong, b: s.chi }) : F("tv.w.q", { b: s.chi }); };
    const name = { year: F("tv.w.year", { x: nm(chart.pillars.year) }), month: F("tv.w.month", { x: L.monthUsed }), day: F("tv.w.day", { x: L.day }), hour: F("tv.w.hour", { x: nm(T.BRANCHES[chart.hourBranch]) }) };
    $("#w-box").replaceChildren(
      h("div", "w-sum", el("p", "w-num", q(r.total)), h("dl", "p-dl", ...r.parts.map(p => h("div", "", el("dt", "", name[p.key]), el("dd", "", q(p.value)))))),
      h("div", "w-read", el("p", "w-tag", t("tv.w.tag")), el("p", "w-txt", wData.readings[r.total][lang()])));
  }

  // ===== Khởi động =====
  function labels() { $$(".hr").forEach(l => { const i = +l.dataset.i; $("b", l).textContent = nm(T.BRANCHES[i]); $("small", l).textContent = RANGE(i); }); }
  addEventListener("langchange", () => { labels(); options(); ["date", "hour", "sex"].forEach(k => say(k)); $("#o-res").textContent = ""; if (step === "birth") { preview(); log(); } else draw(); });
  const kept = store.get("nntl_birth");
  if (kept) {
    const o = kept.tuvi || {}; Object.keys(T.OPTIONS).forEach(k => { if (T.OPTIONS[k].includes(o[k])) opts[k] = o[k]; });
    const { v, tuvi, ...b } = kept; b.name = String(b.name || "").slice(0, 40); if (valid(b)) { birth = b; chart = build(b); view = chart.menh; }
  }
  labels(); options(); fill(birth); if (!history.state) history.replaceState({ tv: "birth" }, "");
  show(history.state.tv === "chart" && chart ? "chart" : "birth");
})();
