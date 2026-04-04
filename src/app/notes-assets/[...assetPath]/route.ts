export const runtime = "edge";

type RouteContext = {
  params: Promise<{ assetPath: string[] }>;
};

function sanitizeSegments(parts: string[]) {
  const normalized = parts
    .map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    })
    .map((part) => part.trim())
    .filter(Boolean);

  if (normalized.some((part) => part === "." || part === ".." || part.includes("/") || part.includes("\\"))) {
    return null;
  }

  return normalized.map((part) => encodeURIComponent(part)).join("/");
}

export async function GET(request: Request, context: RouteContext) {
  const { assetPath } = await context.params;
  const safePath = sanitizeSegments(assetPath);

  if (!safePath) {
    return new Response("Invalid path", { status: 400 });
  }

  const staticUrl = new URL(`/_content_assets/notes/${safePath}`, request.url);
  const upstream = await fetch(staticUrl, { cache: "force-cache" });

  if (!upstream.ok) {
    return new Response("Not found", { status: 404 });
  }

  const headers = new Headers(upstream.headers);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");

  return new Response(upstream.body, {
    status: 200,
    headers,
  });
}
