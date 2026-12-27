import type { CSSProperties } from "react";
import { SITE_WARM_BACKGROUND } from "@/lib/site-theme";

export type ArticleChannelKey = "tech" | "life" | "creative" | "finance" | "default";

export interface ArticleChannelStyle {
  containerBg: string;
  containerStyle?: CSSProperties;
  prose: string;
  headerTitle: string;
  headerMeta: string;
  tagBg: string;
}

export const ARTICLE_PROSE_BASE_CLASSNAME = [
  "prose article-reading-prose max-w-none",
  "[&_:not(pre)>code]:text-site-ink",
  "[&_:not(pre)>code]:bg-site-stone-200/90",
  "[&_:not(pre)>code]:border [&_:not(pre)>code]:border-site-stone-300/80",
  "[&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:rounded",
  "[&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.875em]",
  "[&_:not(pre)>code]:before:content-none [&_:not(pre)>code]:after:content-none",
  "prose-pre:bg-[var(--channel-card)]",
  "prose-pre:text-[var(--channel-ink)]",
  "prose-pre:rounded-xl",
  "prose-pre:border prose-pre:border-[var(--channel-card-hover)]",
  "prose-pre:p-4",
  "prose-pre:my-6",
].join(" ");

export const ARTICLE_CHANNEL_STYLES: Record<ArticleChannelKey, ArticleChannelStyle> = {
  tech: {
    containerBg: "bg-site-canvas",
    containerStyle: undefined,
    prose:
      "prose-headings:text-site-ink prose-p:text-site-ink prose-li:text-site-ink prose-a:text-site-ink hover:prose-a:text-site-stone-600 prose-strong:text-site-ink prose-blockquote:border-l-site-ink prose-blockquote:text-site-stone-600",
    headerTitle: "text-site-ink",
    headerMeta: "text-site-stone-600",
    tagBg: "bg-site-stone-200 hover:bg-site-stone-300 text-site-ink border border-site-stone-300",
  },
  life: {
    containerBg: "bg-site-canvas",
    containerStyle: undefined,
    prose:
      "prose-headings:text-site-ink prose-p:text-site-ink prose-li:text-site-ink prose-a:text-site-blue-700 hover:prose-a:text-site-blue-800 prose-strong:text-site-ink prose-blockquote:border-l-site-blue-600 prose-blockquote:text-site-stone-600",
    headerTitle: "text-site-ink",
    headerMeta: "text-site-stone-600",
    tagBg: "bg-site-stone-200 hover:bg-site-blue-200 text-site-ink border border-site-stone-300",
  },
  creative: {
    containerBg: "",
    containerStyle: { backgroundColor: SITE_WARM_BACKGROUND },
    prose:
      "prose-headings:text-site-ink prose-a:text-site-purple-700 hover:prose-a:text-site-purple-800 prose-strong:text-site-ink prose-blockquote:border-l-site-violet-600 prose-blockquote:text-site-stone-600 prose-p:text-site-ink prose-li:text-site-ink",
    headerTitle: "text-site-ink",
    headerMeta: "text-site-stone-600",
    tagBg: "bg-site-stone-200 hover:bg-site-violet-200 text-site-ink border border-site-stone-300",
  },
  finance: {
    containerBg: "bg-site-canvas",
    containerStyle: undefined,
    prose:
      "prose-headings:text-site-neutral-900 prose-a:text-site-lime-700 hover:prose-a:text-site-lime-800 prose-strong:text-site-neutral-900 prose-blockquote:border-l-site-lime-600 prose-blockquote:text-site-neutral-700 prose-p:text-site-neutral-700",
    headerTitle: "text-site-neutral-900",
    headerMeta: "text-site-stone-600",
    tagBg: "bg-site-lime-100 hover:bg-site-lime-200 text-site-neutral-900 border border-site-lime-300",
  },
  default: {
    containerBg: "bg-site-canvas",
    containerStyle: undefined,
    prose:
      "prose-headings:text-site-ink prose-a:text-site-blue-700 hover:prose-a:text-site-blue-800 prose-strong:text-site-ink prose-blockquote:border-l-site-blue-600 prose-blockquote:text-site-stone-600",
    headerTitle: "text-site-ink",
    headerMeta: "text-site-stone-600",
    tagBg: "bg-site-blue-100 hover:bg-site-blue-200 text-site-blue-900 border border-site-blue-300",
  },
};

export function getArticleChannelStyle(channel?: string | null): ArticleChannelStyle {
  if (
    channel === "tech" ||
    channel === "life" ||
    channel === "creative" ||
    channel === "finance"
  ) {
    return ARTICLE_CHANNEL_STYLES[channel];
  }

  return ARTICLE_CHANNEL_STYLES.default;
}
