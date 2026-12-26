import { cookies, draftMode } from "next/headers";

import {
  CONTENT_GRAPH_RELATIONS,
  CONTENT_GRAPH_TRAILS,
  type ContentGraphRelation,
  type ContentGraphTrail,
} from "@/data/content-graph";
import { analyzeMdxComponents } from "@/lib/article/mdx-component-analysis";
import type { ArticleMdxComponentName } from "@/lib/article/mdx-component-manifest";
import { normalizeRecommendationEntry } from "@/lib/article/recommendation-config";
import {
  MAX_ARTICLE_RECOMMENDATIONS,
  type ArticleRecommendation,
} from "@/lib/article/recommendations";
import { CHANNELS_CONFIG } from "@/lib/channels";
import { validateChannelExists, validateColumnExists } from "@/lib/config-validator";
import { getContentGraphRecommendationCandidates } from "@/lib/content-graph";
import {
  getAllPostSlugs,
  getPostData,
  getPostsByChannel,
  getPostsByColumn,
  getSortedPostsData,
} from "@/lib/post";
import type { Post, PostFrontmatter } from "@/types";

export const BLOG_PREVIEW_ID_COOKIE = "umeda_blog_preview_id";
export const BLOG_PREVIEW_TOKEN_COOKIE = "umeda_blog_preview_token";

export interface RemoteBlogIndexItem {
  slug: string;
  rel: string;
  data: PostFrontmatter;
  components: ArticleMdxComponentName[];
}

export interface RemoteBlogManifest {
  version: number;
  rev: string;
  publishedAt: string;
  items: RemoteBlogIndexItem[];
  graph?: {
    trails: ContentGraphTrail[];
    relations: ContentGraphRelation[];
  };
}

export interface RemoteBlogEmbed {
  id: string;
  kind: "widget" | "whiteboard";
  title?: string;
  height?: number;
  version: number;
  bundle_html?: string;
  bundle_url?: string;
  snapshot?: unknown;
}

export interface RemoteBlogPostPayload {
  rev: string;
  slug: string;
  frontmatter: PostFrontmatter;
  content: string;
  components?: ArticleMdxComponentName[];
  embeds?: RemoteBlogEmbed[];
}

export interface ResolvedPostData {
  slug: string;
  frontmatter: PostFrontmatter;
  content: string;
  components: ArticleMdxComponentName[];
  embeds?: RemoteBlogEmbed[];
  isDraftPreview?: boolean;
}

function getRemoteBaseUrl(): string | null {
  const raw = process.env.BLOG_CONTENT_API_URL?.trim();
  return raw ? raw.replace(/\/+$/, "") : null;
}

function buildPublicHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  const token = process.env.BLOG_PUBLIC_TOKEN?.trim();
  if (token) headers["x-blog-token"] = token;
  return headers;
}

function toPostFromRemoteItem(item: RemoteBlogIndexItem): Post | null {
  const channel = item.data?.channel;
  const column = item.data?.column;
  if (!channel || !validateChannelExists(CHANNELS_CONFIG, channel)) return null;
  if (!column || !validateColumnExists(CHANNELS_CONFIG, channel, column)) return null;
  return {
    slug: item.slug,
    title: item.data.title,
    date: item.data.date,
    author: item.data.author,
    tags: Array.isArray(item.data.tags) ? item.data.tags : [],
    excerpt: item.data.excerpt,
    coverImage: item.data.coverImage,
    pinned: item.data.pinned ?? false,
    channel,
    column,
    columnSlug: item.data.columnSlug,
    hidden: item.data.hidden,
    rel: item.rel,
  };
}

