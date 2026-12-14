import { notFound, parseBucketPath } from "@/utils/bucket";
import { isAuthed, unauthorized } from "@/utils/share";

// Private drive: files are served from the bucket binding and require login.
// (Previously this proxied the public r2.dev URL without any auth.)
export async function onRequestGet(context) {
  const [bucket, path] = parseBucketPath(context);
  if (!bucket) return notFound();
  if (!isAuthed(context)) return unauthorized();
  if (path.startsWith("_$flaredrive$/") && !path.startsWith("_$flaredrive$/thumbnails/"))
    return notFound();

  const range = context.request.headers.get("Range");
  const obj = await bucket.get(path, range ? { range: parseRange(range) } : undefined);
  if (!obj) return notFound();

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "private, max-age=3600");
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
