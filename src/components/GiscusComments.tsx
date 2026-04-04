"use client";

import { useEffect, useMemo, useRef } from "react";

type Props = {
  term: string;
};

type GiscusElement = HTMLElement & {
  async?: boolean;
  src?: string;
  crossOrigin?: string;
};

export default function GiscusComments({ term }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  const config = useMemo(
    () => ({
      repo: process.env.NEXT_PUBLIC_GISCUS_REPO ?? "",
      repoId: process.env.NEXT_PUBLIC_GISCUS_REPO_ID ?? "",
      category: process.env.NEXT_PUBLIC_GISCUS_CATEGORY ?? "Announcements",
      categoryId: process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID ?? "",
      lang: process.env.NEXT_PUBLIC_GISCUS_LANG ?? "zh-CN",
    }),
    []
  );

  const enabled = Boolean(config.repo && config.repoId && config.categoryId);

  useEffect(() => {
    if (!enabled || !containerRef.current) {
      return;
    }

    const container = containerRef.current;
    container.innerHTML = "";

    const script = document.createElement("script") as GiscusElement;
    script.src = "https://giscus.app/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("data-repo", config.repo);
    script.setAttribute("data-repo-id", config.repoId);
    script.setAttribute("data-category", config.category);
    script.setAttribute("data-category-id", config.categoryId);
    script.setAttribute("data-mapping", "specific");
    script.setAttribute("data-term", term);
    script.setAttribute("data-strict", "1");
    script.setAttribute("data-reactions-enabled", "1");
    script.setAttribute("data-emit-metadata", "0");
    script.setAttribute("data-input-position", "top");
    script.setAttribute("data-theme", "preferred_color_scheme");
    script.setAttribute("data-lang", config.lang);
    script.setAttribute("data-loading", "lazy");

    container.appendChild(script);
  }, [config.category, config.categoryId, config.lang, config.repo, config.repoId, enabled, term]);

  if (!enabled) {
    return (
      <div className="rounded-lg border border-amber-300/70 bg-amber-50/70 px-4 py-3 text-sm text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/30 dark:text-amber-100">
        评论系统尚未配置。请在环境变量中设置 Giscus 参数后启用评论功能。
      </div>
    );
  }

  return <div ref={containerRef} className="giscus-comments" />;
}
