import type { MetadataRoute } from "next";
import { getAllBlogPosts } from "@/lib/blog";
import { getAllNotes } from "@/lib/notes";
import { getAllResearchArticles } from "@/lib/research-articles";
import { getSiteUrl } from "@/lib/site";

function safeDate(dateString: string) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return new Date();
  }

  return date;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/notes",
    "/research",
    "/research/packages",
    "/blog",
    "/ideas",
    "/lab",
    "/search",
  ].map((pathname) => ({
    url: `${siteUrl}${pathname}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: pathname === "" ? 1 : 0.8,
  }));

  const noteRoutes: MetadataRoute.Sitemap = getAllNotes().map((item) => ({
    url: `${siteUrl}/notes/${item.slug}`,
    lastModified: safeDate(item.date),
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  const blogRoutes: MetadataRoute.Sitemap = getAllBlogPosts().map((item) => ({
    url: `${siteUrl}/blog/${item.slug}`,
    lastModified: safeDate(item.date),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const researchRoutes: MetadataRoute.Sitemap = getAllResearchArticles().map((item) => ({
    url: `${siteUrl}/research/${item.slug}`,
    lastModified: safeDate(item.date),
    changeFrequency: "monthly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...noteRoutes, ...blogRoutes, ...researchRoutes];
}
