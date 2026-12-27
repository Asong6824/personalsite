"use client";

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { CHANNELS_CONFIG } from '@/lib/channels';

interface ColumnOverviewItem {
    name: string;
    description: string;
    channel: string;
    channelKey: string;
    columnKey: string;
    articleCount: number;
    href: string;
    cover: string | null;
}

interface ColumnsPageClientProps {
    allColumnsData: ColumnOverviewItem[];
}

const CHANNEL_ACCENT: Record<string, { badge: string; activeButton: string }> = {
    all: {
        badge: 'border-site-ink/25 text-site-ink',
        activeButton: 'border-site-ink bg-site-ink text-site-canvas',
    },
    tech: {
        badge: 'border-site-ink/25 text-site-ink',
        activeButton: 'border-site-ink bg-site-ink text-site-canvas',
    },
    life: {
        badge: 'border-site-blue-700/35 text-site-blue-800',
        activeButton: 'border-site-blue-700 bg-site-blue-700 text-site-stone-50',
    },
    finance: {
        badge: 'border-site-lime-700/35 text-site-lime-800',
        activeButton: 'border-site-lime-700 bg-site-lime-700 text-site-stone-50',
    },
    creative: {
        badge: 'border-site-violet-700/35 text-site-violet-800',
        activeButton: 'border-site-violet-700 bg-site-violet-700 text-site-stone-50',
    },
};

export default function ColumnsPageClient({ allColumnsData }: ColumnsPageClientProps) {
    const [selectedChannel, setSelectedChannel] = useState<string>('all');

    const channelFilters = useMemo(
        () => [
            {
                key: 'all',
                name: '全部频道',
                count: allColumnsData.length,
            },
            ...Object.entries(CHANNELS_CONFIG)
                .map(([key, config]) => ({
                    key,
                    name: config.name,
                    count: allColumnsData.filter((col) => col.channelKey === key).length,
                }))
                .filter((channel) => channel.count > 0),
        ],
        [allColumnsData],
    );

    const filteredColumns = useMemo(
        () =>
            selectedChannel === 'all'
                ? allColumnsData
                : allColumnsData.filter((col) => col.channelKey === selectedChannel),
        [allColumnsData, selectedChannel],
    );

    const groupedByChannel = useMemo(() => {
        const groups = new Map<string, { channelKey: string; channelName: string; columns: ColumnOverviewItem[] }>();
        filteredColumns.forEach((col) => {
            const existing = groups.get(col.channelKey);
            if (existing) {
                existing.columns.push(col);
            } else {
                groups.set(col.channelKey, {
                    channelKey: col.channelKey,
                    channelName: col.channel,
                    columns: [col],
                });
            }
        });
        return Array.from(groups.values());
    }, [filteredColumns]);

    return (
        <div className="min-h-screen bg-site-canvas text-site-ink">
            <div className="mx-auto w-full max-w-[1480px] px-6 pb-24 pt-32 sm:px-10 lg:px-16 lg:pb-32 lg:pt-40">
                <nav
                    aria-label="面包屑导航"
                    className="mb-8 flex items-center gap-2 font-mono text-xs text-site-stone-600"
                >
                    <Link href="/blog" className="transition-colors hover:text-site-ink">
                        博客
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span aria-current="page" className="font-medium text-site-ink">
                        全部专栏
                    </span>
                </nav>

                <header className="flex flex-col justify-between gap-6 border-b border-site-ink/20 pb-10 lg:flex-row lg:items-end">
                    <div className="max-w-2xl">
                        <p className="mb-3 font-mono text-xs uppercase tracking-[0.22em] text-site-stone-600">
                            Columns / 专题索引
                        </p>
                        <h1 className="font-serif text-4xl font-semibold tracking-[-0.03em] text-site-ink sm:text-5xl">
                            全部专栏
                        </h1>
                        <p className="mt-4 text-base leading-7 text-site-stone-600 sm:text-lg">
                            按频道浏览所有长期维护的专题系列，沿着稳定主题深入阅读。
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2" role="group" aria-label="按频道筛选专栏">
                        {channelFilters.map((channel) => {
                            const isActive = channel.key === selectedChannel;
                            const activeStyle =
                                CHANNEL_ACCENT[channel.key]?.activeButton ?? CHANNEL_ACCENT.all.activeButton;
                            return (
                                <button
                                    key={channel.key}
                                    type="button"
                                    onClick={() => setSelectedChannel(channel.key)}
                                    aria-pressed={isActive}
                                    className={`inline-flex min-h-10 cursor-pointer items-center border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 ${
                                        isActive
                                            ? activeStyle
                                            : 'border-site-ink/20 bg-site-canvas text-site-stone-700 hover:bg-site-stone-200'
                                    }`}
                                >
                                    <span>{channel.name}</span>
                                    <span className="ml-2 font-mono text-xs opacity-80">
                                        {channel.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </header>

                <div className="mt-12 space-y-16">
                    {groupedByChannel.map((group) => {
                        const badgeClass =
                            CHANNEL_ACCENT[group.channelKey]?.badge ?? CHANNEL_ACCENT.all.badge;
                        return (
                            <section key={group.channelKey} aria-labelledby={`channel-group-${group.channelKey}`}>
                                <div className="mb-6 flex items-baseline justify-between gap-4">
                                    <h2
                                        id={`channel-group-${group.channelKey}`}
                                        className="font-serif text-2xl font-semibold text-site-ink sm:text-3xl"
                                    >
                                        {group.channelName}频道
                                    </h2>
                                    <Link
                                        href={`/blog/${group.channelKey}`}
                                        className="font-mono text-xs text-site-stone-600 transition-colors hover:text-site-ink"
                                    >
                                        进入频道 →
                                    </Link>
                                </div>

                                <div className="grid grid-cols-1 border-l border-t border-site-ink/20 md:grid-cols-2 lg:grid-cols-3">
                                    {group.columns.map((column) => (
                                        <Link
                                            key={`${column.channelKey}-${column.columnKey}`}
                                            href={column.href}
                                            className="group flex flex-col justify-between border-b border-r border-site-ink/20 bg-site-canvas transition-colors duration-200 hover:bg-site-stone-200/70 focus-visible:bg-site-stone-200/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-site-blue-600"
                                        >
                                            <div>
                                                {column.cover ? (
                                                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-site-ink/15">
                                                        <Image
                                                            src={column.cover}
                                                            alt={column.name}
                                                            fill
                                                            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                                            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                        />
                                                    </div>
                                                ) : null}

                                                <div className="p-6 sm:p-7">
                                                    <div className="mb-4 flex items-center justify-between gap-3">
                                                        <span className={`border px-2 py-0.5 font-mono text-xs ${badgeClass}`}>
                                                            {column.channel}
                                                        </span>
                                                        <span className="font-mono text-xs text-site-stone-600">
                                                            {column.articleCount} 篇文章
                                                        </span>
                                                    </div>

                                                    <h3 className="font-serif text-2xl font-semibold text-site-ink">
                                                        {column.name}
                                                    </h3>

                                                    {column.description && (
                                                        <p className="mt-3 line-clamp-3 text-sm leading-6 text-site-stone-600">
                                                            {column.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between border-t border-site-ink/10 px-6 py-4 text-sm font-medium text-site-ink sm:px-7">
                                                <span>阅读专栏</span>
                                                <ArrowUpRight
                                                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                                    aria-hidden="true"
                                                />
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </section>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
