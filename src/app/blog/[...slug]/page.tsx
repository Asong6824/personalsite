import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { BookOpen, CalendarDays, Clock3, Map, Newspaper, UserRound } from 'lucide-react';

import {
    fetchAllPostSlugs,
    fetchArticleRecommendations,
    fetchPostData,
} from '@/lib/blog-source';
import { CHANNELS_CONFIG } from '@/lib/channels';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { MobileTableOfContents, TableOfContents } from '@/components/ui/TableOfContents';
import StructuredData from '@/components/StructuredData';
import { ArticleInfoItem } from '@/components/article/ArticleInfoItem';
import { ArticleRelationGraph } from '@/components/article/ArticleRelationGraph';
import {
    ARTICLE_PROSE_BASE_CLASSNAME,
    getArticleChannelStyle,
} from '@/components/article/article-channel-styles';
import { createArticleMdxComponents } from '@/components/article/mdx-components';
import { articleMdxOptions } from '@/lib/article/mdx-options';
import { generateArticleStructuredData } from '@/lib/seo-utils';
import {
    estimateReadingMinutes,
    getArticleMediaLabel,
    getArticleMediaType,
} from '@/lib/article/rendering';

export const dynamicParams = true;

export async function generateStaticParams() {
    const paths = await fetchAllPostSlugs();
    return paths;
}

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const postData = await fetchPostData(slug.join('/'));
    if (!postData) {
        return {
            title: '文章未找到',
        };
    }
    return {
        title: postData.frontmatter.title,
        description: postData.frontmatter.description || postData.frontmatter.excerpt,
        openGraph: {
            title: postData.frontmatter.title,
            description: postData.frontmatter.description || postData.frontmatter.excerpt,
            images: postData.frontmatter.coverImage ? [postData.frontmatter.coverImage] : [],
        },
    };
}

