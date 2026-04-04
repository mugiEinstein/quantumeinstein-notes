import type { Metadata } from "next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { notFound } from "next/navigation";
import RunnableCodeBlock from "@/components/RunnableCodeBlock";
import GiscusComments from "@/components/GiscusComments";
import LikeButton from "@/components/LikeButton";
import LabRunsInsights from "@/components/LabRunsInsights";
import { getAllResearchArticles, getResearchArticleBySlug } from "@/lib/research-articles";

type PageProps = {
  params: Promise<{ slug: string[] }>;
};

export const dynamicParams = false;

export async function generateStaticParams() {
  const articles = getAllResearchArticles();
  return articles.map((item) => ({ slug: item.slug.split("/") }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const slugPath = slug.join("/");
  const article = getResearchArticleBySlug(slugPath);

  if (!article) {
    return { title: "Research Not Found" };
  }

  return {
    title: `${article.title} | Research`,
    description: article.summary,
  };
}

export default async function ResearchArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const slugPath = slug.join("/");
  const article = getResearchArticleBySlug(slugPath);

  if (!article) {
    notFound();
  }

  return (
    <article className="mt-12 max-w-4xl">
      <header className="mb-8 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <h1 className="text-3xl font-bold mb-2 leading-tight">{article.title}</h1>
        <p className="text-sm text-zinc-500">{article.date}</p>
        <div className="mt-3">
          <LikeButton targetType="research" targetSlug={article.slug} />
        </div>
      </header>

      <div className="prose prose-zinc dark:prose-invert max-w-none prose-headings:scroll-mt-20">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[[rehypeKatex, { strict: "ignore" }]]}
          components={{
            code: ({ className, children, ...props }) => {
              const language = className?.replace("language-", "") ?? "";
              const value = String(children ?? "");
              const isBlock = value.includes("\n");

              if (!isBlock) {
                return (
                  <code className={className} {...props}>
                    {children}
                  </code>
                );
              }

              return <RunnableCodeBlock language={language} code={value.replace(/\n$/, "")} />;
            },
          }}
        >
          {article.content}
        </ReactMarkdown>
      </div>

      <section className="mt-10 border-t border-zinc-200 dark:border-zinc-800 pt-6">
        <h2 className="text-xl font-semibold mb-3">复现实验记录</h2>
        <LabRunsInsights compact title="相关运行记录（可筛选语言）" />
      </section>

      <section className="mt-10 border-t border-zinc-200 dark:border-zinc-800 pt-6">
        <h2 className="text-xl font-semibold mb-3">讨论</h2>
        <GiscusComments term={`research:${article.slug}`} />
      </section>
    </article>
  );
}
