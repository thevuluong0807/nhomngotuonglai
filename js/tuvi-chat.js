// Khung "Hỏi trợ lý" trong chi tiết sao/cung. Chỉ gửi mã sao/cung + câu hỏi tới /api/chat; không gửi ngày giờ sinh hay tên.
(function () {
  let on = null;      // null = chưa biết
  const probe = () => on !== null ? Promise.resolve(on) : fetch("/api/chat", { cache: "no-store" }).then(r => r.json()).then(j => (on = !!j.on), () => (on = false));
  const e = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };
  window.TUVI_CHAT = {
    box(ctx, t, lang) {
      const root = e("section", "p-chat"); root.hidden = true;
      probe().then(ok => { root.hidden = !ok; });
      const hd = e("h4", "", t("tv.ai.h")), note = e("p", "hint", t("tv.ai.note")), row = e("form", "ai-row"), q = e("input"), go = e("button", "ai-go", t("tv.ai.ask")), out = e("div", "ai-out"), chips = e("div", "ai-chips");
      q.type = "text"; q.maxLength = 300; q.placeholder = t("tv.ai.ph"); q.setAttribute("aria-label", t("tv.ai.h")); q.autocomplete = "off"; go.type = "submit";
      out.setAttribute("aria-live", "polite");
      const ask = text => {
        text = text.trim(); if (text.length < 3 || go.disabled) return;
        go.disabled = true; out.className = "ai-out wait"; out.textContent = t("tv.ai.wait");
        fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ q: text, lang: lang(), ctx }) })
          .then(r => r.json().then(j => ({ r, j })))
          .then(({ r, j }) => { out.className = "ai-out" + (j.a ? "" : " err"); out.textContent = j.a || t(r.status === 429 ? "tv.ai.busy" : "tv.ai.err"); if (j.a) out.append(e("p", "hint", t("tv.ai.draft"))); })
          .catch(() => { out.className = "ai-out err"; out.textContent = t("tv.ai.err"); })
          .finally(() => { go.disabled = false; });
      };
      for (const k of ["tv.ai.c1", "tv.ai.c2"]) { const b = e("button", "ai-chip", t(k)); b.type = "button"; b.addEventListener("click", () => ask(t(k))); chips.append(b); }
      row.append(q, go); row.addEventListener("submit", ev => { ev.preventDefault(); ask(q.value); });
      root.append(hd, note, chips, row, out); return root;
    }
  };
})();
