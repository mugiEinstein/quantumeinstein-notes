import Link from "next/link";
import { getAllBlogPosts } from "@/lib/blog";

export default function Page() {
  const posts = getAllBlogPosts();

  return (
    <section className="mt-12 max-w-3xl space-y-5">
      <h1 className="text-3xl font-bold">Blog 长篇文章</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Blog 内容来自 content/blog，支持 Markdown、公式和文内可运行代码块。
      </p>

      {posts.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 text-sm leading-7">
          <p>暂未检测到文章，请把 Markdown 放到 content/blog。</p>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="block rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
              <p className="font-semibold">{post.title}</p>
              <p className="text-xs text-zinc-500 mt-1">{post.date}</p>
              {post.summary ? <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2">{post.summary}</p> : null}
              {post.tags.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {post.tags.map((item) => (
                    <span
                      key={`${post.slug}-${item}`}
                      className="rounded-full border border-zinc-300 dark:border-zinc-700 px-2.5 py-1 text-xs"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              ) : null}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}