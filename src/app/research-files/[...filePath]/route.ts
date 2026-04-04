export const runtime = "edge";

const allowedFolders = new Set(["datasets", "code", "figures"]);

type RouteContext = {
  params: Promise<{ filePath: string[] }>;
};

function decodePart(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function sanitizeSegments(parts: string[]) {
  const normalized = parts.map((part) => decodePart(part).trim()).filter(Boolean);
  if (normalized.some((part) => part === "." || part === ".." || part.includes("/") || part.includes("\\"))) {
    return null;
  }
  return normalized;
}

export async function GET(request: Request, context: RouteContext) {
  const { filePath } = await context.params;

  if (!filePath || filePath.length < 2) {
    return new Response("Invalid path", { status: 400 });
  }

  const sanitized = sanitizeSegments(filePath);
  if (!sanitized || sanitized.length < 2) {
    return new Response("Invalid path", { status: 400 });
  }

  const [folder, ...rest] = sanitized;

  if (!allowedFolders.has(folder)) {
    return new Response("Folder not allowed", { status: 403 });
  }

  const encodedPath = [folder, ...rest].map((part) => encodeURIComponent(part)).join("/");
  const staticUrl = new URL(`/_content_assets/research/${encodedPath}`, request.url);
  const upstream = await fetch(staticUrl, { cache: "force-cache" });

  if (!upstream.ok) {
    return new Response("Not found", { status: 404 });
  }

  const filename = rest[rest.length - 1] ?? "download.bin";
  const headers = new Headers(upstream.headers);
  headers.set("Content-Type", upstream.headers.get("Content-Type") ?? "application/octet-stream");
  headers.set("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`);
  headers.set("Cache-Control", "public, max-age=3600");

  return new Response(upstream.body, {
    status: 200,
    headers,
  });
}
