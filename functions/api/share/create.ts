import { parseBucketPath } from "@/utils/bucket";
import { SHARE_PREFIX, isAuthed, unauthorized, json, randomId, randomCode } from "@/utils/share";

export async function onRequestPost(context) {
  const [bucket] = parseBucketPath(context);
  if (!bucket) return json({ error: "no bucket" }, 404);
  if (!isAuthed(context)) return unauthorized();

  const body = await context.request.json().catch(() => ({}));
  const key = String(body.key || "");
  if (!key || key.startsWith("_$flaredrive$/")) return json({ error: "bad key" }, 400);
  const isFolder = key.endsWith("/");
  const days = Number(body.expiresDays || 0);

  const share = {
    id: randomId(8),
    key,
    isFolder,
    name: isFolder ? key.replace(/\/$/, "").split("/").pop() : key.split("/").pop(),
    code: randomCode(),
    token: randomId(24),
    createdAt: Date.now(),
    expiresAt: days > 0 ? Date.now() + days * 86400000 : null,
    downloads: 0,
  };
  await bucket.put(SHARE_PREFIX + share.id + ".json", JSON.stringify(share), {
    httpMetadata: { contentType: "application/json" },
  });
  const origin = new URL(context.request.url).origin;
  return json({ ...share, url: `${origin}/s/${share.id}` });
}
