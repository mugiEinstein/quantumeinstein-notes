"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { NoteMeta } from "@/lib/notes";

type Props = {
  notes: NoteMeta[];
};

export default function NotesSearchClient({ notes }: Props) {
  const [keyword, setKeyword] = useState("");
  const [folder, setFolder] = useState("all");
  const [tag, setTag] = useState("all");

  const folders = useMemo(() => {
    return ["all", ...Array.from(new Set(notes.map((n) => n.folder))).sort((a, b) => a.localeCompare(b))];
  }, [notes]);

  const tags = useMemo(() => {
    const allTags = notes.flatMap((n) => n.tags);
    return ["all", ...Array.from(new Set(allTags)).sort((a, b) => a.localeCompare(b))];
  }, [notes]);

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();

    return notes.filter((note) => {
      const inFolder = folder === "all" || note.folder === folder;
      const hasTag = tag === "all" || note.tags.includes(tag);
      const matchedKeyword =
        kw.length === 0 ||
        note.title.toLowerCase().includes(kw) ||
        note.summary.toLowerCase().includes(kw) ||
        note.slug.toLowerCase().includes(kw);

      return inFolder && hasTag && matchedKeyword;
    });
  }, [notes, keyword, folder, tag]);

  return (
    <section className="mt-12">
      <h1 className="text-3xl font-bold mb-3">Notes 知识库</h1>
      <p className="text-zinc-600 dark:text-zinc-400 mb-6">支持按关键词、目录和标签进行检索。</p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        <input
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索标题/摘要/路径..."
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
        />

        <select
          value={folder}
          onChange={(e) => setFolder(e.target.value)}
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
        >
          {folders.map((value) => (
            <option key={value} value={value}>
              {value === "all" ? "全部目录" : value}
            </option>
          ))}
        </select>

        <select
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-3 py-2 text-sm"
        >
          {tags.map((value) => (
            <option key={value} value={value}>
              {value === "all" ? "全部标签" : value}
            </option>
          ))}
        </select>
      </div>

      <p className="text-sm text-zinc-500 mb-4">共匹配 {filtered.length} 篇</p>

      <div className="space-y-4">
        {filtered.map((note) => (
          <article key={note.slug} className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5">
            <div className="flex items-start justify-between gap-4">
              <h2 className="text-xl font-semibold leading-tight">
                <Link href={`/notes/${note.slug}`} className="hover:underline">
                  {note.title}
                </Link>
              </h2>
              <time className="text-sm text-zinc-500">{note.date}</time>
            </div>

            {note.summary ? <p className="mt-3 text-zinc-600 dark:text-zinc-400">{note.summary}</p> : null}
            <p className="mt-3 text-xs text-zinc-500">分类：{note.folder}</p>

            {note.tags.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {note.tags.map((item) => (
                  <button
                    key={item}
                    onClick={() => setTag(item)}
                    className="rounded-full border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    {item}
                  </button>
                ))}
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
