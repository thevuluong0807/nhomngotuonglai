// Trợ lý hỏi đáp dùng chung mọi trang: nút nổi + ngăn trượt. Tự chứa như feedback.js.
// Trang báo "đang xem gì" bằng: document.dispatchEvent(new CustomEvent("nntl:ctx",{detail:{label:"Thái Dương ở Mệnh",ctx:{page:"tuvi",kind:"star",id:"thai_duong",palace:"menh"}}}))
// Chỉ gửi mã mục + câu hỏi (+ đoạn chữ trên trang người dùng bôi đen); không gửi ngày giờ sinh hay tên. Lịch sử chỉ nằm trong sessionStorage.
(function () {
  var TX = {
    vi: { fab: "Hỏi trợ lý", h: "Trợ lý", close: "Đóng", ph: "Hỏi điều bạn chưa hiểu…", ask: "Hỏi", wait: "Đang nghĩ…", busy: "Trợ lý đang bận, bạn thử lại sau ít phút nhé.", err: "Trợ lý chưa trả lời được lúc này. Bạn thử lại sau nhé.", watching: "Đang xem", none: "Hỏi chung", clear: "Bỏ ngữ cảnh", note: "Đừng gõ ngày sinh hay thông tin cá nhân. Câu trả lời do máy soạn, chỉ để tham khảo.", quote: "Hỏi trợ lý về đoạn này", share: "Cho trợ lý xem lá số của tôi (chỉ các sao trong 12 cung; không gửi ngày sinh hay tên)", shareZ: "Cho trợ lý xem lá số của tôi (chỉ hành tinh, cung, nhà và góc chiếu; không gửi ngày giờ, nơi sinh hay tên)", shareK: "Cho trợ lý xem quẻ của tôi (chỉ mã quẻ và hào động; câu hỏi của bạn không bao giờ được gửi)", shareB: "Cho trợ lý xem bốn trụ của tôi (chỉ Can Chi bốn trụ; không gửi ngày giờ, nơi sinh, giới tính hay tên). Bốn trụ vẫn cho biết gần đúng ngày sinh, nên mặc định đang tắt.", empty: "Chọn một sao, một cung hay một lá bài, hoặc bôi đen một đoạn chữ trên trang rồi hỏi.", reset: "Xoá cuộc trò chuyện",
      chips: { star: ["Giải thích dễ hiểu hơn", "Cho ví dụ đời thường", "Cần để ý điều gì?"], palace: ["Tóm tắt cung này cho tôi", "Cho ví dụ đời thường", "Nên làm gì với cung này?"], sign: ["Cung này nói gì về tôi?", "Cho ví dụ đời thường", "Nên để ý điều gì?"], number: ["Số này nói gì về tôi?", "Cho ví dụ đời thường", "Nên để ý điều gì?"], card: ["Giải thích lá này dễ hiểu hơn", "Lá này nói gì về tình huống của tôi?", "Cho ví dụ đời thường"], none: ["Trang này dùng thế nào?", "Tử vi khác Tarot ra sao?"], mine: ["Tóm tắt lá số của tôi", "Cung Mệnh của tôi nói gì?", "Phân tích đầy đủ, gồm cả liên kết giữa các cung"], planet: ["Vị trí này nói gì về tôi?", "Cho ví dụ đời thường", "Nên để ý điều gì?"], batuItem: ["Mục này nói gì về tôi?", "Cho ví dụ đời thường", "Nên để ý điều gì?"], mineK: ["Quẻ này nói gì về việc tôi hỏi?", "Hào động nghĩa là gì?", "Tôi nên làm gì tiếp?"], mineB: ["Tóm tắt bốn trụ của tôi", "Nhật chủ của tôi mạnh hay yếu, cần gì?", "Đại Vận sắp tới có gì đáng để ý?"], mineZ: ["Tóm tắt lá số của tôi", "Mặt Trời, Mặt Trăng và Cung Mọc của tôi hợp nhau ra sao?", "Chuyện tình cảm và công việc nhìn từ lá số của tôi"] } },
    en: { fab: "Ask the guide", h: "Guide", close: "Close", ph: "Ask what you don't get yet…", ask: "Ask", wait: "Thinking…", busy: "The guide is busy, please try again in a few minutes.", err: "The guide can't answer right now. Please try again later.", watching: "Looking at", none: "General question", clear: "Clear context", note: "Please don't type birth dates or personal details. Answers are machine-written, for reference only.", quote: "Ask the guide about this", share: "Let the guide see my chart (only the stars in the 12 palaces; no birth date or name)", shareZ: "Let the guide see my chart (only planets, signs, houses and aspects; no birth date, time, place or name)", shareK: "Let the guide see my hexagram (only the hexagram and changing lines; your question is never sent)", shareB: "Let the guide see my four pillars (only the stems and branches; no birth date, time, place, sex or name). The pillars still reveal roughly when you were born, so this is off by default.", empty: "Pick a star, a palace or a card, or select some text on the page, then ask.", reset: "Clear chat",
      chips: { star: ["Explain more simply", "Give an everyday example", "What should I watch for?"], palace: ["Sum up this palace for me", "Give an everyday example", "What can I do about this palace?"], sign: ["What does this sign say about me?", "Give an everyday example", "What should I watch for?"], number: ["What does this number say about me?", "Give an everyday example", "What should I watch for?"], card: ["Explain this card more simply", "What does this card say about my situation?", "Give an everyday example"], none: ["How do I use this page?", "How does Tu Vi differ from Tarot?"], mine: ["Sum up my chart", "What does my life palace say?", "Full analysis, including links between palaces"], planet: ["What does this placement say about me?", "Give an everyday example", "What should I watch for?"], batuItem: ["What does this say about me?", "Give an everyday example", "What should I watch for?"], mineK: ["What does this hexagram say about my question?", "What do the changing lines mean?", "What should I do next?"], mineB: ["Sum up my four pillars", "Is my Day Master strong or weak, what does it need?", "What should I watch in the next luck cycle?"], mineZ: ["Sum up my chart", "How do my Sun, Moon and Rising work together?", "Love and work seen from my chart"] } }
  };
  var chart = null, en = document.documentElement.lang === "en", T = TX[en ? "en" : "vi"], on = null, cur = null, busy = false, hist = [];
  try { hist = JSON.parse(sessionStorage.getItem("nntl.chat") || "[]").slice(-12); } catch (x) {}
  function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x !== undefined) n.textContent = x; return n; }
  var fab = el("button", "as-fab"), panel = el("aside", "as-panel"), head = el("header", "as-head"), title = el("h2", "", ""), closeB = el("button", "as-x"), resetB = el("button", "as-reset");
  var ctxRow = el("div", "as-ctx"), ctxTxt = el("span"), ctxX = el("button", "as-ctx-x"), log = el("div", "as-log"), chips = el("div", "as-chips"), form = el("form", "as-form"), q = el("input"), go = el("button", "as-go"), note = el("p", "as-note");
  var pop = el("button", "as-pop"), shareRow = el("label", "as-share"), shareBox = el("input"), shareTxt = el("span");
  shareBox.type = "checkbox"; var SK = location.pathname.indexOf("/batu") === 0 ? "nntl.shareB" : "nntl.share"; shareBox.checked = SK === "nntl.shareB" ? sessionStorage.getItem(SK) === "1" : sessionStorage.getItem(SK) !== "0"; shareRow.append(shareBox, shareTxt); shareRow.hidden = true;
  shareBox.onchange = function () { try { sessionStorage.setItem(SK, shareBox.checked ? "1" : "0"); } catch (x) {} drawChips(); };
  fab.type = closeB.type = resetB.type = ctxX.type = go.type = pop.type = "button"; go.type = "submit";
  fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path d="M12 2l1.8 5.7L19.5 9l-5.7 1.8L12 16.5l-1.8-5.7L4.5 9l5.7-1.3z" fill="currentColor"/><path d="M19 15l.8 2.2 2.2.8-2.2.8L19 21l-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor"/></svg><span></span>';
  panel.setAttribute("role", "complementary"); panel.hidden = true; log.setAttribute("aria-live", "polite"); q.type = "text"; q.maxLength = 300; q.autocomplete = "off";
  head.append(title, resetB, closeB); ctxRow.append(ctxTxt, ctxX); form.append(q, go); panel.append(head, ctxRow, log, shareRow, chips, form, note);
  function relabel() {
    en = document.documentElement.lang === "en"; T = TX[en ? "en" : "vi"];
    fab.lastChild.textContent = T.fab; fab.setAttribute("aria-label", T.fab); title.textContent = T.h; closeB.textContent = "×"; closeB.setAttribute("aria-label", T.close);
    resetB.textContent = T.reset; ctxX.textContent = "×"; ctxX.setAttribute("aria-label", T.clear); q.placeholder = T.ph; q.setAttribute("aria-label", T.ph); go.textContent = T.ask; note.textContent = T.note; pop.textContent = T.quote; shareTxt.textContent = pageKind() === "hoangdao" ? T.shareZ : pageKind() === "batu" ? T.shareB : pageKind() === "kinhdich" ? T.shareK : T.share;
    drawCtx(); drawChips(); if (!hist.length) drawEmpty();
  }
  function kind() { if (!cur && chart && shareBox.checked) return pageKind() === "hoangdao" ? "mineZ" : pageKind() === "batu" ? "mineB" : pageKind() === "kinhdich" ? "mineK" : "mine"; return cur && cur.ctx ? (cur.ctx.page === "batu" || cur.ctx.page === "kinhdich" ? "batuItem" : cur.ctx.kind === "planet" ? "planet" : cur.ctx.page === "tarot" ? "card" : cur.ctx.page === "thanso" ? "number" : cur.ctx.page === "hoangdao" ? "sign" : cur.ctx.kind === "palace" ? "palace" : "star") : "none"; }
  function drawCtx() { ctxRow.hidden = !cur; if (cur) ctxTxt.textContent = T.watching + ": " + cur.label; }
  function drawChips() {
    chips.replaceChildren();
    T.chips[kind()].forEach(function (s) { var b = el("button", "as-chip", s); b.type = "button"; b.onclick = function () { ask(s); }; chips.append(b); });
  }
  function drawEmpty() { if (!hist.length) { log.replaceChildren(el("p", "as-empty", T.empty)); } }
  function add(role, text, cls) {
    var m = el("div", "as-msg " + role + (cls ? " " + cls : ""));
    String(text).split(/\n{2,}/).forEach(function (p) { m.append(el("p", "", p)); });
    var e = log.querySelector(".as-empty"); if (e) e.remove();
    log.append(m); log.scrollTop = log.scrollHeight; return m;
  }
  function save() { try { sessionStorage.setItem("nntl.chat", JSON.stringify(hist.slice(-12))); } catch (x) {} }
  function ask(text, sel) {
    text = String(text).trim(); if (text.length < 3 || busy) return;
    busy = true; go.disabled = true; q.value = "";
    add("me", (sel ? "“" + sel.slice(0, 80) + (sel.length > 80 ? "…" : "") + "” " : "") + text); hist.push({ r: "me", t: text });
    var w = add("ai", T.wait, "wait"), body = { q: text, lang: en ? "en" : "vi", ctx: cur ? cur.ctx : { page: pageKind() } };
    if (chart && shareBox.checked && (pageKind() === "tuvi" || pageKind() === "hoangdao" || pageKind() === "batu" || pageKind() === "kinhdich")) body.chart = chart;
    if (sel) body.sel = sel.slice(0, 240);
    fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { r: r, j: j }; }); })
      .then(function (x) { var ok = !!x.j.a; w.remove(); add("ai", ok ? x.j.a : T[x.r.status === 429 ? "busy" : "err"], ok ? "" : "err"); if (ok) { hist.push({ r: "ai", t: x.j.a }); save(); } })
      .catch(function () { w.remove(); add("ai", T.err, "err"); })
      .then(function () { busy = false; go.disabled = false; q.focus(); });
  }
  function pageKind() { var p = location.pathname; return p.indexOf("/tuvi") === 0 ? "tuvi" : p.indexOf("/tarot") === 0 ? "tarot" : p.indexOf("/thanso") === 0 ? "thanso" : p.indexOf("/hoangdao") === 0 ? "hoangdao" : p.indexOf("/batu") === 0 ? "batu" : p.indexOf("/kinhdich") === 0 ? "kinhdich" : "home"; }
  function openP() { panel.hidden = false; document.documentElement.classList.add("as-open"); fab.setAttribute("aria-expanded", "true"); q.focus({ preventScroll: true }); }
  function closeP() { panel.hidden = true; document.documentElement.classList.remove("as-open"); fab.setAttribute("aria-expanded", "false"); fab.focus({ preventScroll: true }); }
  fab.onclick = function () { panel.hidden ? openP() : closeP(); }; closeB.onclick = closeP;
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) closeP(); });
  resetB.onclick = function () { hist = []; save(); log.replaceChildren(); drawEmpty(); };
  ctxX.onclick = function () { cur = null; drawCtx(); drawChips(); };
  form.onsubmit = function (e) { e.preventDefault(); ask(q.value, panel.dataset.sel || ""); panel.dataset.sel = ""; };
  // Trang báo ngữ cảnh mới: chip ngữ cảnh đổi theo, không mở ngăn trượt.
  document.addEventListener("nntl:ctx", function (e) { var d = e.detail; cur = d && d.ctx ? { label: String(d.label || "").slice(0, 80), ctx: d.ctx } : null; drawCtx(); drawChips(); });
  // Lá số rút gọn do trang Tử vi báo; chỉ gửi khi người dùng để ô "cho trợ lý xem lá số" bật.
  document.addEventListener("nntl:chart", function (e) { chart = e.detail || null; shareRow.hidden = !chart; drawChips(); });
  // Bôi đen chữ trong nội dung trang -> nút nhỏ "Hỏi trợ lý về đoạn này".
  var main = document.querySelector("main") || document.body;
  document.addEventListener("selectionchange", function () {
    var s = getSelection(), t = s ? s.toString().replace(/\s+/g, " ").trim() : "";
    if (t.length < 4 || !s.rangeCount || panel.contains(s.anchorNode) || !main.contains(s.anchorNode) || s.anchorNode.parentElement.closest("input,textarea,.fb-dlg,[data-private]") || (s.focusNode && s.focusNode.parentElement && s.focusNode.parentElement.closest("[data-private]"))) { pop.hidden = true; return; }
    var r = s.getRangeAt(0).getBoundingClientRect(); pop.hidden = false; pop.dataset.t = t;
    pop.style.left = Math.max(8, Math.min(innerWidth - 170, r.left + r.width / 2 - 80)) + "px"; pop.style.top = Math.max(8, r.top - 40) + "px";
  });
  addEventListener("scroll", function () { pop.hidden = true; }, { passive: true });
  pop.onmousedown = function (e) { e.preventDefault(); };
  pop.onclick = function () { panel.dataset.sel = pop.dataset.t; pop.hidden = true; openP(); q.focus(); q.placeholder = T.ph; };
  pop.hidden = true;
  log.replaceChildren(); hist.forEach(function (h) { add(h.r, h.t); }); relabel();
  new MutationObserver(relabel).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  fetch("/api/chat", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { on = !!j.on; }, function () { on = false; }).then(function () {
    if (!on) return; document.body.append(fab, panel, pop);
    if (window.__nntlChart) document.dispatchEvent(new CustomEvent("nntl:chart", { detail: window.__nntlChart }));
    if (window.__nntlCtx) document.dispatchEvent(new CustomEvent("nntl:ctx", { detail: window.__nntlCtx }));
  });
  document.addEventListener("nntl:ctx", function (e) { window.__nntlCtx = e.detail; });
})();
