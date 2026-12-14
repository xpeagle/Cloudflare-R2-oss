import { parseBucketPath } from "@/utils/bucket";
import { SHARE_PREFIX, isAuthed, unauthorized, json } from "@/utils/share";

export async function onRequestPost(context) {
  const [bucket] = parseBucketPath(context);
  if (!bucket) return json({ error: "no bucket" }, 404);
  if (!isAuthed(context)) return unauthorized();
  const body = await context.request.json().catch(() => ({}));
  if (!/^[a-z0-9]{6,16}$/.test(body.id || "")) return json({ error: "bad id" }, 400);
  await bucket.delete(SHARE_PREFIX + body.id + ".json");
  return json({ ok: true });
}
