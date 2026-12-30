// Trang chủ: thẻ bộ môn. Vỏ chung (ngôn ngữ, giao diện, hiện dần) ở shell.js.
(function () {
  var $ = nntl.$, el = nntl.el;
  // [id, nhãn, đường dẫn nếu đã mở]
  var MODS = {
    east: [["tuvi","birth","/tuvi/"],["batu","birth","/batu/"],["kinhdich","ask","/kinhdich/"],["phongthuy","birth"],["nhantuong","look"]],
    west: [["tarot","ask","/tarot/"],["baibai","ask"],["thanso","birth","/thanso/"],["hoangdao","birth","/hoangdao/"]]
  };
  ["east", "west"].forEach(function (g) {
    var box = $("#grid-" + g); box.textContent = "";
    MODS[g].forEach(function (m, i) {
      // minh hoạ động nằm trong canvas, do cards.js vẽ
      var c = el(m[2] ? "a" : "article", "card reveal"), face = el("div", "face"), cv = el("canvas", "art"); c.dataset.id = m[0]; c.style.setProperty("--i", i);
      if (m[2]) c.href = m[2]; else c.tabIndex = 0;
      cv.setAttribute("aria-hidden", "true"); face.append(cv);
      var h = el("h3"); h.id = "m-" + m[0]; h.dataset.i18n = "m." + m[0]; c.setAttribute("aria-labelledby", h.id);
      var p = el("p"); p.id = h.id + "-d"; p.dataset.i18n = "m." + m[0] + ".d"; c.setAttribute("aria-describedby", p.id);
      var f = el("footer"), tag = el("span", "tag"), st = el("span", m[2] ? "open" : "soon"); tag.dataset.i18n = "tag." + m[1]; st.dataset.i18n = m[2] ? "open." + m[0] : "soon";
      f.append(tag, st); face.append(h, p, f); c.append(face); box.append(c);
    });
  });
  nntl.applyLang(); nntl.reveal();
})();
