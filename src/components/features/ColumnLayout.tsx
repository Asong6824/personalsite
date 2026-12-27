"use client";

import React from 'react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { ArrowLeft, ArrowUpRight, CalendarDays, UserRound } from 'lucide-react';
import type { ChannelConfig, ColumnConfig, Post } from '@/types';

interface ColumnLayoutProps {
    channelKey: string;
    channelConfig: Partial<ChannelConfig> & { name?: string };
    columnKey?: string;
    columnConfig: Partial<ColumnConfig> & { name?: string; description?: string };
    posts: Post[];
}

function getChannelAccent(channelKey: string) {
    switch (channelKey) {
        case 'life':
            return {
                accentText: 'text-site-blue-700',
                badgeBg: 'bg-site-blue-100 text-site-blue-900 border-site-blue-300',
                hoverBorder: 'hover:border-site-blue-500/60',
            };
        case 'finance':
            return {
                accentText: 'text-site-lime-700',
                badgeBg: 'bg-site-lime-100 text-site-lime-900 border-site-lime-300',
                hoverBorder: 'hover:border-site-lime-600/60',
            };
        case 'creative':
            return {
                accentText: 'text-site-violet-700',
                badgeBg: 'bg-site-violet-100 text-site-violet-900 border-site-violet-300',
                hoverBorder: 'hover:border-site-violet-500/60',
            };
        case 'tech':
        default:
            return {
                accentText: 'text-site-ink',
                badgeBg: 'bg-site-stone-200 text-site-ink border-site-stone-400',
                hoverBorder: 'hover:border-site-ink/45',
            };
    }
}

