// POST /api/feedback — khách và người dùng đều gửi được. Không lưu IP thô, không thu thông tin liên hệ.
const KINDS = ["bug", "idea", "content", "other"];
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });

async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.IP_SALT) return J({ error: "unavailable" }, 503);       // thiếu cấu hình → từ chối, không đoán
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== new URL(request.url).host) return J({ error: "forbidden" }, 403);
  if (!(request.headers.get("content-type") || "").startsWith("application/json")) return J({ error: "bad" }, 415);
  const raw = await request.text();
  if (raw.length > 4000) return J({ error: "too_long" }, 413);
  let d; try { d = JSON.parse(raw); } catch { return J({ error: "bad" }, 400); }
  if (d.website) return J({ ok: true });                                      // honeypot: bot điền ô ẩn → giả vờ nhận
  const message = String(d.message || "").trim();
  const kind = KINDS.includes(d.kind) ? d.kind : "other";
  if (message.length < 5 || message.length > 1000) return J({ error: "length" }, 400);
  const page = String(d.page || "").slice(0, 100).replace(/[^\w\-\/.#]/g, "");
  const lang = d.lang === "en" ? "en" : "vi";
  const ip = await sha(env.IP_SALT + "|" + (request.headers.get("cf-connecting-ip") || ""));
  const now = Math.floor(Date.now() / 1000);
  const n = await env.DB.prepare("SELECT COUNT(*) c FROM feedback WHERE ip_hash=? AND created_at>?").bind(ip, now - 3600).first();
  if (n.c >= 5) return J({ error: "rate" }, 429);                             // 5 góp ý/giờ/người
  const total = await env.DB.prepare("SELECT COUNT(*) c FROM feedback WHERE created_at>?").bind(now - 3600).first();
  if (total.c >= 300) return J({ error: "rate" }, 429);                       // trần toàn cục chống tràn
  await env.DB.prepare("INSERT INTO feedback(created_at,kind,message,page,lang,ip_hash) VALUES(?,?,?,?,?,?)").bind(now, kind, message, page, lang, ip).run();
  return J({ ok: true });
}
