import { ArrowLeft, ArrowRight } from 'lucide-react';
import { BLOG_POSTS } from '../data/blogPosts.ts';
import { formatDate } from '../lib/cmms.ts';
import { Link } from '../lib/router.tsx';
import { PublicFooter, PublicHeader } from './LandingPage.tsx';

export function BlogIndexPage() {
  return (
    <div className="min-h-screen bg-white font-body text-[#0F172A]">
      <PublicHeader />

      <section className="border-b border-[#E2E8F0]">
        <div className="mx-auto max-w-[1040px] px-5 py-12 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="h-px w-6 bg-[#0369A1]" />
            <span className="label-micro text-[#0369A1]">From the biomedical desk</span>
          </div>
          <h1 className="mt-3 max-w-2xl font-heading text-[36px] font-bold leading-[1.1] tracking-[-0.03em]">
            Notes on keeping medical equipment ready
          </h1>
          <p className="mt-3 max-w-xl text-[14.5px] leading-[1.55] text-slate-600">
            Maintenance strategy, compliance evidence and what automation actually changes for a
            hospital biomedical department.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1040px] px-5 py-10 lg:px-8">
        <div className="grid gap-5 md:grid-cols-3">
          {BLOG_POSTS.map((post) => (
            <Link
              key={post.slug}
              to={`/blog/${post.slug}`}
              className="group flex flex-col overflow-hidden rounded-sm border border-[#E2E8F0] bg-white transition-colors hover:border-[#0369A1]"
            >
              <div className="telemetry-grid flex h-24 items-end border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#0369A1]">
                  {post.category}
                </span>
              </div>
              <div className="flex flex-1 flex-col px-4 py-4">
                <h2 className="font-heading text-[15px] font-semibold leading-[1.35] text-[#0F172A] group-hover:text-[#0369A1]">
                  {post.title}
                </h2>
                <p className="mt-2 flex-1 text-[12.5px] leading-[1.55] text-slate-600">
                  {post.excerpt}
                </p>
                <div className="mt-4 flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>
                    {formatDate(post.published_at)} · {post.read_minutes} min read
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-300 group-hover:text-[#0369A1]" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

export function BlogArticlePage({ slug }: { slug: string }) {
  const post = BLOG_POSTS.find((p) => p.slug === slug);

  if (!post) {
    return (
      <div className="min-h-screen bg-white font-body text-[#0F172A]">
        <PublicHeader />
        <div className="mx-auto max-w-[760px] px-5 py-16 text-center">
          <h1 className="font-heading text-[24px] font-bold">Article not found</h1>
          <Link to="/blog" className="mt-4 inline-flex items-center gap-1.5 text-[14px] text-[#0369A1]">
            <ArrowLeft className="h-4 w-4" />
            Back to all articles
          </Link>
        </div>
        <PublicFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-body text-[#0F172A]">
      <PublicHeader />

      <article className="mx-auto max-w-[760px] px-5 py-12 lg:px-8">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-[#0369A1]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All notes
        </Link>

        <div className="mt-6 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.06em] text-slate-500">
          <span className="text-[#0369A1]">{post.category}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDate(post.published_at)}</span>
          <span aria-hidden="true">·</span>
          <span>{post.read_minutes} min read</span>
        </div>

        <h1 className="mt-3 font-heading text-[32px] font-bold leading-[1.18] tracking-[-0.025em] text-[#0F172A]">
          {post.title}
        </h1>

        <p className="mt-4 text-[16px] leading-[1.6] text-slate-600">{post.excerpt}</p>

        <div className="mt-6 border-y border-[#E2E8F0] py-3 text-[13px] text-slate-600">
          <span className="font-medium text-[#0F172A]">{post.author}</span>
          <span className="mx-2 text-slate-300">·</span>
          <span>{post.author_role}</span>
        </div>

        <div className="mt-8 space-y-5 text-[15.5px] leading-[1.75] text-slate-700">
          {post.body.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>
      </article>

      <PublicFooter />
    </div>
  );
}
