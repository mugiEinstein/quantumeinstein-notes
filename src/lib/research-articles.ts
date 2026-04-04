import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const articlesRoot = path.join(process.cwd(), "content", "research", "articles");

export type ResearchArticleMeta = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
};

export type ResearchArticle = ResearchArticleMeta & {
  content: string;
};

function walkMarkdown(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkMarkdown(fullPath));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(fullPath);
    }
  }

  return files;
}

export function getAllResearchArticles(): ResearchArticleMeta[] {
  const files = walkMarkdown(articlesRoot);

  const list = files.map((fullPath) => {
    const relative = path.relative(articlesRoot, fullPath).split(path.sep).join("/");
    const slug = relative.replace(/\.md$/, "");
    const raw = fs.readFileSync(fullPath, "utf8");
    const { data } = matter(raw);

    return {
      slug,
      title: String(data.title ?? slug),
      date: String(data.date ?? "1970-01-01"),
      summary: String(data.summary ?? ""),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    };
  });

  return list.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getResearchArticleBySlug(slug: string): ResearchArticle | null {
  const normalized = slug.replace(/\\/g, "/").replace(/^\/+/, "");
  const fullPath = path.resolve(articlesRoot, ...normalized.split("/")) + ".md";

  if (!fullPath.startsWith(path.resolve(articlesRoot))) {
    return null;
  }

  if (!fs.existsSync(fullPath)) {
    return null;
  }

  const raw = fs.readFileSync(fullPath, "utf8");
  const { data, content } = matter(raw);

  return {
    slug: normalized,
    title: String(data.title ?? normalized),
    date: String(data.date ?? "1970-01-01"),
    summary: String(data.summary ?? ""),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    content,
  };
}
