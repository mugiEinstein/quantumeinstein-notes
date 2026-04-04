import Link from "next/link";
import { formatSize, listResearchFiles } from "@/lib/research";

export default function ResearchPackagesPage() {
  const files = listResearchFiles();
  const grouped = {
    datasets: files.filter((f) => f.folder === "datasets"),
    code: files.filter((f) => f.folder === "code"),
    figures: files.filter((f) => f.folder === "figures"),
  };

  return (
    <section className="mt-12 max-w-4xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Research Packages</h1>
        <p className="text-zinc-600 dark:text-zinc-400">集中展示可下载实验资源，便于复现你的研究过程。</p>
      </header>

      <p className="text-sm text-zinc-500">总文件数：{files.length}</p>

      {(["datasets", "code", "figures"] as const).map((folder) => (
        <div key={folder} className="space-y-3">
          <h2 className="text-xl font-semibold">{folder}</h2>
          {grouped[folder].length === 0 ? (
            <p className="text-sm text-zinc-500">暂无文件</p>
          ) : (
            <div className="space-y-2">
              {grouped[folder].map((file) => {
                const encoded = file.relativePath
                  .split("/")
                  .map((segment) => encodeURIComponent(segment))
                  .join("/");
                const href = `/research-files/${file.folder}/${encoded}`;

                return (
                  <a
                    key={`${folder}-${file.relativePath}`}
                    href={href}
                    className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 px-3 py-2 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-900"
                  >
                    <span>{file.relativePath}</span>
                    <span className="text-zinc-500">{formatSize(file.size)}</span>
                  </a>
                );
              })}
            </div>
          )}
        </div>
      ))}

      <Link
        href="/research"
        className="inline-flex rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800"
      >
        返回 Research 首页
      </Link>
    </section>
  );
}
