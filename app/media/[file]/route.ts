import { readUpload } from "@/lib/newsroom/store";

/** Photos uploaded from the newsroom. File names are random and never reused, so they cache forever. */
export async function GET(_request: Request, { params }: RouteContext<"/media/[file]">) {
  const { file } = await params;
  try {
    const upload = await readUpload(file);
    if (!upload) return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(upload.bytes), {
      headers: {
        "Content-Type": upload.type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "Content-Security-Policy": "default-src 'none'",
      },
    });
  } catch (error: unknown) {
    console.error("[media] could not read upload", error);
    return new Response("Unavailable", { status: 500 });
  }
}
