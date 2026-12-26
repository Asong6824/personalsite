import { NextResponse } from "next/server";

import {
  DEPRECATED_ARTICLE_TAGS,
  MAX_RECOMMENDED_ARTICLE_TAGS,
} from "@/lib/article-tags";
import { ARTICLE_MDX_COMPONENT_NAMES } from "@/lib/article/mdx-component-manifest";
import { CHANNELS_CONFIG } from "@/lib/channels";

/**
 * Exposes the authoritative channel/column taxonomy, tag rules, and registered MDX
 * component whitelist so Umeda Creation Studio stays automatically in sync with this site.
 */
export async function GET() {
  return NextResponse.json(
    {
      version: 1,
      channels: CHANNELS_CONFIG,
      deprecated_tags: DEPRECATED_ARTICLE_TAGS,
      max_recommended_tags: MAX_RECOMMENDED_ARTICLE_TAGS,
      mdx_components: [...ARTICLE_MDX_COMPONENT_NAMES],
    },
    {
      headers: {
        "cache-control": "public, max-age=60, stale-while-revalidate=300",
      },
    },
  );
}
