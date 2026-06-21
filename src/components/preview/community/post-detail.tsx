/* eslint-disable @next/next/no-img-element */
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { PreviewPost } from "../types";

/* Themed blog-post detail page (new design in the community theme). */

function fmtDate(iso?: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export function PostDetailBody({ post }: { post: PreviewPost }) {
  const date = fmtDate(post.publishedAt);
  return (
    <article className="max-w-3xl mx-auto px-6 lg:px-8 pt-28 pb-24">
      <span className="section-chip">Blog</span>
      <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-dark-text mt-5 mb-4 leading-tight">
        {post.title || "Untitled post"}
      </h1>
      <div className="text-dark-muted text-sm mb-8">
        {post.author ? `By ${post.author}` : ""}
        {post.author && date ? " · " : ""}
        {date ?? ""}
      </div>

      {post.coverImageUrl && (
        <img src={post.coverImageUrl} alt="" className="w-full max-h-96 object-cover rounded-2xl border border-dark-border mb-10" />
      )}

      {post.excerpt && <p className="text-dark-secondary text-lg leading-relaxed mb-8">{post.excerpt}</p>}

      <div className="md">
        {post.body?.trim() ? (
          <Markdown remarkPlugins={[remarkGfm]}>{post.body}</Markdown>
        ) : (
          <p className="text-dark-tertiary">No content yet.</p>
        )}
      </div>
    </article>
  );
}
