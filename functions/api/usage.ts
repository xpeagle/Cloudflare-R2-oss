import { notFound, parseBucketPath } from "@/utils/bucket";
import { isAuthed, unauthorized } from "@/utils/share";

// Returns total bucket usage plus per-folder aggregates (count + bytes),
// so the UI can show a storage bar and folder sizes.
export async function onRequestGet(context) {
  try {
    const [bucket] = parseBucketPath(context);
    if (!isAuthed(context)) return unauthorized();
    if (!bucket) return notFound();

    let totalSize = 0;
    let totalCount = 0;
    const folders = {};
    let cursor;
    do {
      const page = await bucket.list({ cursor, limit: 1000 });
      for (const obj of page.objects) {
        if (obj.key.startsWith("_$flaredrive$/")) continue;
        const isFolderMarker = obj.key.endsWith("/_$folder$");
        if (!isFolderMarker) {
          totalSize += obj.size;
          totalCount += 1;
        }
        // Aggregate into every ancestor folder.
        const parts = obj.key.split("/");
        let prefix = "";
        for (let i = 0; i < parts.length - 1; i++) {
          prefix += parts[i] + "/";
          if (!folders[prefix]) folders[prefix] = { count: 0, size: 0 };
          if (!isFolderMarker) {
            folders[prefix].count += 1;
            folders[prefix].size += obj.size;
          }
        }
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);

    return new Response(
      JSON.stringify({ totalSize, totalCount, folders }),
      { headers: { "Content-Type": "application/json" } }
    );
  } catch (e) {
    return new Response(e.toString(), { status: 500 });
  }
}
