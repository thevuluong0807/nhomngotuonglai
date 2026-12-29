// Chạy đồng bộ trong <head> để đặt theme + ngôn ngữ trước khi vẽ (tránh nháy). Khách: chỉ sessionStorage.
(function () {
  var ss; try { ss = sessionStorage; } catch (e) { ss = { getItem: function () { return null; } }; }
  var pref = ss.getItem("nntl_theme") || "auto";
  var dark = matchMedia("(prefers-color-scheme: dark)").matches;
  var d = document.documentElement;
  d.dataset.pref = pref; d.dataset.theme = pref === "auto" ? (dark ? "dark" : "light") : pref;
  d.lang = ss.getItem("nntl_lang") || ((navigator.language || "vi").slice(0, 2) === "vi" ? "vi" : "en");
  if (!location.hash && !ss.getItem("nntl_intro") && !matchMedia("(prefers-reduced-motion: reduce)").matches) d.dataset.intro = "";
})();
