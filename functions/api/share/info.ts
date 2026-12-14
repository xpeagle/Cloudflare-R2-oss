import { parseBucketPath } from "@/utils/bucket";
import { loadShare, isExpired, json } from "@/utils/share";

export async function onRequestGet(context) {
  const [bucket] = parseBucketPath(context);
  if (!bucket) return json({ error: "no bucket" }, 404);
  const id = new URL(context.request.url).searchParams.get("id");
  const share = await loadShare(bucket, id);
  if (!share) return json({ error: "not found" }, 404);
  if (isExpired(share)) return json({ error: "expired", name: share.name }, 410);
  return json({ name: share.name, isFolder: share.isFolder, expiresAt: share.expiresAt });
}
