import {
  forceCenter,
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";

import type {
  ContentGraphRelation,
  ContentGraphTrail,
} from "@/data/content-graph";

export const KNOWLEDGE_MAP_WIDTH = 940;
export const KNOWLEDGE_MAP_HEIGHT = 620;

export interface KnowledgeMapPost {
  slug: string;
  title: string;
  date: string;
  channel: string;
  column: string;
  tags: string[];
  excerpt?: string;
}

export interface KnowledgeMapNode extends KnowledgeMapPost {
  degree: number;
  trailIds: string[];
  x: number;
  y: number;
}

export interface KnowledgeMapLayout {
  nodes: KnowledgeMapNode[];
  links: ContentGraphRelation[];
}

interface SimulationNode extends KnowledgeMapPost, SimulationNodeDatum {
  degree: number;
  trailIds: string[];
}

interface SimulationLink
  extends SimulationLinkDatum<SimulationNode>,
    ContentGraphRelation {}

function roundCoord(value: number | undefined): number {
  return Math.round((value ?? 0) * 100) / 100;
}

export function buildKnowledgeMapLayout(
  posts: KnowledgeMapPost[],
  trails: ContentGraphTrail[],
  allRelations: ContentGraphRelation[],
): KnowledgeMapLayout {
  const availableSlugs = new Set(posts.map((post) => post.slug));
  const relations = allRelations.filter(
    (relation) =>
      availableSlugs.has(relation.from) && availableSlugs.has(relation.to),
  );
  const degrees = new Map<string, number>();

  relations.forEach((relation) => {
    degrees.set(relation.from, (degrees.get(relation.from) ?? 0) + 1);
    degrees.set(relation.to, (degrees.get(relation.to) ?? 0) + 1);
  });

  const trailCenters = [
    [250, 170],
    [470, 120],
    [720, 190],
    [710, 430],
    [440, 500],
    [190, 410],
  ];

  const simNodes: SimulationNode[] = posts.map((post, index) => {
    const trailIds = trails
      .filter((trail) => trail.articles.includes(post.slug))
      .map((trail) => trail.id);
    const primaryTrailIndex = Math.max(
      0,
      trails.findIndex((trail) => trail.articles.includes(post.slug)),
    );
    const [centerX, centerY] =
      trailCenters[primaryTrailIndex % trailCenters.length];
    const angle = index * 2.399963;
    const offset = 38 + (index % 4) * 18;

    return {
      ...post,
      degree: degrees.get(post.slug) ?? 0,
      trailIds,
      x: centerX + Math.cos(angle) * offset,
      y: centerY + Math.sin(angle) * offset,
    };
  });

  const simLinks: SimulationLink[] = relations.map((relation) => ({
    ...relation,
    source: relation.from,
    target: relation.to,
  }));

  const simulation = forceSimulation(simNodes)
    .force(
      "link",
      forceLink<SimulationNode, SimulationLink>(simLinks)
        .id((node) => node.slug)
        .distance((link) => (link.type === "related" ? 128 : 108))
        .strength(0.36),
    )
    .force("charge", forceManyBody().strength(-235))
    .force("center", forceCenter(KNOWLEDGE_MAP_WIDTH / 2, KNOWLEDGE_MAP_HEIGHT / 2))
    .force("collision", forceCollide<SimulationNode>().radius(44).strength(0.9))
    .force("x", forceX(KNOWLEDGE_MAP_WIDTH / 2).strength(0.025))
    .force("y", forceY(KNOWLEDGE_MAP_HEIGHT / 2).strength(0.035))
    .stop();

  for (let index = 0; index < 320; index += 1) {
    simulation.tick();
  }

  const nodes: KnowledgeMapNode[] = simNodes.map((node) => ({
    slug: node.slug,
    title: node.title,
    date: node.date,
    channel: node.channel,
    column: node.column,
    tags: node.tags,
    excerpt: node.excerpt,
    degree: node.degree,
    trailIds: node.trailIds,
    x: roundCoord(node.x),
    y: roundCoord(node.y),
  }));

  return { nodes, links: relations };
}
