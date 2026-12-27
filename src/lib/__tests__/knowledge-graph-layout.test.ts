import { describe, expect, it } from "vitest";

import {
  createGraphSimulation,
  selectVisibleLabels,
  type LabelCandidate,
} from "../knowledge-graph-layout";

describe("knowledge-graph-layout", () => {
  it("runs a deterministic d3-force simulation with finite spread coordinates", () => {
    const nodes = [
      { id: "a", degree: 2, label: "Obsidian：面向未来的笔记工具" },
      { id: "b", degree: 1, label: "Notion 与禅与我" },
      { id: "c", degree: 1, label: "从 RAG 技术到 RAG 思想" },
    ];
    const edges = [
      { source: "a", target: "b" },
      { source: "a", target: "c" },
    ];
    const config = {
      centerForce: 100,
      repulsion: 100,
      linkForce: 100,
      linkDist: 112,
      nodeScale: 105,
    };

    const run1 = createGraphSimulation(nodes, edges, config);
    run1.simulation.tick(120);
    const run2 = createGraphSimulation(nodes, edges, config);
    run2.simulation.tick(120);

    expect(run1.simNodes.map((n) => [n.id, n.x, n.y])).toEqual(
      run2.simNodes.map((n) => [n.id, n.x, n.y]),
    );
    for (const node of run1.simNodes) {
      expect(Number.isFinite(node.x)).toBe(true);
      expect(Number.isFinite(node.y)).toBe(true);
    }
  });

  it("culls overlapping labels while always keeping the focused node label", () => {
    const candidates: LabelCandidate[] = [
      {
        id: "focus",
        text: "Obsidian：面向未来的笔记工具",
        sx: 300,
        sy: 200,
        screenRadius: 10,
        width: 140,
        height: 15,
        degree: 5,
        isFocus: true,
        isNeighbor: false,
      },
      {
        id: "overlapping-neighbor",
        text: "Figma：重新定义创造",
        sx: 310,
        sy: 202,
        screenRadius: 8,
        width: 120,
        height: 13,
        degree: 2,
        isFocus: false,
        isNeighbor: true,
      },
      {
        id: "clear-neighbor",
        text: "Notion 与禅与我",
        sx: 520,
        sy: 320,
        screenRadius: 8,
        width: 100,
        height: 13,
        degree: 2,
        isFocus: false,
        isNeighbor: true,
      },
    ];

    const placed = selectVisibleLabels(candidates, {
      zoom: 1,
      textFade: 42,
      viewportWidth: 920,
      viewportHeight: 620,
      hasFocus: true,
    });

    expect(placed.map((label) => label.id)).toEqual(["focus", "clear-neighbor"]);
  });
});
