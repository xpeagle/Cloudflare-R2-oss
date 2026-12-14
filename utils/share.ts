// Share-link helpers: records live as JSON in the bucket under
// _$flaredrive$/shares/<id>.json (hidden from listings).
export const SHARE_PREFIX = "_$flaredrive$/shares/";

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Same credential model as utils/auth.ts: env["user:password"] exists.
export function isAuthed(context) {
  const header = context.request.headers.get("Authorization") || "";
  if (!header.startsWith("Basic ")) return false;
  try {
    const account = atob(header.slice(6));
    return Boolean(account && context.env[account]);
  } catch {
    return false;
  }
}

export function unauthorized() {
  return new Response("Unauthorized", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="drive"' },
  });
}

export async function loadShare(bucket, id) {
  if (!/^[a-z0-9]{6,16}$/.test(id || "")) return null;
  const obj = await bucket.get(SHARE_PREFIX + id + ".json");
  if (!obj) return null;
  try {
    return await obj.json();
  } catch {
    return null;
  }
}

export function isExpired(share) {
  return share.expiresAt && Date.now() > share.expiresAt;
}

export function randomId(len = 8) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => chars[b % chars.length]).join("");
}

export function randomCode() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const buf = new Uint8Array(4);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => chars[b % chars.length]).join("");
}
