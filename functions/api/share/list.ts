import { parseBucketPath } from "@/utils/bucket";
import { SHARE_PREFIX, isAuthed, unauthorized, json } from "@/utils/share";

export async function onRequestGet(context) {
  const [bucket] = parseBucketPath(context);
  if (!bucket) return json({ error: "no bucket" }, 404);
  if (!isAuthed(context)) return unauthorized();

  const origin = new URL(context.request.url).origin;
  const shares = [];
  let cursor;
  do {
    const page = await bucket.list({ prefix: SHARE_PREFIX, cursor, limit: 1000 });
    for (const obj of page.objects) {
      try {
        const full = await bucket.get(obj.key);
        const share = await full.json();
        shares.push({ ...share, url: `${origin}/s/${share.id}` });
      } catch {}
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  shares.sort((a, b) => b.createdAt - a.createdAt);
  return json({ shares });
}
