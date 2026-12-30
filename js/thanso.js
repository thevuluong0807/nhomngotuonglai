// Trang Thần số học: nhập ngày sinh -> số chủ đạo, hoặc mở thẳng một số để đọc. Phép tính ở thanso-core.js, chữ giao diện ở thanso-i18n.js.
// sessionStorage nntl_thanso = {y,m,d}, hoặc false sau khi bấm Xóa. Chưa có thì điền sẵn ô nhập từ nntl_birth (trang Tử vi), không ghi vào khoá đó.
(function () {
  "use strict";
  const { $, $$, el, t } = nntl, T = THANSO, D = document.documentElement, IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 22, 33];
  const lang = () => D.lang === "en" ? "en" : "vi", F = (k, v) => t(k).replace(/\{(\w+)\}/g, (_, x) => v[x]);
  const root9 = n => (n - 1) % 9 + 1, show = n => T.MASTER.includes(n) ? n + "/" + root9(n) : String(n);
  const store = {
    get(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bị chặn: chỉ mất phần nhớ trong phiên */ } }
  };
  const form = $("#form"), inp = k => form.elements[k], now = () => new Date().getFullYear();
  let LP, BD, PY, birth = null, cur = 0, year = now(), errKey = null;

  // ===== Vòng chín số: nối các bội của số gốc (1×n, 2×n… rút về một chữ số) thành hình riêng của số đó =====
  function wheel(host, n) {
    const NS = "http://www.w3.org/2000/svg", mk = (tag, at, txt) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (txt) e.textContent = txt; return e; };
    const at = (i, r) => { const a = i * Math.PI / 4.5; return [200 + r * Math.sin(a), 200 - r * Math.cos(a)].map(x => x.toFixed(1)).join(" "); };
    const b = n ? root9(n) : 4, svg = mk("svg", { viewBox: "0 0 400 400", "aria-hidden": "true" }), orbit = [];
    let all = "", own = "";
    if (b === 9) for (let i = 1; i < 9; i++) own += "M" + at(0, 150) + "L" + at(i, 150);            // mọi bội của 9 đều về 9
    else {
      for (let i = 0; i < 9; i++) all += "M" + at(i, 150) + "L" + at(i + b, 150);
      for (let i = b; !orbit.includes(i % 9); i += b) orbit.push(i % 9);
      own = "M" + orbit.map(i => at(i, 150)).join("L") + "Z";
    }
    svg.append(mk("circle", { class: "w-tick", cx: 200, cy: 200, r: 190, pathLength: 180 }), mk("circle", { class: "w-ring", cx: 200, cy: 200, r: 150 }));
    if (n > 9) svg.append(mk("circle", { class: "w-ring hi", cx: 200, cy: 200, r: 181 }));
    const web = mk("g", { class: "w-web" }); web.append(mk("path", { class: "w-all", d: all }), mk("path", { class: "w-own", d: own, pathLength: 1 })); svg.append(web);
    for (let i = 1; i < 10; i++) {
      const g = mk("g", { class: n && i === b ? "w-n on" : "w-n" }), [x, y] = at(i, 150).split(" ");
      g.append(mk("circle", { cx: x, cy: y, r: n && i === b ? 19 : 15 }), mk("text", { x, y, dy: ".34em" }, String(i))); svg.append(g);
    }
    const old = $("svg", host); if (old) old.remove(); host.prepend(svg);
  }

  // ===== Dữ liệu =====
  const json = f => fetch("/data/thanso/" + f + ".json").then(r => { if (!r.ok) throw new Error(f + " " + r.status); return r.json(); }).then(j => Object.fromEntries(j.data.map(x => [x.id, x])));
  function load() {
    $("#load").hidden = true;
    return Promise.all(["life-path", "birthday", "personal-year"].map(json)).then(r => { [LP, BD, PY] = r; tabs(); draw(); }).catch(e => {
      console.warn("thanso:", e.message);
      const n = $("#load"), b = el("button", "btn ghost", t("ts.retry")); b.type = "button"; b.addEventListener("click", load);
      n.replaceChildren(t("ts.err") + " ", b); n.hidden = false;
    });
  }

  // ===== Dải số =====
  function tabs() {
    const me = birth && result().lifePath;
    $("#tabs").replaceChildren(...IDS.map((n, i) => {
      const b = el("button", n === me ? "me" : "", String(n)); b.type = "button"; b.id = "t-" + n; b.dataset.n = n;
      b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "panel"); b.setAttribute("aria-selected", n === cur); b.tabIndex = n === cur || !cur && !i ? 0 : -1;
      b.setAttribute("aria-label", F("ts.tab", { n, t: LP[n].title[lang()] }) + (n === me ? " (" + t("ts.tab.me") + ")" : ""));
      return b;
    }));
  }
  function pick(n, focusTab) { cur = n; tabs(); draw(); if (focusTab) $("#t-" + n).focus({ preventScroll: true }); }
  $("#tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) pick(+b.dataset.n, true); });
  $("#tabs").addEventListener("keydown", e => {
    const i = IDS.indexOf(+(e.target.dataset.n || 0)), L = IDS.length, to = { ArrowRight: (i + 1) % L, ArrowDown: (i + 1) % L, ArrowLeft: (i + L - 1) % L, ArrowUp: (i + L - 1) % L, Home: 0, End: L - 1 }[e.key];
    if (i < 0 || to === undefined) return; e.preventDefault(); pick(IDS[to], true);
  });

  // ===== Kết quả =====
  const result = () => T.chart(birth.y, birth.m, birth.d, year);
  function toTop() { scrollTo({ top: 0, behavior: "instant" }); $("#h-num").focus({ preventScroll: true }); }
  function draw() {
    const on = !!cur; document.body.dataset.view = on ? "read" : "form";
    $("#intro").hidden = on; $("#mine").hidden = !on || !birth; $("#read").hidden = !on || !LP;
    $("#strip-h").textContent = t(on ? "ts.strip.on" : "ts.strip"); $("#others").hidden = !birth;
    if (birth) $("#mine-date").textContent = lang() === "en" ? new Date(Date.UTC(birth.y, birth.m - 1, birth.d)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }) : [birth.d, birth.m, birth.y].join("/");
    if (on && LP) { number(); if (birth) others(); }
    tell();
  }
  function number() {
    const l = lang(), x = LP[cur], r = birth && result(), mine = r && r.lifePath === cur, alt = r && !mine && r.differs && r.lifePathAllDigits === cur, ess = x.essence[l].split(/(?<=[.!?])\s+/);
    wheel($("#wheel"), cur);
    const big = $("#big"), s = show(cur).split("/"); big.replaceChildren(s[0], ...(s[1] ? [el("small", "", "/" + s[1])] : [])); big.classList.toggle("two", !!s[1]);
    $("#kind").textContent = t(mine ? "ts.kind.me" : alt ? "ts.kind.alt" : "ts.kind.look");
    $("#h-sr").textContent = F("ts.num", { n: show(cur) }) + " "; $("#h-title").textContent = x.title[l];
    $("#keys").replaceChildren(...x.keywords[l].map(k => el("li", "", k)));
    $("#core").textContent = ess[0]; $("#rest").textContent = ess.slice(1).join(" ");
    $$("[data-f]").forEach(p => { p.textContent = x[p.dataset.f] ? x[p.dataset.f][l] : ""; }); $("#s-master").hidden = !x.master;
    $("#comp").replaceChildren(...x.compatible.map(c => { const b = btn("chip", "", () => { pick(+c); toTop(); }); b.append(el("b", "", show(+c)), LP[c].title[l]); return b; }));
    $("#note").hidden = !x.note; $("#note").textContent = x.note ? t("ts.note") + x.note[l] : "";
    $("#home").hidden = !!mine; $("#home").textContent = r ? F("ts.home", { n: show(r.lifePath) }) : t("ts.calc");
    how(mine || alt ? r : null);
  }
  function btn(cls, txt, fn) { const b = el("button", cls, txt); b.type = "button"; b.addEventListener("click", fn); return b; }
  function how(r) {
    const box = $("#how"); box.hidden = !r; box.replaceChildren(); if (!r) return;
    const step = (a, b) => a === b ? String(a) : a + " → " + b, dl = el("dl");
    [["ts.d", step(birth.d, r.parts.day)], ["ts.m", step(birth.m, r.parts.month)], ["ts.y", step(birth.y, r.parts.year)], ["ts.how.sum", step(r.sum, r.lifePath)]].forEach(([k, v]) => { const d = el("div"); d.append(el("dt", "", t(k)), el("dd", "", v)); dl.append(d); });
    box.append(el("h3", "", t("ts.how")), dl);
    if (r.differs) {
      const p = el("p", "diff", F("ts.diff", { n: show(r.lifePathAllDigits) }) + " ");
      if (cur !== r.lifePathAllDigits) p.append(btn("link", F("ts.diff.go", { n: r.lifePathAllDigits }), () => { pick(r.lifePathAllDigits); toTop(); }));
      box.append(p);
    }
    if (r.karmic) box.append(el("p", "via", F("ts.via", { a: r.karmic, b: T.reduce(r.karmic) })));
  }
  function others() {
    const l = lang(), r = result(), py = PY[r.personalYear];
    $("#bd-n").textContent = show(r.birthday); $("#bd-t").textContent = BD[birth.d].essence[l];
    $("#at-n").textContent = show(r.attitude); $("#at-k").textContent = LP[r.attitude].keywords[l].join(", ");
    $("#py-n").textContent = r.personalYear; if (document.activeElement !== $("#py-y")) $("#py-y").value = year;
    ["theme", "focus", "watch", "tip"].forEach(k => { $("#py-" + k).textContent = py[k][l]; });
  }
  // Trợ lý chỉ nhận các con số đã rút gọn, không nhận ngày sinh.
  function tell() {
    const r = birth && result(), ctx = { page: "thanso", kind: "number", id: String(cur) };
    if (r && r.lifePath === cur) Object.assign(ctx, { birthday: r.birthday, attitude: r.attitude, py: r.personalYear });
    document.dispatchEvent(new CustomEvent("nntl:ctx", { detail: cur ? { label: F("ts.ctx", { n: show(cur) }), ctx } : null }));
  }

  // ===== Năm cá nhân =====
  function setYear(y, typed) { if (!(y >= 1900 && y <= 2200)) return; year = y; if (!typed) $("#py-y").value = y; others(); tell(); }
  $("#py-a").addEventListener("click", () => setYear(year - 1)); $("#py-b").addEventListener("click", () => setYear(year + 1));
  $("#py-y").addEventListener("input", e => { if (/^\d{4}$/.test(e.target.value)) setYear(+e.target.value, true); });
  $("#py-y").addEventListener("blur", e => { e.target.value = year; });

  // ===== Nhập ngày sinh =====
  function check() {
    const raw = ["d", "m", "y"].map(k => inp(k).value.trim()), [d, m, y] = raw.map(Number), bad = (k, at) => ({ k, at, v: { d, m, y } });
    const gap = raw.findIndex(x => !/^\d+$/.test(x)); if (gap >= 0) return bad("ts.e.empty", "dmy"[gap]);
    if (m < 1 || m > 12) return bad("ts.e.month", "m");
    if (raw[2].length < 4 || y < 1000) return bad("ts.e.year", "y");
    if (!T.valid(y, m, d)) return bad("ts.e.day", "d");
    if (new Date(y, m - 1, d) > new Date()) return bad("ts.e.future", "y");
    return { d, m, y };
  }
  function say(e) { errKey = e; $("#err").textContent = e ? F(e.k, e.v) : ""; ["d", "m", "y"].forEach(k => e && e.at === k ? inp(k).setAttribute("aria-invalid", "true") : inp(k).removeAttribute("aria-invalid")); }
  form.addEventListener("submit", e => {
    e.preventDefault(); const b = check(); if (b.k) { say(b); inp(b.at).focus(); return; }
    say(null); birth = b; store.set("nntl_thanso", b); cur = result().lifePath; if (LP) tabs(); draw();
    if (LP) { $("#live").textContent = F("ts.live", { n: show(cur), t: LP[cur].title[lang()] }); toTop(); }
  });
  // Gõ đủ ngày/tháng thì nhảy sang ô kế.
  form.addEventListener("input", e => {
    const i = e.target, v = i.value = i.value.replace(/\D/g, ""); if (errKey) say(null);
    if (e.inputType && e.inputType.startsWith("insert") && (i.name === "d" && (v.length === 2 || +v > 3) || i.name === "m" && (v.length === 2 || +v > 1))) inp(i.name === "d" ? "m" : "y").focus();
  });
  form.addEventListener("focusin", e => { if (e.target.select) e.target.select(); });
  const fill = b => ["d", "m", "y"].forEach(k => { inp(k).value = b ? b[k] : ""; });
  function toForm() { cur = 0; $("#live").textContent = ""; tabs(); draw(); scrollTo({ top: 0, behavior: "instant" }); inp("d").focus({ preventScroll: true }); }
  $("#edit").addEventListener("click", toForm);
  $("#wipe").addEventListener("click", () => { birth = null; year = now(); store.set("nntl_thanso", false); fill(null); $("#how").replaceChildren(); $("#mine-date").textContent = ""; toForm(); });
  $("#home").addEventListener("click", () => { if (birth) { pick(result().lifePath); toTop(); } else toForm(); });

  // ===== Khởi động =====
  addEventListener("langchange", () => { if (errKey) say(errKey); if (LP) tabs(); draw(); });
  const kept = store.get("nntl_thanso"), tv = kept === null && store.get("nntl_birth");
  if (kept && T.valid(kept.y, kept.m, kept.d)) { birth = kept; cur = result().lifePath; fill(kept); }
  else if (tv && T.valid(tv.year, tv.month, tv.day)) fill({ d: tv.day, m: tv.month, y: tv.year });
  wheel($("#wheel-0"), 0); draw(); load();
})();
