import { parseBucketPath } from "@/utils/bucket";
import { SHARE_PREFIX, loadShare, isExpired, json } from "@/utils/share";

export async function onRequestPost(context) {
  const [bucket] = parseBucketPath(context);
  if (!bucket) return json({ error: "no bucket" }, 404);
  const body = await context.request.json().catch(() => ({}));
  const share = await loadShare(bucket, body.id);
  if (!share) return json({ error: "not found" }, 404);
  if (isExpired(share)) return json({ error: "expired" }, 410);

  // Brute-force protection: 5 consecutive wrong codes lock the share
  // for 10 minutes (even the correct code is refused while locked).
  const now = Date.now();
  if (share.lockedUntil && now < share.lockedUntil)
    return json({ error: "locked", retryAfter: Math.ceil((share.lockedUntil - now) / 1000) }, 429);

  const save = () =>
    bucket.put(SHARE_PREFIX + share.id + ".json", JSON.stringify(share), {
      httpMetadata: { contentType: "application/json" },
    });

  if (String(body.code || "").trim().toLowerCase() !== share.code) {
    share.failCount = (share.failCount || 0) + 1;
    if (share.failCount >= 5) {
      share.lockedUntil = now + 10 * 60 * 1000;
      share.failCount = 0;
      await save();
      return json({ error: "locked", retryAfter: 600 }, 429);
    }
    await save();
    return json({ error: "bad code", remaining: 5 - share.failCount }, 403);
  }
  if (share.failCount || share.lockedUntil) {
    share.failCount = 0;
    share.lockedUntil = null;
    context.waitUntil(save());
  }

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
