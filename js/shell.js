// Vỏ dùng chung mọi trang: ngôn ngữ, giao diện (Tự động/Sáng/Tối), nút đăng nhập, hiện dần khi cuộn. Khách: chỉ sessionStorage.
// Nạp sau i18n.js (và từ điển riêng của trang, nếu có). Xuất window.nntl; bắn "langchange" và "themechange" trên window.
(function () {
  var D = document.documentElement, ss;
  try { ss = sessionStorage; } catch (e) { ss = { getItem: function () { return null; }, setItem: function () {} }; }
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var t = function (k) { return (I18N[D.lang] || I18N.vi)[k] || k; };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  // ----- dịch -----
  function applyLang() {
    $$("[data-i18n]").forEach(function (n) { n.textContent = t(n.dataset.i18n); });
    $$("[data-i18n-attr]").forEach(function (n) {
      n.dataset.i18nAttr.split(";").forEach(function (pair) { var kv = pair.split(":"); n.setAttribute(kv[0], t(kv[1])); });
    });
    $$("#seg-lang button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.lang === D.lang); });
    document.title = t("page.title");
  }
  function setLang(l) {
    if (l === D.lang) return;
    D.lang = l; ss.setItem("nntl_lang", l); applyLang();
    window.dispatchEvent(new CustomEvent("langchange", { detail: { lang: l } }));
  }

  // ----- giao diện -----
  var mq = matchMedia("(prefers-color-scheme: dark)");
  function applyTheme(pref) {
    D.dataset.pref = pref;
    var th = pref === "auto" ? (mq.matches ? "dark" : "light") : pref;
    var changed = D.dataset.theme !== th; D.dataset.theme = th;
    $$("#seg-theme button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.pref === pref); });
    if (changed) window.dispatchEvent(new CustomEvent("themechange", { detail: { theme: th } }));
  }
  function setPref(p) { ss.setItem("nntl_theme", p); applyTheme(p); }
  mq.addEventListener("change", function () { if (D.dataset.pref === "auto") applyTheme("auto"); });

  // ----- hiện dần khi cuộn -----
  function reveal() {
    var rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (rm || !("IntersectionObserver" in window)) return $$(".reveal").forEach(function (n) { n.classList.add("in"); });
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .15 });
    $$(".reveal").forEach(function (n) { io.observe(n); });
  }

  window.nntl = { t: t, el: el, $: $, $$: $$, applyLang: applyLang, reveal: reveal };
  applyLang(); applyTheme(D.dataset.pref);
  $("#seg-lang").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setLang(b.dataset.lang); });
  $("#seg-theme").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setPref(b.dataset.pref); });
  $("#btn-login").addEventListener("click", function () { var b = this; b.textContent = t("login.soon"); setTimeout(function () { b.textContent = t("login"); }, 1600); });
})();
