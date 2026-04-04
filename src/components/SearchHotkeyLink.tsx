"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SearchHotkeyLink() {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isMod = event.ctrlKey || event.metaKey;
      if (!isMod || event.key.toLowerCase() !== "k") return;

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping = tag === "input" || tag === "textarea" || target?.isContentEditable;
      if (isTyping) return;

      event.preventDefault();
      router.push("/search");
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return (
    <Link href="/search" className="hover:text-black dark:hover:text-white transition-colors inline-flex items-center gap-1.5">
      <span>Search</span>
      <span className="text-[10px] rounded border border-zinc-400 px-1 py-0.5 text-zinc-500">Ctrl/⌘+K</span>
    </Link>
  );
}
