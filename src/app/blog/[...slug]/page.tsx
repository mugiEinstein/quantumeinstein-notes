import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import RunnableCodeBlock from "@/components/RunnableCodeBlock";
import GiscusComments from "@/components/GiscusComments";
import LikeButton from "@/components/LikeButton";
import { getAllBlogPosts, getBlogPostBySlug } from "@/lib/blog";

type PageProps = {
  params: Promise<{ slug: string[] }>;
};

export const dynamicParams = false;

export async function generateStaticParams() {
  const posts = getAllBlogPosts();
  return posts.map((item) => ({ slug: item.slug.split("/") }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const slugPath = slug.join("/");
  const post = getBlogPostBySlug(slugPath);

  if (!post) {
    return { title: "Blog Not Found" };
  }

  return {
    title: `${post.title} | Blog`,
    description: post.summary,
  };
}

export default async function BlogDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const slugPath = slug.join("/");
  const post = getBlogPostBySlug(slugPath);

  if (!post) {
    notFound();
  }

  return (
    <article className="mt-12 max-w-4xl">
      <header className="mb-8 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <h1 className="text-3xl font-bold mb-2 leading-tight">{post.title}</h1>
        <p className="text-sm text-zinc-500">{post.date}</p>
        <div className="mt-3">
          <LikeButton targetType="blog" targetSlug={post.slug} />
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
          {post.content}
        </ReactMarkdown>
      </div>

      <section className="mt-10 border-t border-zinc-200 dark:border-zinc-800 pt-6">
        <h2 className="text-xl font-semibold mb-3">讨论</h2>
        <GiscusComments term={`blog:${post.slug}`} />
      </section>
    </article>
  );
}
