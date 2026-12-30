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

  // ===== Hình của mỗi số =====
  // Căng chỉ trên vòng tròn: điểm i nối tới điểm i×(n+1). Các sợi tự tạo thành hình có đúng n cánh (1 = hình tim, 2 = hai cánh…).
  const NS = "http://www.w3.org/2000/svg", C = 200;
  const mk = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
  const xy = (turn, r) => { const a = turn * 2 * Math.PI; return [C + r * Math.sin(a), C - r * Math.cos(a)].map(x => +x.toFixed(1)); };
  const svg = (cls, ...kids) => mk("svg", { class: cls, viewBox: "0 0 400 400", "aria-hidden": "true" }, ...kids);
  function threads(n, r, dense) {
    const N = n * Math.max(5, Math.round(dense / n)); let d = "";                                     // N chia hết cho n thì các cánh mới đều nhau
    for (let i = 1; i < N; i++) if (i * n % N) d += "M" + xy(i / N, r) + "L" + xy(i * (n + 1) / N, r);
    return svg("threads", mk("path", { d }));
  }
  const swap = (host, sel, e) => { const old = $(sel, host); if (old) old.replaceWith(e); else host.prepend(e); };
  const circ = (cls, r) => mk("circle", { class: cls, cx: C, cy: C, r });
  function medal(host, n, dense) { if (host.dataset.num !== String(n)) { host.dataset.num = n; swap(host, ".threads", threads(n, 190, dense)); } }

  // Vòng lớn: mặt chỉ ở giữa, chín số quanh vành. from = số gốc của ngày, tháng, năm: có dây dẫn về số n (n = 0: dây nối lần lượt với nhau).
  function wheel(host, n, from) {
    const own = n ? root9(n) : 0, key = n || 9;
    if (host.dataset.num !== String(key)) {
      host.dataset.num = key; swap(host, ".threads", threads(key, 141, 190));
      if (!$(".ticks", host)) host.prepend(svg("ticks", circ("", 193)));
      $(".ticks circle", host).setAttribute("pathLength", 180);
    }
    const src = [...new Set(from)].filter(i => i !== own), ring = svg("ring", circ("", 170), circ("rim", 148), circ("", 143));
    if (n > 9) ring.append(circ("rim", 199), circ("", 186));
    (own ? src.map(i => [i, own]) : src.slice(1).map((b, i) => [src[i], b])).forEach(([a, b]) => {
      let mid = (a + b) / 18; if (Math.abs(a - b) > 4.5) mid += .5;                                   // uốn dây ra phía ngoài, không cắt con số ở giữa
      ring.append(mk("path", { class: "cord", pathLength: 1, d: "M" + xy(a / 9, 170) + "Q" + xy(mid, 128) + " " + xy(b / 9, 170) }));
    });
    for (let i = 1; i < 10; i++) {
      const [x, y] = xy(i / 9, 170);
      ring.append(mk("g", { class: i === own ? "on" : src.includes(i) ? "src" : "" }, mk("circle", { cx: x, cy: y, r: i === own ? 21 : 16 }), mk("text", { x, y, dy: ".34em" }, String(i))));
    }
    const old = $(".ring", host); if (old) old.replaceWith(ring); else $(".threads", host).after(ring);
  }
  // Chu kỳ chín năm: cung đã đi và chấm của năm đang xem.
  function cycle(host, n) {
    const s = svg("threads", circ("", 176)), [ax, ay] = xy(1 / 9, 176), [bx, by] = xy(n / 9, 176);
    if (n > 1) s.append(mk("path", { class: "gone", d: `M${ax} ${ay}A176 176 0 ${n > 5 ? 1 : 0} 1 ${bx} ${by}` }));
    for (let i = 1; i < 10; i++) { const [x, y] = xy(i / 9, 176); s.append(mk("g", { class: i === n ? "on" : i < n ? "past" : "" }, mk("circle", { cx: x, cy: y, r: i === n ? 32 : 22 }), mk("text", { x, y, dy: ".35em" }, String(i)))); }
    host.dataset.num = n; swap(host, ".threads", s);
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
      const b = el("button", n === me ? "me" : ""); b.append(threads(n, 190, 54), el("span", "", String(n))); b.dataset.num = n; b.type = "button"; b.id = "t-" + n; b.dataset.n = n;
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
  function draw() { sync();
    const on = !!cur; document.body.dataset.view = on ? "read" : "form";
    $("#intro").hidden = on; $("#mine").hidden = !on || !birth; $("#read").hidden = !on || !LP;
    $("#strip-h").textContent = t(on ? "ts.strip.on" : "ts.strip"); $("#others").hidden = !birth;
    if (birth) $("#mine-date").textContent = lang() === "en" ? new Date(Date.UTC(birth.y, birth.m - 1, birth.d)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }) : [birth.d, birth.m, birth.y].join("/");
    if (on && LP) { number(); if (birth) others(); }
    tell();
    const bar = $("#tabs"), sel = $("[aria-selected=true]", bar); if (sel) bar.scrollLeft = sel.offsetLeft - (bar.clientWidth - sel.offsetWidth) / 2;   // điện thoại: dải cuộn ngang
  }
  const split = s => s.split(/(?<=[.!?])\s+/);
  function number() {
    const l = lang(), x = LP[cur], r = birth && result(), mine = r && r.lifePath === cur, alt = r && !mine && r.differs && r.lifePathAllDigits === cur, ess = split(x.essence[l]);
    const w = $("#wheel"), fresh = w.dataset.num !== String(cur), s = show(cur).split("/");
    $("#panel").dataset.num = cur; wheel(w, cur, mine ? Object.values(r.parts).map(root9) : []); medal($("#grow-art"), cur, 150);
    if (fresh) {                                                                                      // phần tử mới để hoạt cảnh chạy lại; đổi ngôn ngữ thì không chạy lại
      $("#big").replaceChildren(el("span", "", s[0]), ...(s[1] ? [el("small", "", "/" + s[1])] : [])); $("#big").classList.toggle("two", !!s[1]);
      $("#melt").replaceChildren(...(mine && r.sum !== cur ? [el("span", "", String(r.sum))] : []));  // tổng hiện trước rồi tan vào số chủ đạo
    }
    $("#kind").textContent = t(mine ? "ts.kind.me" : alt ? "ts.kind.alt" : "ts.kind.look");
    $("#h-sr").textContent = F("ts.num", { n: show(cur) }) + " "; $("#h-title").textContent = x.title[l];
    $("#keys").replaceChildren(...x.keywords[l].map(k => el("li", "", k)));
    $("#core").textContent = ess[0]; $("#rest").textContent = ess.slice(1).join(" ");
    $$("[data-s]").forEach(d => { const [a, ...z] = split(x[d.dataset.s][l]); $(".lead", d).textContent = a; $("p", d).textContent = z.join(" "); d.classList.toggle("flat", !z.length); });
    $("#growth").textContent = x.growth[l]; $("#s-master").hidden = !x.master; $("#master").textContent = x.master ? x.master[l] : "";
    $("#comp").replaceChildren(...x.compatible.map(c => { const b = btn("kin-b", "", () => { pick(+c); toTop(); }), m = el("span", "medal"); m.append(el("b", "", show(+c))); medal(m, +c, 54); b.append(m, el("span", "", LP[c].title[l])); return b; }));
    $("#note").hidden = !x.note; $("#note").textContent = x.note ? t("ts.note") + x.note[l] : "";
    $("#home").hidden = !!mine; $("#home").textContent = r ? F("ts.home", { n: show(r.lifePath) }) : t("ts.calc");
    how(mine || alt ? r : null);
  }
  function btn(cls, txt, fn) { const b = el("button", cls, txt); b.type = "button"; b.addEventListener("click", fn); return b; }
  function how(r) {
    const box = $("#how"); box.hidden = !r; box.replaceChildren(); if (!r) return;
    // Mỗi ô: số gốc, phép cộng chữ số, kết quả. Ví dụ 1991: 1+9+9+1 = 20, 2+0 = 2.
    const work = (n, to) => { let o = []; while (n !== to) { const d = [...String(n)]; n = d.reduce((a, c) => a + +c, 0); o.push(d.join("+") + " = " + n); } return o.join(", "); };
    const cell = (k, n, to, cls) => { const d = el("div", cls); d.append(el("dt", "", t(k)), el("dd", "raw", String(n)), el("dd", "work", work(n, to)), el("dd", "coin", String(to))); return d; }, dl = el("dl");
    dl.append(cell("ts.d", birth.d, r.parts.day), cell("ts.m", birth.m, r.parts.month), cell("ts.y", birth.y, r.parts.year), cell("ts.how.sum", r.sum, r.lifePath, "tot"));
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
    $("#bd-n").textContent = show(r.birthday); $("#bd-n").classList.toggle("two", r.birthday > 9); $("#at-n").classList.toggle("two", r.attitude > 9); $("#bd-t").textContent = BD[birth.d].essence[l];
    medal($("#bd-m"), r.birthday, 90); medal($("#at-m"), r.attitude, 90); cycle($("#py-m"), r.personalYear);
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
  // Vòng ở màn nhập: sáng dần theo ngày đang gõ; rê vào một huy hiệu thì đổi sang hình của số đó.
  const hint = n => wheel($("#wheel-0"), n || 0, n ? [] : ["d", "m", "y"].map(k => inp(k).value).filter((v, i) => +v > 0 && (i < 2 || v.length === 4)).map(v => root9(+v)));
  ["pointerover", "focusin"].forEach(k => $("#tabs").addEventListener(k, e => { const b = e.target.closest("button"); if (b && !cur) hint(+b.dataset.n); }));
  ["pointerleave", "focusout"].forEach(k => $("#tabs").addEventListener(k, () => { if (!cur) hint(0); }));
  // Gõ đủ ngày/tháng thì nhảy sang ô kế.
  form.addEventListener("input", e => {
    const i = e.target, v = i.value = i.value.replace(/\D/g, ""); if (errKey) say(null); hint(0);
    if (e.inputType && e.inputType.startsWith("insert") && (i.name === "d" && (v.length === 2 || +v > 3) || i.name === "m" && (v.length === 2 || +v > 1))) inp(i.name === "d" ? "m" : "y").focus();
  });
  form.addEventListener("focusin", e => { if (e.target.select) e.target.select(); });
  const fill = b => ["d", "m", "y"].forEach(k => { inp(k).value = b ? b[k] : ""; });
  function toForm() { cur = 0; hint(0); $("#live").textContent = ""; tabs(); draw(); scrollTo({ top: 0, behavior: "instant" }); inp("d").focus({ preventScroll: true }); }
  $("#edit").addEventListener("click", toForm);
  $("#wipe").addEventListener("click", () => { birth = null; year = now(); store.set("nntl_thanso", false); fill(null); $("#how").replaceChildren(); $("#mine-date").textContent = ""; toForm(); });
  $("#home").addEventListener("click", () => { if (birth) { pick(result().lifePath); toTop(); } else toForm(); });

  // Nút Back của trình duyệt quay về màn trước (kết quả <-> màn nhập, số/cung đã xem). Trạng thái chỉ là mã số/cung, không có ngày sinh, địa chỉ trang không đổi.
  let seen = null, restoring = false;
  const stateKey = () => String(cur);
  function sync() { const k = stateKey(); if (seen === null) history.replaceState({ nn: k }, ""); else if (!restoring && k !== seen) history.pushState({ nn: k }, ""); seen = k; }
  addEventListener("popstate", e => { if (!e.state || e.state.nn === undefined) return; restoring = true; try { const n = +e.state.nn; cur = n; if (LP) tabs(); draw(); if (!n) { $("#live").textContent = ""; scrollTo({ top: 0, behavior: "instant" }); } else toTop(); } finally { restoring = false; } });
  // ===== Khởi động =====
  addEventListener("langchange", () => { if (errKey) say(errKey); if (LP) tabs(); draw(); });
  const kept = store.get("nntl_thanso"), tv = kept === null && store.get("nntl_birth");
  if (kept && T.valid(kept.y, kept.m, kept.d)) { birth = kept; cur = result().lifePath; fill(kept); }
  else if (tv && T.valid(tv.year, tv.month, tv.day)) fill({ d: tv.day, m: tv.month, y: tv.year });
  // Màn rộng mở sẵn mọi mục; điện thoại chỉ mở hai mục đầu. Bôi đen chữ trong tiêu đề thẻ thì không đóng/mở thẻ.
  const wide = matchMedia("(min-width:821px)").matches;
  $$("[data-s]").forEach(d => { d.open = wide || /strengths|challenges/.test(d.dataset.s); $("summary", d).addEventListener("click", e => { if (d.classList.contains("flat") || e.detail && String(getSelection())) e.preventDefault(); }); });
  hint(0); draw(); load();
})();
