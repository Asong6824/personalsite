import { timingSafeEqual } from "node:crypto";
import Image from "next/image";
import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";
import { zhCN } from "date-fns/locale";
import { BookOpen, CalendarDays, Clock3, UserRound } from "lucide-react";
import { MDXRemote } from "next-mdx-remote/rsc";

import { ArticleInfoItem } from "@/components/article/ArticleInfoItem";
import { getArticleChannelStyle } from "@/components/article/article-channel-styles";
import { createArticleMdxComponents } from "@/components/article/mdx-components";
import { analyzeMdxComponents } from "@/lib/article/mdx-component-analysis";
import { articleMdxOptions } from "@/lib/article/mdx-options";
import { estimateReadingMinutes, getArticleMediaType } from "@/lib/article/rendering";
import { fetchRemoteDraftPreview } from "@/lib/blog-source";
import { CHANNELS_CONFIG } from "@/lib/channels";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Umeda 草稿预览",
  robots: { index: false, follow: false },
};

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export default async function EmbeddedDraftPreviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const pick = (key: string) => {
    const val = params[key];
    return Array.isArray(val) ? (val[0] ?? "") : (val ?? "");
  };

  const previewId = pick("id").trim();
  const previewToken = pick("token").trim();
  const providedSecret = pick("secret").trim();
  const isEmbedded = pick("embed") === "1";

  const expectedSecret = process.env.BLOG_PREVIEW_SECRET?.trim();
  if (expectedSecret && (!providedSecret || !safeEqual(providedSecret, expectedSecret))) {
    notFound();
  }
  if (!previewId || !previewToken) {
    notFound();
  }

  const preview = await fetchRemoteDraftPreview(previewId, previewToken);
  if (!preview?.post) {
    notFound();
  }

  const { post } = preview;
  const { frontmatter, content, embeds = [] } = post;
  const analyzed = analyzeMdxComponents(content);
  const isTechChannel = frontmatter.channel === "tech";
  const isLifeChannel = frontmatter.channel === "life";

  const currentStyle = getArticleChannelStyle(frontmatter.channel);
  const mdxComponents = await createArticleMdxComponents({
    componentNames: analyzed.components,
    useChannelInkHeadings: isTechChannel || isLifeChannel,
    embeds,
  });

  const channelConfig = frontmatter.channel
    ? CHANNELS_CONFIG[frontmatter.channel as keyof typeof CHANNELS_CONFIG]
    : null;
  const columnConfig =
    channelConfig && frontmatter.column ? channelConfig.columns[frontmatter.column] : null;
  let formattedDate = "未知日期";
  if (frontmatter.date) {
    try {
      formattedDate = format(parseISO(frontmatter.date), "yyyy年MM月dd日", { locale: zhCN });
    } catch {
      formattedDate = frontmatter.date;
    }
  }
  const readingMinutes = estimateReadingMinutes(content);
  const mediaType = getArticleMediaType(post.slug, frontmatter);

  return (
    <div
      className={`min-h-screen ${currentStyle.containerBg}`}
      style={currentStyle.containerStyle}
      {...(isTechChannel && { "data-tech-page": true })}
      {...(isLifeChannel && { "data-life-page": true })}
    >
      <main
        className={
          isEmbedded
            ? "mx-auto w-full max-w-[900px] px-6 pb-16 pt-8 sm:px-10"
            : "mx-auto w-[calc(100vw-2.5rem)] pb-14 pt-24 xl:w-[75vw]"
        }
      >
        <div className="mx-auto article-container space-y-12">
          <header className="space-y-5 border-b border-[var(--channel-border)] pb-8">
            <div className={`flex flex-wrap items-center gap-2 text-xs ${currentStyle.headerMeta}`}>
              <span className="rounded-full border border-[var(--channel-border)] bg-[var(--channel-card)] px-2.5 py-0.5 font-medium">
                真站预览
              </span>
              {channelConfig && <span>{channelConfig.name}</span>}
              {columnConfig && (
                <>
                  <span>/</span>
                  <span>{columnConfig.name}</span>
                </>
              )}
            </div>

            <h1
              className={`${
                isEmbedded
                  ? "text-3xl sm:text-4xl font-bold leading-tight"
                  : "text-[clamp(2.6rem,5.4vw,4.8rem)] font-bold leading-[1.02]"
              } break-words ${currentStyle.headerTitle}`}
            >
              {frontmatter.title || "未命名文章"}
            </h1>

            {frontmatter.excerpt && (
              <p className={`max-w-[46rem] text-base leading-8 sm:text-lg ${currentStyle.headerMeta}`}>
                {frontmatter.excerpt}
              </p>
            )}

            {frontmatter.tags && frontmatter.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {frontmatter.tags.map((tag) => (
                  <span key={tag} className={`rounded-md px-2.5 py-1 text-xs ${currentStyle.tagBg}`}>
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
              <ArticleInfoItem icon={BookOpen} label="专栏" value={columnConfig?.name || frontmatter.column || "—"} />
              <ArticleInfoItem icon={UserRound} label="作者" value={frontmatter.author || "阿松"} />
              <ArticleInfoItem icon={CalendarDays} label="发布" value={formattedDate} />
              <ArticleInfoItem icon={Clock3} label="阅读时间" value={`${readingMinutes} 分钟`} />
            </div>
          </header>

          {mediaType === "image" && frontmatter.coverImage && (
            <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-[var(--channel-border)]">
              <Image
                src={frontmatter.coverImage}
                alt={`${frontmatter.title} 封面图`}
                fill
                style={{ objectFit: "cover" }}
                sizes="(max-width: 900px) 100vw, 900px"
              />
            </div>
          )}

          <article className="mx-auto w-full min-w-0">
            <div
              className={`prose article-reading-prose dark:prose-invert max-w-none
              ${currentStyle.prose}
              [&_:not(pre)>code]:text-site-pink-600 dark:[&_:not(pre)>code]:text-site-pink-400
              [&_:not(pre)>code]:bg-site-neutral-200/50 dark:[&_:not(pre)>code]:bg-site-neutral-800/50
              [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:rounded-md
              [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-sm
              [&_:not(pre)>code]:before:content-none [&_:not(pre)>code]:after:content-none
              prose-pre:bg-[var(--channel-card)] dark:prose-pre:bg-[var(--channel-card)]
              prose-pre:text-[var(--channel-ink)]
              prose-pre:rounded-xl
              prose-pre:border prose-pre:border-[var(--channel-card-hover)]
              prose-pre:p-4
              prose-pre:my-6`}
            >
              <MDXRemote
                source={content}
                components={mdxComponents}
                options={articleMdxOptions}
              />
            </div>
          </article>
        </div>
      </main>
    </div>
  );
}
