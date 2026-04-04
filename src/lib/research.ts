import fs from "node:fs";
import path from "node:path";

const researchRoot = path.join(process.cwd(), "content", "research");
const downloadableFolders = ["datasets", "code", "figures"] as const;

export type DownloadableFolder = (typeof downloadableFolders)[number];

export type ResearchFileItem = {
  folder: DownloadableFolder;
  relativePath: string;
  name: string;
  size: number;
};

function walkFiles(currentDir: string): string[] {
  if (!fs.existsSync(currentDir)) {
    return [];
  }

  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
}

export function listResearchFiles(): ResearchFileItem[] {
  const all: ResearchFileItem[] = [];

  for (const folder of downloadableFolders) {
    const folderPath = path.join(researchRoot, folder);
    const files = walkFiles(folderPath);

    for (const file of files) {
      const stat = fs.statSync(file);
      const relativePath = path.relative(folderPath, file).split(path.sep).join("/");

      all.push({
        folder,
        relativePath,
        name: path.basename(file),
        size: stat.size,
      });
    }
  }

  return all;
}

export function formatSize(sizeInBytes: number) {
  if (sizeInBytes < 1024) {
    return `${sizeInBytes} B`;
  }

  if (sizeInBytes < 1024 * 1024) {
    return `${(sizeInBytes / 1024).toFixed(1)} KB`;
  }

  return `${(sizeInBytes / 1024 / 1024).toFixed(2)} MB`;
}

export function getResearchRoot() {
  return researchRoot;
}

export function isAllowedResearchFolder(value: string): value is DownloadableFolder {
  return (downloadableFolders as readonly string[]).includes(value);
}
