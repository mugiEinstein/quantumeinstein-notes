"use client";

import { useEffect, useMemo, useState } from "react";

type Props = {
  targetType: "notes" | "blog" | "research";
  targetSlug: string;
};

function storageKey(targetType: string, targetSlug: string) {
  return `qe-like:${targetType}:${targetSlug}`;
}

export default function LikeButton({ targetType, targetSlug }: Props) {
  const key = useMemo(() => storageKey(targetType, targetSlug), [targetType, targetSlug]);
  const [likes, setLikes] = useState(0);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"remote" | "local">("remote");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch(
          `/api/reactions?targetType=${encodeURIComponent(targetType)}&targetSlug=${encodeURIComponent(targetSlug)}`
        );
        const data = await response.json();

        if (!active) return;

        if (response.ok && data.ok) {
          setLikes(typeof data.likes === "number" ? data.likes : 0);
          setMode("remote");
          return;
        }
      } catch {
        // Fallback to local mode below.
      }

      if (!active) return;
      const localLikes = Number(localStorage.getItem(key) ?? "0");
      setLikes(Number.isFinite(localLikes) ? localLikes : 0);
      setMode("local");
    }

    void load();
    return () => {
      active = false;
    };
  }, [key, targetSlug, targetType]);

  async function handleLike() {
    if (loading) return;
    setLoading(true);

    if (mode === "local") {
      const next = likes + 1;
      setLikes(next);
      localStorage.setItem(key, String(next));
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetType, targetSlug }),
      });

      const data = await response.json();
      if (response.ok && data.ok) {
        setLikes(typeof data.likes === "number" ? data.likes : likes + 1);
      } else {
        const next = likes + 1;
        setLikes(next);
        localStorage.setItem(key, String(next));
        setMode("local");
      }
    } catch {
      const next = likes + 1;
      setLikes(next);
      localStorage.setItem(key, String(next));
      setMode("local");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleLike}
      disabled={loading}
      className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-60"
    >
      <span>赞同</span>
      <span className="text-zinc-500">{likes}</span>
      <span className="text-[10px] text-zinc-400">{mode === "remote" ? "cloud" : "local"}</span>
    </button>
  );
}
