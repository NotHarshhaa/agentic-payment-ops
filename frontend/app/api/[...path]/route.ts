import { BACKEND_URL } from "@/lib/api";

export const dynamic = "force-dynamic";

/** Passes browser requests to the API, so the API address stays a server-side runtime setting. */
async function forward(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) {
    return Response.json({ detail: "Cross-site requests are not allowed." }, { status: 403 });
  }
  const { path } = await params;
  const target = `${BACKEND_URL}/api/${path.map(encodeURIComponent).join("/")}${new URL(request.url).search}`;
  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers: { "content-type": request.headers.get("content-type") ?? "application/json" },
      body: request.method === "GET" ? undefined : await request.text(),
      cache: "no-store",
      signal: request.signal,
    });
    const headers = new Headers({
      "content-type": upstream.headers.get("content-type") ?? "application/json",
      "cache-control": "no-cache, no-transform",
    });
    const download = upstream.headers.get("content-disposition");
    if (download) headers.set("content-disposition", download);
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return Response.json({ detail: "The API is not reachable." }, { status: 502 });
  }
}

export { forward as GET, forward as POST };
