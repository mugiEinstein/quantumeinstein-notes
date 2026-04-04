import Link from "next/link";
import { formatSize, listResearchFiles } from "@/lib/research";
import { getAllResearchArticles } from "@/lib/research-articles";

export default function Page() {
  const files = listResearchFiles();
  const articles = getAllResearchArticles();
  const folderStats = {
    datasets: files.filter((f) => f.folder === "datasets").length,
    code: files.filter((f) => f.folder === "code").length,
    figures: files.filter((f) => f.folder === "figures").length,
  };

  return (
    <section className="mt-12 max-w-4xl space-y-6">
      <h1 className="text-3xl font-bold">Research 科研记录</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Research 区支持文章、数据集、代码和图表的结构化管理，并可直接向读者提供下载。
      </p>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 text-sm leading-7">
        <p className="font-semibold mb-2">建议目录结构</p>
        <pre className="whitespace-pre-wrap font-mono text-xs">{`content/
  research/
    articles/   # 研究记录与论文笔记（Markdown）
    datasets/   # 可下载数据集
    code/       # 可下载代码与脚本
    figures/    # 图表和附图资源`}</pre>
      </div>

      <div className="space-y-3">
        <h2 className="text-xl font-semibold">实验包概览</h2>
        <Link
          href="/research/packages"
          className="inline-flex rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          打开实验包清单
        </Link>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
            <p className="text-xs text-zinc-500">datasets</p>
            <p className="text-2xl font-semibold mt-1">{folderStats.datasets}</p>
            <p className="text-xs text-zinc-500 mt-2">实验数据与样本集</p>
          </div>
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
            <p className="text-xs text-zinc-500">code</p>
            <p className="text-2xl font-semibold mt-1">{folderStats.code}</p>
            <p className="text-xs text-zinc-500 mt-2">算法实现与脚本</p>
          </div>
          <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
            <p className="text-xs text-zinc-500">figures</p>
            <p className="text-2xl font-semibold mt-1">{folderStats.figures}</p>
            <p className="text-xs text-zinc-500 mt-2">图表与论文配图</p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Research 文章</h2>
        {articles.length === 0 ? (
          <p className="text-sm text-zinc-500">暂未检测到文章。请把 Markdown 放入 content/research/articles。</p>
        ) : (
          <div className="space-y-2">
            {articles.map((article) => (
              <Link
                key={article.slug}
                href={`/research/${article.slug}`}
                className="block rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-900"
              >
                <p className="font-medium">{article.title}</p>
                <p className="text-xs text-zinc-500 mt-1">{article.date}</p>
                {article.summary ? <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">{article.summary}</p> : null}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-xl font-semibold">下载中心</h2>
        {files.length === 0 ? (
          <p className="text-sm text-zinc-500">暂未检测到可下载资源。请把文件放入 content/research/datasets、code、figures。</p>
        ) : (
          <div className="space-y-2">
            {files.map((file) => {
              const encoded = file.relativePath
                .split("/")
                .map((segment) => encodeURIComponent(segment))
                .join("/");
              const href = `/research-files/${file.folder}/${encoded}`;

              return (
                <a
                  key={`${file.folder}/${file.relativePath}`}
                  href={href}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
                >
                  <span>
                    [{file.folder}] {file.relativePath}
                  </span>
                  <span className="text-zinc-500">{formatSize(file.size)}</span>
                </a>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}