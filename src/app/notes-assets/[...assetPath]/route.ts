import fs from "node:fs";
import path from "node:path";

const notesRoot = path.join(process.cwd(), "content", "notes");

const mimeByExt: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

type RouteContext = {
  params: Promise<{ assetPath: string[] }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { assetPath } = await context.params;
  const relativePath = assetPath.join("/");

  const normalizedPath = path.normalize(relativePath);
  const fullPath = path.resolve(notesRoot, normalizedPath);

  if (!fullPath.startsWith(path.resolve(notesRoot))) {
    return new Response("Invalid path", { status: 400 });
  }

  if (!fs.existsSync(fullPath)) {
    return new Response("Not found", { status: 404 });
  }

  const fileBuffer = fs.readFileSync(fullPath);
  const ext = path.extname(fullPath).toLowerCase();
  const contentType = mimeByExt[ext] ?? "application/octet-stream";

  return new Response(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
