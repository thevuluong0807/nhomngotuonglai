// Nút góp ý nổi + hộp thoại. Tự chứa: không phụ thuộc i18n của từng trang.
(function () {
  var en, T;
  var TX = { en: { btn: "Feedback", title: "Send feedback", kind: "Type", k: { idea: "Idea", bug: "Something is broken", content: "A reading seems off", other: "Other" }, ph: "Tell us what you saw or what you would like (5–1000 characters). Please do not include personal details.", send: "Send", cancel: "Close", ok: "Thank you — received.", bad: "Could not send. Try again later.", rate: "Too many messages for now. Try again later.", short: "Please write at least 5 characters." },
  vi: { btn: "Góp ý", title: "Gửi góp ý", kind: "Loại", k: { idea: "Ý tưởng", bug: "Lỗi hiển thị / hoạt động", content: "Nội dung luận giải chưa ổn", other: "Khác" }, ph: "Bạn thấy gì hoặc muốn gì (5–1000 ký tự). Vui lòng không ghi thông tin cá nhân.", send: "Gửi", cancel: "Đóng", ok: "Cảm ơn, đã nhận được góp ý.", bad: "Chưa gửi được. Thử lại sau nhé.", rate: "Gửi hơi nhiều, thử lại sau nhé.", short: "Vui lòng viết ít nhất 5 ký tự." } };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }
  en = document.documentElement.lang === "en"; T = TX[en ? "en" : "vi"];
  var open = el("button", "fb-open", T.btn); open.type = "button";
  var dlg = el("dialog", "fb-dlg"), f = el("form", "fb-form"); f.method = "dialog";
  var h = el("h2", "", T.title), lb = el("label", "", T.kind), sel = el("select"); sel.name = "kind";
  Object.keys(T.k).forEach(function (k) { var o = el("option", "", T.k[k]); o.value = k; sel.append(o); });
  var ta = el("textarea"); ta.name = "message"; ta.rows = 5; ta.maxLength = 1000; ta.placeholder = T.ph; ta.required = true;
  var hp = el("input", "fb-hp"); hp.name = "website"; hp.tabIndex = -1; hp.autocomplete = "off"; hp.setAttribute("aria-hidden", "true");
  var st = el("p", "fb-st"); st.setAttribute("role", "status");
  var row = el("div", "fb-row"), send = el("button", "", T.send), close = el("button", "", T.cancel); send.type = "submit"; close.type = "button";
  lb.append(sel); row.append(close, send); f.append(h, lb, ta, hp, st, row); dlg.append(f);
  open.onclick = function () { st.textContent = ""; dlg.showModal(); ta.focus(); };
  close.onclick = function () { dlg.close(); };
  f.onsubmit = async function (e) {
    e.preventDefault();
    if (ta.value.trim().length < 5) { st.textContent = T.short; return; }
    send.disabled = true;
    try {
      var r = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: sel.value, message: ta.value, website: hp.value, page: location.pathname, lang: en ? "en" : "vi" }) });
      st.textContent = r.ok ? T.ok : r.status === 429 ? T.rate : T.bad;
      if (r.ok) { ta.value = ""; setTimeout(function () { dlg.close(); }, 1400); }
    } catch (x) { st.textContent = T.bad; }
    send.disabled = false;
  };
  function relabel() {
    en = document.documentElement.lang === "en"; T = TX[en ? "en" : "vi"];
    open.textContent = T.btn; h.textContent = T.title; ta.placeholder = T.ph; send.textContent = T.send; close.textContent = T.cancel;
    lb.firstChild.nodeValue = T.kind; [].forEach.call(sel.options, function (o) { o.textContent = T.k[o.value]; });
  }
  new MutationObserver(relabel).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  document.body.append(open, dlg);
})();
