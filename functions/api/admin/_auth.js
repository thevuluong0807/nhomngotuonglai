// Xác thực JWT của Cloudflare Access (chữ ký RS256 + aud + hạn). Thiếu cấu hình → từ chối (fail closed).
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
export async function adminEmail(request, env) {
  const t = request.headers.get("cf-access-jwt-assertion");
  if (!t || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  const [h, p, s] = t.split(".");
  if (!s) return null;
  try {
    const head = JSON.parse(new TextDecoder().decode(b64(h)));
    const pay = JSON.parse(new TextDecoder().decode(b64(p)));
    const certs = await (await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`, { cf: { cacheTtl: 3600 } })).json();
    const jwk = certs.keys.find(k => k.kid === head.kid);
    if (!jwk || head.alg !== "RS256") return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64(s), new TextEncoder().encode(h + "." + p));
    const aud = [].concat(pay.aud || []);
    if (!ok || !aud.includes(env.ACCESS_AUD) || pay.exp * 1000 < Date.now()) return null;
    if (env.ADMIN_EMAIL && pay.email !== env.ADMIN_EMAIL) return null;
    return pay.email;
  } catch { return null; }
}
