import { getAllBlogPosts } from "@/lib/blog";
import { getAllNotes } from "@/lib/notes";
import { getAllResearchArticles } from "@/lib/research-articles";

export type SearchSource = "notes" | "blog" | "research";

export type SearchItem = {
  source: SearchSource;
  title: string;
  summary: string;
  date: string;
  tags: string[];
  href: string;
  slug: string;
};

export function getSearchIndex(): SearchItem[] {
  const notes = getAllNotes().map((item) => ({
    source: "notes" as const,
    title: item.title,
    summary: item.summary,
    date: item.date,
    tags: item.tags,
    href: `/notes/${item.slug}`,
    slug: item.slug,
  }));

  const blog = getAllBlogPosts().map((item) => ({
    source: "blog" as const,
    title: item.title,
    summary: item.summary,
    date: item.date,
    tags: item.tags,
    href: `/blog/${item.slug}`,
    slug: item.slug,
  }));

  const research = getAllResearchArticles().map((item) => ({
    source: "research" as const,
    title: item.title,
    summary: item.summary,
    date: item.date,
    tags: item.tags,
    href: `/research/${item.slug}`,
    slug: item.slug,
  }));

  return [...notes, ...blog, ...research].sort((a, b) => (a.date < b.date ? 1 : -1));
}
