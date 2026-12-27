"use client";

import React from 'react';
import Link from 'next/link';
import NextImage from "next/image";
import { ArrowUpRight } from 'lucide-react';
import { cn } from "@/lib/utils";

interface TravelExperience {
    id: string;
    title: string;
    location: string;
    description: string;
    image: string;
    date: string;
    link?: string;
    linkLabel?: string;
}

const travelExperiences: TravelExperience[] = [
    {
        id: "kyoto-2023",
        title: "古寺巡礼",
        location: "日本，京都",
        description: "沉浸在京都宁静的古寺、夏日祭典与日式庭院之中，感受千年古都的禅意与时间层次。",
        image: "https://blog-assets-asong.tos-cn-beijing.volces.com/travel/Kyoto/kyoto_arashiyama_maple.jpg",
        date: "2023年11月",
        link: "/blog/life/japan/japan-gion-matsuri",
        linkLabel: "阅读京都游记",
    },
    {
        id: "tokyo-2025",
        title: "都市探险",
        location: "日本，东京",
        description: "漫步于东京轨道与街巷之间，观察现代都市的多元秩序与日常切片。",
        image: "https://blog-assets-asong.tos-cn-beijing.volces.com/travel/Tokyo/tokyo_station.jpg",
        date: "2025年3月",
        link: "/blog/life/japan/japan-train-generality",
        linkLabel: "阅读铁道随笔",
    },
    {
        id: "hokkaido-2025",
        title: "北国光影",
        location: "日本，北海道",
        description: "徜徉在北国海岸、雪原与静谧温泉乡之间，留存四季分明的自然空气与旅途印记。",
        image: "https://blog-assets-asong.tos-cn-beijing.volces.com/travel/Hokkaido/hokkaido_zeribako_sea.jpg",
        date: "2025年5月",
    },
];

export default function TravelSection() {
    return (
        <section id="travel-stories" className="py-16 md:py-24" style={{ backgroundColor: 'var(--theme-surface)' }}>
            <div className="container mx-auto px-4">
                <div className="mb-12 text-center md:mb-16">
                    <h2 className="font-serif text-3xl font-semibold md:text-4xl lg:text-5xl" style={{ color: 'var(--theme-ink)' }}>
                        旅行记忆
                    </h2>
                    <p className="mx-auto mt-4 max-w-2xl text-base md:text-lg" style={{ color: 'var(--theme-outline)' }}>
                        每一次出发，都是对世界新的探索与发现。
                    </p>
                </div>

                {travelExperiences.length > 0 ? (
                    <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 md:gap-6">
                        {travelExperiences.map((experience) => {
                            const hasLink = Boolean(experience.link);
                            const cardInternalContent = (
                                <div className={cn("h-full w-full", hasLink && "group/card")}>
                                    <div
                                        className={cn(
                                            "relative flex h-96 flex-col justify-between overflow-hidden border border-site-stone-300 md:h-[28rem]",
                                            hasLink ? "cursor-pointer" : "cursor-default"
                                        )}
                                    >
                                        <NextImage
                                            src={experience.image}
                                            alt={`${experience.title} - ${experience.location}`}
                                            fill
                                            className={cn(
                                                "object-cover transition-transform duration-500",
                                                hasLink && "group-hover/card:scale-[1.03]"
                                            )}
                                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                        />

                                        <div className="absolute inset-0 bg-gradient-to-t from-site-neutral-950/80 via-site-neutral-950/35 to-site-neutral-950/20 transition-opacity duration-300" />

                                        <div className="relative z-10 flex items-center justify-between p-5">
                                            <p className="font-mono text-xs tracking-wide text-site-stone-100">
                                                {experience.location} · {experience.date}
                                            </p>
                                            {hasLink ? (
                                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-site-stone-100/40 bg-site-neutral-950/35 text-site-stone-50 transition-transform duration-300 group-hover/card:translate-x-0.5 group-hover/card:-translate-y-0.5" aria-hidden="true">
                                                    <ArrowUpRight className="h-4 w-4" />
                                                </span>
                                            ) : (
                                                <span className="border border-site-stone-100/35 bg-site-neutral-950/40 px-2 py-0.5 font-mono text-[11px] text-site-stone-100">
                                                    摄影切片
                                                </span>
                                            )}
                                        </div>

                                        <div className="relative z-10 p-5">
                                            <h3 className="font-serif text-xl font-semibold text-site-stone-50 md:text-2xl">
                                                {experience.title}
                                            </h3>
                                            {experience.description && (
                                                <p className="mt-3 line-clamp-3 text-sm leading-6 text-site-stone-100/90">
                                                    {experience.description}
                                                </p>
                                            )}
                                            {hasLink && experience.linkLabel && (
                                                <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-site-stone-50 underline decoration-site-stone-100/50 underline-offset-4">
                                                    {experience.linkLabel} →
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );

                            return experience.link ? (
                                <Link
                                    href={experience.link}
                                    key={experience.id}
                                    className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 focus-visible:ring-offset-2"
                                >
                                    {cardInternalContent}
                                </Link>
                            ) : (
                                <article key={experience.id} className="h-full">
                                    {cardInternalContent}
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <p className="py-10 text-center text-site-stone-600">暂无旅行故事分享。</p>
                )}
            </div>
        </section>
    );
}
