import type {
  TravelSketchbookCopy,
  TravelSketchbookPage,
  TravelSketchbookVolume,
} from "@/components/features/LifeSketchbook/types";

const ASSET_BASE = "/life/sketchbook/meng-to-sketchbook";

/**
 * Watercolor sketchbook sample spreads (1760×1240 transparent-canvas contract).
 * Add `href` when a spread has a corresponding published article.
 */
const singaporeSketchbookPages: readonly TravelSketchbookPage[] = [
  {
    id: "marina-bay-sands",
    title: "Marina Bay Sands",
    place: "Bayfront",
    image: `${ASSET_BASE}/marina-bay-sands.webp`,
    alt: "Marina Bay Sands watercolor travel sketch",
  },
  {
    id: "gardens-by-the-bay",
    title: "Gardens by the Bay",
    place: "Supertree Grove",
    image: `${ASSET_BASE}/gardens-by-the-bay.webp`,
    alt: "Gardens by the Bay watercolor travel sketch",
  },
  {
    id: "merlion",
    title: "The Merlion",
    place: "Merlion Park",
    image: `${ASSET_BASE}/merlion.webp`,
    alt: "The Merlion watercolor travel sketch",
  },
  {
    id: "buddha-tooth",
    title: "Buddha Tooth Relic Temple",
    place: "Chinatown",
    image: `${ASSET_BASE}/buddha-tooth.webp`,
    alt: "Buddha Tooth Relic Temple watercolor travel sketch",
  },
  {
    id: "joo-chiat",
    title: "Joo Chiat Shophouses",
    place: "Katong",
    image: `${ASSET_BASE}/joo-chiat.webp`,
    alt: "Joo Chiat shophouses watercolor travel sketch",
  },
  {
    id: "lau-pa-sat",
    title: "Lau Pa Sat",
    place: "Raffles Quay",
    image: `${ASSET_BASE}/lau-pa-sat.webp`,
    alt: "Lau Pa Sat watercolor travel sketch",
  },
  {
    id: "marina-bay-skyline",
    title: "Marina Bay Skyline",
    place: "The Bay",
    image: `${ASSET_BASE}/marina-bay-skyline.webp`,
    alt: "Marina Bay skyline watercolor travel sketch",
  },
  {
    id: "singapore-river",
    title: "Singapore River",
    place: "Boat Quay",
    image: `${ASSET_BASE}/singapore-river.webp`,
    alt: "Singapore River watercolor travel sketch",
  },
  {
    id: "botanic-gardens",
    title: "Botanic Gardens",
    place: "Tanglin",
    image: `${ASSET_BASE}/botanic-gardens.webp`,
    alt: "Singapore Botanic Gardens watercolor travel sketch",
  },
];

const singaporeSketchbookCopy: TravelSketchbookCopy = {
  title: "大盈若冲",
  kicker: "Interactive sketchbook sample · watercolor edition",
  aboutLabel: "关于这本手绘本",
  about:
    "当前展示的是水彩翻页交互样册，个人旅途跨页正在持续整理与绘制中。每一个跨页都可以记录一处地方、一段时间，并连接到完整的旅行文字。",
  indexLabel: "画页目录",
  footer: "大盈若冲 · 旅行手绘本（交互样册）",
};

export const travelSketchbookVolumes: readonly TravelSketchbookVolume[] = [
  {
    id: "singapore",
    title: "新加坡旅行手绘本",
    description: "水彩交互样册：以翻页与放大镜体验滨海湾、牛车水、如切与新加坡河沿途画页。",
    coverImage: `${ASSET_BASE}/marina-bay-skyline.webp`,
    defaultPageId: "marina-bay-skyline",
    pages: singaporeSketchbookPages,
    copy: singaporeSketchbookCopy,
  },
];

export const defaultTravelSketchbookVolume = travelSketchbookVolumes[0];

export function getTravelSketchbookVolume(volumeId: string) {
  return travelSketchbookVolumes.find((volume) => volume.id === volumeId);
}

export const travelSketchbookPages = defaultTravelSketchbookVolume.pages;
export const travelSketchbookCopy = defaultTravelSketchbookVolume.copy;
