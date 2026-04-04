import type { Metadata } from "next";
import path from "node:path";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { getAllNotes, getNoteBySlug } from "@/lib/notes";
import GiscusComments from "@/components/GiscusComments";
import LikeButton from "@/components/LikeButton";

type PageProps = {
  params: Promise<{ slug: string[] }>;
};

export const dynamicParams = false;

function toPublicAssetUrl(src: string, slug: string): string {
  if (/^(https?:)?\/\//.test(src) || src.startsWith("data:")) {
    return src;
  }

  const markdownDir = path.posix.dirname(`${slug}.md`);
  const normalizedSrc = src.replace(/\\/g, "/");
  const joined = markdownDir === "." ? normalizedSrc : path.posix.join(markdownDir, normalizedSrc);
  const clean = joined.replace(/^\.\//, "");

  const encodedPath = clean
    .split("/")
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    })
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `/notes-assets/${encodedPath}`;
}

export async function generateStaticParams() {
  const notes = getAllNotes();
  return notes.map((note) => ({ slug: note.slug.split("/") }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const slugPath = slug.join("/");
  const note = getNoteBySlug(slugPath);

  if (!note) {
    return { title: "Note Not Found" };
  }

  return {
    title: `${note.title} | QuantumEinstein Notes`,
    description: note.summary,
  };
}

export default async function NoteDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const slugPath = slug.join("/");
  const note = getNoteBySlug(slugPath);

  if (!note) {
    notFound();
  }

  return (
    <article className="mt-12 max-w-3xl">
      <header className="mb-8 border-b border-zinc-200 dark:border-zinc-800 pb-5">
        <h1 className="text-3xl font-bold mb-2 leading-tight">{note.title}</h1>
        <time className="text-sm text-zinc-500">{note.date}</time>
        <div className="mt-3">
          <LikeButton targetType="notes" targetSlug={note.slug} />
        </div>
      </header>

      <div className="prose prose-zinc dark:prose-invert max-w-none prose-headings:scroll-mt-20">
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[[rehypeKatex, { strict: "ignore" }]]}
          components={{
            img: ({ src, alt = "" }) => {
              const safeSrc = typeof src === "string" ? src : "";
              const resolvedSrc = toPublicAssetUrl(safeSrc, slugPath);
              return <img src={resolvedSrc} alt={alt} loading="lazy" className="rounded-lg" />;
            },
          }}
        >
          {note.content}
        </ReactMarkdown>
      </div>

      <section className="mt-10 border-t border-zinc-200 dark:border-zinc-800 pt-6">
        <h2 className="text-xl font-semibold mb-3">讨论</h2>
        <GiscusComments term={`notes:${note.slug}`} />
      </section>
    </article>
  );
}
