"use client";

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';

export interface ArchivePostItem {
    slug: string;
    title: string;
    date: string;
    channel: string;
    channelName: string;
    excerpt?: string;
    tags: string[];
}

export interface ArchiveChannelFilter {
    key: string;
    name: string;
    count: number;
}

interface BlogPostArchiveProps {
    posts: ArchivePostItem[];
    channels: ArchiveChannelFilter[];
}

const DEFAULT_VISIBLE_COUNT = 12;

function formatDate(date: string) {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return date;
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${year}.${month}.${day}`;
}

export function BlogPostArchive({ posts, channels }: BlogPostArchiveProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const urlTag = searchParams.get('tag')?.trim() ?? '';
    const urlChannel = searchParams.get('channel')?.trim() ?? 'all';

    const [query, setQuery] = useState('');
    const [activeChannel, setActiveChannel] = useState<string>(urlChannel || 'all');
    const [activeTag, setActiveTag] = useState<string>(urlTag);
    const [showAll, setShowAll] = useState(false);

    useEffect(() => {
        setActiveTag(urlTag);
        if (urlTag) {
            setShowAll(true);
        }
    }, [urlTag]);

    useEffect(() => {
        if (urlChannel && urlChannel !== 'all') {
            setActiveChannel(urlChannel);
            setShowAll(true);
        }
    }, [urlChannel]);

    const filteredPosts = useMemo(() => {
        const normalizedQuery = query.trim().toLowerCase();
        return posts.filter((post) => {
            if (activeChannel !== 'all' && post.channel !== activeChannel) {
                return false;
            }
            if (activeTag && !post.tags.some((t) => t.toLowerCase() === activeTag.toLowerCase())) {
                return false;
            }
            if (!normalizedQuery) return true;
            const haystack = `${post.title} ${post.excerpt ?? ''} ${post.tags.join(' ')} ${post.channelName}`.toLowerCase();
            return haystack.includes(normalizedQuery);
        });
    }, [posts, query, activeChannel, activeTag]);

    const hasFilters = Boolean(query.trim() || activeChannel !== 'all' || activeTag);
    const visiblePosts = showAll || hasFilters ? filteredPosts : filteredPosts.slice(0, DEFAULT_VISIBLE_COUNT);
    const hasMore = !hasFilters && !showAll && filteredPosts.length > DEFAULT_VISIBLE_COUNT;

    const clearFilters = () => {
        setQuery('');
        setActiveChannel('all');
        setActiveTag('');
        if (urlTag || urlChannel !== 'all') {
            router.replace('/blog', { scroll: false });
        }
    };

    const clearTag = () => {
        setActiveTag('');
        if (urlTag) {
            router.replace('/blog', { scroll: false });
        }
    };

    return (
        <section id="blog-archive" aria-labelledby="latest-heading" className="pt-12 lg:pt-16">
            <div className="grid gap-8 lg:grid-cols-12 lg:gap-8">
                <div className="lg:col-span-3">
                    <h2 id="latest-heading" className="text-sm font-semibold tracking-[0.12em]">
                        {hasFilters ? '筛选结果' : '最近更新'}
                    </h2>
                    <p className="mt-3 max-w-56 text-sm leading-6 text-[var(--channel-muted)]">
                        按发布时间排列，支持关键词、频道与标签即时检索。
                    </p>
                    <p className="mt-4 font-mono text-xs text-[var(--channel-muted)]">
                        显示 {visiblePosts.length} / {filteredPosts.length} 篇
                    </p>
                </div>

                <div className="lg:col-span-9">
                    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="relative flex-1">
                            <Search
                                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-site-stone-600"
                                aria-hidden="true"
                            />
                            <label htmlFor="blog-archive-search" className="sr-only">
                                搜索文章标题、摘要或标签
                            </label>
                            <input
                                id="blog-archive-search"
                                type="search"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="搜索标题、摘要或标签..."
                                className="min-h-11 w-full border border-[var(--channel-ink)]/25 bg-site-canvas py-2 pl-10 pr-9 text-sm text-site-ink placeholder:text-site-stone-600 focus:border-site-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600/40"
                            />
                            {query && (
                                <button
                                    type="button"
                                    onClick={() => setQuery('')}
                                    aria-label="清空搜索词"
                                    className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center text-site-stone-600 hover:text-site-ink"
                                >
                                    <X className="h-4 w-4" aria-hidden="true" />
                                </button>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="按频道过滤">
                            <button
                                type="button"
                                onClick={() => setActiveChannel('all')}
                                aria-pressed={activeChannel === 'all'}
                                className={`min-h-10 cursor-pointer border px-3 py-1.5 text-xs font-medium transition-colors ${
                                    activeChannel === 'all'
                                        ? 'border-site-ink bg-site-ink text-site-canvas'
                                        : 'border-[var(--channel-ink)]/25 text-site-stone-700 hover:bg-[var(--channel-card)]'
                                }`}
                            >
                                全部
                            </button>
                            {channels
                                .filter((c) => c.count > 0)
                                .map((channel) => (
                                    <button
                                        key={channel.key}
                                        type="button"
                                        onClick={() => setActiveChannel(channel.key)}
                                        aria-pressed={activeChannel === channel.key}
                                        className={`min-h-10 cursor-pointer border px-3 py-1.5 text-xs font-medium transition-colors ${
                                            activeChannel === channel.key
                                                ? 'border-site-ink bg-site-ink text-site-canvas'
                                                : 'border-[var(--channel-ink)]/25 text-site-stone-700 hover:bg-[var(--channel-card)]'
                                        }`}
                                    >
                                        {channel.name}
                                    </button>
                                ))}
                        </div>
                    </div>

                    {activeTag && (
                        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-site-stone-700">
                            <span>当前标签筛选：</span>
                            <span className="inline-flex items-center gap-1.5 border border-site-ink bg-site-ink px-2.5 py-1 font-mono text-site-canvas">
                                #{activeTag}
                                <button
                                    type="button"
                                    onClick={clearTag}
                                    aria-label={`移除标签筛选 ${activeTag}`}
                                    className="ml-0.5 hover:opacity-75"
                                >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                            </span>
                        </div>
                    )}

                    <div className="border-t border-[var(--channel-ink)]/25">
                        {visiblePosts.length > 0 ? (
                            visiblePosts.map((post, index) => (
                                <Link
                                    key={post.slug}
                                    href={`/blog/${post.slug}`}
                                    className="group grid gap-3 border-b border-[var(--channel-ink)]/20 py-5 transition-colors hover:bg-[var(--channel-card)]/60 focus-visible:bg-[var(--channel-card)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-site-blue-600/50 sm:grid-cols-[3.5rem_1fr_auto] sm:items-baseline sm:gap-6 sm:px-3 lg:py-6"
                                >
                                    <span className="font-mono text-xs text-[var(--channel-muted)]">
                                        {String(index + 1).padStart(2, '0')}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block font-serif text-xl leading-snug tracking-[-0.02em] sm:text-2xl lg:text-[1.65rem]">
                                            {post.title}
                                        </span>
                                        {hasFilters && post.excerpt && (
                                            <span className="mt-1.5 block line-clamp-1 text-sm text-[var(--channel-muted)]">
                                                {post.excerpt}
                                            </span>
                                        )}
                                    </span>
                                    <span className="flex shrink-0 items-center gap-4 text-xs text-[var(--channel-muted)]">
                                        <span>{post.channelName}</span>
                                        <time dateTime={post.date} className="font-mono">
                                            {formatDate(post.date)}
                                        </time>
                                        <span className="hidden transition-transform group-hover:translate-x-1 sm:inline" aria-hidden="true">
                                            →
                                        </span>
                                    </span>
                                </Link>
                            ))
                        ) : (
                            <div className="border-b border-[var(--channel-ink)]/20 py-14 text-center">
                                <p className="font-serif text-xl text-site-ink">没有找到匹配的文章</p>
                                <p className="mt-2 text-sm text-site-stone-600">
                                    尝试换个关键词，或清除当前的频道与标签筛选。
                                </p>
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="mt-5 inline-flex min-h-11 cursor-pointer items-center border border-site-ink bg-site-ink px-5 py-2 text-sm font-medium text-site-canvas transition-opacity hover:opacity-85"
                                >
                                    重置全部筛选
                                </button>
                            </div>
                        )}
                    </div>

                    {hasMore && (
                        <div className="mt-8 flex justify-center">
                            <button
                                type="button"
                                onClick={() => setShowAll(true)}
                                className="inline-flex min-h-11 cursor-pointer items-center border border-site-ink/25 px-6 py-2.5 text-sm font-medium text-site-ink transition-colors hover:bg-[var(--channel-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600"
                            >
                                展开全部 {filteredPosts.length} 篇文章
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
