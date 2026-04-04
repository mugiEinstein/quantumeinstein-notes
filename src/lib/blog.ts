import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

const blogRoot = path.join(process.cwd(), "content", "blog");

export type BlogMeta = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
};

export type BlogPost = BlogMeta & {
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

export function getAllBlogPosts(): BlogMeta[] {
  const files = walkMarkdown(blogRoot);

  const posts = files
    .filter((item) => path.basename(item).toLowerCase() !== "readme.md")
    .map((fullPath) => {
      const relative = path.relative(blogRoot, fullPath).split(path.sep).join("/");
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

  return posts.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getBlogPostBySlug(slug: string): BlogPost | null {
  const normalized = slug.replace(/\\/g, "/").replace(/^\/+/, "");
  const fullPath = path.resolve(blogRoot, ...normalized.split("/")) + ".md";

  if (!fullPath.startsWith(path.resolve(blogRoot))) {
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
