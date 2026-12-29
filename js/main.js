// Ngôn ngữ, giao diện (Tự động/Sáng/Tối), thẻ bộ môn, hiện dần khi cuộn. Khách: chỉ sessionStorage.
(function () {
  var D = document.documentElement, ss;
  try { ss = sessionStorage; } catch (e) { ss = { getItem: function () { return null; }, setItem: function () {} }; }
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var t = function (k) { return (I18N[D.lang] || I18N.vi)[k] || k; };
  window.nntl = { t: t };

  // ----- bộ môn (nhóm Đông / Tây) -----
  var MODS = {
    east: [["tuvi","birth"],["batu","birth"],["kinhdich","ask"],["phongthuy","birth"],["nhantuong","look"]],
    west: [["tarot","ask"],["baibai","ask"],["thanso","birth"],["hoangdao","birth"]]
  };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function buildCards() {
    ["east", "west"].forEach(function (g) {
      var box = $("#grid-" + g); box.textContent = "";
      MODS[g].forEach(function (m, i) {
        // minh hoạ động nằm trong canvas, do cards.js vẽ
        var c = el("article", "card reveal"), face = el("div", "face"), cv = el("canvas", "art"); c.dataset.id = m[0]; c.style.setProperty("--i", i);
        c.tabIndex = 0; cv.setAttribute("aria-hidden", "true"); face.append(cv);
        var h = el("h3"); h.id = "m-" + m[0]; h.dataset.i18n = "m." + m[0]; c.setAttribute("aria-labelledby", h.id);
        var p = el("p"); p.id = h.id + "-d"; p.dataset.i18n = "m." + m[0] + ".d"; c.setAttribute("aria-describedby", p.id);
        var f = el("footer"); var tag = el("span", "tag"); tag.dataset.i18n = "tag." + m[1]; var soon = el("span", "soon"); soon.dataset.i18n = "soon";
        f.append(tag, soon); face.append(h, p, f); c.append(face); box.append(c);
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
    document.title = "Nhòm Ngó Tương Lai — " + t("east.eyebrow") + " · " + t("west.eyebrow");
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
