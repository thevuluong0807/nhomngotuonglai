// Chỉ dùng textContent (không innerHTML) → nội dung người dùng gửi không thể chèn mã.
(async function () {
  var msg = document.getElementById("msg"), box = document.getElementById("list");
  var r = await fetch("/api/admin/feedback", { credentials: "same-origin" });
  if (!r.ok) { msg.textContent = "Không có quyền truy cập."; return; }
  var items = (await r.json()).items; msg.textContent = items.length ? items.length + " góp ý (mới nhất trước)" : "Chưa có góp ý.";
  items.forEach(function (it) {
    var c = document.createElement("article"); c.className = "fb-item st-" + it.status;
    var h = document.createElement("header"); h.textContent = it.kind + " · " + new Date(it.created_at * 1000).toLocaleString("vi-VN") + " · " + (it.page || "-") + " · " + it.lang;
    var p = document.createElement("p"); p.textContent = it.message;
    var b = document.createElement("button"); b.type = "button"; b.textContent = it.status === "done" ? "Mở lại" : "Đã xử lý";
    b.onclick = async function () {
      var s = it.status === "done" ? "new" : "done";
      var x = await fetch("/api/admin/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: it.id, status: s }) });
      if (x.ok) { it.status = s; c.className = "fb-item st-" + s; b.textContent = s === "done" ? "Mở lại" : "Đã xử lý"; }
    };
    c.append(h, p, b); box.append(c);
  });
})();
