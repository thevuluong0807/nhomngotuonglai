// Trang Cung Hoàng Đạo: ngày sinh -> cung mặt trời (hoangdao-core.js), thêm giờ + nơi sinh -> Mặt Trăng, Cung Mọc (hoangdao-astro.js), hoặc mở thẳng một cung; so hai cung; lá số đầy đủ (hoangdao-chart.js, tải khi cần). Nút #up ở đầu trang luôn đưa về màn tổng. Chữ giao diện: hoangdao-i18n.js.
// sessionStorage nntl_hoangdao = {d,m,y, p?:{id?,name?,lat,lon,tz}, h?,mi?, off?} (có p mà không có h = không rõ giờ; off = phút lệch UTC tự chọn), hoặc false sau khi bấm Xóa. Ngày sinh không vào URL, không gửi đi.
(function () {
  "use strict";
  const { $, $$, el, t } = nntl, H = HOANGDAO, A = HOANGDAO_ASTRO, ID = H.ID, D = document.documentElement, KEY = "nntl_hoangdao";
  const lang = () => D.lang === "en" ? "en" : "vi", F = (k, v) => t(k).replace(/\{(\w+)\}/g, (_, x) => v[x]);
  const form = $("#form"), inp = k => form.elements[k];
  let mode = "", sel = "", goal = false;                                                              // mode: "chart" = đang ở lá số, còn lại theo cur (có cung: đọc, không: màn nhập); sel: thứ đang xem trên lá số; goal: nhập xong thì vào thẳng lá số
  let S, P, E, SKY = {}, R = {}, DC = {}, birth = null, cur = "", mate = "", role = "", dec = 0, errKey = null;      // role: "" (Mặt Trời / tra cứu) | "moon" | "rising"; dec: phần cung đang mở
  // Mặt Trời, Mặt Trăng, điểm Mọc của một ngày (giờ, nơi) sinh. Có giờ và nơi thì Mặt Trời cũng tính đúng lúc đó, hết mập mờ ngày giao cung.
  const spot = lon => ({ id: ID[A.signIndex(lon)], index: A.signIndex(lon), lon, cusp: false, other: null });
  function chart(b) {
    if (!b) return null; const sun = H.sign(b.y, b.m, b.d); if (!sun || !b.p) return sun && { sun };
    const noTime = b.h == null, wall = Date.UTC(b.y, b.m - 1, b.d, noTime ? 12 : b.h, noTime ? 0 : b.mi);
    const u = b.off != null ? { ms: wall - b.off * 6e4, offsetMin: b.off, status: "ok" } : A.localToUTC(b.y, b.m, b.d, noTime ? 12 : b.h, noTime ? 0 : b.mi, b.p.tz), J = A.jdOfMs(u.ms), moon = spot(A.moonLon(J)), out = { sun, moon, off: u.offsetMin, status: u.status, ms: u.ms };
    if (noTime) { const a = spot(A.moonLon(J - .5)).id, z = spot(A.moonLon(J + .5)).id; if (a !== z) { moon.other = a === moon.id ? z : a; moon.from = a; moon.to = z; } moon.vague = true; return out; }
    out.sun = spot(H.sunLon(J)); const r = out.rising = spot(A.ascLon(J, b.p.lat, b.p.lon)), into = r.lon % 30;
    if (into < 1.5 || into > 28.5) r.edge = ID[(r.index + (into < 1.5 ? 11 : 1)) % 12]; r.polar = Math.abs(b.p.lat) > 66; return out;
  }
  let sky = null; const mine = () => sky && sky.sun, setBirth = b => { birth = b; sky = chart(b); };
  const deg = lon => { const m = Math.floor(lon % 30 * 60); return Math.floor(m / 60) + "°" + String(m % 60).padStart(2, "0") + "′"; }, utc = o => "UTC" + (o < 0 ? "−" : "+") + Math.floor(Math.abs(o) / 60) + (Math.round(Math.abs(o) % 60) ? ":" + String(Math.round(Math.abs(o) % 60)).padStart(2, "0") : "");
  const decOf = lon => Math.floor(lon % 30 / 10) + 1;
  const full = id => S[id].name[lang()], nm = id => full(id).replace(/ \(.*/, "");               // "Bọ Cạp (Thiên Yết)" -> "Bọ Cạp" ở chỗ hẹp
  const btn = (cls, txt, fn) => { const b = el("button", cls, txt); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; };

  // ===== SVG =====
  const NS = "http://www.w3.org/2000/svg", mk = (tag, at, ...kids) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
  const xy = (deg, r) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)].map(x => +x.toFixed(1));
  const use = (file, id, x, y, s, cls, rot) => mk("use", { href: `/assets/hoangdao/${file}.svg#${id}`, x: x - s / 2, y: y - s / 2, width: s, height: s, class: cls || "", ...(rot ? { transform: `rotate(${rot} ${x} ${y})` } : {}) });
  const icon = (file, id, cls) => mk("svg", { class: cls || "ic", "aria-hidden": "true" }, mk("use", { href: `/assets/hoangdao/${file}.svg#${id}` }));
  const circ = (r, cls) => mk("circle", { r, class: cls || "" });
  const EL = ["fire", "earth", "air", "water"];                                                       // cung thứ i thuộc nguyên tố EL[i % 4]

  const wedge = (a, b, r, q) => `M${xy(a, r).join(" ")}L${xy(a, q).join(" ")}A${q} ${q} 0 0 1 ${xy(b, q).join(" ")}L${xy(b, r).join(" ")}A${r} ${r} 0 0 0 ${xy(a, r).join(" ")}z`;
  // Vành sao (đơn vị: bán kính ngoài 500): vạch độ, vòng tên cung kẹp giữa nguyên tố và tính chất, ký hiệu. Cung thứ i nằm từ 30i đến 30i+30 độ, 0 độ ở đỉnh, đi theo chiều kim đồng hồ.
  // Vành mỏng (màn đọc) nhường chỗ trong lòng cho chòm sao lớn; vành dày (màn nhập) có chòm sao trong từng ô.
  const MODE = ["cardinal", "fixed", "mutable"];
  function band(thin) {
    const g = mk("g", { class: "turn" }), R0 = thin ? 384 : 304, sunR = R0 - 3, moonR = thin ? 366 : 384, name = 471;
    g.append(circ(494, "ticks"), circ(490, "ticks ten"), circ(499, "rim"), circ(484), circ(458), circ(R0 - 6), circ(R0, "rim")); if (!thin) g.append(circ(384)); else g.append(circ(366, "dash"), circ(350));
    ID.forEach((id, i) => {
      const a = i * 30, at = (k, r) => xy(a + k, r), [cx, cy] = at(15, 421), [gx, gy] = at(15, thin ? 421 : 344), [nx, ny] = at(15, name), [ex, ey] = at(2.6, name), [mx, my] = at(27.4, name);
      g.append(mk("g", { class: "sec", "data-id": id, "data-el": EL[i % 4] }, mk("path", { class: "cell", d: wedge(a, a + 30, R0, 484) }), mk("path", { class: "hair", d: [5, 10, 15, 20, 25].map(k => "M" + at(k, R0) + "L" + at(k, R0 + (k % 10 ? 7 : 12))).join("") }),
        ...(thin ? [] : [use("signs", "c-" + id, cx, cy, 72, "con", a + 15)]), use("signs", id, gx, gy, thin ? 48 : 60, "gl", a + 15), use("icons", EL[i % 4], ex, ey, 17, "mini", a + 2.6), use("icons", MODE[i % 3], mx, my, 17, "mini", a + 27.4),
        mk("text", { class: "nm", x: nx, y: ny, dy: ".34em", transform: `rotate(${a + 15} ${nx} ${ny})`, "data-n": id })));
    });
    const sun = mk("g", { class: "sun" }, mk("circle", { cy: -sunR, r: 15, class: "halo" }), mk("circle", { cy: -sunR, r: 8.5 }));
    // Ba quỹ đạo: Mặt Trời ở vành trong, Mặt Trăng ở vòng riêng, điểm Mọc là tia cắt cả vành ra tới vạch độ.
    const moon = mk("g", { class: "luna" }, mk("circle", { cy: -moonR, r: 14 }), mk("path", { transform: `translate(0 ${392 - moonR})`, d: "M3 -400.500A9 9 0 1 0 3 -383.500 10.500 10.500 0 0 1 3 -400.500z" })), asc = mk("g", { class: "asc" }, mk("path", { class: "ray", d: `M0 -${R0}V-498` }), mk("path", { d: "M0 -503L11 -484L0 -465L-11 -484z" }));
    [[sun, sunR], [moon, moonR], [asc, 484]].forEach(([n, r]) => n.append(mk("text", { x: 22, y: -r, dy: ".34em" }))); g.append(asc, moon, sun);
    return g;
  }
  // ----- Chòm sao lớn ở đầu thẻ cung: dựng từ chính signs.svg, đường nối tự vẽ, sao sáng nhấp nháy, tên sao theo thứ tự sao trong tệp -----
  // số = thứ tự ngôi sao trong ký hiệu c-…; chữ sau dấu | = chỗ đặt nhãn (r phải, l trái, t trên, b dưới, u chếch trên bên phải) cho khỏi đè đường nối
  const NAMED = { aries: { 0: "Hamal|r", 1: "Sheratan|r" }, taurus: { 0: "Aldebaran|b", 6: "Elnath|l" }, gemini: { 0: "Castor|l", 1: "Pollux|l", 2: "Alhena|r" }, cancer: { 1: "Tarf|r", 2: "Asellus Australis|l" }, leo: { 0: "Regulus|r", 2: "Algieba|r", 8: "Denebola|l" }, virgo: { 0: "Spica|r", 1: "Porrima|b", 6: "Vindemiatrix|r" }, libra: { 0: "Zubenelgenubi|r", 1: "Zubeneschamali|r" }, scorpio: { 0: "Antares|l", 3: "Dschubba|r", 14: "Shaula|r" }, sagittarius: { 2: "Kaus Australis|r", 5: "Nunki|u" }, capricorn: { 1: "Dabih|r", 6: "Deneb Algedi|t" }, aquarius: { 1: "Sadalsuud|u", 2: "Sadalmelik|t", 10: "Skat|r" }, pisces: { 0: "Alrescha|l" } };
  const SIDE = { r: [1, 0, "start"], l: [-1, 0, "end"], t: [0, -1, "middle"], b: [0, 1, "middle"], u: [.55, -.8, "start"] };
  let shown = "";
  function chartlet() {
    if (shown === cur || !SKY[cur]) return; shown = cur;
    const src = SKY[cur], box = $("#chartlet"), stars = $$("circle", src).map(c => ["cx", "cy", "r"].map(k => +c.getAttribute(k))), ys = stars.map(s => s[1]), y0 = Math.min(...ys) - 9, y1 = Math.max(...ys) + 9, h = Math.max(y1 - y0, 62), top = (y0 + y1 - h) / 2;
    const svg = mk("svg", { viewBox: `-17 ${top} 134 ${h}` }), glow = mk("radialGradient", { id: "glow" }, mk("stop", { offset: 0, class: "g0" }), mk("stop", { offset: 1, class: "g1" }));
    // Lưới xích kinh, xích vĩ của tập bản đồ sao
    let net = ""; for (let k = -2; k <= 2; k++) { net += `M-34 ${50 + k * 24}Q50 ${36 + k * 24} 134 ${50 + k * 24}`; net += `M${50 + k * 36} ${top}Q${50 + k * 42} 50 ${50 + k * 36} ${top + h}`; }
    svg.append(mk("defs", {}, glow), mk("path", { class: "net", d: net }));
    $("path", src).getAttribute("d").split("M").filter(Boolean).forEach((run, i) => { const p = mk("path", { class: "ln", pathLength: 1, d: "M" + run }); p.style.animationDelay = .15 + i * .18 + "s"; svg.append(p); });
    const big = $$("path", src).slice(1);
    stars.forEach(([x, y, r], i) => {
      const g = mk("g", { class: "st" + (r > 2.05 ? " bright" : "") }, mk("circle", { class: "aura", cx: x, cy: y, r: r * 3.4, fill: "url(#glow)" })), ray = big.find(p => Math.abs(parseFloat(p.getAttribute("d").slice(1)) - x) < .06 && Math.abs(+p.getAttribute("d").split(" ")[1].split("L")[0] - y) < r * 3);
      if (ray) g.append(mk("path", { d: ray.getAttribute("d") })); g.append(mk("circle", { cx: x, cy: y, r: r * .72 })); g.style.setProperty("--t", (i * 1.7 % 5).toFixed(1) + "s"); svg.append(g);
      const n = (NAMED[cur] || {})[i]; if (n) { const [name, k] = n.split("|"), [dx, dy, anchor] = SIDE[k], off = r * 1.6 + 2.6; svg.append(mk("text", { class: "sn", x: x + dx * off, y: y + dy * (off + 1.5), dy: ".32em", "text-anchor": anchor }, name)); }
    });
    svg.style.setProperty("--h", h); box.replaceChildren(svg);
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
  $("#arc").replaceChildren(mk("svg", { viewBox: "-502 -502 1004 1004" }, band(true))); wheel0();
  const MARK = { sun: ".sun", moon: ".luna", rising: ".asc" };
  function marks(host, c) { for (const k in MARK) { const s = $(MARK[k], host), o = c && c[k]; s.classList.toggle("on", !!o); if (o) { s.style.transform = `rotate(${o.lon}deg)`; const n = $("text", s), left = o.lon % 30 > 15; n.setAttribute("x", left ? -22 : 22); n.setAttribute("text-anchor", left ? "end" : "start"); n.textContent = t("hd.r." + k) + (o.vague ? "" : " " + deg(o.lon)); } } }
  let rot = 0;
  function turnTo(i) { const to = -(i * 30 + 15); rot += ((to - rot) % 360 + 540) % 360 - 180; $("#arc .turn").style.transform = `rotate(${rot}deg)`; $$("#arc .sec").forEach((s, k) => s.classList.toggle("on", k === i)); }

  // ===== Dữ liệu =====
  const json = f => fetch("/data/hoangdao/" + f + ".json").then(r => { if (!r.ok) throw new Error(f + " " + r.status); return r.json(); }), by = a => Object.fromEntries(a.map(x => [x.id, x]));
  function load() {
    $("#load").hidden = true;
    fetch("/assets/hoangdao/signs.svg").then(r => r.text()).then(x => { $$("[id^=c-]", new DOMParser().parseFromString(x, "image/svg+xml")).forEach(n => { SKY[n.id.slice(2)] = n; }); if (cur) chartlet(); }).catch(e => console.warn("hoangdao:", e.message));
    return Promise.all([...["signs", "pairs", "elements"].map(json), ...["moon", "rising", "decans"].map(f => json(f).catch(e => { console.warn("hoangdao:", e.message); return { data: [] }; }))]).then(([s, p, e, mo, ri, dc]) => { R = { moon: by(mo.data), rising: by(ri.data) }; DC = by(dc.data); S = by(s.data); P = by(p.data); E = { el: by(e.elements), mode: by(e.modes) }; tabs(); draw(); }).catch(e => {
      console.warn("hoangdao:", e.message);
      const n = $("#load"); n.replaceChildren(t("hd.err") + " ", btn("btn ghost", t("hd.retry"), load)); n.hidden = false;
    });
  }
  const day = s => { const [m, d] = s.split("-").map(Number); return lang() === "en" ? new Date(Date.UTC(2024, m - 1, d)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" }) : d + "/" + m; };
  const dm = (y, m, d) => day(m + "-" + d), span = id => day(S[id].dates.from) + " – " + day(S[id].dates.to);

  // ===== Dải mười hai cung =====
  function tabs() {
    const me = mine(); $$(".nm").forEach(n => { n.textContent = nm(n.dataset.n); });
    $("#tabs").replaceChildren(...ID.map((id, i) => {
      const b = btn(me && me.id === id ? "me" : ""); b.id = "t-" + id; b.dataset.id = id; b.dataset.el = S[id].element;
      b.append(icon("signs", "c-" + id, "con"), icon("signs", id, "gl"), el("span", "n", nm(id)), el("span", "dt", span(id)));
      b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "panel"); b.setAttribute("aria-selected", id === cur); b.tabIndex = id === cur || !cur && !i ? 0 : -1;
      b.setAttribute("aria-label", full(id) + ", " + span(id) + (me && me.id === id ? " (" + t("hd.tab.me") + ")" : "")); b.title = nm(id);
      return b;
    }));
  }
  function pick(id, how, r) { mode = ""; cur = id; role = r || ""; if (role) mate = ""; dec = 0; tabs(); draw(); if (how === "tab") $("#t-" + id).focus({ preventScroll: true }); if (how === "top") toTop(); }
  function toTop() { scrollTo({ top: 0, behavior: "instant" }); $(mode ? "#h-chart" : cur ? "#h-sign" : "#h-intro").focus({ preventScroll: true }); }
  // Lên một bậc: từ một cung, Mặt Trăng, Cung Mọc hay lá số về màn tổng (bánh xe và mười hai cung)
  $("#up").addEventListener("click", () => toForm($("#h-intro")));
  // Vào lá số; thiếu giờ thì về màn nhập, điền xong sẽ vào thẳng
  function toChart(k) { if (whole()) { mode = "chart"; cur = mate = role = ""; dec = 0; sel = k || ""; tabs(); draw(); toTop(); } else { $("#extra").open = true; toForm(inp(inp("nt").checked ? "nt" : "h")); goal = true; draw(); } }
  $("#tabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) pick(b.dataset.id, cur ? "tab" : "top"); });
  $("#tabs").addEventListener("keydown", e => {
    const i = ID.indexOf(e.target.dataset.id), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i + 11, ArrowUp: i + 11, Home: 0, End: 11 }[e.key];
    if (i < 0 || to === undefined) return; e.preventDefault(); const id = ID[to % 12];
    if (cur) pick(id, "tab"); else { $$("#tabs button").forEach(b => { b.tabIndex = b.dataset.id === id ? 0 : -1; }); $("#t-" + id).focus(); }      // màn nhập: chỉ dời tiêu điểm, Enter mới mở
  });
  // Bấm thẳng lên bánh xe (chuột/chạm); bàn phím và trình đọc màn hình dùng dải ở trên.
  ["#arc", "#wheel-0"].forEach(q => $(q).addEventListener("click", e => { const g = e.target.closest(".sec"); if (g && S) pick(g.dataset.id, q === "#arc" ? "" : "top"); }));

  // ===== Bài đọc =====
  function draw() {
    if (role && !(sky && sky[role] && R[role][cur] && (sky[role].id === cur || sky[role].other === cur))) role = "";      // Back về một chế độ không còn nữa (đã Xóa hoặc đổi ngày)
    if (mode && !whole()) mode = ""; if (!mode) sel = ""; if (!whole()) { ["#astro", "#nread", "#nfoot"].forEach(q => $(q).replaceChildren()); $("#wcap").textContent = ""; drawn = null; }
    if (mode === "chart" && S && N && sel && !known(sel)) sel = "";
    sync();
    const view = !S ? "form" : mode || (cur ? "read" : "form"), on = view === "read"; document.body.dataset.view = view;
    $("#intro").hidden = view !== "form"; $("#up").hidden = view === "form"; $("#mine").hidden = view === "form" || !birth; $("#read").hidden = !on; $("#natal").hidden = view !== "chart"; $("#ask").hidden = !(view === "form" && goal); $("#more").hidden = !S;
    $("#strip-h").textContent = t(view === "form" ? "hd.strip" : "hd.strip.on");
    if (S && cur) document.body.dataset.el = S[cur].element; else if (view !== "chart") delete document.body.dataset.el;
    if (birth) $("#mine-date").textContent = lang() === "en" ? new Date(Date.UTC(birth.y, birth.m - 1, birth.d)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }) : [birth.d, birth.m, birth.y].join("/");
    $("#mine-at").textContent = birth && birth.p ? [birth.h == null ? "" : String(birth.h).padStart(2, "0") + ":" + String(birth.mi).padStart(2, "0"), where(birth.p), utc(sky.off)].filter(Boolean).join(", ") : "";
    if (S) know(); if (on) { sign(); trio(); decan(); $("#match").hidden = !!role; if (!role) match(); } if (view === "chart") { natal(); const p = sky.nat && sky.nat.get[sel]; document.body.dataset.el = EL[(p ? p.sign : sky.sun.index) % 4]; }
    tell(); share();
    const bar = $("#tabs"), tab = $("[aria-selected=true]", bar); if (tab) bar.scrollLeft = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
  }
  const RULER = { Mars: "mars", Venus: "venus", Mercury: "mercury", Moon: "moon", Sun: "sun", Jupiter: "jupiter", Saturn: "saturn", Uranus: "uranus", Neptune: "neptune", Pluto: "pluto" };
  const icons = (q, id) => $(q).setAttribute("href", "/assets/hoangdao/icons.svg#" + id);
  function sign() {
    const l = lang(), x = S[cur], z = role ? R[role][cur] : x, me = mine(), isMe = me && me.id === cur, isAlt = me && me.other === cur, ess = z.essence[l].split(/(?<=[.!?])\s+/), rl = x.ruler[l], extra = full(cur).slice(nm(cur).length).trim();
    turnTo(ID.indexOf(cur)); marks($("#arc"), sky); chartlet(); $("#sigil").setAttribute("href", "/assets/hoangdao/signs.svg#" + cur);
    $("#kind").textContent = t(role ? "hd.kind." + role : isMe ? "hd.kind.me" : isAlt ? "hd.kind.alt" : "hd.kind.look");
    $("#h-sign").replaceChildren(nm(cur), ...(extra ? [" ", el("small", "", extra)] : [])); $("#tag").textContent = role ? t("hd.tag." + role) : x.tagline[l]; $("#keys").hidden = $(".facts").hidden = !!role;
    $("#keys").replaceChildren(...x.keywords[l].map(k => el("li", "", k)));
    icons("#i-el", x.element); icons("#i-mode", x.mode); icons("#i-ruler", RULER[x.ruler.en.split(" ")[0]] || "sun");
    $("#f-el").textContent = E.el[x.element].name[l]; $("#f-mode").textContent = E.mode[x.mode].name[l]; $("#f-dates").textContent = span(cur);
    $("#f-ruler").replaceChildren(...(rl.includes(";") ? rl.split(/;\s*/).map(s => el("span", "", s)) : [rl.replace(/ \(.*/, "")]));
    $("#core").textContent = ess[0]; $("#rest").replaceChildren(...says("", ess.slice(1).join(" ")));
    $$("[data-s]").forEach(n => { const v = z[n.dataset.s]; n.textContent = v ? v[l] : ""; n.closest("article").hidden = !v; });
    const lf = faces(role || "sun", LIFE[role || "sun"].map(r => row(z, r)), { sun: "love", moon: "home", rising: "first" }[role || "sun"]); $("#life").hidden = !lf.length; $("#h-life").textContent = F("hd.life." + (role || "sun"), { s: nm(cur) }); $("#life-in").replaceChildren(...lf);
    const o = role && sky[role], ns = !role ? [] : warn(o);
    $("#notes").hidden = !ns.length; $("#notes").replaceChildren(...ns.map(n => el("p", "", n)));
    $("#home").hidden = !!isMe || !!role; $("#home").textContent = me ? F("hd.home", { s: nm(me.id) }) : t("hd.calc");
    $("#invite").hidden = !me || !!birth.p || !!role;
    const c = $("#cusp"); c.hidden = role ? !o.other : !(me && me.cusp && (isMe || isAlt));
    if (!c.hidden && role) { const y = nm(cur === o.id ? o.other : o.id); $("#h-cusp").textContent = F("hd.mcusp", { s: nm(o.from), o: nm(o.to) }); $("#cusp-p").textContent = F("hd.mcusp.p", { a: nm(o.from), b: nm(o.to) }); $("#cusp-go").textContent = F("hd.cusp.go", { o: y }); }
    else if (!c.hidden) { $("#h-cusp").textContent = t("hd.cusp"); const v = { s: nm(me.id), o: nm(me.other) }; $("#cusp-p").textContent = F("hd.cusp.p", v); $("#cusp-go").textContent = F(isMe ? "hd.cusp.go" : "hd.cusp.back", v); }
  }
  $("#home").addEventListener("click", () => { const me = mine(); if (me) pick(me.id, "top"); else toForm(); });
  $("#cusp-go").addEventListener("click", () => { const o = role ? sky[role] : mine(); pick(cur === o.id ? o.other : o.id, "top", role); });

  // ===== Bộ ba Mặt Trời, Mặt Trăng, Cung Mọc =====
  function trio() {
    const box = $("#trio"), on = !!(birth && birth.p); box.hidden = !on; $("#kind").hidden = on && (!!role || mine().id === cur); if (!on) { box.replaceChildren(); return; }
    box.replaceChildren(...["sun", "moon", "rising"].filter(k => sky[k] && (k === "sun" || R[k][sky[k].id])).map(k => {
      const o = sky[k], r = k === "sun" ? "" : k, b = btn("medal " + k, "", () => { pick(o.id, "", r); $(".medal." + k).focus({ preventScroll: true }); $("#live").textContent = t("hd.r." + k) + ": " + nm(o.id); }), disc = el("span", "disc"), w = el("span", "w");
      disc.append(icon("signs", o.from || o.id, "gl")); disc.dataset.el = S[o.id].element; if (o.from) { disc.append(icon("signs", o.to, "gl")); disc.classList.add("both"); }
      w.append(el("span", "rl", t("hd.r." + k)), el("b", "", o.from ? F("hd.or", { s: nm(o.from), o: nm(o.to) }) : nm(o.id))); if (!o.vague && birth.h != null) w.append(el("span", "dg", deg(o.lon)));
      b.append(disc, w); b.setAttribute("aria-pressed", role === r && (o.id === cur || o.other === cur)); const hot = v => () => $("#arc " + MARK[k]).classList.toggle("hot", v);
      b.addEventListener("pointerenter", hot(true)); b.addEventListener("pointerleave", hot(false)); b.addEventListener("focus", hot(true)); b.addEventListener("blur", hot(false)); return b;
    }));
    // Huy chương thứ tư mở lá số; đang đọc Mặt Trăng hay Cung Mọc thì mở đúng chỗ đó trên bánh xe
    const b = btn("medal chart", "", () => toChart({ moon: "moon", rising: "asc" }[role])), disc = el("span", "disc"), w = el("span", "w"); disc.append(mk("svg", { class: "gl", viewBox: "0 0 48 48", "aria-hidden": "true" }, mk("path", { d: "M44 24a20 20 0 1 1-40 0 20 20 0 0 1 40 0zM36 24a12 12 0 1 1-24 0 12 12 0 0 1 24 0zM4 24h8M36 24h8M24 4v8M24 36v8M9.900 9.900l5.600 5.600M32.500 32.500l5.600 5.600M38.100 9.900l-5.600 5.600M15.500 32.500l-5.600 5.600M15 18l17 14M33 18L15 30" })));
    w.append(el("b", "", t("hd.go.chart")), el("span", "dg", t("hd.go.chart2"))); b.append(disc, w); box.append(b);
  }
  $("#invite-go").addEventListener("click", () => { $("#extra").open = true; toForm(inp("h")); });

  // ===== Ba phần của cung (decan) =====
  const PLANET = ["mars", "sun", "venus", "mercury", "moon", "saturn", "jupiter"];                    // thứ tự Chaldean, bắt đầu từ 0° Bạch Dương
  function decDays(i, n) {                                                                            // những ngày mà giữa ngày Mặt Trời ở phần thứ n, theo năm sinh (hoặc năm nay)
    const y0 = birth ? birth.y - (i === 9 && birth.m === 1) : new Date().getFullYear(), [m, d] = S[ID[i]].dates.from.split("-").map(Number), hit = [];
    for (let k = -3; k < 36; k++) { const x = new Date(Date.UTC(y0, m - 1, d + k)), v = [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()], s = H.sign(...v); if (s && s.index === i && decOf(s.lon) === n) hit.push(v); }
    return hit.length ? dm(...hit[0]) + " – " + dm(...hit.at(-1)) : "";
  }
  function decan() {
    const l = lang(), i = ID.indexOf(cur), me = mine(), own = !role && me && me.id === cur ? decOf(me.lon) : 0, n = dec || own || 1; $("#decan").hidden = !!role; if (role) return;
    $("#h-decan").textContent = own ? t("hd.d.me") : F("hd.d.look", { s: nm(cur) });
    const at = x => -45 + x * 3, svg = mk("svg", { viewBox: "-160 -230 320 158" });                    // 30 độ của cung giãn thành quạt 90 độ
    [1, 2, 3].forEach(k => { const a = at(k * 10 - 5), [px, py] = xy(a, 168), [sx, sy] = xy(a, 124), sub = ID[(i + 4 * (k - 1)) % 12];
      svg.append(mk("g", { class: "part" + (k === n ? " on" : "") + (k === own ? " own" : ""), "data-n": k }, mk("path", { d: wedge(at(k * 10 - 10), at(k * 10), 96, 198) }), use("icons", PLANET[(3 * i + k - 1) % 7], px, py, 30, "pl"), use("signs", sub, sx, sy, 24, "sb"))); });
    let tk = ""; for (let k = 0; k <= 30; k++) tk += "M" + xy(at(k), 198) + "L" + xy(at(k), k % 10 ? k % 5 ? 203 : 206 : 211); svg.append(mk("path", { class: "tk", d: tk }), ...[0, 10, 20, 30].map(k => { const [x, y] = xy(at(k), 221); return mk("text", { class: "dgn", x, y, dy: ".34em" }, k + "°"); }));
    if (own) { const [x, y] = xy(at(me.lon % 30), 198); svg.append(mk("circle", { class: "hl", cx: x, cy: y, r: 11 }), mk("circle", { class: "dot", cx: x, cy: y, r: 6 })); }
    $("#fan").replaceChildren(svg);
    $("#dtabs").replaceChildren(...[1, 2, 3].map(k => { const b = btn(k === own ? "own" : "", ""); b.id = "dt-" + k; b.dataset.n = k; const y = DC[cur + "-" + k], nh = el("span", "n", t("hd.d." + k)); nh.append(" ", el("small", "", "decan " + k)); b.append(icon("icons", PLANET[(3 * i + k - 1) % 7]), nh, el("span", "dt", decDays(i, k))); if (y) b.append(el("span", "tl", y.tagline[l])); if (k === own) b.append(el("span", "you", t("hd.d.you"))); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", k === n); b.setAttribute("aria-controls", "dread"); b.tabIndex = k === n ? 0 : -1; return b; }));
    const x = DC[cur + "-" + n]; $("#dread").hidden = !x; $("#dread").setAttribute("aria-labelledby", "dt-" + n); if (!x) return;
    const bit = (f, id, s) => { const e = el("span"); e.append(icon(f, id), s); return e; }, rule = el("p", "drule"), head = el("p", "dhead", t("hd.d." + n) + ", decan " + n);
    if (n === own) head.append(el("span", "you", t("hd.d.you"))); rule.append(bit("icons", x.chaldean.id, F("hd.d.ruler", { p: x.chaldean.name[l] })), bit("signs", x.sub.id, F("hd.d.sub", { s: nm(x.sub.id) })));
    $("#dread").replaceChildren(head, el("p", "dtag", x.tagline[l]), rule, ...says("", x.essence[l]), ...cells(["hd.d.shows", x.shows], ["hd.d.watch", x.watch]), ...faces("decan", LIFE.decan.map(r => row(x, r)), "love"));
  }
  function setDec(n, focus) { dec = n; decan(); tell(); if (focus) $("#dt-" + n).focus({ preventScroll: true }); }
  $("#dtabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setDec(+b.dataset.n, true); });
  $("#dtabs").addEventListener("keydown", e => { const n = +e.target.closest("button").dataset.n, to = { ArrowDown: n % 3 + 1, ArrowRight: n % 3 + 1, ArrowUp: (n + 1) % 3 + 1, ArrowLeft: (n + 1) % 3 + 1, Home: 1, End: 3 }[e.key]; if (to) { e.preventDefault(); setDec(to, true); } });
  $("#fan").addEventListener("click", e => { const g = e.target.closest(".part"); if (g) setDec(+g.dataset.n); });

  // ===== Lá số (bản đồ sao lúc sinh) =====
  // Bánh xe theo quy ước chung: Cung Mọc ở 9 giờ, các cung đi ngược chiều kim đồng hồ. Mã đang chọn (sel): "" = bảng vị trí | id hành tinh | "asc" | "mc" | "h7" = nhà 7 | "sun-moon" = góc chiếu. Máy tính và dữ liệu lá số chỉ tải khi vào màn này.
  const SLOW = ["uranus", "neptune", "pluto"], phone = matchMedia("(max-width:560px)"), whole = () => !!(birth && birth.p && birth.h != null);
  let N = null, coming = null, drawn = null, stuck = false;
  const script = src => new Promise((ok, no) => { const s = el("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error(src)); document.head.append(s); });
  function loadNatal() {
    stuck = false; coming = coming || Promise.all([window.HOANGDAO_CHART ? null : script("/js/hoangdao-chart.js"), ...["planets", "houses", "points", "aspects", "planet-signs", "planet-houses"].map(f => json("chart/" + f))]).then(([, pl, hs, pt, as, ps, ph]) => {
      N = { pl: by(pl.data), hs: by(hs.data), pt: by(pt.data), type: by(as.data.types), pair: by(as.data.pairs), ps: by(ps.data), ph: by(ph.data) }; if (mode === "chart") draw();
    }).catch(e => { console.warn("hoangdao:", e.message); coming = null; stuck = true; if (mode === "chart") draw(); });
  }
  const tone = x => x === "conjunction" ? "conj" : x === "sextile" || x === "trine" ? "easy" : "hard", isPt = id => id === "asc" || id === "mc";
  function nat() {
    if (sky.nat) return sky.nat; const C = HOANGDAO_CHART, c = C.chart({ ms: sky.ms, lat: birth.p.lat, lon: birth.p.lon }), pt = (id, lon) => ({ id, lon, sign: Math.floor(lon / 30), house: C.houseOf(lon, c.cusps), retro: false });
    c.all = [...c.planets, pt("asc", c.asc), pt("mc", c.mc)]; c.get = Object.fromEntries(c.all.map(p => [p.id, p]));
    c.asp = c.aspects.filter(a => { const x = N.pair[a.a + "-" + a.b]; return !x || !/^(Không xảy ra|Gần như không có|Rất ít khi xảy ra|Hai hành tinh quá gần)/.test(x[tone(a.type)].vi); })      // góc không thể có thì bỏ
      .map(a => ({ ...a, k: a.a + "-" + a.b, tight: 1 - a.orb / C.ORB[[a.a, a.b].some(x => x === "sun" || x === "moon") ? "light" : "normal"][a.type] })).sort((a, b) => a.orb - b.orb);
    return sky.nat = c;
  }
  const pn = id => (N.pl[id] || N.pt[id]).name[lang()].replace(/ \(.*/, ""), sn = i => nm(ID[i]), house = n => N.hs[n].name[lang()].split(" · "), gapTxt = o => { const m = Math.round(o * 60); return Math.floor(m / 60) + "°" + String(m % 60).padStart(2, "0") + "′"; };
  const aspName = a => pn(a.a) + " " + N.type[a.type].name[lang()].toLowerCase() + " " + pn(a.b), posOf = p => F("hd.c.pos", { d: deg(p.lon), s: sn(p.sign), n: p.house }) + (p.retro ? ", " + t("hd.c.r") : "");
  const known = k => { const c = nat(); return !!(c.get[k] || /^h([1-9]|1[0-2])$/.test(k) || c.asp.some(a => a.k === k)); };
  const mark = x => mk("svg", { class: "am " + x, viewBox: "0 0 24 24", "aria-hidden": "true" }, mk("path", { d: { conjunction: "M13 11a5.500 5.500 0 1 0-1 8A5.500 5.500 0 0 0 13 11zL20 4", sextile: "M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9", square: "M4.500 4.500h15v15h-15z", trine: "M12 4l9 15.500H3z", opposition: "M10 14a4 4 0 1 0-5.700 5.700A4 4 0 0 0 10 14zL14 10M19.700 4.300A4 4 0 1 0 14 10a4 4 0 0 0 5.700-5.700z" }[x] }));
  // Dàn ký hiệu: hai hành tinh gần nhau thì đẩy đều về hai phía tới khi cách nhau đủ rộng; vạch dẫn vẫn chỉ đúng độ thật.
  function spread(ps, gap) {
    const a = ps.map(p => ({ id: p.id, x: p.lon })).sort((p, q) => p.x - q.x), n = a.length;
    for (let k = 0, moved = true; moved && k < 600; k++) { moved = false; a.forEach((p, i) => { const q = a[(i + 1) % n], d = q.x + (i === n - 1 ? 360 : 0) - p.x; if (d < gap - .02) { p.x -= (gap - d) / 2; q.x += (gap - d) / 2; moved = true; } }); }
    return Object.fromEntries(a.map(p => [p.id, p.x]));
  }
  function astro() {
    const c = nat(), s = phone.matches, Z = s ? { half: 532, out: 488, in: 416, sg: 452, ss: 58, pl: 366, ps: 68, dg: 304, gap: 12.5, h1: 278, h0: 228, tag: 512 } : { half: 528, out: 484, in: 408, sg: 432, ss: 40, nm: 467, pl: 371, ps: 52, dg: 322, gap: 10.5, h1: 292, h0: 258, tag: 512 };
    const at = lon => 270 - (lon - c.asc), pt = (lon, r) => xy(at(lon), r), up = a => { a = (a % 360 + 360) % 360; return a > 95 && a < 265 ? a + 180 : a; }, seg = (lon, r, q) => "M" + pt(lon, r) + "L" + pt(lon, q);
    const txt = (cls, lon, r, str, turn) => { const [x, y] = pt(lon, r); return mk("text", { class: cls, x, y, dy: ".35em", ...(turn ? { transform: `rotate(${up(at(lon))} ${x} ${y})` } : {}) }, str); };
    const svg = mk("svg", { viewBox: [-Z.half, -Z.half, Z.half * 2, Z.half * 2].join(" "), class: s ? "small" : "" }), line = mk("g", { class: "lines" });
    svg.append(circ(Z.out + 14, "face"));
    ID.forEach((id, i) => svg.append(mk("g", { class: "zs", "data-el": EL[i % 4] }, mk("path", { class: "zc", d: wedge(at(i * 30 + 30), at(i * 30), Z.in, Z.out) }), use("signs", id, ...pt(i * 30 + 15, Z.sg), Z.ss, "gl"), ...(Z.nm ? [txt("zn", i * 30 + 15, Z.nm, nm(id), true)] : []))));
    let t1 = "", t2 = "", rim = ""; for (let k = 0; k < 360; k++) { const q = k % 10 ? k % 5 ? 6 : 10 : 15; if (k % 5) t1 += seg(k, Z.in, Z.in - q); else t2 += seg(k, Z.in, Z.in - q); rim += seg(k, Z.out + 4, Z.out + (k % 30 ? 10 : 14)); }
    svg.append(mk("path", { class: "zt", d: t1 }), mk("path", { class: "zt big", d: t2 }), mk("path", { class: "zt", d: rim }), circ(Z.out + 14, "zr"), circ(Z.out + 4), circ(Z.out, "zr"), circ(Z.in, "zr"), circ(Z.h1), circ(Z.h0, "zr"), circ(Z.h0 * .66, "far0"), circ(Z.h0 * .33, "far0"), mk("path", { class: "earth0", d: "M0 -11V11M-11 0H11M11 0A11 11 0 1 1 -11 0 11 11 0 1 1 11 0z" }));      // giữa vòng: ký hiệu Trái Đất, nơi nhìn lên
    c.cusps.forEach((x, i) => { const y = c.cusps[(i + 1) % 12], w = ((y - x) % 360 + 360) % 360, axis = c.houseSystem === "placidus" && i % 3 === 0; svg.append(mk("g", { class: "hs", "data-k": "h" + (i + 1) }, mk("path", { class: "hz", d: wedge(at(x) - w, at(x), Z.h0, Z.in) }), txt("hn", x + w / 2 + ([c.asc, c.mc].some(q => Math.abs(((q - x - w / 2 + 540) % 360) - 180) < 5) ? 7 : 0), (Z.h0 + Z.h1) / 2, i + 1)), mk("path", { class: "cu" + (axis ? " axis" : ""), d: seg(x, Z.h0, Z.in) })); });
    // Đường góc chiếu: nét đậm khi khít; góc với Cung Mọc và Thiên đỉnh chỉ hiện khi xem tới, cho giữa vòng đỡ rối
    [...c.asp].reverse().forEach(a => { const d = "M" + pt(c.get[a.a].lon, Z.h0 - 5) + "L" + pt(c.get[a.b].lon, Z.h0 - 5), v = mk("path", { class: "ln2", d }); v.style.strokeWidth = ((a.type === "conjunction" ? 4 : 1.6) + a.tight * 3) * (s ? 1.6 : 1); v.style.opacity = .5 + a.tight * .5; line.append(mk("g", { class: "as " + a.type + (isPt(a.a) || isPt(a.b) ? " pt" : ""), "data-k": a.k }, mk("path", { class: "grab", d }), v)); });
    svg.append(line);
    [["asc", "ASC"], ["mc", "MC"]].forEach(([k, tag]) => { const p = c.get[k], [x, y] = pt(p.lon, Z.out + 6), r = at(p.lon); svg.append(mk("g", { class: "ax", "data-k": k }, mk("path", { class: "ray", d: seg(p.lon, Z.h0, Z.in) }), mk("path", { class: "tip2", transform: `translate(${x} ${y}) rotate(${r})`, d: "M0 -14L11 6H-11z" }), (n => { n.setAttribute("dx", s ? 58 : 38); return n; })(txt("tagt", p.lon, Z.tag, tag, true)))); });
    const show = spread(c.planets, Z.gap);
    c.planets.forEach(p => { const x = show[p.id], [gx, gy] = pt(x, Z.pl), d = deg(p.lon); svg.append(mk("g", { class: "pn", "data-k": p.id }, mk("path", { class: "lead", d: `M${pt(p.lon, Z.in)}L${pt(p.lon, Z.in - 8)}L${pt(x, Z.pl + Z.ps / 2 - 2)}` }), mk("circle", { class: "dot", cx: pt(p.lon, Z.h0)[0], cy: pt(p.lon, Z.h0)[1], r: s ? 7 : 4.5 }), mk("circle", { class: "seat", cx: gx, cy: gy, r: Z.ps / 2 + 3 }), use("icons", p.id, gx, gy, Z.ps, "pg"), txt("pd", x, Z.dg, s ? d.split("°")[0] + "°" : d), ...(p.retro ? [mk("text", { class: "rx", x: gx + (gx < 0 ? -1 : 1) * Z.ps * .46, y: gy - Z.ps * .3 }, "R")] : []))); });
    $("#astro").replaceChildren(svg); $("#wkey").replaceChildren(...Object.values(N.type).map(x => { const li = el("li", x.id); li.append(mark(x.id), x.name[lang()]); return li; }));
  }
  // Nổi bật: thứ đang rê chuột hoặc đang chọn, cùng mọi thứ dính tới nó
  function kin(k) {
    const c = nat(), a = c.asp.find(x => x.k === k); if (a) return [k, a.a, a.b]; if (k[0] === "h" && c.cusps[k.slice(1) - 1] !== undefined) return [k, ...c.all.filter(p => "h" + p.house === k).map(p => p.id)];
    return [k, "h" + c.get[k].house, ...c.asp.filter(x => x.a === k || x.b === k).flatMap(x => [x.k, x.a, x.b])];
  }
  function hot(k) {
    const svg = $("#astro svg"); if (!svg || !sky || !sky.nat) return; k = k || sel; const on = new Set(k ? kin(k) : []); svg.classList.toggle("dim", !!k); $$("[data-k]", svg).forEach(n => { n.classList.toggle("hi", on.has(n.dataset.k)); n.classList.toggle("me", n.dataset.k === k); });
    const c = nat(), p = c.get[k], a = c.asp.find(x => x.k === k), n = k && !p && !a && +k.slice(1); $("#wcap").textContent = p ? pn(k) + ": " + posOf(p) : a ? aspName(a) + ", " + F("hd.c.orb", { o: gapTxt(a.orb) }) : n ? house(n).join(": ") : t("hd.c.hint");
  }
  const feel = (n, k) => { n.addEventListener("pointerenter", () => hot(k)); n.addEventListener("focus", () => hot(k)); n.addEventListener("pointerleave", () => hot()); n.addEventListener("blur", () => hot()); return n; };
  $("#astro").addEventListener("pointerover", e => { const g = e.target.closest("[data-k]"); hot(g && g.dataset.k); }); $("#astro").addEventListener("pointerleave", () => hot());
  $("#astro").addEventListener("click", e => { const g = e.target.closest("[data-k]"); if (g) look(g.dataset.k); });
  phone.addEventListener("change", () => { if (mode === "chart") draw(); });
  function look(k) {
    sel = k; draw(); const h = $("#nread h3"); h.focus({ preventScroll: true }); const box = $(".nright"), top = box.getBoundingClientRect().top, bar = $(".bar").getBoundingClientRect().bottom;
    if (top < bar || top > innerHeight * .6) scrollBy({ top: top - bar - 16, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth" });       // điện thoại, hoặc đang đọc dở phía dưới: đưa đầu lời đọc vào tầm mắt
  }
  // ----- Cột đọc -----
  const pic = id => isPt(id) ? el("b", "tg", id.toUpperCase()) : icon("icons", id), jump = (k, ...kids) => { const b = feel(btn("jump", "", () => look(k)), k); b.append(...kids); return b; };
  let about = null, uid = 0; const face = {};                                                       // face: tab đang đọc ở từng khung (chart, sun, moon, rising, decan), giữ nguyên khi sang mục khác; about: khối gập mở hay đóng (null = theo mặc định)
  const cut = s => s.split(/(?<=[.!?])\s+/), says = (cls, s) => { const a = cut(s), k = s.length > 520 ? a.findIndex((_, i) => a.slice(0, i + 1).join(" ").length > s.length * .45) + 1 : 0; return (k && k < a.length ? [a.slice(0, k), a.slice(k)] : [a]).map(x => el("p", cls, x.join(" "))); };      // lời dài thì ngắt làm hai đoạn
  const cells = (...ks) => { const dl = el("dl", "cells"); ks.forEach(([k, v]) => { if (v) { const d = el("div", "c-" + k.split(".").pop()); d.append(el("dt", "", t(k)), el("dd", "", v[lang()])); dl.append(d); } }); return dl.firstChild ? [dl] : []; };
  // Tab đời sống của từng loại bài: [mã, trường...]; tab có hai trường thì tên ghép (hd.l.*). Trường thiếu thì bỏ, tab rỗng thì không hiện.
  const LIFE = {
    sun: [["family", "family"], ["love", "love"], ["social", "friends", "social"], ["work", "career", "money"], ["press", "underPressure"], ["example", "example"], ["growth", "growth"]],
    moon: [["home", "home"], ["family", "family"], ["love", "love"], ["social", "social"], ["work", "work"], ["press", "underPressure"], ["example", "example"]],
    rising: [["first", "firstImpression", "style"], ["family", "family"], ["social", "social"], ["work", "work"], ["press", "underPressure"], ["example", "example"], ["growth", "growth"]],
    decan: [["family", "family"], ["love", "love"], ["social", "social"], ["work", "work"], ["press", "underPressure"], ["example", "example"]]
  }, FACE = { social: "friends", work: "career", first: "firstImpression" };
  const row = (x, [k, ...fs]) => { const has = fs.filter(f => x[f]); return [k, has.length > 1 ? "hd.l." + k : "hd.s." + (has[0] || k), has.map(f => x[f]), has]; };
  // rows: [mã, khóa tên tab, [lời...], [trường...]?]. Khung "chart" chỉ có chữ; các khung khác thêm hình trên tab. Khung rộng (cung, Mặt Trăng, Cung Mọc): câu đầu làm lời dẫn, hoặc hai lời đứng cạnh nhau.
  function faces(who, rows, first) {
    const l = lang(), all = rows.map(([k, h, vs, fs]) => [k, h, vs.filter(Boolean), fs]).filter(a => a[2].length); if (all.length < 2) return cells(...all.flatMap(a => a[2].map(v => [a[1], v])));
    const wide = who !== "chart" && who !== "decan", id = "fc" + ++uid + "-", bar = el("div", "fbar"), box = el("div"), bs = all.map(([k, h]) => { const b = btn("", "", () => set(k, true)); if (who !== "chart") b.append(icon("icons", FACE[k] || k)); b.append(el("span", "", t(h))); b.id = id + k; b.setAttribute("role", "tab"); b.setAttribute("aria-controls", id + "p"); return b; });
    const body = ([, , vs, fs]) => { if (!wide) return vs.map(v => el("p", "", v[l])); if (vs.length > 1) return vs.map((v, i) => { const d = el("div"); d.append(el("h4", "", t("hd.s." + fs[i])), el("p", "", v[l])); return d; }); const a = cut(vs[0][l]); return [el("p", "lead2", a[0]), ...(a[1] ? [el("p", "", a.slice(1).join(" "))] : [])]; };
    const set = (k, go) => { if (go) face[who] = k; all.forEach((a, i) => { const on = a[0] === k; bs[i].setAttribute("aria-selected", on); bs[i].tabIndex = on ? 0 : -1; if (on) { box.className = "fbox " + k; box.replaceChildren(...body(a)); box.setAttribute("aria-labelledby", bs[i].id); if (go) bs[i].focus({ preventScroll: true }); } }); };
    bar.setAttribute("role", "tablist"); box.id = id + "p"; box.setAttribute("role", "tabpanel"); box.tabIndex = 0; bar.append(...bs);
    bar.addEventListener("keydown", e => { const i = bs.indexOf(e.target), n = bs.length, to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key]; if (to !== undefined) { e.preventDefault(); set(all[to][0], true); } });
    const has = k => all.some(a => a[0] === k); set([face[who], first, all[0][0]].find(has), false); const w = el("div", "faces" + (who === "chart" ? "" : " pics" + (wide ? " wide" : ""))); w.append(bar, box); return [w];
  }
  function part(title, x, more) {
    const a = el("section", "part2"); a.append(el("h4", "", title), ...says("", x.essence[lang()]), ...cells(["hd.c.good", x.strengths], ["hd.d.watch", x.shadow]), ...faces("chart", [["love", "hd.s.love", [x.love]], ["work", "hd.s.career", [x.work || x.career]], ["example", "hd.c.scene", [x.example]]], "love"), ...cells(["hd.c.tip", x.tip || x.growth])); if (more) a.append(more); return a;
  }
  // Lời về chính hành tinh hay điểm: câu đầu để ngoài, phần còn lại gập
  function meaning(x, title, open) {
    const a = cut(x.essence[lang()]), rest = [...(a[1] ? says("", a.slice(1).join(" ")) : []), ...cells(["hd.s.love", x.love], ["hd.s.career", x.work], ["hd.d.watch", x.shadow])], d = el("details", "about"), w = el("div"), s = el("summary", "", title);
    d.open = about === null || open ? !!open : about; s.addEventListener("click", () => { if (!open) about = !d.open; }); w.append(...rest); d.append(s, w); return [el("p", "lead2", a[0]), ...(rest.length ? [d] : [])];
  }
  const titled = (h, ...kids) => { const a = el("section", "part2"); a.append(el("h4", "", h), ...kids); return a; };
  function aspList(id) {
    const ul = el("ul", "alist"); nat().asp.filter(a => a.a === id || a.b === id).forEach(a => { const o = a.a === id ? a.b : a.a, li = el("li"); li.append(jump(a.k, mark(a.type), pic(o), el("span", "", N.type[a.type].name[lang()] + " " + pn(o)), el("small", "", F("hd.c.orb", { o: gapTxt(a.orb) })))); ul.append(li); });
    return titled(t("hd.c.asps"), ul.firstChild ? ul : el("p", "", t("hd.c.none")));
  }
  function top3(id, title, sub, el0) { const h = el("header", "nh"), w = el("div"), d = el("span", "disc"), h3 = el("h3", "", title), p = el("p", "", sub); h3.tabIndex = -1; p.dataset.private = ""; d.append(id); if (el0) d.dataset.el = el0; w.append(h3, p); h.append(d, w); return [btn("link all", t("hd.c.table"), () => look("")), h]; }
  function placeTable() {
    const c = nat(), tb = el("table", "ptab"), hd = el("tr"), body = el("tbody"), th = el("thead"), h3 = el("h3", "sr", t("hd.c.table")); h3.tabIndex = -1; tb.dataset.private = "";
    ["planet", "sign", "deg", "house"].forEach(k => { const x = el("th", "", t("hd.c." + k)); x.scope = "col"; hd.append(x); }); th.append(hd);
    c.all.forEach(p => { const r = el("tr"), a = el("th"), s = el("td"), d = el("td", "num", deg(p.lon)), i = ID[p.sign]; a.scope = "row"; a.append(jump(p.id, pic(p.id), el("span", "", pn(p.id).replace("Vương Tinh", "Vương")))); s.dataset.el = S[i].element; s.append(icon("signs", i, "gl"), nm(i)); if (p.retro) { const x = el("abbr", "", "R"); x.title = t("hd.c.retro"); d.append(" ", x); } r.append(a, s, d, el("td", "num", String(p.house))); feel(r, p.id); body.append(r); });
    tb.append(th, body); const grid = el("div", "hgrid"); grid.dataset.private = ""; c.cusps.forEach((x, i) => { const z = ID[Math.floor(x / 30)], b = jump("h" + (i + 1), el("b", "", String(i + 1)), icon("signs", z, "gl")); b.dataset.el = S[z].element; b.title = house(i + 1).join(": "); b.setAttribute("aria-label", b.title + ". " + F("hd.c.cusp", { d: deg(x), s: nm(z) })); grid.append(b); });
    return [h3, tb, titled(t("hd.c.houses"), grid)];
  }
  function lines() {
    const l = lang(), c = nat(), p = c.get[sel], a = c.asp.find(x => x.k === sel); if (!sel) return placeTable();
    if (a) { const x = N.pair[a.k], ty = N.type[a.type], q = isPt(a.b) && N.pt[a.b]; return [...top3(mark(a.type), aspName(a), F(ty.angle ? "hd.c.off" : "hd.c.apart", { o: gapTxt(a.orb), a: ty.angle })), ...(x ? [el("p", "lead2", x.theme[l]), ...says("say", x[tone(a.type)][l]), ...cells(["hd.s.love", x.love], ["hd.s.career", x.work])] : meaning(q, F("hd.c.about", { p: pn(a.b) }), true)), titled(F("hd.c.type", { t: ty.name[l].toLowerCase() }), ...says("", ty.essence[l]), ...(ty.howToRead ? cells(["hd.c.how", ty.howToRead]) : [])), (() => { const g = el("div", "two2"); g.append(...[a.a, a.b].map(k => jump(k, pic(k), el("span", "", F("hd.c.at", { p: pn(k), s: sn(c.get[k].sign) }))))); return g; })()]; }
    if (!p) {
      const n = +sel.slice(1), x = c.cusps[n - 1], z = ID[Math.floor(x / 30)], h = N.hs[n], ul = el("ul", "alist"), keys = el("ul", "keys"), rule = RULER[S[z].ruler.en.split(" ")[0]] || "sun"; keys.append(...h.keywords[l].map(k => el("li", "", k)));
      c.planets.filter(q => q.house === n).forEach(q => { const li = el("li"); li.append(jump(q.id, pic(q.id), el("span", "", F("hd.c.at", { p: pn(q.id), s: sn(q.sign) })), el("small", "", deg(q.lon)))); ul.append(li); }); const none = el("p"), [u, v] = t("hd.c.empty").split("{p}"); none.append(u, btn("link", pn(rule), () => look(rule)), v);
      return [...top3(el("b", "tg", String(n)), house(n).join(": "), F("hd.c.cusp", { d: deg(x), s: nm(z) }), S[z].element), keys, ...says("say", h.essence[l]), ...cells(["hd.s.love", h.love], ["hd.s.career", h.work], ["hd.d.watch", h.shadow]), titled(t("hd.c.here"), ul.firstChild ? ul : none, ...cells(["hd.c.how", h.wherePlanetsGo]))];
    }
    const z = ID[p.sign], role2 = { sun: "", moon: "moon", asc: "rising" }[sel], src = N.ps[sel + "-" + z] || (sel === "sun" ? S[z] : role2 && R[role2][z]), more = role2 !== undefined && src ? btn("link", F("hd.c.more." + (role2 || "sun"), { s: nm(z) }), () => pick(z, "top", role2)) : null;
    const inH = N.ph[sel + "-" + p.house];
    return [...top3(pic(sel), pn(sel), posOf(p), S[z].element), ...meaning(N.pl[sel] || N.pt[sel], F("hd.c.about", { p: pn(sel) }), !src), ...(SLOW.includes(sel) ? [el("p", "gen", t("hd.c.gen"))] : []), ...(src ? [part(sel === "asc" ? pn(sel) + " " + nm(z) : F("hd.c.at", { p: pn(sel), s: nm(z) }), src, more)] : []),
      ...(inH ? [part(F("hd.c.in", { p: pn(sel), n: p.house }) + ": " + house(p.house)[1].toLowerCase(), inH)] : []), ...(p.retro ? [titled(t("hd.c.retro"), el("p", "", N.pl[sel].retro[l]))] : []), aspList(sel)];
  }
  const warn = o => [sky.status !== "ok" && t("hd.n." + sky.status), o.polar && t("hd.n.polar"), o.edge && F("hd.n.edge", { o: nm(o.edge) })].filter(Boolean);
  function natal() {
    if (!N) { drawn = null; $("#astro").replaceChildren(); $("#wkey").replaceChildren(); $("#wcap").textContent = ""; $("#nfoot").replaceChildren(); $("#nread").replaceChildren(el("p", "dim", t(stuck ? "hd.err" : "hd.c.wait")), ...(stuck ? [btn("btn ghost", t("hd.retry"), () => { loadNatal(); draw(); })] : [])); if (!stuck) loadNatal(); return; }
    const c = nat(), key = lang() + phone.matches; if (sel && !known(sel)) sel = "";
    if (!drawn || drawn.key !== key || drawn.c !== c) { astro(); drawn = { key, c }; }
    $("#nread").replaceChildren(...lines()); hot();
    const near = c.houseSystem === "placidus" ? c.planets.filter(p => c.cusps.some(x => Math.abs(((p.lon - x + 540) % 360) - 180) < 1.5)).map(p => pn(p.id)).join(", ") : "", old = vnZone(birth.p, birth);
    $("#nfoot").replaceChildren(el("p", "", [t(c.houseSystem === "placidus" ? "hd.c.placidus" : "hd.c.whole"), near && F("hd.c.near", { p: near })].filter(Boolean).join(" ")), ...[...warn(sky.rising), old && t("hd.vn")].filter(Boolean).map(x => el("p", "", x)));
  }
  // Lá số rút gọn cho trợ lý: chỉ mã hành tinh, cung, nhà, góc chiếu; không độ, không ngày giờ nơi sinh. Trợ lý chỉ gửi đi khi hộp đồng ý đang bật.
  function share() {
    const c = mode === "chart" && N && sky && sky.nat, d = c ? { planets: c.planets.map(p => ({ id: p.id, sign: ID[p.sign], house: p.house, retro: p.retro })), asc: ID[c.get.asc.sign], mc: ID[c.get.mc.sign], aspects: c.asp.filter(a => !isPt(a.b)).map(a => ({ a: a.a, b: a.b, type: a.type })) } : null;
    if (!d && !window.__nntlChart) return; window.__nntlChart = d; document.dispatchEvent(new CustomEvent("nntl:chart", { detail: d }));
  }
  function chartCtx() {
    const c = sky && sky.nat, a = c && c.asp.find(x => x.k === sel), p = c && c.get[a ? a.a : sel]; if (!p || p.id === "mc") return null; const sign = ID[p.sign];
    if (p.id === "asc") return { label: pn("asc") + ": " + nm(sign), ctx: { page: "hoangdao", kind: "sign", id: sign, role: "rising", cusp: false } };
    return { label: a ? aspName(a) : F("hd.c.ctx", { p: pn(p.id), s: nm(sign), n: p.house }), ctx: { page: "hoangdao", kind: "planet", planet: p.id, sign, house: p.house, retro: p.retro, ...(a && !isPt(a.b) ? { aspWith: a.b, asp: a.type } : {}) } };
  }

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
    mate = id; match(); tell(); sync(); $("#live").textContent = $("#pair-h").textContent + ". " + $("#pair-rel").textContent;
    if (focus) $(`#mates [data-id=${id}]`).focus({ preventScroll: true });
    if (innerWidth <= 820) $("#wheel-2").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth" });       // điện thoại: đưa bánh xe và lời đọc cặp vào tầm mắt
  }
  $("#wheel-2").addEventListener("click", e => { const g = e.target.closest(".node"); if (g) setMate(g.dataset.id); });
  $("#pair-go").addEventListener("click", () => { const a = cur; cur = mate; mate = a; dec = 0; tabs(); draw(); toTop(); });

  // ===== Hiểu thêm =====
  function know() {
    const l = lang(), x = cur && S[cur], card = (o, own) => {
      const a = el("article", own ? "own" : ""), h = el("h4", "", o.name[l]), dl = el("dl"); if (E.el[o.id]) a.dataset.el = o.id;
      dl.append(el("dt", "", t("hd.k.light")), el("dd", "", o.light[l]), el("dt", "", t("hd.k.shadow")), el("dd", "", o.shadow[l])); a.append(icon("icons", o.id), h, el("p", "", o.essence[l]), dl); return a;
    };
    $("#els").replaceChildren(...Object.values(E.el).map(o => card(o, x && x.element === o.id))); $("#modes").replaceChildren(...Object.values(E.mode).map(o => card(o, x && x.mode === o.id)));
  }

  // Trợ lý chỉ nhận mã cung, phần cung, vai (Mặt Trăng/Mọc) và cờ sát ranh giới, không nhận ngày, giờ, nơi sinh.
  function tell() {
    let detail = mode === "chart" && S && N ? chartCtx() : null;
    if (cur && S) {
      const me = mine(), ctx = { page: "hoangdao", kind: "sign", id: cur, cusp: !!(me && me.cusp && (me.id === cur || me.other === cur)) }, n = !role && (dec || me && me.id === cur && decOf(me.lon));
      if (role) { ctx.role = role; ctx.cusp = !!sky[role].other; } if (mate) ctx.with = mate; if (n) ctx.decan = n;
      detail = { label: role ? t("hd.r." + role) + ": " + nm(cur) : mate ? F("hd.ctx2", { s: nm(cur), o: nm(mate) }) : n ? F("hd.ctxd", { s: nm(cur), n: t("hd.d." + n).toLowerCase() }) : F("hd.ctx", { s: nm(cur) }), ctx };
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
    const b = { d, m, y }, x = extras(b); return x && x.k ? { ...x, v: {} } : Object.assign(b, x);
  }
  // Giờ và nơi: trống cả thì bỏ qua (chỉ xem Mặt Trời); đã điền một nửa thì phải điền nốt.
  function extras(b) {
    if (!$("#extra").open) return null; const h = inp("h").value, mi = inp("mi").value, nt = inp("nt").checked, typed = hand ? inp("lat").value + inp("lon").value : inp("place").value;
    if (!h && !mi && !nt && !typed.trim()) return null;
    if (!nt && (!h || +h > 23 || +mi > 59)) return { k: "hd.e.time", at: !h || +h > 23 ? "h" : "mi" };
    const p = placeNow(); if (p.k) return p; const v = vnZone(p, b), off = v && (offPick != null ? offPick : v.north ? 420 : null);
    return { p, ...(nt ? {} : { h: +h, mi: +mi }), ...(off != null ? { off } : {}) };
  }
  const num = k => { const s = inp(k).value.trim().replace(",", ".").replace("−", "-"); return /^[+-]?\d+(\.\d+)?$/.test(s) ? +s : NaN; };
  function placeNow() {
    if (!hand) { if (!city && cities) city = cities.find(c => [c.name.vi, c.name.en].some(n => fold(n) === fold(inp("place").value))) || null; return city ? { id: city.id, name: city.name, lat: city.lat, lon: city.lon, tz: city.tz } : { k: "hd.e.place", at: "place" }; }
    const lat = num("lat"), lon = num("lon"); if (!(Math.abs(lat) <= 90)) return { k: "hd.e.lat", at: "lat" }; if (!(Math.abs(lon) <= 180)) return { k: "hd.e.lon", at: "lon" };
    return { lat, lon, tz: inp("tz").value };
  }
  const where = p => p.name ? p.name[lang()] : [p.lat, p.lon].join("; ");
  // Việt Nam 1943 đến 12/6/1975: bản đồ giờ IANA chỉ theo miền Nam, nên phía bắc vĩ tuyến 17 (từ 2/9/1945) mặc định +7 và luôn cho đổi tay.
  function vnZone(p, b) { const k = b.y * 1e4 + b.m * 100 + b.d; return p.tz === "Asia/Ho_Chi_Minh" && k >= 19430101 && k < 19750613 ? { north: p.lat > 17 && k >= 19450902 } : null; }

  // ----- Ô tìm nơi sinh -----
  let cities = null, city = null, hand = false, offPick = null, act = -1, found = [];
  const fold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
  const ALSO = { "vn-ho-chi-minh-city": "sai gon saigon tphcm hcm", "vn-khanh-hoa": "nha trang", "vn-lam-dong": "da lat dalat", "vn-binh-dinh": "quy nhon", "vn-nghe-an": "vinh", "vn-dong-nai": "bien hoa", "vn-dak-lak": "buon ma thuot", "vn-gia-lai": "pleiku", "vn-quang-ninh": "ha long", "vn-kien-giang": "rach gia phu quoc", "vn-binh-thuan": "phan thiet", "vn-an-giang": "long xuyen chau doc", "vn-phu-tho": "viet tri", "vn-tien-giang": "my tho", "vn-binh-duong": "thu dau mot", "vn-ninh-thuan": "phan rang", "vn-phu-yen": "tuy hoa", "vn-dong-thap": "cao lanh sa dec", "vn-long-an": "tan an" };
  const land = c => { try { return new Intl.DisplayNames([lang()], { type: "region" }).of(c.country); } catch (e) { return c.country; } };
  const ZONES = ["America/Anchorage", "America/Halifax", "America/St_Johns", "Asia/Kabul", "Asia/Vladivostok", "Atlantic/Reykjavik", "Pacific/Fiji", "Pacific/Honolulu"];
  let asked = null;
  const loadCities = () => asked = asked || json("cities").then(a => { a = a.data || a; a.forEach(c => { c.key = " " + [c.name.vi, c.name.en, ALSO[c.id] || "", land(c)].map(fold).join(" "); }); cities = a; if (document.activeElement === inp("place")) list(); }).catch(e => { console.warn("hoangdao:", e.message); asked = null; if (!hand) { swap(true); say({ k: "hd.e.cities", v: {} }); } }).then(zones);
  function zones() {
    const s = inp("tz"), was = s.value || "Asia/Ho_Chi_Minh", g = {}; [...new Set([...(cities || []).map(c => c.tz), ...ZONES, "Asia/Ho_Chi_Minh", "Europe/London", "America/New_York", "Asia/Tokyo"])].sort().forEach(z => { const k = z.split("/")[0]; (g[k] = g[k] || []).push(z); });
    s.replaceChildren(...Object.keys(g).map(k => { const o = el("optgroup"); o.label = k; o.append(...g[k].map(z => { const x = el("option", "", z.split("/").slice(1).join(", ").replace(/_/g, " ")); x.value = z; return x; })); return o; })); s.value = was;
  }
  function list() {
    const q = fold(inp("place").value), box = $("#places"); if (!cities) return;
    const rank = c => (fold(c.name[lang()]).startsWith(q) ? 0 : 2) + (c.country === "VN" ? 0 : 1);
    found = cities.filter(c => !q || c.key.includes(" " + q)).map((c, i) => [rank(c), i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 7).map(x => x[2]); act = q && found.length ? 0 : -1;
    box.replaceChildren(...(found.length ? found.map((c, i) => { const o = el("li"); o.id = "pl-" + i; o.setAttribute("role", "option"); o.append(el("span", "", c.name[lang()]), el("small", "", [c.region && c.region[lang()], land(c)].filter(Boolean).join(", "))); return o; }) : [el("li", "none", t("hd.place.none"))]));
    box.hidden = false; aim();
  }
  function aim() { $$("#places [role=option]").forEach((o, i) => { o.setAttribute("aria-selected", i === act); if (i === act) o.scrollIntoView({ block: "nearest" }); }); const p = inp("place"); p.setAttribute("aria-expanded", !$("#places").hidden); if (act >= 0 && !$("#places").hidden) p.setAttribute("aria-activedescendant", "pl-" + act); else p.removeAttribute("aria-activedescendant"); }
  const shut = () => { $("#places").hidden = true; aim(); };
  function choose(c) { city = c; offPick = null; inp("place").value = c.name[lang()]; shut(); if (errKey) say(null); hint(); }
  inp("place").addEventListener("focus", () => { loadCities(); list(); }); inp("place").addEventListener("blur", shut); inp("place").addEventListener("click", () => { if ($("#places").hidden) list(); });
  inp("place").addEventListener("input", () => { city = null; offPick = null; list(); });
  inp("place").addEventListener("keydown", e => {
    const open = !$("#places").hidden, n = found.length; if (e.key === "Escape" && open) { e.preventDefault(); shut(); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!open) list(); else if (n) { act = e.key === "ArrowDown" ? (act + 1) % n : (act + n * 2 - (act < 0 ? 0 : 1)) % n; aim(); } }
    else if (e.key === "Enter" && open && act >= 0) { e.preventDefault(); choose(found[act]); } else if (e.key === "Tab" && open && act >= 0 && !city) choose(found[act]);
  });
  $("#places").addEventListener("pointerdown", e => e.preventDefault());                              // giữ tiêu điểm ở ô nhập
  $("#places").addEventListener("click", e => { const o = e.target.closest("[role=option]"); if (o) choose(found[+o.id.slice(3)]); });
  function swap(h) { hand = h; offPick = null; $("#by-city").hidden = h; $("#by-hand").hidden = !h; swapText(); }
  function swapText() { $("#swap").textContent = t(hand ? "hd.hand.back" : "hd.hand"); if (city) inp("place").value = city.name[lang()]; if (cities) cities.forEach(c => { if (!c.key.includes(fold(land(c)))) c.key += " " + fold(land(c)); }); hint(); }
  $("#swap").addEventListener("click", () => { swap(!hand); if (!inp("tz").options.length) zones(); if (errKey) say(null); hint(); inp(hand ? "lat" : "place").focus(); });
  $("#extra").addEventListener("toggle", () => { if ($("#extra").open) loadCities(); hint(); });
  inp("nt").addEventListener("change", () => { inp("h").disabled = inp("mi").disabled = inp("nt").checked; });
  $("#offs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { offPick = +b.dataset.off; hint(); $(`#offs [data-off="${offPick}"]`).focus(); } });

  const FIELDS = ["d", "m", "y", "h", "mi", "place", "lat", "lon"];
  function say(e) { errKey = e; $("#err").textContent = e ? F(e.k, e.v) : ""; FIELDS.forEach(k => e && e.at === k ? inp(k).setAttribute("aria-invalid", "true") : inp(k).removeAttribute("aria-invalid")); }
  form.addEventListener("submit", e => {
    e.preventDefault(); const b = check(); if (b.k) { say(b); inp(b.at).focus(); return; }
    say(null); setBirth(b); save(b); mode = goal && whole() ? "chart" : ""; goal = false; cur = mode ? "" : mine().id; mate = role = sel = ""; dec = 0; if (!S) return;                         // dữ liệu chưa về: load() sẽ vẽ
    tabs(); draw(); $("#live").textContent = F("hd.live", { s: nm(mine().id) }); toTop();
  });
  // Mặt Trời trên bánh xe chạy tới đúng ngày đang gõ (chưa có năm thì tạm tính theo năm nay).
  function hint() {
    const [d, m, y] = ["d", "m", "y"].map(k => +inp(k).value), yy = inp("y").value.length === 4 ? y : new Date().getFullYear(), ok = H.valid(yy, m, d), b = { d, m, y: yy }, x = ok ? extras(b) : null, c = ok ? chart(x && !x.k ? Object.assign(b, x) : b) : null, r = c && c.sun, full = c && c.moon && y === yy;
    const p = ok && y === yy && $("#extra").open ? (hand ? placeNow() : city) : null, v = p && !p.k && vnZone(p, b); $("#vn").hidden = !v;
    if (v) { const now = offPick != null ? offPick : v.north ? 420 : A.localToUTC(yy, m, d, b.h == null ? 12 : b.h, b.mi || 0, p.tz).offsetMin; $("#offs").replaceChildren(...[...new Set([420, 480, now])].map(o => { const k = btn("", utc(o)); k.dataset.off = o; k.setAttribute("aria-pressed", o === now); return k; })); }
    const line = full ? (v ? "" : F("hd.clock", { u: utc(c.off) })) + (c.status !== "ok" ? " " + t("hd.n." + c.status) : "") : ""; if ($("#clock").textContent !== line) $("#clock").textContent = line;
    marks($("#wheel-0"), y === yy ? c : r && { sun: r }); $$("#wheel-0 .sec").forEach((s, i) => s.classList.toggle("on", !!r && r.index === i));
  }
  form.addEventListener("input", e => {
    const i = e.target; if (errKey) say(null); if (!["d", "m", "y", "h", "mi"].includes(i.name)) return hint();
    const v = i.value = i.value.replace(/\D/g, ""); if ("dmy".includes(i.name)) offPick = null; hint(); if (i.name === "h" && e.inputType && e.inputType.startsWith("insert") && (v.length === 2 || +v > 2)) return inp("mi").focus();
    if (e.inputType && e.inputType.startsWith("insert") && (i.name === "d" && (v.length === 2 || +v > 3) || i.name === "m" && (v.length === 2 || +v > 1))) inp(i.name === "d" ? "m" : "y").focus();
  });
  form.addEventListener("focusin", e => { if (e.target.type === "text") e.target.select(); });
  const fill = b => { ["d", "m", "y"].forEach(k => { inp(k).value = b ? b[k] : ""; });
    const p = b && b.p; inp("h").value = p && b.h != null ? b.h : ""; inp("mi").value = p && b.h != null ? String(b.mi).padStart(2, "0") : ""; inp("nt").checked = !!p && b.h == null; inp("h").disabled = inp("mi").disabled = inp("nt").checked;
    hand = !!p && !p.name; city = p && p.name ? p : null; inp("place").value = city ? city.name[lang()] : ""; inp("lat").value = hand ? p.lat : ""; inp("lon").value = hand ? p.lon : ""; if (hand && ![...inp("tz").options].some(o => o.value === p.tz)) inp("tz").append(new Option(p.tz, p.tz)); if (hand) inp("tz").value = p.tz;
    swap(hand); if (p && b.off != null) offPick = b.off; $("#extra").open = !!p; hint(); };
  function toForm(at) { goal = false; mode = ""; cur = mate = role = ""; dec = 0; $("#live").textContent = ""; if (S) tabs(); draw(); scrollTo({ top: 0, behavior: "instant" }); (at && at.focus ? at : inp("d")).focus({ preventScroll: !at || !at.name }); }
  $("#edit").addEventListener("click", toForm);
  $("#wipe").addEventListener("click", () => { setBirth(null); save(false); fill(null); $("#mine-date").textContent = $("#mine-at").textContent = $("#cusp-p").textContent = $("#h-cusp").textContent = ""; $("#trio").replaceChildren(); $("#notes").replaceChildren(); marks($("#arc"), null); toForm(); });

  // ===== Khởi động =====
  addEventListener("langchange", () => { drawn = null; if (errKey) say(errKey); swapText(); if (S) tabs(); draw(); });
  // Nút Back của trình duyệt quay về màn trước (kết quả <-> màn nhập, số/cung đã xem). Trạng thái chỉ là mã số/cung, không có ngày sinh, địa chỉ trang không đổi.
  let seen = null, restoring = false;
  const stateKey = () => [cur, mate, role, mode, sel].join("|");
  function sync() { const k = stateKey(); if (seen === null) history.replaceState({ nn: k }, ""); else if (!restoring && k !== seen) history.pushState({ nn: k }, ""); seen = k; }
  addEventListener("popstate", e => { if (!e.state || e.state.nn === undefined) return; restoring = true; try { const [c, m, r, v, k] = e.state.nn.split("|"); goal = false; sel = k || ""; mode = v || ""; cur = c; mate = m || ""; role = r || ""; dec = 0; if (S) tabs(); draw(); if (!cur) $("#live").textContent = ""; toTop(); } finally { restoring = false; } });
  let kept = null; try { kept = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { /* chưa có gì */ }
  if (kept && H.valid(kept.y, kept.m, kept.d)) { setBirth(kept); fill(kept); const [, , , v, k] = String((history.state || {}).nn || "").split("|"); if (v === "chart" && whole()) { mode = v; sel = k || ""; } else cur = mine().id; } else swap(false);
  draw(); load();
})();
