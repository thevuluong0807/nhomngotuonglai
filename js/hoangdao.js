// Trang Cung Hoàng Đạo: ngày sinh -> cung mặt trời (hoangdao-core.js), thêm giờ + nơi sinh -> Mặt Trăng, Cung Mọc (hoangdao-astro.js), hoặc mở thẳng một cung; so hai cung. Thanh #hnav giữ mọi lối đi giữa các chế độ (mode). Chữ giao diện: hoangdao-i18n.js.
// sessionStorage nntl_hoangdao = {d,m,y, p?:{id?,name?,lat,lon,tz}, h?,mi?, off?} (có p mà không có h = không rõ giờ; off = phút lệch UTC tự chọn), hoặc false sau khi bấm Xóa. Ngày sinh không vào URL, không gửi đi.
(function () {
  "use strict";
  const { $, $$, el, t } = nntl, H = HOANGDAO, A = HOANGDAO_ASTRO, ID = H.ID, D = document.documentElement, KEY = "nntl_hoangdao";
  const lang = () => D.lang === "en" ? "en" : "vi", F = (k, v) => t(k).replace(/\{(\w+)\}/g, (_, x) => v[x]);
  const form = $("#form"), inp = k => form.elements[k];
  let mode = "form";                                                                                  // form | read | all | pair; Back/Forward nhớ cùng cung đang xem
  let S, P, E, SKY = {}, R = {}, DC = {}, birth = null, cur = "", mate = "", role = "", dec = 0, errKey = null;      // role: "" (Mặt Trời / tra cứu) | "moon" | "rising"; dec: phần cung đang mở
  // Mặt Trời, Mặt Trăng, điểm Mọc của một ngày (giờ, nơi) sinh. Có giờ và nơi thì Mặt Trời cũng tính đúng lúc đó, hết mập mờ ngày giao cung.
  const spot = lon => ({ id: ID[A.signIndex(lon)], index: A.signIndex(lon), lon, cusp: false, other: null });
  function chart(b) {
    if (!b) return null; const sun = H.sign(b.y, b.m, b.d); if (!sun || !b.p) return sun && { sun };
    const noTime = b.h == null, wall = Date.UTC(b.y, b.m - 1, b.d, noTime ? 12 : b.h, noTime ? 0 : b.mi);
    const u = b.off != null ? { ms: wall - b.off * 6e4, offsetMin: b.off, status: "ok" } : A.localToUTC(b.y, b.m, b.d, noTime ? 12 : b.h, noTime ? 0 : b.mi, b.p.tz), J = A.jdOfMs(u.ms), moon = spot(A.moonLon(J)), out = { sun, moon, off: u.offsetMin, status: u.status };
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
  function pick(id, how, r) { mode = "read"; cur = id; role = r || ""; mate = ""; dec = 0; tabs(); draw(); if (how === "tab") $("#t-" + id).focus({ preventScroll: true }); if (how === "top") toTop(); }
  function toTop() { scrollTo({ top: 0, behavior: "instant" }); $({ form: "#h-intro", all: "#strip-h", pair: "#h-match" }[mode] || "#h-sign").focus({ preventScroll: true }); }
  // ===== Thanh điều hướng =====
  const GO = {
    me() { const m = mine(); if (m && S) pick(m.id, "top"); else toForm(); },
    all() { mode = "all"; cur = mate = role = ""; dec = 0; tabs(); draw(); toTop(); },
    pair() { const m = mine(); mode = "pair"; role = ""; dec = 0; if (m) { mate = cur && cur !== m.id ? cur : ""; cur = m.id; } draw(); toTop(); }      // đang đọc cung khác thì ghép luôn cung đó với cung của bạn
  };
  $("#hnav").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b && (S || b.dataset.go === "me")) GO[b.dataset.go](); });
  function nav() {
    const me = mine(), v = document.body.dataset.view, here = v === "form" ? (birth ? "" : "me") : v === "read" ? (role || me && (me.id === cur || me.other === cur) ? "me" : "all") : v;
    $$("#hnav [data-go]").forEach(b => { if (b.dataset.go === here) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    if (v === "form" && birth) $("#edit").setAttribute("aria-current", "page"); else $("#edit").removeAttribute("aria-current");
    $("#mine").hidden = $("#acts").hidden = !birth;
  }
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
    sync();
    const view = S ? mode : "form", on = view === "read", pair = view === "pair"; document.body.dataset.view = view;
    $("#intro").hidden = view !== "form"; $("#strip").hidden = !on && view !== "all"; $("#read").hidden = !on && !pair; $("#panel").hidden = !on; $("#match").hidden = !pair; $("#more").hidden = !S; nav();
    $("#strip-h").textContent = t(on ? "hd.strip.on" : "hd.strip");
    if (S && cur) document.body.dataset.el = S[cur].element; else delete document.body.dataset.el;
    if (birth) $("#mine-date").textContent = lang() === "en" ? new Date(Date.UTC(birth.y, birth.m - 1, birth.d)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }) : [birth.d, birth.m, birth.y].join("/");
    $("#mine-at").textContent = birth && birth.p ? [birth.h == null ? "" : String(birth.h).padStart(2, "0") + ":" + String(birth.mi).padStart(2, "0"), where(birth.p), utc(sky.off)].filter(Boolean).join(", ") : "";
    if (S) know(); if (on) { sign(); trio(); decan(); } if (pair) match();
    tell();
    const bar = $("#tabs"), sel = $("[aria-selected=true]", bar); if (sel) bar.scrollLeft = sel.offsetLeft - (bar.clientWidth - sel.offsetWidth) / 2;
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
    $("#core").textContent = ess[0]; $("#rest").textContent = ess.slice(1).join(" ");
    const four = { moon: ["home", "love"], rising: ["firstImpression", "style"] }[role] || ["love", "career", "friends", "money"];
    $("#quad").classList.toggle("two", !!role); $("#quad").replaceChildren(...four.map(k => { const a = el("article", k), p = el("p"); p.dataset.s = k; a.append(icon("icons", k), el("h3", "", t("hd.s." + k)), p); return a; }));
    $("#grow").hidden = !z.growth; $$("[data-s]").forEach(n => { n.textContent = z[n.dataset.s] ? z[n.dataset.s][l] : ""; });
    const o = role && sky[role], ns = !role ? [] : [sky.status !== "ok" && t("hd.n." + sky.status), o.polar && t("hd.n.polar"), o.edge && F("hd.n.edge", { o: nm(o.edge) })].filter(Boolean);
    $("#notes").hidden = !ns.length; $("#notes").replaceChildren(...ns.map(n => el("p", "", n)));
    $("#invite").hidden = !me || !!birth.p || !!role;
    const c = $("#cusp"); c.hidden = role ? !o.other : !(me && me.cusp && (isMe || isAlt));
    if (!c.hidden && role) { const y = nm(cur === o.id ? o.other : o.id); $("#h-cusp").textContent = F("hd.mcusp", { s: nm(o.from), o: nm(o.to) }); $("#cusp-p").textContent = F("hd.mcusp.p", { a: nm(o.from), b: nm(o.to) }); $("#cusp-go").textContent = F("hd.cusp.go", { o: y }); }
    else if (!c.hidden) { $("#h-cusp").textContent = t("hd.cusp"); const v = { s: nm(me.id), o: nm(me.other) }; $("#cusp-p").textContent = F("hd.cusp.p", v); $("#cusp-go").textContent = F(isMe ? "hd.cusp.go" : "hd.cusp.back", v); }
  }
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
    $("#dtabs").replaceChildren(...[1, 2, 3].map(k => { const b = btn(k === own ? "own" : "", ""); b.id = "dt-" + k; b.dataset.n = k; b.append(el("span", "n", t("hd.d." + k)), el("span", "dt", decDays(i, k))); if (k === own) b.append(el("span", "you", t("hd.d.you"))); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", k === n); b.setAttribute("aria-controls", "dread"); b.tabIndex = k === n ? 0 : -1; return b; }));
    const x = DC[cur + "-" + n]; $("#dread").hidden = !x; $("#dread").setAttribute("aria-labelledby", "dt-" + n); if (!x) return;
    $("#d-tag").textContent = x.tagline[l]; ["essence", "shows", "watch"].forEach(k => { $("#d-" + k).textContent = x[k] ? x[k][l] : ""; });
    const bit = (f, id, s) => { const e = el("span"); e.append(icon(f, id), s); return e; }; $("#d-rule").replaceChildren(bit("icons", x.chaldean.id, F("hd.d.ruler", { p: x.chaldean.name[l] })), bit("signs", x.sub.id, F("hd.d.sub", { s: nm(x.sub.id) })));
  }
  function setDec(n, focus) { dec = n; decan(); tell(); if (focus) $("#dt-" + n).focus({ preventScroll: true }); }
  $("#dtabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setDec(+b.dataset.n, true); });
  $("#dtabs").addEventListener("keydown", e => { const n = +e.target.closest("button").dataset.n, to = { ArrowRight: n % 3 + 1, ArrowLeft: (n + 1) % 3 + 1, Home: 1, End: 3 }[e.key]; if (to) { e.preventDefault(); setDec(to, true); } });
  $("#fan").addEventListener("click", e => { const g = e.target.closest(".part"); if (g) setDec(+g.dataset.n); });

  // ===== Hai cung =====
  const gap = (a, b) => { const d = Math.abs(ID.indexOf(a) - ID.indexOf(b)); return Math.min(d, 12 - d) * 30; };
  function match() {
    const l = lang(), v = { s: cur && nm(cur), o: mate && nm(mate) }, i = ID.indexOf(cur), j = ID.indexOf(mate), svg = mk("svg", { viewBox: "-216 -216 432 432" }), at = k => xy(k * 30, 174);
    svg.append(circ(210, "rim"), circ(204), circ(138), circ(204, "ticks"));
    if (mate) {
      const deg = gap(cur, mate), dir = ((j - i + 12) % 12) <= 6 ? 1 : 0, [ax, ay] = xy(i * 30, 112), [bx, by] = xy(j * 30, 112);
      if (deg) svg.append(mk("path", { class: "chord", pathLength: 1, d: "M" + at(i) + "L" + at(j) }), mk("path", { class: "ang", d: `M${ax} ${ay}A112 112 0 0 ${dir} ${bx} ${by}` }));
      else svg.append(mk("circle", { class: "chord", pathLength: 1, cx: at(i)[0], cy: at(i)[1], r: 32 }));
      const [tx, ty] = deg ? xy(dir ? i * 30 + deg / 2 : i * 30 - deg / 2, deg > 120 ? 66 : 20) : [0, 0];      // số độ nằm bên trong góc, không đè lên dây
      svg.append(mk("text", { class: "deg", x: tx, y: ty, dy: ".34em" }, deg + "°"));
    } else if (cur) svg.append(use("signs", cur, 0, 0, 92, "mid"), use("signs", "c-" + cur, 0, 0, 236, "back"));
    ID.forEach((id, k) => { const [x, y] = at(k); svg.append(mk("g", { class: "node" + (id === cur ? " me" : id === mate ? " mate" : ""), "data-id": id, "data-el": S[id].element }, mk("circle", { cx: x, cy: y, r: id === cur || id === mate ? 25 : 21 }), use("signs", id, x, y, 24, "gl"))); });
    $("#wheel-2").replaceChildren(svg);
    $("#match-p").textContent = cur ? F("hd.match.p", v) : t("hd.match.p0");
    $("#first").replaceChildren(...(cur ? [] : [new Option(t("hd.first.0"), "")]), ...ID.map(id => new Option(nm(id), id))); $("#first").value = cur;
    $("#mates").replaceChildren(...ID.map(id => { const b = btn("", "", () => setMate(id, true)); b.dataset.id = id; b.dataset.el = S[id].element; b.setAttribute("aria-pressed", id === mate); b.append(icon("signs", id, "gl"), el("span", "", nm(id))); return b; }));
    $("#pair").hidden = !mate; if (!mate) return;
    const p = P[cur + "|" + mate] || P[mate + "|" + cur], rel = p.rel[l];
    $("#pair-h").textContent = F("hd.pair.h", v); $("#pair-rel").textContent = rel[0].toUpperCase() + rel.slice(1);
    ["text", "spark", "friction", "tip"].forEach(k => { $("#pair-" + k).textContent = p[k][l]; });
    $("#pair-note").hidden = p.consensus !== "schools-differ"; $("#pair-go").hidden = mate === cur; $("#pair-go").textContent = F("hd.pair.go", v);
  }
  function setMate(id, focus) {
    if (!cur) { cur = id; draw(); $("#live").textContent = $("#match-p").textContent; if (focus) $(`#mates [data-id=${id}]`).focus({ preventScroll: true }); return; }
    mate = id; draw(); $("#live").textContent = $("#pair-h").textContent + ". " + $("#pair-rel").textContent;
    if (focus) $(`#mates [data-id=${id}]`).focus({ preventScroll: true });
    if (innerWidth <= 820) $("#wheel-2").scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth" });       // điện thoại: đưa bánh xe và lời đọc cặp vào tầm mắt
  }
  $("#wheel-2").addEventListener("click", e => { const g = e.target.closest(".node"); if (g) setMate(g.dataset.id); });
  $("#pair-go").addEventListener("click", () => pick(mate, "top"));
  $("#first").addEventListener("change", e => { cur = e.target.value; draw(); });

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
    let detail = null;
    if (cur && S) {
      const me = mine(), ctx = { page: "hoangdao", kind: "sign", id: cur, cusp: !!(me && me.cusp && (me.id === cur || me.other === cur)) }, n = mode === "read" && !role && (dec || me && me.id === cur && decOf(me.lon));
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
    say(null); setBirth(b); save(b); mode = "read"; cur = mine().id; mate = role = ""; dec = 0; if (!S) return;                         // dữ liệu chưa về: load() sẽ vẽ
    tabs(); draw(); $("#live").textContent = F("hd.live", { s: nm(cur) }); toTop();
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
  function toForm(at) { mode = "form"; cur = mate = role = ""; dec = 0; $("#live").textContent = ""; if (S) tabs(); draw(); scrollTo({ top: 0, behavior: "instant" }); (at && at.name ? at : inp("d")).focus({ preventScroll: !at || !at.name }); }
  $("#edit").addEventListener("click", toForm);
  $("#wipe").addEventListener("click", () => { setBirth(null); save(false); fill(null); $("#mine-date").textContent = $("#mine-at").textContent = $("#cusp-p").textContent = $("#h-cusp").textContent = ""; $("#trio").replaceChildren(); $("#notes").replaceChildren(); marks($("#arc"), null); toForm(); });

  // ===== Khởi động =====
  addEventListener("langchange", () => { if (errKey) say(errKey); swapText(); if (S) tabs(); draw(); });
  // Nút Back của trình duyệt quay về màn trước (kết quả <-> màn nhập, số/cung đã xem). Trạng thái chỉ là mã số/cung, không có ngày sinh, địa chỉ trang không đổi.
  let seen = null, restoring = false;
  const stateKey = () => mode + "|" + cur + "|" + mate + "|" + role;
  function sync() { const k = stateKey(); if (seen === null) history.replaceState({ nn: k }, ""); else if (!restoring && k !== seen) history.pushState({ nn: k }, ""); seen = k; }
  addEventListener("popstate", e => { if (!e.state || e.state.nn === undefined) return; restoring = true; try { const [v, c, m, r] = e.state.nn.split("|"); mode = v; cur = c || ""; mate = m || ""; role = r || ""; dec = 0; if (S) tabs(); draw(); if (!cur) $("#live").textContent = ""; toTop(); } finally { restoring = false; } });
  let kept = null; try { kept = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { /* chưa có gì */ }
  if (kept && H.valid(kept.y, kept.m, kept.d)) { setBirth(kept); mode = "read"; cur = mine().id; fill(kept); } else swap(false);
  draw(); load();
})();
