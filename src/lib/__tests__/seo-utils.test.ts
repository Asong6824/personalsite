import { describe, expect, it } from "vitest";

import { CHANNELS_CONFIG } from "../channels";
import {
  generateArticleStructuredData,
  generateColumnStructuredData,
  generateSitemapData,
  SITE_CONFIG,
} from "../seo-utils";
import type { Post } from "@/types";

const samplePost: Post = {
  slug: "tech/go/context-deep-dive",
  title: "深入理解 Go Context",
  date: "2026-01-15",
  author: "阿松",
  tags: ["go", "concurrency"],
  excerpt: "深入理解 Go context 的取消信号传播机制。",
  channel: "tech",
  column: "go",
  pinned: false,
};

describe("seo-utils URL generation", () => {
  it("专栏结构化数据中的文章 URL 不重复拼接 channel/column 前缀", () => {
    const channel = CHANNELS_CONFIG.tech;
    const column = channel.columns.go;
    const schema = generateColumnStructuredData(
      "tech",
      "go",
      channel,
      column,
      [samplePost],
    );

    expect(schema.mainEntity.itemListElement[0].item.url).toBe(
      `${SITE_CONFIG.url}/blog/tech/go/context-deep-dive`,
    );
  });

  it("文章结构化数据中的 URL 和面包屑路径正确", () => {
    const channel = CHANNELS_CONFIG.tech;
    const column = channel.columns.go;
    const schema = generateArticleStructuredData(
      samplePost,
      "tech",
      "go",
      channel,
      column,
    );

    expect(schema.url).toBe(`${SITE_CONFIG.url}/blog/tech/go/context-deep-dive`);
    expect(schema.mainEntityOfPage["@id"]).toBe(
      `${SITE_CONFIG.url}/blog/tech/go/context-deep-dive`,
    );
  });

  it("sitemap 数据包含核心静态页与文章页", () => {
    const entries = generateSitemapData([samplePost], CHANNELS_CONFIG);
    const urls = entries.map((e) => e.url);

    expect(urls).toContain(SITE_CONFIG.url);
    expect(urls).toContain(`${SITE_CONFIG.url}/blog`);
    expect(urls).toContain(`${SITE_CONFIG.url}/blog/life/bookshelf`);
    expect(urls).toContain(`${SITE_CONFIG.url}/blog/tech/go/context-deep-dive`);
  });
});