export async function fetchRemoteBlogManifest(): Promise<RemoteBlogManifest | null> {
  const baseUrl = getRemoteBaseUrl();
  if (!baseUrl) return null;
  try {
    const res = await fetch(`${baseUrl}/api/blog/public/current`, {
      headers: buildPublicHeaders(),
      next: { revalidate: 3600, tags: ["blog-index", "blog-graph"] },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as RemoteBlogManifest;
    if (!data || !Array.isArray(data.items)) return null;
    return data;
  } catch (error) {
    console.warn("[blog-source] Failed to fetch remote manifest, falling back to local FS:", error);
    return null;
  }
}

export async function fetchRemoteDraftPreview(
  previewId: string,
  previewToken: string,
): Promise<{
  post: RemoteBlogPostPayload;
  graph?: { trails: ContentGraphTrail[]; relations: ContentGraphRelation[] };
} | null> {
  const baseUrl = getRemoteBaseUrl();
  if (!baseUrl) return null;
  try {
    const res = await fetch(
      `${baseUrl}/api/blog/public/preview/${encodeURIComponent(previewId)}`,
      {
        headers: { "x-blog-preview-token": previewToken },
        cache: "no-store",
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as {
      post: RemoteBlogPostPayload;
      graph?: { trails: ContentGraphTrail[]; relations: ContentGraphRelation[] };
    };
  } catch {
    return null;
  }
}

export async function fetchSortedPostsData(): Promise<Post[]> {
  const manifest = await fetchRemoteBlogManifest();
  if (!manifest) return getSortedPostsData();
  return manifest.items
    .map(toPostFromRemoteItem)
    .filter((post): post is Post => post !== null && !post.hidden);
}

export async function fetchPostsByChannel(channelKey: string): Promise<Post[]> {
  const manifest = await fetchRemoteBlogManifest();
  if (!manifest) return getPostsByChannel(channelKey);
  const all = manifest.items
    .map(toPostFromRemoteItem)
    .filter((post): post is Post => post !== null && !post.hidden);
  return channelKey ? all.filter((post) => post.channel === channelKey) : all;
}

export async function fetchPostsByColumn(channelKey: string, columnKey: string): Promise<Post[]> {
  const manifest = await fetchRemoteBlogManifest();
  if (!manifest) return getPostsByColumn(channelKey, columnKey);
  const all = manifest.items
    .map(toPostFromRemoteItem)
    .filter((post): post is Post => post !== null && !post.hidden);
  if (!channelKey || !columnKey) return all;
  return all.filter((post) => post.channel === channelKey && post.column === columnKey);
}

export async function fetchAllPostSlugs(): Promise<Array<{ slug: string[] }>> {
  const manifest = await fetchRemoteBlogManifest();
  if (!manifest) return getAllPostSlugs();
  return manifest.items
    .filter((item) => !item.data?.hidden)
    .map((item) => ({ slug: item.slug.split("/") }));
}

export async function fetchBlogContentGraph(): Promise<{
  trails: ContentGraphTrail[];
  relations: ContentGraphRelation[];
}> {
  const manifest = await fetchRemoteBlogManifest();
  if (manifest?.graph) {
    return {
      trails: manifest.graph.trails ?? [],
      relations: manifest.graph.relations ?? [],
    };
  }
  return {
    trails: CONTENT_GRAPH_TRAILS,
    relations: CONTENT_GRAPH_RELATIONS,
  };
}

export async function fetchPostData(slug: string): Promise<ResolvedPostData | null> {
  // 1. Check Next.js Draft Mode for unpublished preview from Umeda
  try {
    const dm = await draftMode();
    if (dm.isEnabled) {
      const cookieStore = await cookies();
      const previewId = cookieStore.get(BLOG_PREVIEW_ID_COOKIE)?.value;
      const previewToken = cookieStore.get(BLOG_PREVIEW_TOKEN_COOKIE)?.value;
      if (previewId && previewToken) {
        const preview = await fetchRemoteDraftPreview(previewId, previewToken);
        if (preview?.post && preview.post.slug === slug) {
          const analyzed = analyzeMdxComponents(preview.post.content);
          return {
            slug: preview.post.slug,
            frontmatter: preview.post.frontmatter,
            content: preview.post.content,
            components: analyzed.components,
            embeds: preview.post.embeds,
            isDraftPreview: true,
          };
        }
      }
    }
  } catch {
    // draftMode()/cookies() unavailable during static generation — continue to normal path
  }

  // 2. Remote Cloudflare R2 public snapshot (ISR cached with per-post + index tags)
  const baseUrl = getRemoteBaseUrl();
  if (baseUrl) {
    try {
      const res = await fetch(
        `${baseUrl}/api/blog/public/post?slug=${encodeURIComponent(slug)}`,
        {
          headers: buildPublicHeaders(),
          next: { revalidate: 3600, tags: ["blog-index", `blog-post:${slug}`] },
        },
      );
      if (res.status === 404) return null;
      if (res.ok) {
        const payload = (await res.json()) as RemoteBlogPostPayload;
        if (payload?.frontmatter?.hidden) return null;
        const analyzed = analyzeMdxComponents(payload.content);
        return {
          slug: payload.slug,
          frontmatter: payload.frontmatter,
          content: payload.content,
          components: analyzed.components,
          embeds: payload.embeds,
        };
      }
    } catch (error) {
      console.warn(`[blog-source] Remote fetch failed for "${slug}", falling back to local FS:`, error);
    }
  }

  // 3. Local filesystem fallback
  return getPostData(slug);
}

export async function fetchArticleRecommendations(
  frontmatter: PostFrontmatter,
  currentSlug: string,
): Promise<ArticleRecommendation[]> {
  const [posts, graph] = await Promise.all([
    fetchSortedPostsData(),
    fetchBlogContentGraph(),
  ]);
  const postBySlug = new Map(posts.map((p) => [p.slug, p]));

  const editorialEntries = Array.isArray(frontmatter.nextReads) ? frontmatter.nextReads : [];
  const graphEntries = getContentGraphRecommendationCandidates(
    currentSlug,
    graph.trails,
    graph.relations,
  );
  const entries = [...editorialEntries, ...graphEntries];

  const seen = new Set<string>([currentSlug]);
  const recommendations: ArticleRecommendation[] = [];

  for (const entry of entries) {
    if (recommendations.length >= MAX_ARTICLE_RECOMMENDATIONS) break;
    const normalized = normalizeRecommendationEntry(entry);
    if (!normalized || seen.has(normalized.slug)) continue;
    seen.add(normalized.slug);

    const post = postBySlug.get(normalized.slug);
    if (!post || post.hidden || !post.title) continue;

    recommendations.push({
      slug: normalized.slug,
      title: post.title,
      date: post.date,
      excerpt: post.excerpt,
      coverImage: post.coverImage,
      channel: post.channel,
      column: post.column,
      reason: normalized.reason,
    });
  }

  return recommendations;
}
