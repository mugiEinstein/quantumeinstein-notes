import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const notesDirectory = path.join(process.cwd(), "content", "notes");

export type NoteMeta = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
  folder: string;
};

export type Note = NoteMeta & {
  content: string;
};

function toPosixPath(inputPath: string) {
  return inputPath.split(path.sep).join("/");
}

function collectMarkdownFiles(currentDir: string): string[] {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const mdFiles: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);

    if (entry.isDirectory()) {
      mdFiles.push(...collectMarkdownFiles(fullPath));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(".md")) {
      mdFiles.push(fullPath);
    }
  }

  return mdFiles;
}

function getMarkdownFilePaths() {
  if (!fs.existsSync(notesDirectory)) {
    return [] as string[];
  }

  return collectMarkdownFiles(notesDirectory);
}

export function getAllNotes(): NoteMeta[] {
  const files = getMarkdownFilePaths();

  const notes = files.map((fullPath) => {
    const relativePath = path.relative(notesDirectory, fullPath);
    const relativePosix = toPosixPath(relativePath);
    const slug = relativePosix.replace(/\.md$/, "");
    const folder = path.posix.dirname(slug);
    const fileContent = fs.readFileSync(fullPath, "utf8");
    const { data } = matter(fileContent);

    return {
      slug,
      title: String(data.title ?? slug),
      date: String(data.date ?? "1970-01-01"),
      summary: String(data.summary ?? ""),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      folder: folder === "." ? "根目录" : folder,
    };
  });

  return notes.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getNoteBySlug(slug: string): Note | null {
  const normalizedSlug = slug.replace(/\\/g, "/").replace(/^\/+/, "");
  const slugSegments = normalizedSlug.split("/").filter(Boolean);
  const fullPath = path.resolve(notesDirectory, ...slugSegments) + ".md";

  if (!fullPath.startsWith(path.resolve(notesDirectory))) {
    return null;
  }

  if (!fs.existsSync(fullPath)) {
    return null;
  }

  const fileContent = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(fileContent);
  const folder = path.posix.dirname(normalizedSlug);

  return {
    slug: normalizedSlug,
    title: String(data.title ?? normalizedSlug),
    date: String(data.date ?? "1970-01-01"),
    summary: String(data.summary ?? ""),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    folder: folder === "." ? "根目录" : folder,
    content,
  };
}
