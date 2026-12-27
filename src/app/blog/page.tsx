import { Suspense } from 'react';
import Link from 'next/link';

import { BlogKnowledgeMap } from '@/components/features/BlogKnowledgeMap';
import { BlogPostArchive, type ArchivePostItem } from '@/components/features/BlogPostArchive';
import { CHANNELS_CONFIG } from '@/lib/channels';
import { fetchBlogContentGraph, fetchSortedPostsData } from '@/lib/blog-source';
import { buildKnowledgeMapLayout } from '@/lib/knowledge-map-layout';

export const metadata = {
    title: '博客',
    description: '阿松的个人主页：技术、创作、生活与投资记录。',
};

export default async function BlogIndexPage() {
    const [allPosts, contentGraph] = await Promise.all([
        fetchSortedPostsData(),
        fetchBlogContentGraph(),
    ]);
    const sortedPosts = [...allPosts].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
    const contentGraphSlugs = new Set([
        ...contentGraph.trails.flatMap((trail) => trail.articles),
        ...contentGraph.relations.flatMap((relation) => [relation.from, relation.to]),
    ]);
    const knowledgeMapPosts = allPosts
        .filter((post) => contentGraphSlugs.has(post.slug))
        .map((post) => ({
            slug: post.slug,
            title: post.title,
            date: post.date,
            channel: post.channel,
            column: post.column,
            tags: post.tags,
            excerpt: post.excerpt,
        }));

    const knowledgeMapLayout = buildKnowledgeMapLayout(
        knowledgeMapPosts,
        contentGraph.trails,
        contentGraph.relations,
    );

    const channels = Object.entries(CHANNELS_CONFIG).map(([key, config]) => ({
        key,
        ...config,
        count: allPosts.filter((post) => post.channel === key).length,
    }));

    const archivePosts: ArchivePostItem[] = sortedPosts.map((post) => ({
        slug: post.slug,
        title: post.title,
        date: post.date,
        channel: post.channel,
        channelName:
            CHANNELS_CONFIG[post.channel as keyof typeof CHANNELS_CONFIG]?.name ?? post.channel,
        excerpt: post.excerpt,
        tags: post.tags ?? [],
    }));

    return (
        <div className="min-h-screen bg-[var(--channel-bg)] text-[var(--channel-ink)]">
            <div className="mx-auto w-full max-w-[1480px] px-6 pb-24 pt-32 sm:px-10 lg:px-16 lg:pb-32 lg:pt-40">
                <header className="grid gap-8 pb-12 lg:grid-cols-12 lg:gap-8 lg:pb-14">
                    <div className="lg:col-span-4">
                        <p className="mb-4 font-mono text-xs uppercase tracking-[0.24em] text-[var(--channel-muted)]">
                            Blog / 文章目录
                        </p>
                        <h1 className="font-serif text-4xl font-semibold tracking-[-0.03em] text-site-ink sm:text-5xl">
                            大盈若冲
                        </h1>
                    </div>
                    <div className="lg:col-span-8 lg:pt-6">
                        <div className="max-w-2xl space-y-2 text-base leading-7 text-site-stone-600 sm:text-lg sm:leading-8">
                            <p>我致力于探索新技术，让生活变得更有趣、更丰富、更有质感。</p>
                            <p>我喜欢旅行、收集，也享受接触新事物的过程。</p>
                            <p>这里是我的数字花园，记录我想记录的内容。</p>
                        </div>
                        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs tracking-[0.12em] text-[var(--channel-muted)]">
                            <span>共 {allPosts.length} 篇文章 · 持续更新</span>
                            <Link
                                href="/blog/columns"
                                className="text-site-ink underline decoration-site-ink/30 underline-offset-4 transition-opacity hover:opacity-70"
                            >
                                浏览全部专栏 →
                            </Link>
                        </div>
                    </div>
                </header>

                <section aria-labelledby="channels-heading" className="border-b border-[var(--channel-ink)]/25 py-12 lg:py-16">
                    <div className="mb-8 flex items-baseline justify-between gap-6">
                        <h2 id="channels-heading" className="text-sm font-semibold tracking-[0.12em]">按频道浏览</h2>
                        <span className="font-mono text-xs uppercase tracking-[0.16em] text-[var(--channel-muted)]">Four directions</span>
                    </div>
                    <div className="grid border-l border-t border-[var(--channel-ink)]/20 sm:grid-cols-2 lg:grid-cols-4">
                        {channels.map((channel, index) => (
                            <Link
                                key={channel.key}
                                href={`/blog/${channel.key}`}
                                className="group flex min-h-60 flex-col justify-between border-b border-r border-[var(--channel-ink)]/20 p-6 transition-colors duration-200 hover:bg-[var(--channel-card)] focus-visible:bg-[var(--channel-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-site-blue-600/50 lg:min-h-72 lg:p-8"
                            >
                                <div className="flex items-start justify-between font-mono text-xs text-[var(--channel-muted)]">
                                    <span>0{index + 1}</span>
                                    <span>{channel.count > 0 ? `${channel.count} 篇` : '筹备中'}</span>
                                </div>
                                <div>
                                    <h3 className="mb-3 font-serif text-4xl tracking-[-0.04em] lg:text-5xl">{channel.name}</h3>
                                    <p className="max-w-[15rem] text-sm leading-6 text-[var(--channel-muted)]">{channel.description}</p>
                                    <span className="mt-6 inline-block text-sm transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true">进入频道 →</span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>

                <BlogKnowledgeMap
                    nodes={knowledgeMapLayout.nodes}
                    links={knowledgeMapLayout.links}
                    trails={contentGraph.trails}
                />

                <Suspense fallback={null}>
                    <BlogPostArchive
                        posts={archivePosts}
                        channels={channels.map(({ key, name, count }) => ({ key, name, count }))}
                    />
                </Suspense>
            </div>
        </div>
    );
}
