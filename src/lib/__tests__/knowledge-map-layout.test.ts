import { describe, expect, it } from "vitest";

import { buildKnowledgeMapLayout } from "../knowledge-map-layout";

describe("buildKnowledgeMapLayout", () => {
  it("在服务端确定性生成节点坐标并过滤无效边", () => {
    const posts = [
      {
        slug: "tech/general/post-a",
        title: "文章 A",
        date: "2026-01-01",
        channel: "tech",
        column: "general",
        tags: ["a"],
      },
      {
        slug: "creative/product/post-b",
        title: "文章 B",
        date: "2026-01-02",
        channel: "creative",
        column: "product",
        tags: ["b"],
      },
    ];
    const trails = [
      {
        id: "trail-1",
        name: "脉络一",
        label: "Trail 1",
        description: "描述",
        articles: ["tech/general/post-a", "creative/product/post-b"],
      },
    ];
    const relations = [
      {
        from: "tech/general/post-a",
        to: "creative/product/post-b",
        type: "related" as const,
        reason: "主题关联",
      },
      {
        from: "tech/general/post-a",
        to: "missing/post",
        type: "sequence" as const,
        reason: "无效引用",
      },
    ];

    const first = buildKnowledgeMapLayout(posts, trails, relations);
    const second = buildKnowledgeMapLayout(posts, trails, relations);

    expect(first).toEqual(second);
    expect(first.nodes).toHaveLength(2);
    expect(first.links).toHaveLength(1);
    expect(first.nodes[0].degree).toBe(1);
    expect(Number.isFinite(first.nodes[0].x)).toBe(true);
    expect(Number.isFinite(first.nodes[0].y)).toBe(true);
  });
});
