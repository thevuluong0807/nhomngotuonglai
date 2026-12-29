// ponytail: tài khoản lưu localStorage (bản nháp, chỉ để test UX). Production: đổi sang backend (Supabase/Firebase/API) — chỉ cần thay 4 hàm trong `Auth`.
const $ = s => document.querySelector(s), LS = localStorage;
const J = (k, d) => JSON.parse(LS.getItem(k) || d);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, "0")).join("");
const Auth = {
  user: () => LS.getItem("nntl_session"),
  async register(u, p) {
    const us = J("nntl_users", "{}"); u = u.trim().toLowerCase();
    if (!/^[a-z0-9_.-]{3,20}$/.test(u)) return "Tên 3–20 ký tự: chữ thường, số, _ . -";
    if (p.length < 6) return "Mật khẩu tối thiểu 6 ký tự";
    if (us[u]) return "Tên đã tồn tại";
    us[u] = await sha(u + ":" + p); LS.setItem("nntl_users", JSON.stringify(us)); LS.setItem("nntl_session", u);
  },
  async login(u, p) {
    u = u.trim().toLowerCase();
    if (J("nntl_users", "{}")[u] !== await sha(u + ":" + p)) return "Sai tên hoặc mật khẩu";
    LS.setItem("nntl_session", u);
  },
  logout: () => LS.removeItem("nntl_session")
};
const hk = () => "nntl_h_" + Auth.user();
const hist = () => J(hk(), "[]");

function nav() {
  const u = Auth.user();
  $("#nav").innerHTML = u ? `<a href="#/lichsu">Lịch sử</a><span> ${esc(u)}</span><a href="#/out">Thoát</a>` : `<a href="#/vao">Đăng nhập / Đăng ký</a>`;
}

const views = {
  "": () => `<h1>Chào bạn, hôm nay muốn hỏi điều gì?</h1><div class="grid">${MODULES.map(m =>
    m.run ? `<a class="mod" href="#/${m.id}"><span class="ic">${m.ic}</span><b>${m.name}</b><small>${m.desc}</small></a>`
          : `<div class="mod soon"><span class="ic">${m.ic}</span><b>${m.name}</b><small>${m.desc} · sắp ra mắt</small></div>`).join("")}</div>`,
  vao: () => `<form class="form box" id="af"><h2>Tài khoản</h2><label>Tên đăng nhập</label><input name="u" autocomplete="username" required>
    <label>Mật khẩu</label><input name="p" type="password" autocomplete="current-password" required><p class="err" id="er" role="alert"></p>
    <div class="row"><button data-a="login">Đăng nhập</button><button class="ghost" data-a="register">Tạo tài khoản</button></div></form>`,
  lichsu: () => {
    const h = hist();
    return `<h1>Lịch sử của bạn</h1>` + (h.length ? `<ul class="hist">${h.map((x, i) => `<li class="box"><small>${new Date(x.t).toLocaleString("vi")}</small><br><b>${esc(x.title)}</b>
      <details><summary>Xem lại</summary>${x.html}</details><button class="ghost" data-del="${i}">Xóa</button></li>`).join("")}</ul>` : "<p>Chưa có lượt xem nào được lưu.</p>");
  }
};

let last; // kết quả gần nhất để lưu
function moduleView(m) {
  return `<h1>${m.ic} ${m.name}</h1><p>${m.desc}</p><form class="box" id="mf">${m.form}<br><button>${m.id === "tarot" || m.id === "baibai" ? "Rút bài" : "Xem kết quả"}</button></form><div id="res"></div>`;
}

async function route() {
  const id = location.hash.replace(/^#\/?/, ""), el = $("#main");
  if (id === "out") { Auth.logout(); location.hash = "#/"; return; }
  nav();
  const m = MODULES.find(x => x.id === id && x.run);
  el.innerHTML = m ? moduleView(m) : (views[id] || views[""])();
  if (m) {
    $("#mf").onsubmit = e => {
      e.preventDefault(); last = m.run(new FormData(e.target));
      $("#res").innerHTML = `<div class="box">${last.html}</div>` + (Auth.user()
        ? `<button id="sv">Lưu vào lịch sử</button>` : `<p>🔒 <a href="#/vao">Đăng nhập</a> để lưu kết quả này vào tài khoản.</p>`);
      const sv = $("#sv"); if (sv) sv.onclick = () => { const h = hist(); h.unshift({ t: Date.now(), title: last.title, html: last.html }); LS.setItem(hk(), JSON.stringify(h.slice(0, 200))); sv.textContent = "Đã lưu ✓"; sv.disabled = true; };
    };
  }
  if (id === "vao") $("#af").onclick = async e => {
    const a = e.target.dataset.a; if (!a) return; e.preventDefault();
    const f = $("#af"), err = await Auth[a](f.u.value, f.p.value);
    if (err) $("#er").textContent = err; else location.hash = "#/";
  };
  if (id === "lichsu") {
    if (!Auth.user()) { location.hash = "#/vao"; return; }
    el.onclick = e => { const i = e.target.dataset.del; if (i === undefined) return; const h = hist(); h.splice(+i, 1); LS.setItem(hk(), JSON.stringify(h)); route(); };
  }
}
addEventListener("hashchange", route); route();
