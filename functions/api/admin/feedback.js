// GET danh sách, POST đổi trạng thái — chỉ chủ site (Cloudflare Access)
import { adminEmail } from "./_auth.js";
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json", "cache-control": "no-store" } });
export async function onRequestGet({ request, env }) {
  if (!(await adminEmail(request, env))) return J({ error: "unauthorized" }, 401);
  const r = await env.DB.prepare("SELECT id,created_at,kind,message,page,lang,status FROM feedback ORDER BY created_at DESC LIMIT 200").all();
  return J({ items: r.results });
}
export async function onRequestPost({ request, env }) {
  if (!(await adminEmail(request, env))) return J({ error: "unauthorized" }, 401);
  const d = await request.json().catch(() => ({}));
  if (!Number.isInteger(d.id) || !["new", "read", "done"].includes(d.status)) return J({ error: "bad" }, 400);
  await env.DB.prepare("UPDATE feedback SET status=? WHERE id=?").bind(d.status, d.id).run();
  return J({ ok: true });
}
