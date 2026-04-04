import fs from "node:fs";
import path from "node:path";
import { getResearchRoot, isAllowedResearchFolder } from "@/lib/research";

type RouteContext = {
  params: Promise<{ filePath: string[] }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { filePath } = await context.params;

  if (!filePath || filePath.length < 2) {
    return new Response("Invalid path", { status: 400 });
  }

  const [folder, ...rest] = filePath;

  if (!isAllowedResearchFolder(folder)) {
    return new Response("Folder not allowed", { status: 403 });
  }

  const researchRoot = getResearchRoot();
  const fullPath = path.resolve(researchRoot, folder, ...rest);

  if (!fullPath.startsWith(path.resolve(researchRoot, folder))) {
    return new Response("Invalid path", { status: 400 });
  }

  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    return new Response("Not found", { status: 404 });
  }

  const fileBuffer = fs.readFileSync(fullPath);
  const filename = path.basename(fullPath);

  return new Response(fileBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
