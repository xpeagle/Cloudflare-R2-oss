import { parseBucketPath } from "@/utils/bucket";
import { loadShare, isExpired, json } from "@/utils/share";

export async function onRequestPost(context) {
  const [bucket] = parseBucketPath(context);
  if (!bucket) return json({ error: "no bucket" }, 404);
  const body = await context.request.json().catch(() => ({}));
  const share = await loadShare(bucket, body.id);
  if (!share) return json({ error: "not found" }, 404);
  if (isExpired(share)) return json({ error: "expired" }, 410);
  if (String(body.code || "").trim().toLowerCase() !== share.code)
    return json({ error: "bad code" }, 403);

  let files = [];
  if (share.isFolder) {
    let cursor;
    do {
      const page = await bucket.list({ prefix: share.key, cursor, limit: 1000 });
      for (const obj of page.objects) {
        if (obj.key.endsWith("/_$folder$")) continue;
        files.push({ key: obj.key, name: obj.key.slice(share.key.length), size: obj.size });
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
  } else {
    const head = await bucket.head(share.key);
    files = [{ key: share.key, name: share.name, size: head ? head.size : 0 }];
  }
  return json({ token: share.token, name: share.name, isFolder: share.isFolder, files });
}