export default async function PostPage({ params }) {
    const { slug } = await params;
    const postData = await fetchPostData(slug.join('/'));

    if (!postData) {
        notFound();
    }

    const { frontmatter, content, components, embeds, isDraftPreview } = postData;
    const isTechChannel = frontmatter.channel === 'tech';
    const isLifeChannel = frontmatter.channel === 'life';
    const isFinanceChannel = frontmatter.channel === 'finance';

    const articleSlug = slug.join('/');
    const currentStyle = getArticleChannelStyle(frontmatter.channel);
    const mdxComponents = await createArticleMdxComponents({
        componentNames: components,
        useChannelInkHeadings: isTechChannel || isLifeChannel,
        embeds,
    });
    const channelConfig = frontmatter.channel ? CHANNELS_CONFIG[frontmatter.channel as keyof typeof CHANNELS_CONFIG] : null;
    const columnConfig = channelConfig && frontmatter.column ? channelConfig.columns[frontmatter.column] : null;
    const formattedDate = frontmatter.date ? format(parseISO(frontmatter.date), 'yyyy年MM月dd日', { locale: zhCN }) : '未知日期';
    const readingMinutes = estimateReadingMinutes(content);
    const mediaType = getArticleMediaType(articleSlug, frontmatter);
    const mediaLabel = getArticleMediaLabel(mediaType);
    const recommendations = await fetchArticleRecommendations(frontmatter, articleSlug);
    const structuredData =
        channelConfig && columnConfig && frontmatter.channel && frontmatter.column
            ? generateArticleStructuredData(
                  {
                      slug: articleSlug,
                      title: frontmatter.title,
                      date: frontmatter.date,
                      author: frontmatter.author,
                      tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
                      excerpt: frontmatter.excerpt || frontmatter.description,
                      coverImage: frontmatter.coverImage,
                      channel: frontmatter.channel,
                      column: frontmatter.column,
                      pinned: Boolean(frontmatter.pinned),
                  },
                  frontmatter.channel,
                  frontmatter.column,
                  channelConfig,
                  columnConfig,
              )
            : null;
    const InteractiveHero = mediaType === 'interactive'
        ? (await import('@/components/article/mdx-client-components')).SketchyRAGOverview
        : null;

    const columnHref =
        frontmatter.channel && frontmatter.column && columnConfig
            ? `/blog/${frontmatter.channel}/${frontmatter.column}`
            : null;

    return (
        <div
            className={`min-h-screen ${currentStyle.containerBg}`}
            style={currentStyle.containerStyle}
            {...(isTechChannel && { 'data-tech-page': true })}
            {...(isLifeChannel && { 'data-life-page': true })}
        >
            {structuredData && (
                <StructuredData data={structuredData} id="article-structured-data" />
            )}
            {isDraftPreview && (
                <div className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-full border border-[var(--channel-border)] bg-[var(--channel-card)] px-4 py-2 text-xs font-medium text-[var(--channel-ink)] shadow-md">
                    <span>Umeda 草稿预览模式（未公开发布）</span>
                    <a
                        href={`/api/preview/exit?redirect=${encodeURIComponent(`/blog/${articleSlug}`)}`}
                        className="underline hover:opacity-80"
                    >
                        退出预览
                    </a>
                </div>
            )}
            <div className="pt-20">
                <nav
                    aria-label="面包屑导航"
                    className="flex min-h-14 w-full items-center px-6 sm:px-10 lg:px-16 xl:px-24"
                >
                    <ol className={`flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm md:text-base ${currentStyle.headerMeta}`}>
                        <li>
                            <Link href="/blog" className="font-medium text-[var(--channel-ink)] hover:text-[var(--channel-muted)]">
                                博客
                            </Link>
                        </li>
                        {channelConfig && (
                            <>
                                <li aria-hidden="true">/</li>
                                <li>
                                    <Link
                                        href={`/blog/${frontmatter.channel}`}
                                        className="font-medium text-[var(--channel-ink)] hover:text-[var(--channel-muted)]"
                                    >
                                        {channelConfig.name}
                                    </Link>
                                </li>
                            </>
                        )}
                        {columnConfig && (
                            <>
                                <li aria-hidden="true">/</li>
                                <li>
                                    <Link
                                        href={`/blog/${frontmatter.channel}/${frontmatter.column}`}
                                        className="font-medium text-[var(--channel-ink)] hover:text-[var(--channel-muted)]"
                                    >
                                        {columnConfig.name}
                                    </Link>
                                </li>
                            </>
                        )}
                    </ol>
                </nav>
            </div>

            <div className="mx-auto w-[calc(100vw-2.5rem)] pb-14 pt-8 md:pb-16 md:pt-[8vh] xl:w-[75vw]">
                <div className="article-container mx-auto space-y-16 md:space-y-24 xl:space-y-[12vh]">
                    <section className="xl:min-h-[39vh]">
                        <header className="grid items-start gap-10 xl:grid-cols-12 xl:gap-x-[2.2%]">
                            <div className="xl:col-span-8 xl:col-start-2">
                                <h1 className={`mb-0 break-words text-[clamp(1.875rem,5vw,4.5rem)] font-bold leading-[1.12] tracking-[-0.02em] md:leading-[1.04] ${currentStyle.headerTitle}`}>
                                    {frontmatter.title}
                                </h1>
                                {frontmatter.excerpt && (
                                    <p className={`mt-6 max-w-[46rem] text-lg leading-8 md:mt-8 md:text-2xl md:leading-10 ${currentStyle.headerMeta}`}>
                                        {frontmatter.excerpt}
                                    </p>
                                )}
                                {frontmatter.tags && frontmatter.tags.length > 0 && (
                                    <div className="mt-6 flex flex-wrap gap-2">
                                        {frontmatter.tags.map((tag: string) => (
                                            <Link
                                                key={tag}
                                                href={`/blog?tag=${encodeURIComponent(tag)}`}
                                                className={`rounded-md px-2.5 py-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 ${currentStyle.tagBg}`}
                                            >
                                                #{tag}
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <aside className="grid grid-cols-2 gap-4 text-left sm:grid-cols-3 xl:col-span-2 xl:col-start-10 xl:grid-cols-1 xl:self-end">
                                <ArticleInfoItem icon={BookOpen} label="专栏" value={columnConfig?.name || frontmatter.column} />
                                <ArticleInfoItem icon={UserRound} label="作者" value={frontmatter.author || '阿松'} />
                                <ArticleInfoItem icon={CalendarDays} label="发布" value={formattedDate} />
                                <ArticleInfoItem icon={Clock3} label="阅读时间" value={`${readingMinutes} 分钟`} />
                                {mediaType && (
                                    <ArticleInfoItem
                                        icon={mediaType === 'interactive' ? Map : Newspaper}
                                        label="媒体"
                                        value={mediaLabel}
                                    />
                                )}
                            </aside>
                        </header>
                    </section>

                    {mediaType && (
                        <section className="mx-auto grid w-full xl:grid-cols-12 xl:gap-x-[2.2%]">
                            {InteractiveHero && (
                                <div className="not-prose article-top-media rounded-xl border border-[var(--channel-border)] bg-[color-mix(in_srgb,var(--channel-card)_42%,transparent)] p-4 md:p-6 xl:col-span-10 xl:col-start-2 [&>div]:my-0">
                                    <InteractiveHero />
                                </div>
                            )}
                            {mediaType === 'video' && (
                                <div className="article-top-media overflow-hidden rounded-xl border border-[var(--channel-border)] bg-site-neutral-950 xl:col-span-10 xl:col-start-2">
                                    <iframe
                                        src={frontmatter.heroVideo || frontmatter.videoUrl}
                                        title={`${frontmatter.title} 视频`}
                                        className="aspect-video w-full"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                    />
                                </div>
                            )}
                            {mediaType === 'image' && (
                                <div className="article-top-media relative aspect-[16/9] overflow-hidden rounded-xl border border-[var(--channel-border)] xl:col-span-10 xl:col-start-2">
                                    <Image
                                        src={frontmatter.coverImage}
                                        alt={`${frontmatter.title} 封面图`}
                                        fill
                                        style={{ objectFit: 'cover' }}
                                        priority
                                        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 88vw, 1120px"
                                    />
                                </div>
                            )}
                        </section>
                    )}

                    <div className="xl:grid xl:grid-cols-12 xl:gap-x-[2.2%]">
                        <article className="mx-auto w-full min-w-0 xl:col-span-8 xl:col-start-2 xl:mx-0">
                            <MobileTableOfContents />

                            <div className={`${ARTICLE_PROSE_BASE_CLASSNAME} ${currentStyle.prose}`}>
                                <MDXRemote
                                    source={content}
                                    components={mdxComponents}
                                    options={articleMdxOptions}
                                />
                            </div>

                            <ArticleRelationGraph
                                currentTitle={frontmatter.title}
                                currentSlug={articleSlug}
                                recommendations={recommendations}
                            />

                            <div className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--channel-card-hover)] pt-8 text-sm">
                                {columnHref && columnConfig ? (
                                    <Link
                                        href={columnHref}
                                        className={`inline-flex min-h-11 items-center font-medium ${isFinanceChannel ? 'text-site-lime-700 hover:text-site-neutral-900' : 'text-[var(--channel-ink)] hover:text-[var(--channel-muted)]'}`}
                                    >
                                        &larr; 返回「{columnConfig.name}」专栏
                                    </Link>
                                ) : (
                                    <span />
                                )}
                                <Link
                                    href="/blog"
                                    className="inline-flex min-h-11 items-center font-medium text-[var(--channel-muted)] transition-colors hover:text-[var(--channel-ink)]"
                                >
                                    浏览全部文章 &rarr;
                                </Link>
                            </div>
                        </article>

                        <aside className="relative hidden xl:col-span-2 xl:col-start-11 xl:block">
                            <div className="sticky top-28 max-h-[calc(100svh-8rem)] space-y-4 overflow-y-auto pr-2">
                                <TableOfContents />
                            </div>
                        </aside>
                    </div>
                </div>
            </div>
        </div>
    );
}
