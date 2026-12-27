import type { MetadataRoute } from "next";

import { fetchSortedPostsData } from "@/lib/blog-source";
import { CHANNELS_CONFIG } from "@/lib/channels";
import { generateSitemapData } from "@/lib/seo-utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await fetchSortedPostsData();
  const entries = generateSitemapData(posts, CHANNELS_CONFIG);

  return entries.map((entry) => ({
    url: entry.url,
    lastModified: entry.lastModified,
    changeFrequency: entry.changeFrequency as MetadataRoute.Sitemap[number]["changeFrequency"],
    priority: entry.priority,
  }));
}
