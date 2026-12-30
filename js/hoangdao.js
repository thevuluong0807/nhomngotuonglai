// Trang Cung Hoàng Đạo: ngày sinh -> cung mặt trời (hoangdao-core.js), hoặc mở thẳng một cung; so hai cung. Chữ giao diện: hoangdao-i18n.js.
// sessionStorage nntl_hoangdao = {d,m,y}, hoặc false sau khi bấm Xóa. Ngày sinh không vào URL, không gửi đi.
(function () {
  "use strict";
  const { $, $$, el, t } = nntl, H = HOANGDAO, ID = H.ID, D = document.documentElement, KEY = "nntl_hoangdao";
  const lang = () => D.lang === "en" ? "en" : "vi", F = (k, v) => t(k).replace(/\{(\w+)\}/g, (_, x) => v[x]);
  const form = $("#form"), inp = k => form.elements[k];
  let S, P, E, birth = null, cur = "", mate = "", errKey = null;
  const mine = () => birth && H.sign(birth.y, birth.m, birth.d);
  const full = id => S[id].name[lang()], nm = id => full(id).replace(/ \(.*/, "");               // "Bọ Cạp (Thiên Yết)" -> "Bọ Cạp" ở chỗ hẹp
  const btn = (cls, txt, fn) => { const b = el("button", cls, txt); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };

  // ===== SVG =====
  const NS = "http://www.w3.org/2000/svg", mk = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
  const xy = (deg, r) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)].map(x => +x.toFixed(1));
  const use = (file, id, x, y, s, cls, rot) => mk("use", { href: `/assets/hoangdao/${file}.svg#${id}`, x: x - s / 2, y: y - s / 2, width: s, height: s, class: cls || "", ...(rot ? { transform: `rotate(${rot} ${x} ${y})` } : {}) });
  const icon = (file, id, cls) => mk("svg", { class: cls || "ic", "aria-hidden": "true" }, mk("use", { href: `/assets/hoangdao/${file}.svg#${id}` }));
  const circ = (r, cls) => mk("circle", { r, class: cls || "" });
  const EL = ["fire", "earth", "air", "water"];                                                       // cung thứ i thuộc nguyên tố EL[i % 4]

  // Vành sao (đơn vị: bán kính ngoài 500): vạch độ, chòm sao, ký hiệu. Cung thứ i nằm từ 30i đến 30i+30 độ, 0 độ ở đỉnh, đi theo chiều kim đồng hồ.
  function band() {
    const g = mk("g", { class: "turn" });
    g.append(circ(494, "ticks"), circ(489, "ticks five"), circ(499, "rim"), circ(484), circ(392), circ(298), circ(304, "rim"));
    ID.forEach((id, i) => {
      const a = i * 30, [x1, y1] = xy(a, 304), [x2, y2] = xy(a, 484), [x3, y3] = xy(a + 30, 484), [x4, y4] = xy(a + 30, 304), [cx, cy] = xy(a + 15, 438), [gx, gy] = xy(a + 15, 348);
      g.append(mk("g", { class: "sec", "data-id": id, "data-el": EL[i % 4] }, mk("path", { class: "cell", d: `M${x1} ${y1}L${x2} ${y2}A484 484 0 0 1 ${x3} ${y3}L${x4} ${y4}A304 304 0 0 0 ${x1} ${y1}z` }),
        use("signs", "c-" + id, cx, cy, 84, "con", a + 15), use("signs", id, gx, gy, 66, "gl", a + 15)));
    });
    const sun = mk("g", { class: "sun" }, mk("circle", { cy: -301, r: 15, class: "halo" }), mk("circle", { cy: -301, r: 8.5 })); g.append(sun);
    return g;
  }
  // Bánh xe ở màn nhập: giữa là mặt trời khắc và bốn tam giác nguyên tố.
  function wheel0() {
    const g = band(), core = mk("g", { class: "core0" });
    EL.forEach((e, k) => core.append(mk("path", { "data-el": e, class: "tri", d: "M" + [0, 4, 8].map(j => xy((k + j) * 30 + 15, 296)).join("L") + "z" })));
    core.append(circ(152, "disc"), circ(142)); let rays = "";
    for (let i = 0; i < 24; i++) { const a = i * 15, w = i % 2 ? 3.2 : 5, r = i % 2 ? 112 : 136; rays += `M${xy(a - w, 64)}L${xy(a, r)}L${xy(a + w, 64)}`; }
    core.append(mk("path", { class: "rays", d: rays }), circ(58, "orb"), circ(48)); g.prepend(core);
    $("#wheel-0").replaceChildren(mk("svg", { viewBox: "-502 -502 1004 1004" }, g));
  }
  $("#arc").replaceChildren(mk("svg", { viewBox: "-502 -502 1004 1004" }, band())); wheel0();
  const showSun = (host, lon) => { const s = $(".sun", host); s.classList.toggle("on", lon != null); if (lon != null) s.style.transform = `rotate(${lon}deg)`; };
  let rot = 0;
  function turnTo(i) { const to = -(i * 30 + 15); rot += ((to - rot) % 360 + 540) % 360 - 180; $("#arc .turn").style.transform = `rotate(${rot}deg)`; $$("#arc .sec").forEach((s, k) => s.classList.toggle("on", k === i)); }

  // ===== Dữ liệu =====
  const json = f => fetch("/data/hoangdao/" + f + ".json").then(r => { if (!r.ok) throw new Error(f + " " + r.status); return r.json(); }), by = a => Object.fromEntries(a.map(x => [x.id, x]));
  function load() {
    $("#load").hidden = true;
    return Promise.all(["signs", "pairs", "elements"].map(json)).then(([s, p, e]) => { S = by(s.data); P = by(p.data); E = { el: by(e.elements), mode: by(e.modes) }; tabs(); draw(); }).catch(e => {
      console.warn("hoangdao:", e.message);
      const n = $("#load"); n.replaceChildren(t("hd.err") + " ", btn("btn ghost", t("hd.retry"), load)); n.hidden = false;
    });
  }
  const day = s => { const [m, d] = s.split("-").map(Number); return lang() === "en" ? new Date(Date.UTC(2024, m - 1, d)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" }) : d + "/" + m; };
  const span = id => day(S[id].dates.from) + " – " + day(S[id].dates.to);

  // ===== Dải mười hai cung =====
  function tabs() {
    const me = mine();
    $("#tabs").replaceChildren(...ID.map((id, i) => {
      const b = btn(me && me.id === id ? "me" : ""); b.id = "t-" + id; b.dataset.id = id; b.dataset.el = S[id].element;
      b.append(icon("signs", "c-" + id, "con"), icon("signs", id, "gl"), el("span", "n", nm(id)), el("span", "dt", span(id)));
      b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "panel"); b.setAttribute("aria-selected", id === cur); b.tabIndex = id === cur || !cur && !i ? 0 : -1;
      b.setAttribute("aria-label", full(id) + ", " + span(id) + (me && me.id === id ? " (" + t("hd.tab.me") + ")" : "")); b.title = nm(id);
      return b;
    }));
  }
  function pick(id, how) { cur = id; tabs(); draw(); if (how === "tab") $("#t-" + id).focus({ preventScroll: true }); if (how === "top") toTop(); }
  function toTop() { scrollTo({ top: 0, behavior: "instant" }); $("#h-sign").focus({ preventScroll: true }); }
  $("#tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) pick(b.dataset.id, cur ? "tab" : "top"); });
  $("#tabs").addEventListener("keydown", e => {
    const i = ID.indexOf(e.target.dataset.id), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i + 11, ArrowUp: i + 11, Home: 0, End: 11 }[e.key];
    if (i < 0 || to === undefined) return; e.preventDefault(); const id = ID[to % 12];
    if (cur) pick(id, "tab"); else { $$("#tabs button").forEach(b => { b.tabIndex = b.dataset.id === id ? 0 : -1; }); $("#t-" + id).focus(); }      // màn nhập: chỉ dời tiêu điểm, Enter mới mở
  });
  // Bấm thẳng lên bánh xe (chuột/chạm); bàn phím và trình đọc màn hình dùng dải ở trên.
  ["#arc", "#wheel-0"].forEach(q => $(q).addEventListener("click", e => { const g = e.target.closest(".sec"); if (g && S) pick(g.dataset.id, q === "#arc" ? "" : "top"); }));

  // ===== Bài đọc =====
  function draw() { sync();
    const on = !!cur && !!S; document.body.dataset.view = on ? "read" : "form";
    $("#intro").hidden = on; $("#mine").hidden = !on || !birth; $("#read").hidden = !on; $("#more").hidden = !S;
    $("#strip-h").textContent = t(on ? "hd.strip.on" : "hd.strip");
    if (on) document.body.dataset.el = S[cur].element; else delete document.body.dataset.el;
    if (birth) $("#mine-date").textContent = lang() === "en" ? new Date(Date.UTC(birth.y, birth.m - 1, birth.d)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }) : [birth.d, birth.m, birth.y].join("/");
    if (S) know(); if (on) { sign(); match(); }
    tell();
    const bar = $("#tabs"), sel = $("[aria-selected=true]", bar); if (sel) bar.scrollLeft = sel.offsetLeft - (bar.clientWidth - sel.offsetWidth) / 2;
  }
  const RULER = { Mars: "mars", Venus: "venus", Mercury: "mercury", Moon: "moon", Sun: "sun", Jupiter: "jupiter", Saturn: "saturn", Uranus: "uranus", Neptune: "neptune", Pluto: "pluto" };
  const icons = (q, id) => $(q).setAttribute("href", "/assets/hoangdao/icons.svg#" + id);
  function sign() {
    const l = lang(), x = S[cur], me = mine(), isMe = me && me.id === cur, isAlt = me && me.other === cur, ess = x.essence[l].split(/(?<=[.!?])\s+/), rl = x.ruler[l], extra = full(cur).slice(nm(cur).length).trim();
    turnTo(ID.indexOf(cur)); showSun($("#arc"), me ? me.lon : null);
    $("#kind").textContent = t(isMe ? "hd.kind.me" : isAlt ? "hd.kind.alt" : "hd.kind.look");
    $("#h-sign").replaceChildren(nm(cur), ...(extra ? [" ", el("small", "", extra)] : [])); $("#tag").textContent = x.tagline[l];
    $("#keys").replaceChildren(...x.keywords[l].map(k => el("li", "", k)));
    icons("#i-el", x.element); icons("#i-mode", x.mode); icons("#i-ruler", RULER[x.ruler.en.split(" ")[0]] || "sun");
    $("#f-el").textContent = E.el[x.element].name[l]; $("#f-mode").textContent = E.mode[x.mode].name[l]; $("#f-dates").textContent = span(cur);
    $("#f-ruler").replaceChildren(...(rl.includes(";") ? rl.split(/;\s*/).map(s => el("span", "", s)) : [rl.replace(/ \(.*/, "")]));
    $("#core").textContent = ess[0]; $("#rest").textContent = ess.slice(1).join(" ");
    $$("[data-s]").forEach(n => { n.textContent = x[n.dataset.s][l]; });
    $("#home").hidden = !!isMe; $("#home").textContent = me ? F("hd.home", { s: nm(me.id) }) : t("hd.calc");
    const c = $("#cusp"); c.hidden = !(me && me.cusp && (isMe || isAlt));
    if (!c.hidden) { const v = { s: nm(me.id), o: nm(me.other) }; $("#cusp-p").textContent = F("hd.cusp.p", v); $("#cusp-go").textContent = F(isMe ? "hd.cusp.go" : "hd.cusp.back", v); }
  }
  $("#cusp-go").addEventListener("click", () => { const me = mine(); pick(cur === me.id ? me.other : me.id, "top"); });
  $("#home").addEventListener("click", () => { const me = mine(); if (me) pick(me.id, "top"); else toForm(); });

  // ===== Hai cung =====
  const gap = (a, b) => { const d = Math.abs(ID.indexOf(a) - ID.indexOf(b)); return Math.min(d, 12 - d) * 30; };
  function match() {
    const l = lang(), v = { s: nm(cur), o: mate && nm(mate) }, i = ID.indexOf(cur), j = ID.indexOf(mate), svg = mk("svg", { viewBox: "-216 -216 432 432" }), at = k => xy(k * 30, 174);
    svg.append(circ(210, "rim"), circ(204), circ(138), circ(204, "ticks"));
    if (mate) {
      const deg = gap(cur, mate), dir = ((j - i + 12) % 12) <= 6 ? 1 : 0, [ax, ay] = xy(i * 30, 112), [bx, by] = xy(j * 30, 112);
      if (deg) svg.append(mk("path", { class: "chord", pathLength: 1, d: "M" + at(i) + "L" + at(j) }), mk("path", { class: "ang", d: `M${ax} ${ay}A112 112 0 0 ${dir} ${bx} ${by}` }));
      else svg.append(mk("circle", { class: "chord", pathLength: 1, cx: at(i)[0], cy: at(i)[1], r: 32 }));
      const [tx, ty] = deg ? xy(dir ? i * 30 + deg / 2 : i * 30 - deg / 2, deg > 120 ? 66 : 20) : [0, 0];      // số độ nằm bên trong góc, không đè lên dây
      svg.append(mk("text", { class: "deg", x: tx, y: ty, dy: ".34em" }, deg + "°"));
    } else svg.append(use("signs", cur, 0, 0, 92, "mid"), use("signs", "c-" + cur, 0, 0, 236, "back"));
    ID.forEach((id, k) => { const [x, y] = at(k); svg.append(mk("g", { class: "node" + (id === cur ? " me" : id === mate ? " mate" : ""), "data-id": id, "data-el": S[id].element }, mk("circle", { cx: x, cy: y, r: id === cur || id === mate ? 25 : 21 }), use("signs", id, x, y, 24, "gl"))); });
    $("#wheel-2").replaceChildren(svg);
    $("#match-p").textContent = F("hd.match.p", v);
    $("#mates").replaceChildren(...ID.map(id => { const b = btn("", "", () => setMate(id, true)); b.dataset.id = id; b.dataset.el = S[id].element; b.setAttribute("aria-pressed", id === mate); b.append(icon("signs", id, "gl"), el("span", "", nm(id))); return b; }));
    $("#pair").hidden = !mate; if (!mate) return;
    const p = P[cur + "|" + mate] || P[mate + "|" + cur], rel = p.rel[l];
    $("#pair-h").textContent = F("hd.pair.h", v); $("#pair-rel").textContent = rel[0].toUpperCase() + rel.slice(1);
    ["text", "spark", "friction", "tip"].forEach(k => { $("#pair-" + k).textContent = p[k][l]; });
    $("#pair-note").hidden = p.consensus !== "schools-differ"; $("#pair-go").hidden = mate === cur; $("#pair-go").textContent = F("hd.pair.go", v);
  }
  function setMate(id, focus) {
    mate = id; match(); tell(); $("#live").textContent = $("#pair-h").textContent + ". " + $("#pair-rel").textContent;
    if (focus) $(`#mates [data-id=${id}]`).focus({ preventScroll: true });
    if (innerWidth <= 820) $("#wheel-2").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth" });       // điện thoại: đưa bánh xe và lời đọc cặp vào tầm mắt
  }
  $("#wheel-2").addEventListener("click", e => { const g = e.target.closest(".node"); if (g) setMate(g.dataset.id); });
  $("#pair-go").addEventListener("click", () => { const a = cur; cur = mate; mate = a; tabs(); draw(); toTop(); });

  // ===== Hiểu thêm =====
  function know() {
    const l = lang(), x = cur && S[cur], card = (o, own) => {
      const a = el("article", own ? "own" : ""), h = el("h4", "", o.name[l]), dl = el("dl"); if (E.el[o.id]) a.dataset.el = o.id;
      dl.append(el("dt", "", t("hd.k.light")), el("dd", "", o.light[l]), el("dt", "", t("hd.k.shadow")), el("dd", "", o.shadow[l])); a.append(icon("icons", o.id), h, el("p", "", o.essence[l]), dl); return a;
    };
    $("#els").replaceChildren(...Object.values(E.el).map(o => card(o, x && x.element === o.id))); $("#modes").replaceChildren(...Object.values(E.mode).map(o => card(o, x && x.mode === o.id)));
  }

  // Trợ lý chỉ nhận mã cung và cờ sát ranh giới, không nhận ngày sinh.
  function tell() {
    let detail = null;
    if (cur && S) {
      const me = mine(), ctx = { page: "hoangdao", kind: "sign", id: cur, cusp: !!(me && me.cusp && (me.id === cur || me.other === cur)) }; if (mate) ctx.with = mate;
      detail = { label: mate ? F("hd.ctx2", { s: nm(cur), o: nm(mate) }) : F("hd.ctx", { s: nm(cur) }), ctx };
    }
    document.dispatchEvent(new CustomEvent("nntl:ctx", { detail }));
  }

  // ===== Nhập ngày sinh =====
  const save = v => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* bị chặn: chỉ mất phần nhớ trong phiên */ } };
  function check() {
    const raw = ["d", "m", "y"].map(k => inp(k).value.trim()), [d, m, y] = raw.map(Number), bad = (k, at) => ({ k, at, v: { d, m, y } });
    const miss = raw.findIndex(x => !/^\d+$/.test(x)); if (miss >= 0) return bad("hd.e.empty", "dmy"[miss]);
    if (m < 1 || m > 12) return bad("hd.e.month", "m");
    if (raw[2].length < 4 || y < 1000) return bad("hd.e.year", "y");
    if (!H.valid(y, m, d)) return bad("hd.e.day", "d");
    if (new Date(y, m - 1, d) > new Date()) return bad("hd.e.future", "y");
    return { d, m, y };
  }
  function say(e) { errKey = e; $("#err").textContent = e ? F(e.k, e.v) : ""; ["d", "m", "y"].forEach(k => e && e.at === k ? inp(k).setAttribute("aria-invalid", "true") : inp(k).removeAttribute("aria-invalid")); }
  form.addEventListener("submit", e => {
    e.preventDefault(); const b = check(); if (b.k) { say(b); inp(b.at).focus(); return; }
    say(null); birth = b; save(b); cur = mine().id; mate = ""; if (!S) return;                         // dữ liệu chưa về: load() sẽ vẽ
    tabs(); draw(); $("#live").textContent = F("hd.live", { s: nm(cur) }); toTop();
  });
  // Mặt Trời trên bánh xe chạy tới đúng ngày đang gõ (chưa có năm thì tạm tính theo năm nay).
  function hint() {
    const [d, m, y] = ["d", "m", "y"].map(k => +inp(k).value), yy = inp("y").value.length === 4 ? y : new Date().getFullYear(), r = H.sign(yy, m, d);
    showSun($("#wheel-0"), r ? r.lon : null); $$("#wheel-0 .sec").forEach((s, i) => s.classList.toggle("on", !!r && r.index === i));
  }
  form.addEventListener("input", e => {
    const i = e.target, v = i.value = i.value.replace(/\D/g, ""); if (errKey) say(null); hint();
    if (e.inputType && e.inputType.startsWith("insert") && (i.name === "d" && (v.length === 2 || +v > 3) || i.name === "m" && (v.length === 2 || +v > 1))) inp(i.name === "d" ? "m" : "y").focus();
  });
  form.addEventListener("focusin", e => { if (e.target.select) e.target.select(); });
  const fill = b => { ["d", "m", "y"].forEach(k => { inp(k).value = b ? b[k] : ""; }); hint(); };
  function toForm() { cur = mate = ""; $("#live").textContent = ""; if (S) tabs(); draw(); scrollTo({ top: 0, behavior: "instant" }); inp("d").focus({ preventScroll: true }); }
  $("#edit").addEventListener("click", toForm);
  $("#wipe").addEventListener("click", () => { birth = null; save(false); fill(null); $("#mine-date").textContent = $("#cusp-p").textContent = ""; showSun($("#arc"), null); toForm(); });

  // ===== Khởi động =====
  addEventListener("langchange", () => { if (errKey) say(errKey); if (S) tabs(); draw(); });
  // Nút Back của trình duyệt quay về màn trước (kết quả <-> màn nhập, số/cung đã xem). Trạng thái chỉ là mã số/cung, không có ngày sinh, địa chỉ trang không đổi.
  let seen = null, restoring = false;
  const stateKey = () => cur + "|" + mate;
  function sync() { const k = stateKey(); if (seen === null) history.replaceState({ nn: k }, ""); else if (!restoring && k !== seen) history.pushState({ nn: k }, ""); seen = k; }
  addEventListener("popstate", e => { if (!e.state || e.state.nn === undefined) return; restoring = true; try { const [c, m] = e.state.nn.split("|"); cur = c; mate = m || ""; if (S) tabs(); draw(); if (!cur) { $("#live").textContent = ""; scrollTo({ top: 0, behavior: "instant" }); } else toTop(); } finally { restoring = false; } });
  let kept = null; try { kept = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { /* chưa có gì */ }
  if (kept && H.valid(kept.y, kept.m, kept.d)) { birth = kept; cur = mine().id; fill(kept); }
  draw(); load();
})();
