// Trang Tarot: chọn → hỏi → xáo/chọn lá → lật và đọc. Logic thuần ở tarot-core.js, chữ ở tarot-i18n.js.
// Lượt xem lưu ở sessionStorage (nntl_tarot_log); mỗi bước là một mục history: Back của trình duyệt, Esc, nút Quay lại và thanh bước đi chung một đường.
// Đã rút lá mà lùi lại = bỏ lượt đó (có hỏi), lượt mới xáo lại từ đầu; không có đường nào quay về chọn lại lá.
(function () {
  "use strict";
  var $ = nntl.$, $$ = nntl.$$, el = nntl.el, t = nntl.t, C = TarotCore, F = C.fill, D = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)"), slim = matchMedia("(max-width:760px)");
  var TOPICS = ["general", "love", "career", "money", "self"], IMG = "/assets/tarot/rws/", ICON = { general: "cards", love: "cup", career: "wand", money: "coin", self: "lantern", major: "cards", wands: "wand", cups: "cup", swords: "sword", pentacles: "coin" }, RATIO = 830 / 480;
  var byId = {}, ids = [], spreads = {}, order = [], cur = null, step = "setup";
  var ss = { get: function (k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* hết chỗ / bị chặn: chỉ mất phần xem lại */ } } };
  var FIRST = { topic: "general", spread: "life", mode: "timeline", own: false, q: "", rev: false }, S = Object.assign({}, FIRST, ss.get("nntl_tarot_setup")), log = [];
  var trail = [], at0 = 0, pass = false, mute = false, live = 0;      // vết các bước theo chỉ số history; live = id lượt vừa rút
  function lang() { return D.lang === "en" ? "en" : "vi"; }
  function nCards(n) { return n === 1 ? t("tr.n1") : F(t("tr.n"), { n: n }); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, still.matches ? 0 : ms); }); }
  function motion(node, frames, opt) { return still.matches || !node.animate ? null : node.animate(frames, opt); }
  function svg(tag, at, kids) { var e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (var k in at) e.setAttribute(k, at[k]); (kids || []).forEach(function (c) { e.append(c); }); return e; }

  // ===== Dữ liệu =====
  function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); }); }
  function load() {
    var note = $("#load"); note.hidden = false; note.textContent = t("tr.loading");
    var files = ["major", "wands", "cups", "swords", "pentacles"].map(function (s) { return json("/data/tarot/cards-" + s + ".json"); });
    return Promise.all([json("/data/tarot/spreads.json"), Promise.allSettled(files)]).then(function (r) {
      order = [];
      r[0].spreads.forEach(function (s) { spreads[s.id] = s; order.push(s.id); });
      r[1].forEach(function (x) { if (x.status === "fulfilled") x.value.forEach(function (c) { byId[c.id] = c; }); });
      ids = Object.keys(byId); if (ids.length < 13) throw new Error("thiếu lá");
      if (TOPICS.indexOf(S.topic) < 0) S.topic = "general";
      log = (ss.get("nntl_tarot_log") || []).filter(function (x) { return spreads[x.spread] && x.cards.every(function (c) { return byId[c.id]; }); });
      loadNote(); setupUI(); $("#to-ask").disabled = false;
      at0 = history.state && history.state.i || 0; trail[at0] = "setup"; history.replaceState({ step: "setup", i: at0 }, ""); show("setup", false);      // tải lại trang: về bước 1
    }).catch(function (e) {
      order = []; note.hidden = false; note.textContent = t("tr.err") + " "; console.warn("tarot:", e.message);
      var b = el("button", "btn ghost", t("tr.retry")); b.type = "button"; b.addEventListener("click", load); note.append(b);
    });
  }
  function loadNote() { var n = $("#load"); n.hidden = ids.length >= 78; n.textContent = F(t("tr.err.part"), { x: ids.length }); }

  // ===== Chuyển bước =====
  function show(s, focus) {
    step = s; document.body.dataset.step = s;
    $$(".step").forEach(function (n) { n.hidden = n.dataset.step !== s; });
    var past = true; $$("#phases li").forEach(function (li) { var me = li.dataset.for === s; if (me) { li.setAttribute("aria-current", "step"); past = false; } else li.removeAttribute("aria-current"); li.classList.toggle("done", past); $("button", li).disabled = !past || s === "table" && !live && li.dataset.for !== "setup"; });
    $("#back").hidden = $("#restart").hidden = s === "setup";
    if (s === "ask") askUI(); if (s === "deck") deckUI();
    logUI(); meta();
    if (focus !== false) { window.scrollTo({ top: 0, behavior: "instant" }); var h = $('.step[data-step="' + s + '"] :is(h1,h2)'); h.focus({ preventScroll: true }); }
  }
  function go(s, id) { at0++; trail.length = at0; trail.push(s); history.pushState({ step: s, id: id, i: at0 }, ""); if (s === "table") openReading(id, true); else show(s); }
  addEventListener("popstate", function (e) {
    if (!order.length) return; var st = e.state || {}, i = st.i || 0, s = st.step || "setup";
    if (mute) { mute = false; return; }
    if (dlg.open) dlg.close();
    if (!pass && atRisk()) { mute = true; history.go(at0 - i); ask(function () { leave(s === "table" ? "setup" : s); }); return; }      // trả lại chỗ cũ, hỏi, rồi mới đi
    pass = false; at0 = i; live = 0; if (s === "table" && !log.some(function (x) { return x.id === st.id; })) s = "setup"; trail[i] = s;
    if (s === "table") openReading(st.id); else show(s);
  });
  // Lùi về bước s. Có lá đã rút thì hỏi trước.
  function atRisk() { return step === "deck" && drawn.length > 0 || step === "table" && !!live; }
  function drop() { if (live) { log = log.filter(function (x) { return x.id !== live; }); saveLog(); live = 0; } drawn = []; run++; dealt++; }
  function ask(then) {
    if (!atRisk()) return then();
    ask.then = then; if (!sure.open) sure.showModal();
  }
  function leave(s) {
    drop(); for (var j = at0 - 1; j >= 0; j--) if (trail[j] === s) { pass = true; return history.go(j - at0); }
    go(s);
  }
  function back() { var L = ["setup", "ask", "deck", "table"], s = step === "table" && !live ? "setup" : L[L.indexOf(step) - 1]; if (s) ask(function () { leave(s); }); }
  var sure = $("#confirm");
  $("#c-no").addEventListener("click", function () { sure.close(); }); $("#c-yes").addEventListener("click", function () { sure.close(); ask.then(); });
  $("#back").addEventListener("click", back);
  $("#phases").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b && !b.disabled) { var s = b.parentNode.dataset.for; ask(function () { leave(s); }); } });
  $("#restart").addEventListener("click", function () {      // lượt đã đọc xong thì giữ trong danh sách; đang dở thì hỏi rồi bỏ
    function fresh() { S = Object.assign({}, FIRST); keep(); setupUI(); leave("setup"); }
    if (step === "table" && allOpen()) live = 0; ask(fresh);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !e.isComposing && !e.defaultPrevented && !$("dialog[open]")) { e.preventDefault(); back(); } });      // preventDefault: không để chính lần Esc này đóng luôn hộp hỏi vừa mở
  function meta() { $$("[data-meta]").forEach(function (n) { n.textContent = describe(S); }); $("#summary").textContent = describe(S); }
  function describe(r) { if (!spreads[r.spread]) return ""; var s = spreads[r.spread], m = s.modes && s.modes.filter(function (m) { return m.id === r.mode; })[0]; return [!s.topicLocked && t("tr.t." + r.topic), s.name[lang()], m && m.name[lang()]].filter(Boolean).join(" · "); }
  function keep() { ss.set("nntl_tarot_setup", S); }

  // ===== 1. Chủ đề + trải bài =====
  function radio(name, value, cls, kids) {
    var l = el("label", cls), i = el("input"); i.type = "radio"; i.name = name; i.value = value;
    i.addEventListener("change", function () { S[name] = value; if (name === "spread") S.own = true; if (name === "topic") offer(); keep(); picked(); });
    l.append(i); kids.forEach(function (k) { l.append(k); }); return l;
  }
  function diagram(id) {      // sơ đồ nhỏ dựng từ chính sơ đồ của bàn bài
    var L = C.LAYOUT[id], w = .78, h = 1.34, ry = 1.56, xs = L.d.map(function (p) { return p[0]; }), ys = L.d.map(function (p) { return p[1] * ry; });
    var x1 = Math.max.apply(0, xs), y1 = Math.max.apply(0, ys), pad = .12, vw = Math.max(x1 + w, 3.1) + pad * 2, vh = y1 + h + pad * 2;
    return svg("svg", { viewBox: [(x1 - vw) / 2, -h / 2 - pad, vw, vh].join(" "), "aria-hidden": "true", class: "dia" }, L.d.map(function (p, i) {
      var g = svg("rect", { x: xs[i] - w / 2, y: ys[i] - h / 2, width: w, height: h, rx: .09 }); if (i === L.cross) g.setAttribute("transform", "rotate(90 " + xs[i] + " " + ys[i] + ")"); g.style.setProperty("--i", i); return g;
    }));
  }
  function picked() { $$(".setup input[type=radio]").forEach(function (i) { i.checked = S[i.name] === i.value; }); $("#modes-box").hidden = !spreads[S.spread].modes; meta(); }
  // Chủ đề quyết định trải bài nào được bày ra (fitsTopics); trải bài gợi ý đứng đầu. Trải bài cũ không hợp chủ đề mới thì tự bỏ, chuyển về gợi ý.
  function offer() {
    C.settle(S, spreads); var best = C.RECO[S.topic][0], fit = order.filter(function (id) { return C.fits(spreads[id], S.topic); });
    $("#spreads").replaceChildren.apply($("#spreads"), [best].concat(fit.filter(function (id) { return id !== best; })).map(function (id) { return tile(id, id === best); }));
    $("#modes").replaceChildren.apply($("#modes"), spreads.three.modes.filter(function (m) { return C.fits(m, S.topic); }).map(function (m) { return radio("mode", m.id, "mode", [el("span", "", m.name[lang()])]); }));
  }
  function tile(id, best) {
    var s = spreads[id], tx = el("span", "s-text"), n = el("em", "", nCards(s.count)); if (best) n.prepend(el("i", "best", t("tr.best")), " ");
    tx.append(el("b", "", s.name[lang()]), el("small", "", t("tr.use." + id)), n); return radio("spread", id, best ? "spread reco" : "spread", [diagram(id), tx]);
  }
  function setupUI() {
    $("#topics").replaceChildren.apply($("#topics"), TOPICS.map(function (k) {
      return radio("topic", k, "topic", [svg("svg", { viewBox: "0 0 48 48", "aria-hidden": "true" }, [svg("use", { href: "/assets/tarot/icons.svg#" + ICON[k] })]), el("span", "", t("tr.t." + k))]);
    }));
    offer(); picked();
  }
  $("#to-ask").addEventListener("click", function () { go("ask"); });

  // ===== 2. Câu hỏi =====
  var q = $("#q");
  function askUI() {
    q.value = S.q; $("#rev").checked = S.rev;
    $("#chips").replaceChildren.apply($("#chips"), t("tr.q." + S.topic).map(function (s) { return chip(s); })); notes();
  }
  function chip(s) { var b = el("button", "chip", s); b.type = "button"; b.addEventListener("click", function () { q.value = s; typed(); q.focus(); }); return b; }
  function notes() {
    var box = $("#q-note"), k = C.checkQuestion(q.value), out = [], p; $("#q-n").textContent = q.value.length + "/140";
    function add(cls, txt, sug) { p = el("div", cls); p.append(el("p", "", txt)); if (sug) p.append(chip(sug)); out.push(p); }
    if (k.crisis) add("care", t("tr.crisis"));
    else if (k.third) add("hint", t("tr.note.third"), t("tr.note.third.q"));
    else if (k.closed) add("hint", t("tr.note.closed"), t("tr.note.closed.q"));
    if (!k.crisis && q.value.trim() && log.some(function (x) { return C.norm(x.q) === C.norm(q.value); })) add("hint", t("tr.note.again"));
    var sig = JSON.stringify([k, out.length, lang()]); if (box.dataset.sig === sig) return;      // khỏi đọc lại cùng một lời nhắc mỗi lần gõ
    box.dataset.sig = sig; box.replaceChildren.apply(box, out);
  }
  function typed() { S.q = q.value.replace(/\s+/g, " ").slice(0, 140); keep(); $("#q-n").textContent = q.value.length + "/140"; clearTimeout(typed.h); typed.h = setTimeout(notes, 350); }
  q.addEventListener("input", typed);
  q.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); $("#ask-form").requestSubmit(); } });
  $("#rev").addEventListener("change", function () { S.rev = this.checked; keep(); });
  $("#ask-form").addEventListener("submit", function (e) { e.preventDefault(); S.q = q.value.replace(/\s+/g, " ").trim(); keep(); go("deck"); });
  

  // ===== 3. Bàn bài =====
  var pack = $("#pack"), felt = $("#felt"), stage = $("#stage"), deck = [], els = [], mode = "", drawn = [], need = 0, G = {}, run = 0;
  function geom() {
    var W = stage.clientWidth, n = ids.length, sw = slim.matches, cw = sw ? 92 : Math.max(96, Math.min(132, W * .1)), H = cw * RATIO;
    var span = sw ? n * 25 : Math.min(W - cw - 60, 1060), A = sw ? .13 : .4;
    G = { W: W, cw: cw, H: H, A: A, R: span / 2 / Math.sin(A), F: sw ? span + cw + 48 : W, top: sw ? 34 : 40, h: H + (sw ? 100 : 170) };
    G.mid = (G.h - H) / 2 - 8;
    stage.style.setProperty("--cw", cw + "px"); stage.style.height = G.h + "px"; pack.style.width = G.F + "px"; pack.style.height = G.h + "px"; felt.scrollLeft = (G.F - W) / 2;
  }
  function put(i, x, y, r) { els[i].style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + r.toFixed(2) + "deg)"; }
  function stackAt(i) { put(i, -i * .1, G.mid - i * .22, 0); }
  function fanAt(i) { var a = els.length > 1 ? (i / (els.length - 1) * 2 - 1) * G.A : 0; put(i, G.R * Math.sin(a), G.top + G.R * (1 - Math.cos(a)), a * 180 / Math.PI); }
  function deckUI() {
    run++; deck = C.shuffle(ids.slice()); drawn = []; need = C.positions(spreads[S.spread], S.mode).length; mode = "fresh"; W.on = false;
    stage.className = "stage"; pack.replaceChildren(); els = ids.map(function (_, i) { var b = el("button", "pk"); b.type = "button"; b.tabIndex = -1; b.disabled = true; b.append(el("i")); pack.append(b); return b; });
    geom(); els.forEach(function (_, i) { stackAt(i); });
    $("#tray").replaceChildren.apply($("#tray"), Array.from({ length: need }, function () { return el("li"); }));
    deckText();
    motion(pack, [{ transform: "translateY(60px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 700, easing: "cubic-bezier(.22,.8,.2,1)" });
  }
  function deckText() {
    var picking = mode === "fan" || mode === "done", ps = C.positions(spreads[S.spread], S.mode), k = drawn.length;
    $("#h-deck").textContent = picking ? F(t("tr.pick.h"), { n: nCards(need) }) : t("tr.deck.h");
    $("#deck-sub").textContent = picking ? (k ? F(t("tr.picked"), { i: k, n: need, p: C.posLabel(ps[k - 1], Date.now(), lang()) }) : t(slim.matches ? "tr.pick.psw" : "tr.pick.p")) : t(mode === "ready" ? "tr.deck.p2" : "tr.deck.p");
    $("#shuffle").textContent = t(mode === "ready" ? "tr.more" : "tr.shuffle"); $("#shuffle").classList.toggle("ghost", mode === "ready");
    $("#shuffle").hidden = picking; $("#cut").hidden = $("#fan").hidden = mode !== "ready"; $("#auto").hidden = mode !== "fan"; $("#tray").classList.toggle("on", picking);
    pack.setAttribute("aria-label", picking ? t("tr.pick.fan") : t("tr.h1"));
    els.forEach(function (b, i) { b.setAttribute("aria-label", F(t("tr.pick.card"), { i: i + 1, n: els.length })); });
  }

  // Xáo: giữ nút thì bài toả ra xoay vòng trên bàn, thả thì tụ về. Mỗi nửa giây xáo lại thật một lần.
  var W = { on: false, a: 0, t: 0, last: 0, until: 0, held: false, seed: [] };
  function hold() {
    if (mode !== "fresh" && mode !== "ready") return;
    C.shuffle(deck); if (still.matches) { mode = "ready"; deckText(); return; }
    W.held = true; W.until = performance.now() + 950; if (W.on) return;
    W.on = true; W.a = 0; W.t = 0; W.last = performance.now(); W.id = run; stage.classList.remove("glide"); stage.classList.add("mixing");
    W.seed = els.map(function (_, i) { return { p: i * 2.399, r: .35 + .65 * ((i * .618) % 1), s: .75 + .5 * ((i * .381) % 1), tw: (i % 2 ? 1 : -1) * (40 + i % 7 * 22) }; });
    requestAnimationFrame(mix);
  }
  function release() { W.held = false; }
  function mix(now) {
    if (W.id !== run || step !== "deck") { W.on = false; return; }
    var dt = Math.min(.05, Math.max(0, (now - W.last) / 1000)), go = W.held || now < W.until; W.last = now; W.t += dt; W.a += ((go ? 1 : 0) - W.a) * (1 - Math.exp(-dt * (go ? 3.4 : 6)));
    if (Math.floor(W.t * 2) !== Math.floor((W.t - dt) * 2)) C.shuffle(deck);
    var rx = Math.min(G.W / 2 - G.cw * .85, 340), ry = G.h * .13, from = els.length - (slim.matches ? 34 : 48);
    // Chỉ 48 lá trên cùng (34 trên điện thoại) bay, phần còn lại nằm yên giữa bàn: 60fps cả khi không có GPU. Số 48 khớp với will-change trong tarot.css
    for (var i = from; i < els.length; i++) { var s = W.seed[i], a = s.p + W.t * 2.3 * s.s; put(i, W.a * rx * s.r * Math.cos(a) - i * .1 * (1 - W.a), G.mid + W.a * ry * s.r * Math.sin(a) - i * .22 * (1 - W.a), W.a * s.tw * Math.sin(a * .5)); }
    if (go || W.a > .004) return requestAnimationFrame(mix);
    W.on = false; stage.classList.remove("mixing"); els.forEach(function (_, i) { stackAt(i); }); mode = "ready"; deckText();
  }
  var sb = $("#shuffle");
  sb.addEventListener("pointerdown", function (e) { if (e.button) return; try { sb.setPointerCapture(e.pointerId); } catch (x) { /* con trỏ giả lập */ } hold(); });
  ["pointerup", "pointercancel", "blur"].forEach(function (n) { sb.addEventListener(n, release); });
  sb.addEventListener("click", function (e) { if (e.detail === 0) { hold(); release(); } });      // bàn phím / trình đọc màn hình
  sb.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  $("#cut").addEventListener("click", async function () {
    if (mode !== "ready" || W.on) return; mode = "cutting"; var id = run, n = els.length, k = 20 + C.rnd(Math.max(1, n - 40)); deck = deck.slice(k).concat(deck.slice(0, k));
    if (!still.matches) {
      stage.classList.add("glide"); var h = n >> 1, i;
      for (i = h; i < n; i++) put(i, G.cw * .72, G.mid - 14 - (i - h) * .22, 5); for (i = 0; i < h; i++) put(i, -G.cw * .72, G.mid - i * .22, -3);
      await wait(520); if (id !== run) return; for (i = 0; i < h; i++) { els[i].style.zIndex = 2; put(i, 0, G.mid - 26 - i * .22, 0); }
      await wait(300); if (id !== run) return; for (i = h; i < n; i++) put(i, 0, G.mid, 0);
      await wait(460); if (id !== run) return; stage.classList.remove("glide"); els.forEach(function (b, i) { b.style.zIndex = ""; stackAt(i); });
    }
    mode = "ready"; deckText();
  });

  $("#fan").addEventListener("click", function () {
    if (mode !== "ready" || W.on) return; mode = "fan"; stage.classList.add("glide", "fanned");
    els.forEach(function (b, i) { b.disabled = false; b.style.transitionDelay = i * 7 + "ms"; fanAt(i); });
    setTimeout(function () { els.forEach(function (b) { b.style.transitionDelay = ""; }); }, still.matches ? 0 : 1300);
    deckText(); roam(els.length >> 1); els[els.length >> 1].focus({ preventScroll: true });
  });
  var at = 0;
  function roam(i) { if (els[at]) els[at].tabIndex = -1; at = i; els[at].tabIndex = 0; }
  function seek(i, d) { for (; i >= 0 && i < els.length; i += d) if (!els[i].disabled) return i; return -1; }
  pack.addEventListener("keydown", function (e) {
    var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], i = d ? seek(at + d, d) : e.key === "Home" ? seek(0, 1) : e.key === "End" ? seek(els.length - 1, -1) : -2;
    if (i === -2) return; e.preventDefault(); if (i >= 0) { roam(i); els[i].focus({ preventScroll: !slim.matches }); }
  });
  pack.addEventListener("click", function (e) { var b = e.target.closest(".pk"); if (b) pick(els.indexOf(b)); });
  $("#auto").addEventListener("click", async function () {
    var id = run; this.hidden = true; while (mode === "fan" && id === run) { var free = els.map(function (b, i) { return i; }).filter(function (i) { return !els[i].disabled; }); pick(free[C.rnd(free.length)]); await wait(need > 7 ? 130 : 220); }
  });
  function pick(i) {      // vị trí chạm chỉ trỏ vào bộ đã xáo
    var b = els[i]; if (mode !== "fan" || !b || b.disabled) return;
    var a = b.firstChild.getBoundingClientRect(), slot = $("#tray").children[drawn.length], z = slot.getBoundingClientRect(), id = run, had = document.activeElement === b;
    drawn.push(deck[i]); b.disabled = true; b.classList.add("gone");
    var fly = motion(slot, [{ transform: "none" }, { transform: "scale(1.25)" }, { transform: "none" }], { duration: 380, delay: 460 });
    if (fly) {
      var g = el("i", "ghost-card"); g.style.width = G.cw + "px"; g.style.left = z.left + z.width / 2 - G.cw / 2 + "px"; g.style.top = z.top + z.height / 2 - G.H / 2 + "px"; document.body.append(g);
      var dx = a.left + a.width / 2 - z.left - z.width / 2, dy = a.top + a.height / 2 - z.top - z.height / 2, sc = z.width / G.cw;
      motion(g, [{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "translate(" + dx * .7 + "px," + (dy * .6 - 60) + "px) scale(1.06) rotate(" + (dx > 0 ? 8 : -8) + "deg)", offset: .4 }, { transform: "scale(" + sc + ")" }], { duration: 560, easing: "cubic-bezier(.4,.1,.2,1)" }).onfinish = function () { g.remove(); slot.classList.add("full"); };
    } else slot.classList.add("full");
    if (drawn.length < need) { deckText(); var n = seek(i, 1); if (n < 0) n = seek(i, -1); roam(n); if (had) els[n].focus({ preventScroll: true }); return; }
    mode = "done"; deckText(); stage.classList.add("over"); wait(950).then(function () { if (id === run && step === "deck") deal(); });
  }
  function deal() {
    var ts = Date.now(), r = { id: ts, ts: ts, topic: S.topic, spread: S.spread, mode: S.mode, q: S.q, rev: S.rev, open: [], cards: drawn.map(function (id) { return { id: id, rev: S.rev && C.rnd(3) === 0 }; }) };
    log.unshift(r); log = log.slice(0, 20); saveLog(); live = ts; go("table", ts);      // ponytail: giữ 20 lượt gần nhất là đủ cho một phiên
  }
  function saveLog() { ss.set("nntl_tarot_log", log); }

  // ===== 4. Lật bài =====
  var spots = $("#spots"), reading = $("#reading"), readBtn = $("#read"), dealt = 0;
  function openReading(id, fresh) { cur = log.filter(function (x) { return x.id === id; })[0]; dealt++; show("table"); board(); place(); if (fresh) dealIn(); tableText(); if (allOpen()) render(); else reading.hidden = true; }
  function allOpen() { return cur.open.length === cur.cards.length; }
  function posOf(i) { return C.positions(spreads[cur.spread], cur.mode)[i]; }
  function nameOf(i) { var x = cur.cards[i]; return byId[x.id].name[lang()] + (x.rev ? " (" + t("tr.reversed") + ")" : ""); }
  function board() {
    spots.replaceChildren.apply(spots, cur.cards.map(function (x, i) {
      var s = el("div", "spot"), b = el("button", "tc"), f = el("span", "flip"), im = el("img"), lab = el("p", "lab"), c = byId[x.id];
      b.type = "button"; im.alt = ""; im.src = IMG + x.id + ".webp"; im.decoding = "async"; if (x.rev) im.className = "rev";
      s.dataset.el = c.element || "major"; s.classList.toggle("cross", C.LAYOUT[cur.spread].cross === i); s.classList.toggle("open", cur.open.indexOf(i) >= 0);
      var back = el("span", "back"), front = el("span", "front"); front.append(im); f.append(back, front); b.append(f); s.append(b, lab);
      b.addEventListener("click", function () { if (s.classList.contains("open")) detail(i); else flip(i); }); return s;
    })); labels();
  }
  function labels() {
    $$(".spot", spots).forEach(function (s, i) {
      var p = C.posLabel(posOf(i), cur.ts, lang()), up = s.classList.contains("open"), l = $(".lab", s); l.replaceChildren(el("b", "", String(i + 1)), " " + p);
      $(".tc", s).setAttribute("aria-label", F(t(up ? "tr.card.up" : "tr.card.down"), { i: i + 1, p: p, c: nameOf(i) }));
    });
  }
  function place() {
    var n = slim.matches, L = C.layout(cur.spread, n), W = spots.clientWidth, xs = L.map(function (p) { return p[0]; }), ys = L.map(function (p) { return p[1]; }), cols = Math.max.apply(0, xs), rows = Math.max.apply(0, ys);
    var gap = n ? 8 : 26, lab = n ? 42 : 40, max = cur.cards.length === 1 ? 230 : cur.cards.length === 3 ? 180 : 150;
    var cw = Math.min(max, (W - gap * cols) / (cols + 1), Math.max(n ? 130 : 108, ((innerHeight - 290) / (rows + 1) - lab) / RATIO)), ux = cw + gap, H = cw * RATIO, uy = H + lab, ox = (W - cols * ux) / 2;
    spots.style.setProperty("--cw", cw.toFixed(1) + "px"); spots.style.height = rows * uy + H + lab + "px";
    [].forEach.call(spots.children, function (s, i) { s.style.left = ox + L[i][0] * ux - cw / 2 + "px"; s.style.top = L[i][1] * uy + "px"; });
  }
  function dealIn() {
    var w = spots.getBoundingClientRect(); [].forEach.call(spots.children, function (s, i) {
      var r = s.getBoundingClientRect(); motion(s, [{ transform: "translate(" + (w.left + w.width / 2 - r.left - r.width / 2) + "px," + (w.top - r.top - 160) + "px) rotate(" + (i % 2 ? 14 : -14) + "deg)", opacity: 0 }, { opacity: 1, offset: .4 }, { transform: "none", opacity: 1 }], { duration: 760, delay: i * 85, easing: "cubic-bezier(.2,.75,.2,1)", fill: "backwards" });
    });
  }
  function flip(i) {
    if (cur.open.indexOf(i) >= 0) return; cur.open.push(i); saveLog(); spots.children[i].classList.add("open"); labels();
    if (allOpen()) { tableText(); render(); }
  }
  function tableText() {
    var a = allOpen(); $("#h-table").textContent = t(a ? "tr.table.h2" : "tr.table.h"); readBtn.textContent = t(a ? "tr.read" : "tr.openall"); $("#table-sub").textContent = t(a ? "tr.table.p2" : "tr.table.p");
    $("#table-meta").textContent = describe(cur); $("#asked").textContent = cur.q ? "“" + cur.q + "”" : ""; $("#asked").hidden = !cur.q;
  }
  readBtn.addEventListener("click", async function () {
    var id = dealt, any = false; for (var i = 0; i < cur.cards.length; i++) if (cur.open.indexOf(i) < 0) { any = true; flip(i); await wait(170); if (id !== dealt || step !== "table") return; }
    if (any) { await wait(650); if (id !== dealt || step !== "table") return; }
    reading.scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" }); $("#h-read").focus({ preventScroll: true });
  });

  // ===== Xem kỹ một lá =====
  var dlg = $("#detail"), dn = 0;
  function para(box, head, txt, cls) { if (!txt) return; var d = el("div", cls || "d-row"); d.append(el("h4", "", head), el("p", "", txt)); box.append(d); }
  // Báo cho trợ lý (js/assistant.js) đang xem lá nào; chỉ gồm mã lá, xuôi/ngược, tên vị trí, chủ đề. Không gửi câu hỏi riêng.
  function tell(label, c) { c.page = "tarot"; c.topic = cur.topic; document.dispatchEvent(new CustomEvent("nntl:ctx", { detail: { label: label, ctx: c } })); }
  function opened(skip) { return cur.open.filter(function (j) { return j !== skip; }).slice(0, 9).map(function (j) { return cur.cards[j].id + (cur.cards[j].rev ? "r" : ""); }); }
  function detail(i) {
    dn = i; var x = cur.cards[i], c = byId[x.id], l = lang(), o = x.rev ? "rev" : "up", b = $("#d-text"), p = posOf(i), im = $("#d-img");
    im.src = IMG + x.id + ".webp"; im.className = x.rev ? "rev" : ""; dlg.dataset.el = c.element || "major";
    b.replaceChildren(el("p", "meta", C.posLabel(p, cur.ts, l) + " · " + C.posPrompt(p, l, t))); var h = el("h3", "", nameOf(i)); h.id = "d-name";
    var ks = el("ul", "kws"); c.keywords[o][l].forEach(function (k) { ks.append(el("li", "", k)); }); b.append(h, ks, el("p", "d-sum", c.summary[o][l])); if (c.explain && c.explain[o]) para(b, t("tr.p.explain"), c.explain[o][l]);
    var k = c.topics[p.lens] ? p.lens : cur.topic; if (k !== "general") para(b, t("tr.t." + k), c.topics[k][o][l]);
    var two = el("div", "d-two"); para(two, t("tr.d.light"), c.light[l]); para(two, t("tr.d.shadow"), c.shadow[l]); b.append(two);
    para(b, t("tr.d.caution"), c.caution[l], "d-row care-row"); para(b, t("tr.d.advice"), c.advice[o][l]);
    if (c.court) { two = el("div", "d-two"); para(two, t("tr.d.person"), c.court.asPerson[l]); para(two, t("tr.d.aspect"), c.court.asAspect[l]); b.append(two); }
    if (c.notes) para(b, t("tr.d.notes"), c.notes[l], "d-row fine");
    $("#d-prev").disabled = near(-1) < 0; $("#d-next").disabled = near(1) < 0; b.scrollTop = 0;
    tell(C.posLabel(p, cur.ts, l) + ": " + nameOf(i), { kind: "card", id: x.id, rev: !!x.rev, pos: C.posLabel(p, cur.ts, "en"), cards: opened(i) });
    if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; $("#d-text").focus({ preventScroll: true });
  }
  function near(d) { for (var i = dn + d; i >= 0 && i < cur.cards.length; i += d) if (cur.open.indexOf(i) >= 0) return i; return -1; }
  function turn(d) { var i = near(d); if (i < 0) return; detail(i); motion($(".d-art"), [{ transform: "translateX(" + d * 40 + "px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, easing: "ease-out" }); }
  $("#d-prev").addEventListener("click", function () { turn(-1); }); $("#d-next").addEventListener("click", function () { turn(1); });
  $("#d-close").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") turn(-1); if (e.key === "ArrowRight") turn(1); });

  // ===== 5. Luận giải =====
  function thumb(x) { var b = el("button", "th"), f = el("span", "cf"), im = el("img"); b.type = "button"; im.loading = "lazy"; im.alt = ""; im.width = 480; im.height = 830; im.src = IMG + x.card.id + ".webp"; if (x.rev) im.className = "rev"; f.append(im); b.append(f); b.setAttribute("aria-label", nameOf(x.i)); b.addEventListener("click", function () { detail(x.i); }); return b; }
  function lines(arr, head) { var u = el("ul", "says"); arr.forEach(function (x) { var li = el("li"); li.append(el("b", "", head ? F(head, { c: nameOf(x.item.i), p: x.item.label }) : nameOf(x.item.i)), el("p", "", x.text)); u.append(li); }); return u; }
  function part(cls, title, texts) { var s = el("section", cls); s.append(el("h3", "", title)); texts.forEach(function (x) { s.append(el("p", "", x)); }); return s; }
  function render() {
    if (cur.open.length) tell(t("tr.r.h"), { kind: "reading", cards: opened(-1) });
    var h = el("h2", "", t("tr.r.h")); h.id = "h-read"; h.tabIndex = -1; reading.replaceChildren(h);
    if (C.checkQuestion(cur.q).crisis) { var cr = el("div", "care"); cr.append(el("p", "", t("tr.crisis"))); reading.append(cr); }
    var l = lang(), r = C.compose(cur, spreads[cur.spread], byId, l, t), list = el("ol", "items"), cards = part("cards", t("tr.r.cards"), []);
    r.items.forEach(function (x) {
      var li = el("li"), d = el("div"), h4 = el("h4"); h4.append(el("span", "", x.label), nameOf(x.i)); d.append(h4, el("p", "prompt", x.prompt));
      x.parts.forEach(function (p) { var q = el("p", "p-" + p[0]); q.append(el("b", "", F(t("tr.p." + p[0]), { t: p[2] && t("tr.in." + p[2]) })), " " + p[1]); d.append(q); }); li.append(thumb(x), d); list.append(li);
    }); cards.append(list);
    var pat = part("pat", t("tr.r.pat"), r.patterns), tl = el("dl", "tally");
    if (r.items.length > 2) { ["major"].concat(C.SUITS).forEach(function (k) { var g = el("div"); if (!r.tally[k]) g.className = "nil"; g.append(svg("svg", { viewBox: "0 0 48 48", "aria-hidden": "true" }, [svg("use", { href: "/assets/tarot/icons.svg#" + ICON[k] })]), el("dt", "", t(k === "major" ? "tr.major" : "tr.suit." + k)), el("dd", "", String(r.tally[k]))); tl.append(g); }); $("h3", pat).after(tl); }
    var gl = el("details", "gloss"), dl = el("dl"); t("tr.g").forEach(function (g) { var d = el("div"); d.append(el("dt", "", g[0]), el("dd", "", g[1])); dl.append(d); }); gl.append(el("summary", "", t("tr.g.h")), dl); pat.append(gl);
    var two = el("div", "two"), care = part("care-box", t("tr.r.care"), [r.careLead]), act = part("act-box", t("tr.r.act"), [t("tr.act.p")]), N = 3; care.append(lines(r.cautions.slice(0, N)));
    if (r.cautions.length > N) { var de = el("details"); de.append(el("summary", "", F(t("tr.r.more"), { n: r.cautions.length - N })), lines(r.cautions.slice(N))); care.append(de); }
    act.append(lines(r.actions, t("tr.act.from"))); two.append(care, act);
    var row = el("div", "row"), again = el("button", "btn", t("tr.again")), ch = el("button", "btn ghost", t("tr.other")); again.type = ch.type = "button";
    again.addEventListener("click", function () { live = 0; S.q = ""; S.topic = cur.topic; S.own = true; S.spread = cur.spread; S.mode = cur.mode; setupUI(); go("ask"); }); ch.addEventListener("click", function () { live = 0; S.q = ""; keep(); setupUI(); go("setup"); }); row.append(ch, again);
    reading.append(part("opening", t("tr.r.open"), r.open), cards); if (r.links.length) reading.append(part("links", t("tr.r.link"), r.links)); reading.append(pat, two, el("p", "end", t("tr.r.end")), row); reading.hidden = false; logUI();
  }

  // ===== 6. Đã xem trong phiên =====
  function logUI() {
    var others = log.filter(function (x) { return !(step === "table" && cur && x.id === cur.id); }); $("#log").hidden = !(step === "setup" || step === "table" && cur && allOpen()) || !others.length;
    $("#log-list").replaceChildren.apply($("#log-list"), others.map(function (x) {
      var li = el("li"), b = el("button"), im = el("span", "mini"), tx = el("span"); b.type = "button";
      x.cards.slice(0, 3).forEach(function (c, i) { var m = el("img"); m.alt = ""; m.loading = "lazy"; m.src = x.open.indexOf(i) >= 0 ? IMG + c.id + ".webp" : "/assets/" + D.dataset.theme + "/tarot-back.webp"; if (c.rev && x.open.indexOf(i) >= 0) m.className = "rev"; im.append(m); });
      tx.append(el("b", "", x.q || t("tr.noq")), el("small", "", describe(x) + " · " + new Date(x.ts).toLocaleTimeString(lang(), { hour: "2-digit", minute: "2-digit" }))); b.append(im, tx);
      b.addEventListener("click", function () { live = 0; go("table", x.id); }); li.append(b); return li;
    }));
  }

  // ===== Đổi ngôn ngữ / cỡ màn / giao diện =====
  addEventListener("langchange", function () {
    if (!order.length) return load(); loadNote(); setupUI(); meta(); logUI();
    if (step === "ask") askUI(); if (step === "deck") deckText();
    if (step === "table") { labels(); tableText(); if (allOpen()) render(); if (dlg.open) detail(dn); }
  });
  addEventListener("themechange", logUI);
  var rz, rw = innerWidth; addEventListener("resize", function () {      // thanh địa chỉ di động co giãn chỉ đổi chiều cao: bỏ qua
    if (innerWidth === rw) return; rw = innerWidth; clearTimeout(rz); rz = setTimeout(function () {
      if (step === "table") place(); if (step === "deck" && !W.on && els.length) { geom(); els.forEach(function (_, i) { (mode === "fan" || mode === "done" ? fanAt : stackAt)(i); }); }
    }, 120);
  });
  load();
})();
