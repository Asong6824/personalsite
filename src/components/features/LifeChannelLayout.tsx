"use client";

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { format, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';

import { BookShelf } from '@/components/features/BookShelf3D';
import { LifeSketchbookPromo } from '@/components/features/LifeSketchbook/LifeSketchbookPromo';
import TravelSection from '@/components/features/TravelSection';
import SunlitBackground from '@/components/features/SunlitBackground';
import { bookshelfBooks } from '@/data/bookshelf-books';
import styles from '@/app/home.module.css';
import type { ChannelConfig, Post } from '@/types';

interface LifeChannelLayoutProps {
    channelKey: string;
    channelConfig: ChannelConfig;
    posts: Post[];
}

export default function LifeChannelLayout({
    channelKey,
    channelConfig,
    posts,
}: LifeChannelLayoutProps) {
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
        <div
            className={`min-h-screen ${styles.scholarlyPalette}`}
            style={{ backgroundColor: 'var(--channel-bg)' }}
            data-life-page
        >
            <div className="relative z-10">
                <section
                    id="hero"
                    className={`relative flex min-h-svh w-full items-center justify-center overflow-hidden ${styles.scholarlyTheme}`}
                    style={{ backgroundColor: 'transparent' }}
                >
                    <SunlitBackground />
                    <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center">
                        <h1 className="serifFont displayHeadline mb-4 text-5xl font-bold tracking-tight text-[var(--theme-ink)] md:text-7xl">
                            阿松的生活杂记
                        </h1>
                        <p className="font-mono text-sm uppercase tracking-widest text-[var(--theme-outline)]">
                            Life &amp; Travel
                        </p>
                    </div>
                </section>

                <TravelSection />

                <LifeSketchbookPromo />

                <section
                    className="relative w-full border-t border-site-ink/12 bg-[var(--theme-surface)] pt-14 md:pt-20"
                    aria-labelledby="life-bookshelf-heading"
                >
                    <div className="mx-auto mb-6 flex max-w-6xl flex-wrap items-end justify-between gap-6 px-6 md:px-10">
                        <div className="max-w-xl">
                            <p className="font-mono text-xs uppercase tracking-[0.2em] text-site-stone-600">
                                Interactive Library
                            </p>
                            <h2 id="life-bookshelf-heading" className="mt-2 font-serif text-3xl font-semibold text-[var(--theme-ink)] md:text-5xl">
                                可翻阅的书房
                            </h2>
                        </div>
                        <Link
                            href="/blog/life/bookshelf"
                            className="inline-flex min-h-11 shrink-0 items-center justify-center border border-site-ink bg-site-ink px-5 text-sm font-medium text-site-canvas transition-opacity hover:opacity-85"
                        >
                            进入完整体验 →
                        </Link>
                    </div>
                    <div className="relative h-[80dvh] min-h-[560px] w-full">
                        <BookShelf books={bookshelfBooks} />
                    </div>
                </section>

                <section className="border-t border-site-ink/12 py-16 md:py-28" style={{ backgroundColor: 'var(--theme-surface)' }}>
                    <div className="container mx-auto px-4 sm:px-6">
                        <div className="mb-12 text-center md:mb-16">
                            <h2 className="font-serif text-3xl font-semibold md:text-4xl" style={{ color: 'var(--theme-ink)' }}>
                                精选专栏
                            </h2>
                            <p className="mx-auto mt-3 max-w-2xl px-4 text-base md:text-lg" style={{ color: 'var(--theme-outline)' }}>
                                深度探索生活的各个维度
                            </p>
                            <div className="mx-auto mt-6 h-px w-12" style={{ backgroundColor: 'var(--theme-outline-variant)' }} />
                        </div>

                        <div className="space-y-6">
                            {Object.entries(postsByColumn).map(([columnKey, { config, posts: columnPosts }]) => {
                                const coverSrc = config.cover || config.coverImage;
                                return (
                                    <div
                                        key={columnKey}
                                        className="overflow-hidden border border-[var(--theme-outline-variant)] bg-[var(--theme-surface-high)] transition-colors duration-200"
                                    >
                                        <div className="flex flex-col md:flex-row">
                                            {coverSrc ? (
                                                <div className="relative h-60 w-full overflow-hidden md:h-auto md:min-h-[260px] md:w-1/2">
                                                    <Image
                                                        src={coverSrc}
                                                        alt={config.name || '专栏封面'}
                                                        fill
                                                        className="object-cover transition-transform duration-500 hover:scale-[1.03]"
                                                        sizes="(max-width: 768px) 100vw, 50vw"
                                                    />
                                                </div>
                                            ) : null}

                                            <div className={`flex flex-col items-start justify-center p-8 text-left ${coverSrc ? 'w-full md:w-1/2' : 'w-full'}`}>
                                                <h3 className="w-full font-serif text-2xl font-semibold text-[var(--theme-ink)]">
                                                    {config.name}
                                                </h3>
                                                <p className="mt-3 w-full line-clamp-3 leading-relaxed text-[var(--theme-outline)]">
                                                    {config.description}
                                                </p>
                                                <div className="mt-6 flex w-full items-center justify-between gap-4">
                                                    <span className="font-mono text-xs text-[var(--theme-outline)]">
                                                        {columnPosts.length} 篇文章
                                                    </span>
                                                    <Link
                                                        href={`/blog/${channelKey}/${columnKey}`}
                                                        className="inline-flex min-h-11 items-center justify-center bg-site-blue-700 px-6 py-2.5 font-serif text-sm font-medium text-site-stone-50 transition-colors hover:bg-site-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 focus-visible:ring-offset-2"
                                                    >
                                                        阅读专栏 →
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                <section className="border-t border-site-ink/12 py-16 md:py-28" style={{ backgroundColor: 'var(--theme-surface)' }}>
                    <div className="container mx-auto px-4 sm:px-6">
                        <div className="mb-12 text-center md:mb-16">
                            <h2 className="font-serif text-3xl font-semibold md:text-4xl" style={{ color: 'var(--theme-ink)' }}>
                                精选博文
                            </h2>
                            <p className="mx-auto mt-3 max-w-2xl px-4 text-base md:text-lg" style={{ color: 'var(--theme-outline)' }}>
                                最新的生活感悟与旅行记录
                            </p>
                            <div className="mx-auto mt-6 h-px w-12" style={{ backgroundColor: 'var(--theme-outline-variant)' }} />
                        </div>

                        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {featuredPosts.map((post) => (
                                <article
                                    key={post.slug}
                                    className="group overflow-hidden border border-[var(--theme-outline-variant)] bg-[var(--theme-surface-high)] transition-colors duration-200 hover:bg-site-stone-300/70"
                                >
                                    <Link
                                        href={`/blog/${post.slug}`}
                                        className="flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-site-blue-600"
                                    >
                                        {post.coverImage ? (
                                            <div className="relative aspect-video w-full overflow-hidden border-b border-[var(--theme-outline-variant)]">
                                                <Image
                                                    src={post.coverImage}
                                                    alt={post.title || '文章封面'}
                                                    fill
                                                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                />
                                            </div>
                                        ) : null}

                                        <div className="flex flex-1 flex-col justify-between p-6 md:p-7">
                                            <div>
                                                <div className="mb-4 flex flex-wrap items-center gap-2">
                                                    {post.pinned && (
                                                        <span className="bg-site-blue-700 px-2.5 py-0.5 text-xs font-medium text-site-stone-50">
                                                            置顶
                                                        </span>
                                                    )}
                                                    {post.column && postsByColumn[post.column]?.config?.name && (
                                                        <span className="border border-site-blue-700/30 bg-site-canvas px-2.5 py-0.5 text-xs font-medium text-site-blue-800">
                                                            {postsByColumn[post.column].config.name}
                                                        </span>
                                                    )}
                                                </div>
                                                <h3 className="font-serif text-xl font-semibold leading-snug text-[var(--theme-ink)] line-clamp-2">
                                                    {post.title}
                                                </h3>
                                                {post.excerpt && (
                                                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-[var(--theme-outline)]">
                                                        {post.excerpt}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="mt-6 flex items-center justify-between border-t border-[var(--theme-outline-variant)] pt-4 font-mono text-xs text-[var(--theme-outline)]">
                                                <span>{post.author || '阿松'}</span>
                                                <time dateTime={post.date}>
                                                    {format(parseISO(post.date), 'yyyy.MM.dd', { locale: zhCN })}
                                                </time>
                                            </div>
                                        </div>
                                    </Link>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}
