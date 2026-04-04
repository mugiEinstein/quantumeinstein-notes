"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { SearchItem, SearchSource } from "@/lib/search-index";
import type { ReactNode } from "react";

type Props = {
  items: SearchItem[];
  initialQuery?: string;
};

const sourceLabelMap: Record<SearchSource, string> = {
  notes: "Notes",
  blog: "Blog",
  research: "Research",
};

export default function SearchPageClient({ items, initialQuery = "" }: Props) {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = useState(initialQuery || urlQuery);
  const [source, setSource] = useState<"all" | SearchSource>("all");

  useEffect(() => {
    if (urlQuery !== query) {
      setQuery(urlQuery);
    }
  }, [urlQuery]);

  function scoreItem(item: SearchItem, keyword: string) {
    const title = item.title.toLowerCase();
    const summary = item.summary.toLowerCase();
    const slug = item.slug.toLowerCase();
    const tags = item.tags.map((tag) => tag.toLowerCase());

    let score = 0;

    if (title === keyword) score += 120;
    if (title.startsWith(keyword)) score += 80;
    if (title.includes(keyword)) score += 40;
    if (tags.some((tag) => tag === keyword)) score += 35;
    if (tags.some((tag) => tag.includes(keyword))) score += 20;
    if (slug.includes(keyword)) score += 12;
    if (summary.includes(keyword)) score += 8;

    return score;
  }

  function highlightText(text: string): ReactNode {
    const kw = query.trim();
    if (!kw) return text;

    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(${escaped})`, "ig");
    const parts = text.split(regex);

    return parts.map((part, idx) => {
      if (part.toLowerCase() === kw.toLowerCase()) {
        return (
          <mark key={`m-${idx}`} className="bg-yellow-200 dark:bg-yellow-900 rounded px-0.5">
            {part}
          </mark>
        );
      }

      return <span key={`t-${idx}`}>{part}</span>;
    });
  }

  const filtered = useMemo(() => {
    const kw = query.trim().toLowerCase();

    const candidates = items.filter((item) => {
      const matchSource = source === "all" || item.source === source;
      if (!matchSource) return false;

      if (!kw) return true;

      const target = [item.title, item.summary, item.slug, ...item.tags].join(" ").toLowerCase();
      return target.includes(kw);
    });

    if (!kw) return candidates;

    return [...candidates].sort((a, b) => {
      const scoreA = scoreItem(a, kw);
      const scoreB = scoreItem(b, kw);
      if (scoreA !== scoreB) return scoreB - scoreA;

      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      return timeB - timeA;
    });
  }, [items, query, source]);

  return (
    <section className="mt-12 max-w-4xl space-y-5">
      <h1 className="text-3xl font-bold">全站搜索</h1>
      <p className="text-zinc-600 dark:text-zinc-400">一次检索 Notes、Blog、Research 的全部内容。</p>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="输入关键词，如：KMP / TLB / pipeline"
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
        />

        <select
          value={source}
          onChange={(e) => setSource(e.target.value as "all" | SearchSource)}
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
        >
          <option value="all">全部来源</option>
          <option value="notes">Notes</option>
          <option value="blog">Blog</option>
          <option value="research">Research</option>
        </select>
      </div>

      <p className="text-sm text-zinc-500">匹配结果：{filtered.length}</p>

      <div className="space-y-3">
        {filtered.map((item) => (
          <Link
            key={`${item.source}-${item.slug}`}
            href={item.href}
            className="block rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 hover:bg-zinc-50 dark:hover:bg-zinc-900"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold">{highlightText(item.title)}</p>
              <span className="text-xs text-zinc-500">{item.date}</span>
            </div>

            <p className="text-xs mt-1 text-zinc-500">来源：{sourceLabelMap[item.source]}</p>
            {item.summary ? <p className="text-sm mt-2 text-zinc-600 dark:text-zinc-400">{highlightText(item.summary)}</p> : null}

            <p className="text-xs mt-2 text-zinc-500">路径：{highlightText(item.slug)}</p>

            {item.tags.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {item.tags.map((tag) => (
                  <span
                    key={`${item.source}-${item.slug}-${tag}`}
                    className="rounded-full border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-xs"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </Link>
        ))}
      </div>
    </section>
  );
}
