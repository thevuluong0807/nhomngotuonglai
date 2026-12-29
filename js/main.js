// Ngôn ngữ, giao diện (Tự động/Sáng/Tối), thẻ bộ môn, hiện dần khi cuộn. Khách: chỉ sessionStorage.
(function () {
  var D = document.documentElement, ss;
  try { ss = sessionStorage; } catch (e) { ss = { getItem: function () { return null; }, setItem: function () {} }; }
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var t = function (k) { return (I18N[D.lang] || I18N.vi)[k] || k; };
  window.nntl = { t: t };

  // ----- bộ môn (nhóm Đông / Tây) -----
  var MODS = {
    east: [["tuvi","紫微斗數","birth"],["batu","八字","birth"],["kinhdich","易經","ask"],["phongthuy","風水","birth"],["nhantuong","相術","look"]],
    west: [["tarot","XXI","ask"],["baibai","♠","ask"],["thanso","7","birth"],["hoangdao","♌︎","birth"]]
  };
  var ICON = { tuvi:"tuvi", batu:"batu", kinhdich:"kinhdich", phongthuy:"phongthuy", nhantuong:"nhantuong", tarot:"tarot", baibai:"baibai", thanso:"thanso", hoangdao:"hoangdao" };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function buildCards() {
    ["east", "west"].forEach(function (g) {
      var box = $("#grid-" + g); box.textContent = "";
      MODS[g].forEach(function (m, i) {
        var c = el("article", "card reveal"); c.dataset.id = m[0]; c.style.setProperty("--i", i);
        var mark = el("span", "mark" + (g === "east" ? " han" : ""), m[1]); mark.setAttribute("aria-hidden", "true");
        if (g === "east") mark.lang = "zh-Hant";
        var ic = el("span", "ico"); ic.innerHTML = '<svg aria-hidden="true"><use href="assets/icons.svg#i-' + ICON[m[0]] + '"/></svg>';
        var h = el("h3"); h.dataset.i18n = "m." + m[0];
        var p = el("p"); p.dataset.i18n = "m." + m[0] + ".d";
        var f = el("footer"); var tag = el("span", "tag"); tag.dataset.i18n = "tag." + m[2]; var soon = el("span", "soon"); soon.dataset.i18n = "soon";
        f.append(tag, soon); c.append(mark, ic, h, p, f); box.append(c);
      });
    });
  }

  // ----- dịch -----
  function applyLang() {
    $$("[data-i18n]").forEach(function (n) { n.textContent = t(n.dataset.i18n); });
    $$("[data-i18n-attr]").forEach(function (n) {
      n.dataset.i18nAttr.split(";").forEach(function (pair) { var kv = pair.split(":"); n.setAttribute(kv[0], t(kv[1])); });
    });
    $$("#seg-lang button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.lang === D.lang); });
    document.title = "Nhóm Ngô Tương Lai — " + t("east.eyebrow") + " · " + t("west.eyebrow");
  }
  function setLang(l) { D.lang = l; ss.setItem("nntl_lang", l); applyLang(); }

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

  buildCards(); applyLang(); applyTheme(D.dataset.pref);
  $("#seg-lang").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setLang(b.dataset.lang); });
  $("#seg-theme").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setPref(b.dataset.pref); });
  $("#btn-login").addEventListener("click", function () { var b = this; b.textContent = t("login.soon"); setTimeout(function () { b.textContent = t("login"); }, 1600); });

  // ----- hiện dần khi cuộn -----
  var rm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (rm || !("IntersectionObserver" in window)) $$(".reveal").forEach(function (n) { n.classList.add("in"); });
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .15 });
    $$(".reveal").forEach(function (n) { io.observe(n); });
  }
})();
