import { parseBucketPath } from "@/utils/bucket";
import { SHARE_PREFIX, loadShare, isExpired, json } from "@/utils/share";

export async function onRequestGet(context) {
  const [bucket] = parseBucketPath(context);
  if (!bucket) return json({ error: "no bucket" }, 404);
  const url = new URL(context.request.url);
  const share = await loadShare(bucket, url.searchParams.get("id"));
  if (!share) return json({ error: "not found" }, 404);
  if (isExpired(share)) return json({ error: "expired" }, 410);
  if (url.searchParams.get("token") !== share.token)
    return json({ error: "bad token" }, 403);

  const fileKey = url.searchParams.get("file") || share.key;
  const allowed = share.isFolder
    ? fileKey.startsWith(share.key) && !fileKey.endsWith("/_$folder$")
    : fileKey === share.key;
  if (!allowed) return json({ error: "forbidden" }, 403);

  const range = context.request.headers.get("Range");
  const obj = await bucket.get(fileKey, range ? { range: parseRange(range) } : undefined);
  if (!obj) return json({ error: "file not found" }, 404);

  // Best-effort download counter (not awaited on range requests).
  if (!range) {
    share.downloads = (share.downloads || 0) + 1;
    context.waitUntil(
      bucket.put(SHARE_PREFIX + share.id + ".json", JSON.stringify(share), {
        httpMetadata: { contentType: "application/json" },
      })
    );
  }

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  const filename = fileKey.split("/").pop();
  headers.set(
    "Content-Disposition",
    `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`
  );
  if (range && obj.range) {
    headers.set(
      "Content-Range",
      `bytes ${obj.range.offset}-${obj.range.offset + obj.range.length - 1}/${obj.size}`
    );
    headers.set("Content-Length", String(obj.range.length));
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(obj.size));
  return new Response(obj.body, { headers });
}

function parseRange(header) {
  const m = /bytes=(\d*)-(\d*)/.exec(header || "");
  if (!m) return undefined;
  if (m[1] === "" && m[2] !== "") return { suffix: Number(m[2]) };
  const offset = Number(m[1] || 0);
  return m[2] === "" ? { offset } : { offset, length: Number(m[2]) - offset + 1 };
}
