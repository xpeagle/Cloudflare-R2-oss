import { isAuthed, unauthorized } from "@/utils/share";

// Visiting /api/login triggers the browser's Basic Auth prompt;
// once authenticated it bounces back to the drive home.
export async function onRequestGet(context) {
  if (!isAuthed(context)) return unauthorized();
  return Response.redirect(new URL("/", context.request.url).toString(), 302);
}
