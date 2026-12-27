"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { format, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { ArrowUpRight } from 'lucide-react';

import ProgrammerDetails from '@/components/features/ProgrammerDetails';
import type { ChannelConfig, Post } from '@/types';

interface TechChannelLayoutProps {
    channelKey: string;
    channelConfig: ChannelConfig;
    posts: Post[];
}

export default function TechChannelLayout({
    channelKey,
    channelConfig,
    posts,
}: TechChannelLayoutProps) {
    const postsByColumn = React.useMemo(() => {
        const grouped: Record<string, { config: ChannelConfig['columns'][string]; posts: Post[] }> = {};

        posts.forEach((post) => {
            if (post.channel === channelKey) {
                const columnKey = post.column;
                const config = channelConfig.columns[columnKey];
                if (!config) return;
                if (!grouped[columnKey]) {
                    grouped[columnKey] = {
                        config,
                        posts: [],
                    };
                }
                grouped[columnKey].posts.push(post);
            }
        });

        return grouped;
    }, [posts, channelKey, channelConfig]);

    const featuredPosts = posts.slice(0, 6);

    return (
        <div className="min-h-screen bg-[var(--channel-bg)] text-[var(--channel-ink)]" data-tech-page>
            <motion.section
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="relative flex min-h-[78svh] items-center justify-center border-b border-site-ink/15 py-16 pt-28 md:py-24 md:pt-32"
            >
                <div className="mx-auto w-full max-w-7xl px-6 sm:px-10 lg:px-12">
                    <div className="flex flex-col gap-10 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
                        <div className="flex-1 text-left">
                            <h1 className="font-serif text-4xl font-semibold leading-tight tracking-[-0.03em] text-[var(--channel-ink)] sm:text-5xl lg:text-6xl">
                                探索技术前沿
                            </h1>
                            <p className="mt-5 text-lg leading-relaxed text-[var(--channel-muted)] sm:text-xl md:text-2xl">
                                谦逊，自驱，持续
                            </p>
                            <p className="mt-4 max-w-xl text-base leading-7 text-[var(--channel-muted)] md:text-lg">
                                拥抱变化，持续进步。探索技术与系统的边界，让有趣发生。
                            </p>
                            <div className="mt-8 flex flex-wrap items-center gap-4">
                                <a
                                    href="#tech-columns"
                                    className="inline-flex min-h-11 items-center border border-site-ink bg-site-ink px-5 py-2.5 text-sm font-medium text-site-canvas transition-opacity hover:opacity-85"
                                >
                                    浏览技术专栏
                                </a>
                                <a
                                    href="#tech-posts"
                                    className="inline-flex min-h-11 items-center border border-site-ink/25 px-5 py-2.5 text-sm font-medium text-site-ink transition-colors hover:bg-site-stone-200"
                                >
                                    最近文章 ({posts.length})
                                </a>
                            </div>
                        </div>

                        <div className="flex flex-1 items-center justify-center lg:pl-8">
                            <div className="w-full max-w-sm md:max-w-md lg:max-w-lg">
                                <Image
                                    src="/images/channels/tech-cover.svg"
                                    alt="技术频道插图"
                                    width={500}
                                    height={400}
                                    className="h-auto w-full"
                                    priority
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </motion.section>

            <ProgrammerDetails />

            <section id="tech-columns" className="border-b border-site-ink/15 py-16 lg:py-24">
                <div className="mx-auto w-full max-w-7xl px-6 sm:px-10 lg:px-12">
                    <div className="mb-10 flex flex-col gap-3 md:mb-12 md:flex-row md:items-end md:justify-between">
                        <div>
                            <h2 className="font-serif text-3xl font-semibold tracking-[-0.02em] text-[var(--channel-ink)] md:text-4xl">
                                精选专栏
                            </h2>
                            <p className="mt-2 max-w-2xl text-base text-[var(--channel-muted)]">
                                深入探索各个技术领域，分享实战经验与工程思考
                            </p>
                        </div>
                        <Link
                            href="/blog/columns"
                            className="inline-flex min-h-11 items-center text-sm font-medium text-site-stone-700 transition-colors hover:text-site-ink"
                        >
                            查看全站专栏 →
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                        {Object.entries(postsByColumn).map(([columnKey, { config, posts: columnPosts }]) => {
                            const coverSrc = config.cover || config.coverImage;
                            return (
                                <Link
                                    key={columnKey}
                                    href={`/blog/${channelKey}/${columnKey}`}
                                    className="group flex flex-col overflow-hidden border border-[var(--channel-border)] bg-[var(--channel-card)] transition-colors duration-200 hover:bg-[var(--channel-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600"
                                >
                                    {coverSrc ? (
                                        <div className="relative h-52 w-full overflow-hidden border-b border-[var(--channel-border)]">
                                            <Image
                                                src={coverSrc}
                                                alt={config.name || '专栏封面'}
                                                fill
                                                className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                                sizes="(max-width: 768px) 100vw, 50vw"
                                            />
                                        </div>
                                    ) : null}

                                    <div className="flex flex-1 flex-col justify-between p-6 md:p-8">
                                        <div>
                                            <div className="mb-3 flex items-center justify-between font-mono text-xs text-[var(--channel-muted)]">
                                                <span>{columnKey.toUpperCase()}</span>
                                                <span>{columnPosts.length} 篇文章</span>
                                            </div>
                                            <h3 className="font-serif text-2xl font-semibold text-[var(--channel-ink)]">
                                                {config.name}
                                            </h3>
                                            <p className="mt-3 line-clamp-3 text-sm leading-6 text-[var(--channel-muted)] md:text-base">
                                                {config.description}
                                            </p>
                                        </div>
                                        <div className="mt-6 flex items-center justify-between border-t border-site-ink/12 pt-4 text-sm font-medium text-[var(--channel-ink)]">
                                            <span>阅读专栏</span>
                                            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </section>

            <section id="tech-posts" className="py-16 lg:py-24">
                <div className="mx-auto w-full max-w-7xl px-6 sm:px-10 lg:px-12">
                    <div className="mb-10 flex flex-col gap-3 md:mb-12 md:flex-row md:items-end md:justify-between">
                        <div>
                            <h2 className="font-serif text-3xl font-semibold tracking-[-0.02em] text-[var(--channel-ink)] md:text-4xl">
                                精选文章
                            </h2>
                            <p className="mt-2 max-w-2xl text-base text-[var(--channel-muted)]">
                                最新的技术洞察与工程实践
                            </p>
                        </div>
                        <Link
                            href="/blog"
                            className="inline-flex min-h-11 items-center text-sm font-medium text-site-stone-700 transition-colors hover:text-site-ink"
                        >
                            浏览全部文章 →
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {featuredPosts.map((post) => {
                            const columnName = post.column ? postsByColumn[post.column]?.config?.name : undefined;
                            return (
                                <article
                                    key={post.slug}
                                    className="group flex flex-col overflow-hidden border border-[var(--channel-border)] bg-[var(--channel-card)] transition-colors duration-200 hover:bg-[var(--channel-card-hover)]"
                                >
                                    <Link
                                        href={`/blog/${post.slug}`}
                                        className="flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-site-blue-600"
                                    >
                                        {post.coverImage ? (
                                            <div className="relative aspect-video w-full overflow-hidden border-b border-[var(--channel-border)]">
                                                <Image
                                                    src={post.coverImage}
                                                    alt={post.title || '文章封面'}
                                                    fill
                                                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                />
                                            </div>
                                        ) : null}

                                        <div className="flex flex-1 flex-col justify-between p-6">
                                            <div>
                                                <div className="mb-3 flex flex-wrap items-center gap-2">
                                                    {post.pinned && (
                                                        <span className="bg-site-red-700 px-2 py-0.5 text-xs font-medium text-site-stone-50">
                                                            置顶
                                                        </span>
                                                    )}
                                                    {columnName && (
                                                        <span className="border border-site-ink/20 bg-site-canvas px-2 py-0.5 font-mono text-xs text-site-ink">
                                                            {columnName}
                                                        </span>
                                                    )}
                                                </div>
                                                <h3 className="font-serif text-xl font-semibold leading-snug text-[var(--channel-ink)] line-clamp-2">
                                                    {post.title}
                                                </h3>
                                                {post.excerpt && (
                                                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-[var(--channel-muted)]">
                                                        {post.excerpt}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="mt-6 flex items-center justify-between border-t border-site-ink/12 pt-4 font-mono text-xs text-[var(--channel-muted)]">
                                                <span>{post.author || '阿松'}</span>
                                                <time dateTime={post.date}>
                                                    {format(parseISO(post.date), 'yyyy.MM.dd', { locale: zhCN })}
                                                </time>
                                            </div>
                                        </div>
                                    </Link>
                                </article>
                            );
                        })}
                    </div>
                </div>
            </section>
        </div>
    );
}
