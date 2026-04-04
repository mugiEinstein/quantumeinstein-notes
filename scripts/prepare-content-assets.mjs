import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";

async function copyIfExists(from, to) {
  try {
    await cp(from, to, { recursive: true, force: true });
    return true;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

async function main() {
  const root = process.cwd();
  const publicRoot = path.join(root, "public", "_content_assets");

  await rm(publicRoot, { recursive: true, force: true });
  await mkdir(publicRoot, { recursive: true });

  const notesSource = path.join(root, "content", "notes");
  const researchSource = path.join(root, "content", "research");

  const copiedNotes = await copyIfExists(notesSource, path.join(publicRoot, "notes"));
  const copiedResearch = await copyIfExists(researchSource, path.join(publicRoot, "research"));

  const copied = [copiedNotes ? "notes" : null, copiedResearch ? "research" : null].filter(Boolean);
  console.log(`[prepare-content-assets] copied: ${copied.length > 0 ? copied.join(", ") : "none"}`);
}

main().catch((error) => {
  console.error("[prepare-content-assets] failed", error);
  process.exit(1);
});
