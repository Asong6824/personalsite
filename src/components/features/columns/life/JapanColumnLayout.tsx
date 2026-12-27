"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, X } from "lucide-react";
import InlineSvgWithHover from "@/components/features/InlineSvgWithHover";
import { PREF_MAP } from "@/lib/japan-prefectures";
import { StampsPreview } from "@/components/features/columns/life/StampsPreview";
import type { ChannelConfig, ColumnConfig, Post } from "@/types";

interface JapanColumnLayoutProps {
  channelKey: string;
  channelConfig?: ChannelConfig;
  columnKey?: string;
  columnConfig?: ColumnConfig;
  posts: Post[];
}

const PREF_KEYWORDS: Record<string, string[]> = {
  "JP-26": ["京都", "祇园", "kyoto", "gion"],
  "JP-13": ["东京", "tokyo", "铁道", "电车"],
  "JP-14": ["神奈川", "横滨", "镰仓", "箱根"],
  "JP-17": ["石川", "金泽", "北陆", "hokuriku"],
  "JP-16": ["富山", "北陆", "hokuriku"],
  "JP-18": ["福井", "北陆", "hokuriku"],
  "JP-01": ["北海道", "函馆", "札幌"],
};

export default function JapanColumnLayout({
  channelKey,
  channelConfig,
  columnConfig,
  posts,
}: JapanColumnLayoutProps) {
  const [selectedPref, setSelectedPref] = useState<{ id: string; label: string } | null>(null);

  const matchedPosts = useMemo(() => {
    if (!selectedPref || !Array.isArray(posts)) return posts ?? [];
    const baseName = selectedPref.label.replace(/[都道府県]$/, "");
    const keywords = [baseName, ...(PREF_KEYWORDS[selectedPref.id] ?? [])].map((k) =>
      k.toLowerCase(),
    );
    return posts.filter((post) => {
      const text = `${post.title} ${post.excerpt ?? ""} ${(post.tags ?? []).join(" ")} ${post.slug}`.toLowerCase();
      return keywords.some((kw) => text.includes(kw));
    });
  }, [posts, selectedPref]);

  const displayingFallbackAll = Boolean(selectedPref && matchedPosts.length === 0);
  const visiblePosts = displayingFallbackAll ? posts : matchedPosts;

  return (
    <div
      className="theme-muji min-h-screen overflow-x-clip"
      style={{ backgroundColor: "var(--muji-bg)" }}
      data-life-page
    >
      <div className="mx-auto max-w-6xl px-6 pb-16 pt-24 sm:px-8 lg:pt-32 xl:max-w-7xl">
        <nav
          aria-label="面包屑导航"
          className="mb-10 flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--muji-taupe)]"
        >
          <Link href="/" className="transition-colors hover:text-[var(--muji-ink)]">
            首页
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/blog" className="transition-colors hover:text-[var(--muji-ink)]">
            博客
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/blog/${channelKey}`} className="transition-colors hover:text-[var(--muji-ink)]">
            {channelConfig?.name || "生活"}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-medium text-[var(--muji-wood)]">
            {columnConfig?.name || "日本行纪"}
          </span>
        </nav>

        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
          <div className="flex items-center justify-center lg:col-span-5">
            <div
              style={{
                writingMode: "vertical-rl",
                textOrientation: "upright",
                color: "var(--muji-wood)",
                fontFamily:
                  "Yu Mincho, Hiragino Mincho ProN, Hiragino Mincho Pro, Noto Serif JP, Source Han Serif JP, serif",
                letterSpacing: "0.06em",
                fontWeight: 300,
                fontSize: "clamp(26px, 4.5vw, 52px)",
                lineHeight: 1.15,
              }}
              className="grid auto-rows-max place-content-center gap-y-6 py-4 lg:gap-y-9"
            >
              <span className="inline-block whitespace-nowrap -translate-y-[8%]" style={{ wordBreak: "keep-all" }}>
                風の音
              </span>
              <span className="inline-block whitespace-nowrap" style={{ wordBreak: "keep-all" }}>
                道にまかせて
              </span>
              <span className="inline-block whitespace-nowrap translate-y-[8%]" style={{ wordBreak: "keep-all" }}>
                日本みる
              </span>
            </div>
          </div>

          <div className="lg:sticky lg:top-36 lg:col-span-7">
            <div
              className="muji-card"
              style={{ backgroundColor: "var(--muji-bg)", border: "none", boxShadow: "none" }}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden sm:aspect-[16/11]">
                <InlineSvgWithHover
                  src="/images/life/japan-map.svg"
                  idToLabel={PREF_MAP}
                  hoverStyle={{ stroke: "var(--muji-wood)", strokeWidth: "2", filter: "brightness(1.06)" }}
                  onRegionClick={(id, label) =>
                    setSelectedPref((prev) =>
                      prev?.id === id ? null : { id, label: label || id },
                    )
                  }
                  className="origin-center scale-100 sm:scale-[1.12] lg:scale-[1.32] lg:translate-y-[6%]"
                  style={{ width: "100%", height: "100%" }}
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--muji-border)] pt-4 text-xs text-[var(--muji-taupe)]">
                <div className="flex flex-wrap items-center gap-4" aria-label="地图足迹图例">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 border border-site-ink/20" style={{ backgroundColor: "var(--muji-map-stayed)" }} />
                    停留 / 深度造访
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 border border-site-ink/20" style={{ backgroundColor: "var(--muji-map-visited)" }} />
                    曾经路过
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 border border-site-ink/20" style={{ backgroundColor: "var(--muji-map-unvisited)" }} />
                    尚未前往
                  </span>
                </div>

                {selectedPref && (
                  <div className="inline-flex items-center gap-2 border border-[var(--muji-border)] bg-[var(--muji-paper)] px-3 py-1 text-xs text-[var(--muji-wood)]">
                    <span>已选：{selectedPref.label}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedPref(null)}
                      aria-label="清除地区选择"
                      className="inline-flex h-5 w-5 cursor-pointer items-center justify-center hover:opacity-70"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ backgroundColor: "var(--muji-bg)" }}>
        <div className="mx-auto max-w-6xl px-6 pb-24 sm:px-8">
          <div className="mb-10 mt-20 text-center lg:mt-28">
            <h1 className="font-serif text-4xl font-semibold" style={{ color: "var(--muji-wood)", letterSpacing: "0.02em" }}>
              {columnConfig?.name || "日本行纪"}
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-7 sm:text-lg" style={{ color: "var(--muji-taupe)" }}>
              {columnConfig?.description || "日本旅行记录与文化体验"}
            </p>
            <div className="mt-10">
              <StampsPreview />
            </div>
            <div className="mx-auto mt-8 h-px w-12" style={{ backgroundColor: "var(--muji-accent)", opacity: 0.7 }} />
          </div>

          {selectedPref && (
            <div className="mx-auto mb-6 flex max-w-4xl flex-wrap items-center justify-between gap-3 border border-[var(--muji-border)] bg-[var(--muji-paper)] px-4 py-3 text-sm text-[var(--muji-wood)]">
              <span>
                {displayingFallbackAll
                  ? `「${selectedPref.label}」暂无直接关联的游记，以下继续展示全部日本行纪。`
                  : `已筛选与「${selectedPref.label}」相关的 ${matchedPosts.length} 篇文章。`}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPref(null)}
                className="cursor-pointer font-medium underline underline-offset-4 hover:opacity-75"
              >
                显示全部文章
              </button>
            </div>
          )}

          {Array.isArray(visiblePosts) && visiblePosts.length > 0 ? (
            <div className="mx-auto grid max-w-4xl gap-5">
              {visiblePosts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-lime-600"
                >
                  <div className="muji-card border border-[var(--muji-border)] p-6 transition-colors duration-200 hover:bg-[var(--muji-paper)] md:p-8">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <h2 className="mb-3 font-serif text-xl font-semibold line-clamp-2 md:text-2xl" style={{ color: "var(--muji-wood)" }}>
                          {post.title}
                        </h2>
                        {post.excerpt && (
                          <p className="mb-4 line-clamp-3 text-sm leading-relaxed sm:text-base" style={{ color: "var(--muji-taupe)" }}>
                            {post.excerpt}
                          </p>
                        )}
                        <div className="flex items-center gap-4 font-mono text-xs" style={{ color: "var(--muji-taupe)" }}>
                          <span>{post.author || "阿松"}</span>
                          {post.date && <time dateTime={post.date}>{post.date}</time>}
                        </div>
                        {post.tags && post.tags.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {post.tags.slice(0, 4).map((tag) => (
                              <span
                                key={tag}
                                className="border px-2 py-0.5 font-mono text-xs"
                                style={{
                                  backgroundColor: "var(--muji-bg)",
                                  color: "var(--muji-wood)",
                                  borderColor: "var(--muji-border)",
                                }}
                              >
                                #{tag}
                              </span>
                            ))}
                            {post.tags.length > 4 && (
                              <span
                                className="border px-2 py-0.5 font-mono text-xs"
                                style={{
                                  backgroundColor: "var(--muji-bg)",
                                  color: "var(--muji-taupe)",
                                  borderColor: "var(--muji-border)",
                                }}
                              >
                                +{post.tags.length - 4}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <ArrowUpRight
                        className="h-5 w-5 shrink-0 text-[var(--muji-taupe)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--muji-wood)]"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center">
              <h2 className="font-serif text-2xl font-semibold" style={{ color: "var(--muji-wood)" }}>
                暂无文章
              </h2>
              <p className="mt-3 text-base" style={{ color: "var(--muji-taupe)" }}>
                该专栏下暂时还没有文章，敬请期待。
              </p>
              <Link
                href={`/blog/${channelKey}`}
                className="mt-6 inline-flex min-h-11 items-center gap-2 px-6 py-3 text-sm font-medium"
                style={{ backgroundColor: "var(--muji-wood)", color: "var(--muji-bg)" }}
              >
                返回{channelConfig?.name || "生活"}频道
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