export default function ColumnLayout({
    channelKey,
    channelConfig,
    columnConfig,
    posts,
}: ColumnLayoutProps) {
    const isTechChannel = channelKey === 'tech';
    const isLifeChannel = channelKey === 'life';
    const accent = getChannelAccent(channelKey);

    return (
        <div
            className="min-h-screen bg-[var(--site-page-bg)] text-site-ink"
            {...(isTechChannel && { 'data-tech-page': true })}
            {...(isLifeChannel && { 'data-life-page': true })}
        >
            <div className="mx-auto w-full max-w-[1160px] px-6 pb-24 pt-28 sm:px-10 lg:px-12 lg:pt-36">
                <nav
                    aria-label="面包屑导航"
                    className="mb-10 flex flex-wrap items-center gap-2 font-mono text-xs text-site-stone-600"
                >
                    <Link
                        href="/"
                        className="transition-colors hover:text-site-ink focus-visible:outline-none focus-visible:underline"
                    >
                        首页
                    </Link>
                    <span aria-hidden="true">/</span>
                    <Link
                        href="/blog"
                        className="transition-colors hover:text-site-ink focus-visible:outline-none focus-visible:underline"
                    >
                        博客
                    </Link>
                    <span aria-hidden="true">/</span>
                    <Link
                        href={`/blog/${channelKey}`}
                        className="transition-colors hover:text-site-ink focus-visible:outline-none focus-visible:underline"
                    >
                        {channelConfig.name}
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page" className={`font-medium ${accent.accentText}`}>
                        {columnConfig.name}
                    </span>
                </nav>

                <header className="border-b border-site-ink/20 pb-10">
                    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                        <div className="max-w-3xl">
                            <h1 className="font-serif text-4xl font-semibold tracking-[-0.03em] text-site-ink sm:text-5xl">
                                {columnConfig.name}
                            </h1>
                            {columnConfig.description && (
                                <p className="mt-4 max-w-2xl text-base leading-7 text-site-stone-600 sm:text-lg">
                                    {columnConfig.description}
                                </p>
                            )}
                        </div>
                        <div className="flex shrink-0 items-center gap-4 font-mono text-xs text-site-stone-600">
                            <span>{channelConfig.name}频道</span>
                            <span aria-hidden="true">·</span>
                            <span>共 {posts.length} 篇文章</span>
                        </div>
                    </div>
                </header>

                {posts.length > 0 ? (
                    <section aria-label={`${columnConfig.name}文章列表`} className="mt-10">
                        <div className="divide-y divide-site-ink/15 border-b border-site-ink/15">
                            {posts.map((post, index) => (
                                <article key={post.slug} className="group">
                                    <Link
                                        href={`/blog/${post.slug}`}
                                        className={`block border border-transparent px-4 py-7 transition-colors duration-200 hover:bg-site-stone-200/65 focus-visible:bg-site-stone-200/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600/50 sm:px-6 sm:py-8 ${accent.hoverBorder}`}
                                    >
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
                                            <div className="min-w-0 flex-1">
                                                <div className="mb-3 flex flex-wrap items-center gap-3 font-mono text-xs text-site-stone-600">
                                                    <span>{String(index + 1).padStart(2, '0')}</span>
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                                                        <time dateTime={post.date}>
                                                            {post.date
                                                                ? format(parseISO(post.date), 'yyyy年MM月dd日', { locale: zhCN })
                                                                : '未知日期'}
                                                        </time>
                                                    </span>
                                                    {post.author && (
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                                                            {post.author}
                                                        </span>
                                                    )}
                                                    {post.pinned && (
                                                        <span className={`inline-flex items-center border px-2 py-0.5 text-[11px] font-medium ${accent.badgeBg}`}>
                                                            置顶
                                                        </span>
                                                    )}
                                                </div>

                                                <h2 className="font-serif text-2xl font-semibold leading-snug tracking-[-0.02em] text-site-ink transition-colors group-hover:text-site-stone-800 sm:text-[1.75rem]">
                                                    {post.title}
                                                </h2>

                                                {post.excerpt && (
                                                    <p className="mt-3 line-clamp-3 max-w-2xl text-sm leading-7 text-site-stone-600 sm:text-base">
                                                        {post.excerpt}
                                                    </p>
                                                )}

                                                {post.tags && post.tags.length > 0 && (
                                                    <div className="mt-4 flex flex-wrap gap-2">
                                                        {post.tags.slice(0, 5).map((tag) => (
                                                            <span
                                                                key={tag}
                                                                className="border border-site-stone-300 bg-site-canvas px-2.5 py-0.5 font-mono text-xs text-site-stone-700"
                                                            >
                                                                #{tag}
                                                            </span>
                                                        ))}
                                                        {post.tags.length > 5 && (
                                                            <span className="border border-site-stone-300 bg-site-canvas px-2.5 py-0.5 font-mono text-xs text-site-stone-600">
                                                                +{post.tags.length - 5}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex shrink-0 items-center self-start pt-1 sm:self-center">
                                                <span
                                                    className={`inline-flex h-10 w-10 items-center justify-center border border-site-ink/15 text-site-stone-700 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-site-ink/40 group-hover:text-site-ink`}
                                                    aria-hidden="true"
                                                >
                                                    <ArrowUpRight className="h-4 w-4" />
                                                </span>
                                            </div>
                                        </div>
                                    </Link>
                                </article>
                            ))}
                        </div>
                    </section>
                ) : (
                    <div className="border-b border-site-ink/15 py-20 text-center">
                        <h2 className="font-serif text-2xl font-semibold text-site-ink">
                            暂无文章
                        </h2>
                        <p className="mt-3 text-base text-site-stone-600">
                            该专栏下的内容正在整理中，可以先浏览同频道的其他文章。
                        </p>
                        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                            <Link
                                href={`/blog/${channelKey}`}
                                className="inline-flex min-h-11 items-center gap-2 border border-site-ink bg-site-ink px-5 py-2.5 text-sm font-medium text-site-canvas transition-opacity hover:opacity-85"
                            >
                                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                返回{channelConfig.name}频道
                            </Link>
                            <Link
                                href="/blog"
                                className="inline-flex min-h-11 items-center border border-site-ink/25 px-5 py-2.5 text-sm font-medium text-site-ink transition-colors hover:bg-site-stone-200"
                            >
                                浏览博客目录
                            </Link>
                        </div>
                    </div>
                )}

                <div className="mt-12 flex flex-wrap items-center justify-between gap-4 text-sm text-site-stone-600">
                    <Link
                        href={`/blog/${channelKey}`}
                        className="inline-flex min-h-11 items-center gap-2 transition-colors hover:text-site-ink"
                    >
                        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                        返回{channelConfig.name}频道
                    </Link>
                    <Link
                        href="/blog/columns"
                        className="inline-flex min-h-11 items-center transition-colors hover:text-site-ink"
                    >
                        查看全站专栏 →
                    </Link>
                </div>
            </div>
        </div>
    );
}
