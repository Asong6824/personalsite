"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { Plus, Scan, X, ZoomIn, ZoomOut } from "lucide-react";
import type { Stamp } from "@/data/stamps";

interface StampsPageClientProps {
  stamps: Stamp[];
  navLinks: { label: string; href: string }[];
  socialLinks: { label: string; href: string }[];
  embedded?: boolean;
  interactive?: boolean;
}

const CANVAS_SIZE = 3600;
const UNIT = 280;
const GAP = 6;
const EXPANDED_COLS = 3;
const EXPANDED_ROWS = 2;
const MARGIN = 180;
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.1;
const GROUP_MODES = [
  { key: "region", label: "地域" },
  { key: "operator", label: "铁路公司" },
] as const;

type GroupMode = (typeof GROUP_MODES)[number]["key"];
type GeoPoint = { lng: number; lat: number };
type LayoutRect = {
  x: number;
  y: number;
  width: number;
  height: number;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
};
type StampLayout = {
  stampPositions: Array<{ x: number; y: number }>;
  stampRects: LayoutRect[];
  heroRect: LayoutRect;
  cols: number;
  rows: number;
};
type ResolvedConnection = {
  stationId: string;
  routeType?: string;
  line?: string;
  duration?: string;
  label?: string;
  geometry?: Array<[number, number]>;
  target: Stamp;
};

function clampZoom(value: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

function getTouchDistance(first: React.Touch, second: React.Touch) {
  return Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY);
}

function getTouchMidpoint(first: React.Touch, second: React.Touch) {
  return {
    x: (first.clientX + second.clientX) / 2,
    y: (first.clientY + second.clientY) / 2,
  };
}

function getSpanSize(span: number) {
  return span * UNIT + (span - 1) * GAP;
}

function getGridSize(count: number, hasActive = false) {
  const totalCells = count + 2 + (hasActive ? EXPANDED_COLS * EXPANDED_ROWS - 1 : 0);
  const targetAspect = 1.35;
  const minCols = Math.max(2, hasActive ? EXPANDED_COLS : 2);
  let best = { cols: minCols, rows: Math.ceil(totalCells / minCols), score: Number.POSITIVE_INFINITY };

  for (let rows = 2; rows <= totalCells; rows += 1) {
    const cols = Math.max(minCols, Math.ceil(totalCells / rows));
    const emptyCells = cols * rows - totalCells;
    const aspectPenalty = Math.abs(cols / rows - targetAspect);
    const score = emptyCells * 8 + aspectPenalty;

    if (score < best.score) {
      best = { cols, rows, score };
    }
  }

  return best;
}

function createOccupancy(rows: number, cols: number) {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => false));
}

function canPlace(occupied: boolean[][], col: number, row: number, colSpan: number, rowSpan: number) {
  const rows = occupied.length;
  const cols = occupied[0]?.length ?? 0;
  if (col + colSpan > cols || row + rowSpan > rows) return false;

  for (let y = row; y < row + rowSpan; y += 1) {
    for (let x = col; x < col + colSpan; x += 1) {
      if (occupied[y][x]) return false;
    }
  }

  return true;
}

function reserveCells(occupied: boolean[][], col: number, row: number, colSpan: number, rowSpan: number) {
  for (let y = row; y < row + rowSpan; y += 1) {
    for (let x = col; x < col + colSpan; x += 1) {
      if (occupied[y]?.[x] !== undefined) {
        occupied[y][x] = true;
      }
    }
  }
}

function findOpenSlot(occupied: boolean[][], colSpan: number, rowSpan: number) {
  for (let row = 0; row < occupied.length; row += 1) {
    for (let col = 0; col < occupied[row].length; col += 1) {
      if (canPlace(occupied, col, row, colSpan, rowSpan)) {
        return { col, row };
      }
    }
  }

  return null;
}

function findOpenSlotFrom(
  occupied: boolean[][],
  colSpan: number,
  rowSpan: number,
  startCol: number,
  startRow: number
) {
  for (let row = startRow; row < occupied.length; row += 1) {
    const colStart = row === startRow ? startCol : 0;
    for (let col = colStart; col < occupied[row].length; col += 1) {
      if (canPlace(occupied, col, row, colSpan, rowSpan)) {
        return { col, row };
      }
    }
  }

  return null;
}

function toLayoutRect(col: number, row: number, colSpan: number, rowSpan: number, cols: number, rows: number): LayoutRect {
  const stepX = UNIT + GAP;
  const stepY = UNIT + GAP;

  return {
    x: (col + colSpan / 2 - cols / 2) * stepX,
    y: (row + rowSpan / 2 - rows / 2) * stepY,
    width: getSpanSize(colSpan),
    height: getSpanSize(rowSpan),
    col,
    row,
    colSpan,
    rowSpan,
  };
}

function rectsOverlap(a: Pick<LayoutRect, "col" | "row" | "colSpan" | "rowSpan">, b: Pick<LayoutRect, "col" | "row" | "colSpan" | "rowSpan">) {
  return (
    a.col < b.col + b.colSpan &&
    a.col + a.colSpan > b.col &&
    a.row < b.row + b.rowSpan &&
    a.row + a.rowSpan > b.row
  );
}

function expandLayoutInPlace(baseLayout: StampLayout, activeIndex: number): StampLayout {
  const activeBaseRect = baseLayout.stampRects[activeIndex];
  if (!activeBaseRect) return baseLayout;

  const { cols, rows } = baseLayout;
  const expandedRect = toLayoutRect(
    activeBaseRect.col,
    activeBaseRect.row,
    EXPANDED_COLS,
    EXPANDED_ROWS,
    cols,
    rows
  );
  const occupiedRows = Math.max(rows, expandedRect.row + expandedRect.rowSpan);
  const occupied = createOccupancy(occupiedRows, cols);
  const nextRects = [...baseLayout.stampRects];
  let nextHeroRect = baseLayout.heroRect;

  reserveCells(occupied, expandedRect.col, expandedRect.row, expandedRect.colSpan, expandedRect.rowSpan);
  nextRects[activeIndex] = expandedRect;

  if (rectsOverlap(baseLayout.heroRect, expandedRect)) {
    let heroSlot = findOpenSlotFrom(
      occupied,
      baseLayout.heroRect.colSpan,
      baseLayout.heroRect.rowSpan,
      baseLayout.heroRect.col,
      baseLayout.heroRect.row
    );

    while (!heroSlot) {
      occupied.push(Array.from({ length: cols }, () => false));
      heroSlot = findOpenSlotFrom(
        occupied,
        baseLayout.heroRect.colSpan,
        baseLayout.heroRect.rowSpan,
        baseLayout.heroRect.col,
        baseLayout.heroRect.row
      );
    }

    nextHeroRect = toLayoutRect(
      heroSlot.col,
      heroSlot.row,
      baseLayout.heroRect.colSpan,
      baseLayout.heroRect.rowSpan,
      cols,
      rows
    );
  }

  reserveCells(occupied, nextHeroRect.col, nextHeroRect.row, nextHeroRect.colSpan, nextHeroRect.rowSpan);

  baseLayout.stampRects.forEach((rect, index) => {
    if (index === activeIndex) return;

    if (index < activeIndex && !rectsOverlap(rect, expandedRect)) {
      reserveCells(occupied, rect.col, rect.row, rect.colSpan, rect.rowSpan);
      return;
    }

    let slot = findOpenSlotFrom(occupied, 1, 1, rect.col, rect.row);

    while (!slot) {
      occupied.push(Array.from({ length: cols }, () => false));
      slot = findOpenSlotFrom(occupied, 1, 1, rect.col, rect.row);
    }

    reserveCells(occupied, slot.col, slot.row, 1, 1);
    nextRects[index] = toLayoutRect(slot.col, slot.row, 1, 1, cols, rows);
  });

  return {
    ...baseLayout,
    stampPositions: nextRects.map((rect) => ({ x: rect.x, y: rect.y })),
    stampRects: nextRects,
    heroRect: nextHeroRect,
  };
}

/** 根据印章数量动态计算紧凑矩形布局，展开态只做局部避让 */
function getStampLayout(count: number, activeIndex: number | null = null): StampLayout {
  let { cols, rows } = getGridSize(count, false);
  const heroCol = Math.max(0, Math.min(cols - 2, Math.floor((cols - 2) / 2)));
  const heroRow = Math.min(rows - 1, Math.floor(rows * 0.58));
  let occupied = createOccupancy(rows, cols);
  reserveCells(occupied, heroCol, heroRow, 2, 1);

  const placements: Array<{ col: number; row: number; colSpan: number; rowSpan: number }> = [];
  for (let index = 0; index < count; index += 1) {
    const colSpan = 1;
    const rowSpan = 1;
    let slot = findOpenSlot(occupied, colSpan, rowSpan);

    while (!slot) {
      rows += 1;
      occupied = [...occupied, Array.from({ length: cols }, () => false)];
      slot = findOpenSlot(occupied, colSpan, rowSpan);
    }

    reserveCells(occupied, slot.col, slot.row, colSpan, rowSpan);
    placements.push({ col: slot.col, row: slot.row, colSpan, rowSpan });
  }
  const stampRects = placements.map((placement) =>
    toLayoutRect(placement.col, placement.row, placement.colSpan, placement.rowSpan, cols, rows)
  );

  const baseLayout = {
    stampPositions: stampRects.map((rect) => ({ x: rect.x, y: rect.y })),
    stampRects,
    heroRect: toLayoutRect(heroCol, heroRow, 2, 1, cols, rows),
    cols,
    rows,
  };

  return activeIndex === null ? baseLayout : expandLayoutInPlace(baseLayout, activeIndex);
}

/** 根据印章数量计算内容边界 */
function getContentBounds(layout: StampLayout) {
  const horizontalEdges = [
    ...layout.stampRects.flatMap((rect) => [rect.x - rect.width / 2, rect.x + rect.width / 2]),
    layout.heroRect.x - layout.heroRect.width / 2,
    layout.heroRect.x + layout.heroRect.width / 2,
  ];
  const verticalEdges = [
    ...layout.stampRects.flatMap((rect) => [rect.y - rect.height / 2, rect.y + rect.height / 2]),
    layout.heroRect.y - layout.heroRect.height / 2,
    layout.heroRect.y + layout.heroRect.height / 2,
  ];

  return {
    left: CANVAS_SIZE / 2 + Math.min(...horizontalEdges) - MARGIN,
    right: CANVAS_SIZE / 2 + Math.max(...horizontalEdges) + MARGIN,
    top: CANVAS_SIZE / 2 + Math.min(...verticalEdges) - MARGIN,
    bottom: CANVAS_SIZE / 2 + Math.max(...verticalEdges) + MARGIN,
  };
}

function useTokyoTime() {
  const [time, setTime] = useState<string>("");

  useEffect(() => {
    const format = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        timeZone: "Asia/Tokyo",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      };
      return new Intl.DateTimeFormat("ja-JP", options).format(now);
    };

    setTime(format());
    const interval = setInterval(() => setTime(format()), 1000);
    return () => clearInterval(interval);
  }, []);

  return time;
}

function getRouteType(line?: string) {
  if (!line) return "railway";
  if (line.includes("空路")) return "air";
  if (line.includes("新幹線")) return "shinkansen";
  if (line.includes("地下鉄")) return "subway";
  if (line.includes("モノレール")) return "monorail";
  return "railway";
}

function getRouteClass(routeType: string) {
  if (routeType === "shinkansen") return "text-site-sky-600 dark:text-site-sky-300";
  if (routeType === "air") return "text-site-amber-500 dark:text-site-amber-300";
  if (routeType === "subway") return "text-site-emerald-600 dark:text-site-emerald-300";
  if (routeType === "monorail") return "text-site-fuchsia-600 dark:text-site-fuchsia-300";
  return "text-site-neutral-600 dark:text-site-neutral-300";
}

function getStationPoint(stamp: Stamp): GeoPoint | null {
  if (typeof stamp.station.lng !== "number" || typeof stamp.station.lat !== "number") {
    return null;
  }
  return { lng: stamp.station.lng, lat: stamp.station.lat };
}

function buildGeoProjection(points: GeoPoint[], width = 220, height = 150, padding = 18) {
  const lngs = points.map((point) => point.lng);
  const lats = points.map((point) => point.lat);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const lngSpan = Math.max(maxLng - minLng, 0.1);
  const latSpan = Math.max(maxLat - minLat, 0.1);

  return (point: GeoPoint) => {
    const x = padding + ((point.lng - minLng) / lngSpan) * (width - padding * 2);
    const y = height - padding - ((point.lat - minLat) / latSpan) * (height - padding * 2);
    return { x, y };
  };
}

function buildFallbackGeoPath(start: { x: number; y: number }, end: { x: number; y: number }, index: number) {
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy) || 1;
  const direction = index % 2 === 0 ? 1 : -1;
  const curve = Math.min(32, Math.max(12, length * 0.18));
  const cx = midX + (-dy / length) * curve * direction;
  const cy = midY + (dx / length) * curve * direction;
  return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}

function buildGeoPolyline(points: GeoPoint[], project: (point: GeoPoint) => { x: number; y: number }) {
  return points
    .map((point, index) => {
      const projected = project(point);
      const command = index === 0 ? "M" : "L";
      return `${command} ${projected.x.toFixed(1)} ${projected.y.toFixed(1)}`;
    })
    .join(" ");
}

function RailDiagramMap({
  stamp,
  connections,
}: {
  stamp: Stamp;
  connections: ResolvedConnection[];
}) {
  const diagram = stamp.station.railDiagram;
  if (!diagram) return null;

  return (
    <div className="flex h-full flex-col rounded-xl bg-site-neutral-100/55 px-3 py-2 dark:bg-site-neutral-900/55">
      <div className="mb-1 flex items-center justify-between text-[10px] font-mono text-site-neutral-400 dark:text-site-neutral-500">
        <span>rail diagram</span>
        <span>{connections.length} routes</span>
      </div>
      <svg viewBox={diagram.viewBox ?? "0 0 220 150"} className="h-32 w-full shrink-0 overflow-visible">
        <rect
          x="1"
          y="1"
          width="218"
          height="148"
          rx="14"
          fill="currentColor"
          className="text-site-neutral-50/35 dark:text-site-neutral-950/10"
        />
        {diagram.lines.map((line, index) => (
          <g key={line.label}>
            <path
              d={line.path}
              fill="none"
              stroke="currentColor"
              strokeWidth={(line.strokeWidth ?? 3) + 2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-site-neutral-50/85 dark:text-site-neutral-950/70"
            />
            <motion.path
              d={line.path}
              fill="none"
              stroke={line.color}
              strokeWidth={line.strokeWidth ?? 3}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={line.dashArray}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.72, delay: index * 0.12, ease: "easeInOut" }}
            />
            {line.routeType === "shinkansen" && (
              <motion.path
                d={line.path}
                fill="none"
                stroke="rgba(255,255,255,0.9)"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="8 7"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 0.85 }}
                transition={{ duration: 0.72, delay: 0.1 + index * 0.12, ease: "easeInOut" }}
              />
            )}
          </g>
        ))}

        {diagram.nodes.map((node, index) => {
          const isCurrent = node.role === "current";
          const isCollected = node.role === "collected";
          const labelAnchor = node.x > 170 ? "end" : node.x < 55 ? "start" : "middle";
          const labelX = isCurrent
            ? node.x
            : labelAnchor === "start"
              ? node.x + 2
              : labelAnchor === "end"
                ? node.x - 2
                : node.x;
          const labelY = node.y + (isCurrent ? 20 : 0);

          return (
            <g key={`${node.label}-${index}`}>
              {(isCurrent || isCollected) && (
                <motion.circle
                  cx={node.x}
                  cy={node.y}
                  r={isCurrent ? 6.5 : 4.6}
                  fill={isCurrent ? "currentColor" : "var(--color-site-neutral-50)"}
                  stroke="currentColor"
                  strokeWidth={isCollected ? 2 : 0}
                  className={isCurrent ? "text-site-neutral-950 dark:text-site-neutral-50" : "text-site-blue-600"}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.22, delay: 0.36 + index * 0.045 }}
                />
              )}
              <motion.text
                x={labelX}
                y={labelY}
                textAnchor={labelAnchor}
                className={isCurrent ? "fill-site-neutral-950 text-[12px] font-semibold dark:fill-site-neutral-50" : isCollected ? "fill-site-neutral-800 text-[10px] font-medium dark:fill-site-neutral-200" : "fill-site-neutral-500 text-[8.5px] font-medium dark:fill-site-neutral-400"}
                stroke={isCurrent ? "none" : "rgba(246,246,242,0.86)"}
                strokeWidth={isCurrent ? 0 : 3}
                paintOrder="stroke"
                initial={{ opacity: 0, y: labelY + 3 }}
                animate={{ opacity: 1, y: labelY }}
                transition={{ duration: 0.2, delay: 0.48 + index * 0.045 }}
              >
                {node.label}
              </motion.text>
            </g>
          );
        })}

        {diagram.badges && (
          <motion.g
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: 0.64 }}
          >
            {diagram.badges.map((badge, index) => {
              const width = 42;
              const x = 48 + index * width;
              return (
                <g key={badge.label}>
                  <rect
                    x={x}
                    y="62"
                    width={width}
                    height="28"
                    rx={index === 0 ? 9 : 0}
                    fill={badge.color}
                    opacity="0.96"
                  />
                  <text
                    x={x + width / 2}
                    y="80"
                    textAnchor="middle"
                    className="fill-site-neutral-50 text-[9px] font-bold"
                  >
                    {badge.label}
                  </text>
                </g>
              );
            })}
            <rect
              x="48"
              y="62"
              width={(diagram.badges.length || 0) * 42}
              height="28"
              rx="9"
              fill="none"
              stroke="rgba(17,24,39,0.18)"
            />
          </motion.g>
        )}
      </svg>
      <div className="mt-2 min-h-0 flex-1 space-y-1 overflow-hidden">
        {connections.map((connection) => {
          const routeType = connection.routeType ?? getRouteType(connection.line);
          return (
            <div
              key={connection.stationId}
              className="flex items-center justify-between gap-2 rounded-lg bg-site-neutral-50/45 px-2 py-1 text-[10px] text-site-neutral-500 dark:bg-site-neutral-50/5 dark:text-site-neutral-400"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full bg-current ${getRouteClass(routeType)}`} />
                <span className="truncate font-medium text-site-neutral-700 dark:text-site-neutral-300">
                  {connection.target.station.name}
                </span>
              </span>
              <span className="shrink-0 font-mono text-site-neutral-400 dark:text-site-neutral-500">
                {connection.duration ?? connection.line ?? "--"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StampRouteMap({ stamp, stamps }: { stamp: Stamp; stamps: Stamp[] }) {
  const connections: ResolvedConnection[] = (stamp.connections ?? [])
    .map((connection) => {
      const target = stamps.find((item) => item.id === connection.stationId);
      return target ? { ...connection, target } : null;
    })
    .filter(Boolean)
    .slice(0, 4) as ResolvedConnection[];

  if (stamp.station.railDiagram) {
    return <RailDiagramMap stamp={stamp} connections={connections} />;
  }

  const startPoint = getStationPoint(stamp);
  if (!startPoint) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-site-neutral-300/70 text-[11px] text-site-neutral-400 dark:border-site-neutral-700 dark:text-site-neutral-500">
        位置データ未配置
      </div>
    );
  }

  const drawableConnections = connections
    .map((connection) => {
      const targetPoint = getStationPoint(connection.target);
      if (!targetPoint) return null;
      return { ...connection, targetPoint };
    })
    .filter((connection): connection is (typeof connections)[number] & { targetPoint: GeoPoint } => Boolean(connection));

  if (drawableConnections.length === 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-site-neutral-300/70 text-[11px] text-site-neutral-400 dark:border-site-neutral-700 dark:text-site-neutral-500">
        接続データ未配置
      </div>
    );
  }

  const routeGeometryPoints = drawableConnections.flatMap((connection) =>
    (connection.geometry ?? []).map(([lng, lat]) => ({ lng, lat }))
  );
  const allPoints = [
    startPoint,
    ...drawableConnections.map((connection) => connection.targetPoint),
    ...routeGeometryPoints,
  ];
  const project = buildGeoProjection(allPoints);
  const start = project(startPoint);
  const targets = drawableConnections.map((connection, index) => {
    const routeType = connection.routeType ?? getRouteType(connection.line);
    const geometry = connection.geometry?.map(([lng, lat]) => ({ lng, lat }));
    const projectedTarget = project(connection.targetPoint);
    return {
      ...connection,
      routeType,
      routeClass: getRouteClass(routeType),
      point: projectedTarget,
      path:
        geometry && geometry.length > 1
          ? buildGeoPolyline(geometry, project)
          : buildFallbackGeoPath(start, projectedTarget, index),
    };
  });

  return (
    <div className="flex h-full flex-col rounded-xl bg-site-neutral-100/55 px-3 py-2 dark:bg-site-neutral-900/55">
      <div className="mb-1 flex items-center justify-between text-[10px] font-mono text-site-neutral-400 dark:text-site-neutral-500">
        <span>geo routes</span>
        <span>{drawableConnections.length} routes</span>
      </div>
      <svg viewBox="0 0 220 150" className="h-32 w-full shrink-0 overflow-visible">
        <rect
          x="1"
          y="1"
          width="218"
          height="148"
          rx="14"
          fill="none"
          stroke="currentColor"
          strokeDasharray="1 7"
          className="text-site-neutral-300/80 dark:text-site-neutral-700/80"
        />
        {targets.map((target, index) => (
          <motion.path
            key={`${target.stationId}-route`}
            d={target.path}
            fill="none"
            stroke="currentColor"
            strokeWidth={target.routeType === "shinkansen" ? 2.2 : 1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={target.routeType === "air" ? "4 5" : undefined}
            className={target.routeClass}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.9 }}
            transition={{ duration: 0.8, delay: index * 0.14, ease: "easeInOut" }}
          />
        ))}
        <motion.circle
          cx={start.x}
          cy={start.y}
          r="6.5"
          fill="currentColor"
          className="text-site-neutral-900 dark:text-site-neutral-100"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.25, delay: 0.1 }}
        />
        <text
          x={Math.min(190, Math.max(30, start.x))}
          y={Math.min(144, start.y + 16)}
          textAnchor="middle"
          className="fill-site-neutral-700 text-[9px] dark:fill-site-neutral-300"
        >
          {stamp.station.name.replace("駅", "")}
        </text>
        {targets.map((target, index) => {
          return (
            <g key={target.stationId}>
              <motion.circle
                cx={target.point.x}
                cy={target.point.y}
                r="4.5"
                fill="currentColor"
                className={target.routeClass}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.22, delay: 0.32 + index * 0.14 }}
              />
              <motion.text
                x={Math.min(188, Math.max(28, target.point.x + 8))}
                y={Math.min(144, Math.max(10, target.point.y + 3))}
                className="fill-site-neutral-700 text-[9px] dark:fill-site-neutral-300"
                initial={{ opacity: 0, x: target.point.x + 4 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25, delay: 0.45 + index * 0.14 }}
              >
                {target.target.station.name}
              </motion.text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 min-h-0 flex-1 space-y-1 overflow-hidden">
        {targets.map((connection) => (
          <div
            key={connection.stationId}
            className="flex items-center justify-between gap-2 rounded-lg bg-site-neutral-50/45 px-2 py-1 text-[10px] text-site-neutral-500 dark:bg-site-neutral-50/5 dark:text-site-neutral-400"
          >
            <span className="flex min-w-0 items-center gap-1.5">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full bg-current ${connection.routeClass}`} />
              <span className="truncate font-medium text-site-neutral-700 dark:text-site-neutral-300">
                {connection.target.station.name}
              </span>
            </span>
            <span className="shrink-0 font-mono text-site-neutral-400 dark:text-site-neutral-500">
              {connection.duration ?? connection.line ?? "--"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StampImage({
  stamp,
  imageFailed,
  onImageFailed,
  expanded = false,
}: {
  stamp: Stamp;
  imageFailed: boolean;
  onImageFailed: () => void;
  expanded?: boolean;
}) {
  const hasImage = Boolean(stamp.images.stamp);
  return (
    <div className="relative h-full w-full">
      {!hasImage || imageFailed ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-dashed border-site-stone-300 bg-site-stone-100/70 px-3 text-center text-site-stone-600">
          <span className="font-serif text-sm font-medium text-site-ink">{stamp.station.name}</span>
          <span className="mt-1 font-mono text-[11px] text-site-stone-600">印章图片待补录</span>
        </div>
      ) : (
        <Image
          src={stamp.images.stamp}
          alt={`${stamp.station.name} 駅スタンプ`}
          fill
          sizes={expanded ? "840px" : "560px"}
          draggable={false}
          onError={onImageFailed}
          className="select-none object-contain transition-transform duration-500 group-hover:scale-[1.03]"
        />
      )}
    </div>
  );
}

function StampCard({
  stamp,
  layoutRect,
  stamps,
  isActive,
  hasActive,
  isFilteredOut,
  reduceMotion,
  onOpen,
  onClose,
}: {
  stamp: Stamp;
  index: number;
  layoutRect: LayoutRect;
  stamps: Stamp[];
  isActive: boolean;
  hasActive: boolean;
  isFilteredOut: boolean;
  reduceMotion: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const story = stamp.story ?? "这枚印章还没有写下故事。等下一次整理旅途照片时，再把当时的天气、路线和心情补上。";

  const x = CANVAS_SIZE / 2 + layoutRect.x - layoutRect.width / 2;
  const y = CANVAS_SIZE / 2 + layoutRect.y - layoutRect.height / 2;

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, scale: 0.92 }}
      animate={{
        opacity: isActive ? 1 : hasActive ? 0.38 : isFilteredOut ? 0.18 : 1,
        scale: hasActive && !isActive ? 0.985 : 1,
        x,
        y,
      }}
      transition={{ duration: reduceMotion ? 0 : 0.36, ease: "easeOut" }}
      className="absolute left-0 top-0"
      style={{
        width: layoutRect.width,
        height: layoutRect.height,
        zIndex: isActive ? 30 : hasActive ? 1 : 2,
      }}
    >
      {isActive ? (
        <article
          aria-label={`${stamp.station.name} 车站印章详情`}
          className="relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-site-stone-300 bg-site-neutral-50 px-5 pb-5 pt-10 shadow-lg"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="pointer-events-none absolute left-4 right-4 top-3 z-10 flex items-center justify-between font-mono text-[11px] tracking-wide text-site-stone-600">
            <span>{stamp.date}</span>
            <span className="truncate font-medium text-site-stone-700">
              {stamp.station.name}
            </span>
          </div>
          <button
            type="button"
            aria-label="关闭车站详情"
            className="absolute right-3 top-9 z-20 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-site-stone-700 transition-colors hover:bg-site-stone-200 hover:text-site-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600"
            onClick={(event) => {
              event.stopPropagation();
              onClose();
            }}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="mb-3 pr-12">
            <h2 className="text-2xl font-semibold tracking-tight text-site-neutral-900">
              {stamp.station.name}
            </h2>
            <p className="mt-1 text-xs text-site-stone-600">
              {stamp.station.line} · {stamp.station.prefecture} · {stamp.station.operator ?? stamp.station.city}
            </p>
            {stamp.collectedAt && (
              <p className="mt-1 text-xs text-site-stone-600">
                {stamp.collectedAt}
              </p>
            )}
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-[0.75fr_1.25fr] gap-4">
            <div className="min-h-0 overflow-y-auto rounded-xl bg-site-stone-100/80 p-4">
              <p className="mb-2 font-mono text-[11px] uppercase tracking-wide text-site-stone-600">
                站台随记
              </p>
              <p className="text-sm leading-relaxed text-site-neutral-800">
                {story}
              </p>
            </div>
            <div className="min-h-0">
              <StampRouteMap stamp={stamp} stamps={stamps} />
            </div>
          </div>
        </article>
      ) : (
        <button
          type="button"
          aria-label={`查看 ${stamp.station.name} 车站印章详情`}
          className="group relative h-full w-full cursor-pointer overflow-hidden rounded-2xl border border-site-stone-300/70 bg-site-neutral-50 text-left transition-shadow duration-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600"
          onClick={(event) => {
            event.stopPropagation();
            onOpen();
          }}
        >
          <div className="pointer-events-none absolute left-4 right-4 top-3 z-10 flex items-center justify-between font-mono text-[11px] tracking-wide text-site-stone-600">
            <span>{stamp.date}</span>
            <span className="truncate font-medium text-site-stone-700">
              {stamp.station.name}
            </span>
          </div>
          <div className="absolute inset-0 flex items-center justify-center px-4 pb-4 pt-9">
            <StampImage
              stamp={stamp}
              imageFailed={imageFailed}
              onImageFailed={() => setImageFailed(true)}
            />
          </div>
        </button>
      )}
    </motion.div>
  );
}

/** 过滤出有效的导航链接 */
function getValidLinks(links: { label: string; href: string }[]) {
  return links.filter((link) => link.href && link.href !== "#");
}

function getStampGroupValue(stamp: Stamp, mode: GroupMode) {
  if (mode === "region") return stamp.station.region;
  return stamp.station.operator ?? null;
}

function formatGroupLabel(mode: GroupMode, value: string) {
  if (mode === "operator") {
    return value
      .replace("JR", "")
      .replace("沖縄都市モノレール", "モノレール")
      .trim();
  }

  return value;
}

function getGroupOptions(stamps: Stamp[], mode: GroupMode) {
  const counts = new Map<string, number>();

  stamps.forEach((stamp) => {
    const value = getStampGroupValue(stamp, mode);
    if (!value) return;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  });

  return Array.from(counts.entries())
    .map(([value, count]) => ({
      value,
      label: formatGroupLabel(mode, value),
      count,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "ja"));
}

function reorderStampsByGroup(stamps: Stamp[], mode: GroupMode, selectedValue: string | null) {
  return stamps
    .map((stamp, index) => {
      const value = getStampGroupValue(stamp, mode) ?? "";
      return {
        stamp,
        index,
        value,
        sortValue: value || "\uffff",
        isMatch: selectedValue !== null && value === selectedValue,
      };
    })
    .sort((a, b) => {
      if (selectedValue !== null && a.isMatch !== b.isMatch) {
        return Number(b.isMatch) - Number(a.isMatch);
      }

      return a.sortValue.localeCompare(b.sortValue, "ja") || a.index - b.index;
    })
    .map(({ stamp }) => stamp);
}

export default function StampsPageClient({
  stamps,
  navLinks,
  embedded = false,
  interactive = true,
}: StampsPageClientProps) {
  const tokyoTime = useTokyoTime();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [ready, setReady] = useState(false);
  const [activeStampId, setActiveStampId] = useState<string | null>(null);
  const [groupMode, setGroupMode] = useState<GroupMode>("region");
  const [selectedGroupValue, setSelectedGroupValue] = useState<string | null>(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [isMouseDragging, setIsMouseDragging] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const previousViewportSize = useRef({ width: 0, height: 0 });
  const previousInteractive = useRef(interactive);
  const isTouching = useRef(false);
  const isPinching = useRef(false);
  const isPointerDragging = useRef(false);
  const pointerDraggedBeyondThreshold = useRef(false);
  const suppressNextClick = useRef(false);
  const pointerStartPos = useRef({ x: 0, y: 0 });
  const pointerStartOffset = useRef({ x: 0, y: 0 });
  const touchStartPos = useRef({ x: 0, y: 0 });
  const touchStartOffset = useRef({ x: 0, y: 0 });
  const pinchStartDistance = useRef(0);
  const pinchStartZoom = useRef(1);
  const pinchWorldPoint = useRef({ x: 0, y: 0 });
  const velocity = useRef({ x: 0, y: 0 });
  const lastPos = useRef({ x: 0, y: 0 });
  const rafId = useRef<number | undefined>(undefined);
  const offsetRef = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const isMobileViewport = viewportSize.width > 0 && viewportSize.width < 768;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduceMotion(media.matches);
    const onChange = (event: MediaQueryListEvent) => setReduceMotion(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const groupOptions = useMemo(() => getGroupOptions(stamps, groupMode), [groupMode, stamps]);
  const orderedStamps = useMemo(
    () => reorderStampsByGroup(stamps, groupMode, selectedGroupValue),
    [groupMode, selectedGroupValue, stamps]
  );
  const activeStamp = useMemo(
    () => (activeStampId ? orderedStamps.find((stamp) => stamp.id === activeStampId) ?? null : null),
    [activeStampId, orderedStamps]
  );
  const activeIndex = useMemo(
    () => (activeStampId && !isMobileViewport ? orderedStamps.findIndex((stamp) => stamp.id === activeStampId) : null),
    [activeStampId, isMobileViewport, orderedStamps]
  );
  const activeLayoutIndex = activeIndex !== null && activeIndex >= 0 ? activeIndex : null;
  const layout = useMemo(
    () => getStampLayout(orderedStamps.length, activeLayoutIndex),
    [activeLayoutIndex, orderedStamps.length]
  );
  const previewScale = Math.min(1, viewportSize.width / 700, viewportSize.height / 400);
  const displayScale = interactive ? zoom : previewScale;

  // 保持 offsetRef 与 offset 同步
  useEffect(() => {
    offsetRef.current = offset;
  }, [offset]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const updateViewportSize = () => {
      const { width, height } = viewport.getBoundingClientRect();
      setViewportSize((current) => {
        if (current.width === width && current.height === height) return current;
        return { width, height };
      });
    };

    updateViewportSize();
    const observer = new ResizeObserver(updateViewportSize);
    observer.observe(viewport);

    return () => observer.disconnect();
  }, []);

  const clampOffset = useCallback((x: number, y: number, scale: number) => {
    const vw = viewportSize.width;
    const vh = viewportSize.height;
    if (vw === 0 || vh === 0) return { x, y };

    const bounds = getContentBounds(layout);
    const minX = vw - bounds.right * scale;
    const maxX = -bounds.left * scale;
    const minY = vh - bounds.bottom * scale;
    const maxY = -bounds.top * scale;
    const centeredX = (vw - (bounds.left + bounds.right) * scale) / 2;
    const centeredY = (vh - (bounds.top + bounds.bottom) * scale) / 2;

    return {
      x: minX > maxX ? centeredX : Math.min(maxX, Math.max(minX, x)),
      y: minY > maxY ? centeredY : Math.min(maxY, Math.max(minY, y)),
    };
  }, [layout, viewportSize]);

  const getCenteredOffset = useCallback((scale: number) => {
    const bounds = getContentBounds(layout);
    return clampOffset(
      (viewportSize.width - (bounds.left + bounds.right) * scale) / 2,
      (viewportSize.height - (bounds.top + bounds.bottom) * scale) / 2,
      scale
    );
  }, [clampOffset, layout, viewportSize]);

  useEffect(() => {
    if (ready || viewportSize.width === 0 || viewportSize.height === 0) return;
    const centered = getCenteredOffset(displayScale);
    offsetRef.current = centered;
    setOffset(centered);
    setReady(true);
  }, [displayScale, getCenteredOffset, ready, viewportSize]);

  useEffect(() => {
    const previous = previousViewportSize.current;
    const modeChanged = previousInteractive.current !== interactive;
    previousViewportSize.current = viewportSize;
    previousInteractive.current = interactive;
    if (!ready || previous.width === 0 || previous.height === 0) return;

    if (modeChanged || !interactive) {
      const centered = getCenteredOffset(displayScale);
      offsetRef.current = centered;
      setOffset(centered);
      return;
    }

    const deltaX = (viewportSize.width - previous.width) / 2;
    const deltaY = (viewportSize.height - previous.height) / 2;
    setOffset((current) => {
      const next = clampOffset(current.x + deltaX, current.y + deltaY, zoomRef.current);
      offsetRef.current = next;
      return next;
    });
  }, [clampOffset, displayScale, getCenteredOffset, interactive, ready, viewportSize]);

  useEffect(() => {
    if (!ready) return;
    setOffset((current) => {
      const next = clampOffset(current.x, current.y, displayScale);
      offsetRef.current = next;
      return next;
    });
  }, [clampOffset, displayScale, ready]);

  const stopInertia = useCallback(() => {
    if (rafId.current) {
      cancelAnimationFrame(rafId.current);
      rafId.current = undefined;
    }
  }, []);

  const setZoomAtPoint = useCallback((value: number, point: { x: number; y: number }) => {
    if (!interactive) return;
    stopInertia();

    const previousZoom = zoomRef.current;
    const nextZoom = clampZoom(value);
    if (Math.abs(nextZoom - previousZoom) < 0.001) return;

    const current = offsetRef.current;
    const worldX = (point.x - current.x) / previousZoom;
    const worldY = (point.y - current.y) / previousZoom;
    const nextOffset = clampOffset(
      point.x - worldX * nextZoom,
      point.y - worldY * nextZoom,
      nextZoom
    );

    zoomRef.current = nextZoom;
    offsetRef.current = nextOffset;
    setZoom(nextZoom);
    setOffset(nextOffset);
  }, [clampOffset, interactive, stopInertia]);

  const zoomAtViewportCenter = useCallback((value: number) => {
    setZoomAtPoint(value, {
      x: viewportSize.width / 2,
      y: viewportSize.height / 2,
    });
  }, [setZoomAtPoint, viewportSize]);

  const fitContent = useCallback(() => {
    if (!interactive) return;
    stopInertia();

    const bounds = getContentBounds(layout);
    const availableWidth = Math.max(1, viewportSize.width - 64);
    const availableHeight = Math.max(1, viewportSize.height - 64);
    const nextZoom = clampZoom(Math.min(
      availableWidth / (bounds.right - bounds.left),
      availableHeight / (bounds.bottom - bounds.top)
    ));
    const nextOffset = getCenteredOffset(nextZoom);

    zoomRef.current = nextZoom;
    offsetRef.current = nextOffset;
    setZoom(nextZoom);
    setOffset(nextOffset);
  }, [getCenteredOffset, interactive, layout, stopInertia, viewportSize]);

  // 桌面端展开印章时自动平滑居中并适配缩放，避免卡片溢出视口。
  useEffect(() => {
    if (!interactive || !ready || activeLayoutIndex === null || isMobileViewport) return;
    const rect = layout.stampRects[activeLayoutIndex];
    if (!rect || viewportSize.width === 0 || viewportSize.height === 0) return;

    const maxZoomW = (viewportSize.width - 96) / rect.width;
    const maxZoomH = (viewportSize.height - 168) / rect.height;
    const nextZoom = clampZoom(Math.min(Math.max(zoomRef.current, 0.85), maxZoomW, maxZoomH, 1));
    const cardCenterX = CANVAS_SIZE / 2 + rect.x;
    const cardCenterY = CANVAS_SIZE / 2 + rect.y;
    const nextOffset = clampOffset(
      viewportSize.width / 2 - cardCenterX * nextZoom,
      viewportSize.height / 2 - cardCenterY * nextZoom,
      nextZoom
    );
    zoomRef.current = nextZoom;
    offsetRef.current = nextOffset;
    setZoom(nextZoom);
    setOffset(nextOffset);
  }, [activeLayoutIndex, clampOffset, interactive, isMobileViewport, layout.stampRects, ready, viewportSize.height, viewportSize.width]);

  // 原生非被动 wheel 监听：避免 React 合成 wheel 被动报错，支持滚轮平移与 Ctrl/Cmd 缩放。
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !interactive) return;

    const onWheel = (event: WheelEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-stamp-sheet='true']")) return;
      event.preventDefault();

      if (event.ctrlKey || event.metaKey) {
        const rect = viewport.getBoundingClientRect();
        const multiplier = Math.exp(-event.deltaY * 0.0025);
        setZoomAtPoint(zoomRef.current * multiplier, {
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
        });
        return;
      }

      setOffset((current) => {
        const next = clampOffset(
          current.x - event.deltaX,
          current.y - event.deltaY,
          zoomRef.current
        );
        offsetRef.current = next;
        return next;
      });
    };

    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  }, [clampOffset, interactive, setZoomAtPoint]);

  // 键盘支持：Esc 关闭当前印章，方向键平移，+/-/0 缩放。
  useEffect(() => {
    if (!interactive) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && activeStampId) {
        event.preventDefault();
        setActiveStampId(null);
        return;
      }

      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const panStep = 140;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setOffset((current) => {
          const next = clampOffset(current.x + panStep, current.y, zoomRef.current);
          offsetRef.current = next;
          return next;
        });
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setOffset((current) => {
          const next = clampOffset(current.x - panStep, current.y, zoomRef.current);
          offsetRef.current = next;
          return next;
        });
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setOffset((current) => {
          const next = clampOffset(current.x, current.y + panStep, zoomRef.current);
          offsetRef.current = next;
          return next;
        });
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setOffset((current) => {
          const next = clampOffset(current.x, current.y - panStep, zoomRef.current);
          offsetRef.current = next;
          return next;
        });
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        zoomAtViewportCenter(zoomRef.current + ZOOM_STEP);
      } else if (event.key === "-") {
        event.preventDefault();
        zoomAtViewportCenter(zoomRef.current - ZOOM_STEP);
      } else if (event.key === "0") {
        event.preventDefault();
        zoomAtViewportCenter(1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeStampId, clampOffset, interactive, zoomAtViewportCenter]);

  const handlePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || event.pointerType !== "mouse" || event.button !== 0) return;
    stopInertia();
    isPointerDragging.current = true;
    pointerDraggedBeyondThreshold.current = false;
    pointerStartPos.current = { x: event.clientX, y: event.clientY };
    pointerStartOffset.current = { ...offsetRef.current };
  }, [interactive, stopInertia]);

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDragging.current || event.pointerType !== "mouse") return;
    const dx = event.clientX - pointerStartPos.current.x;
    const dy = event.clientY - pointerStartPos.current.y;
    if (!pointerDraggedBeyondThreshold.current && Math.hypot(dx, dy) < 6) return;

    if (!pointerDraggedBeyondThreshold.current) {
      pointerDraggedBeyondThreshold.current = true;
      setIsMouseDragging(true);
    }

    const next = clampOffset(
      pointerStartOffset.current.x + dx,
      pointerStartOffset.current.y + dy,
      zoomRef.current
    );
    offsetRef.current = next;
    setOffset(next);
  }, [clampOffset]);

  const handlePointerUp = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDragging.current || event.pointerType !== "mouse") return;
    isPointerDragging.current = false;
    if (pointerDraggedBeyondThreshold.current) {
      suppressNextClick.current = true;
      window.setTimeout(() => {
        suppressNextClick.current = false;
      }, 80);
    }
    pointerDraggedBeyondThreshold.current = false;
    setIsMouseDragging(false);
  }, []);

  const handleTouchStart = useCallback((event: React.TouchEvent) => {
    stopInertia();
    velocity.current = { x: 0, y: 0 };

    if (event.touches.length >= 2) {
      const first = event.touches[0];
      const second = event.touches[1];
      const midpoint = getTouchMidpoint(first, second);
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;

      isPinching.current = true;
      isTouching.current = false;
      pinchStartDistance.current = getTouchDistance(first, second);
      pinchStartZoom.current = zoomRef.current;
      pinchWorldPoint.current = {
        x: (midpoint.x - rect.left - offsetRef.current.x) / zoomRef.current,
        y: (midpoint.y - rect.top - offsetRef.current.y) / zoomRef.current,
      };
      return;
    }

    const touch = event.touches[0];
    isPinching.current = false;
    isTouching.current = true;
    touchStartPos.current = { x: touch.clientX, y: touch.clientY };
    touchStartOffset.current = { ...offsetRef.current };
    lastPos.current = { x: touch.clientX, y: touch.clientY };
  }, [stopInertia]);

  const handleTouchMove = useCallback((event: React.TouchEvent) => {
    if (isPinching.current && event.touches.length >= 2) {
      const first = event.touches[0];
      const second = event.touches[1];
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect || pinchStartDistance.current === 0) return;

      const midpoint = getTouchMidpoint(first, second);
      const nextZoom = clampZoom(
        pinchStartZoom.current * getTouchDistance(first, second) / pinchStartDistance.current
      );
      const nextOffset = clampOffset(
        midpoint.x - rect.left - pinchWorldPoint.current.x * nextZoom,
        midpoint.y - rect.top - pinchWorldPoint.current.y * nextZoom,
        nextZoom
      );

      zoomRef.current = nextZoom;
      offsetRef.current = nextOffset;
      setZoom(nextZoom);
      setOffset(nextOffset);
      return;
    }

    if (!isTouching.current || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const dx = touch.clientX - touchStartPos.current.x;
    const dy = touch.clientY - touchStartPos.current.y;

    velocity.current = {
      x: touch.clientX - lastPos.current.x,
      y: touch.clientY - lastPos.current.y,
    };
    lastPos.current = { x: touch.clientX, y: touch.clientY };

    const next = clampOffset(
      touchStartOffset.current.x + dx,
      touchStartOffset.current.y + dy,
      zoomRef.current
    );
    offsetRef.current = next;
    setOffset(next);
  }, [clampOffset]);

  const handleTouchEnd = useCallback((event: React.TouchEvent) => {
    if (isPinching.current) {
      isPinching.current = false;
      pinchStartDistance.current = 0;
      velocity.current = { x: 0, y: 0 };

      if (event.touches.length === 1) {
        const touch = event.touches[0];
        isTouching.current = true;
        touchStartPos.current = { x: touch.clientX, y: touch.clientY };
        touchStartOffset.current = { ...offsetRef.current };
        lastPos.current = { x: touch.clientX, y: touch.clientY };
      } else {
        isTouching.current = false;
      }
      return;
    }

    if (!isTouching.current) return;
    isTouching.current = false;
    if (reduceMotion) return;

    const vx = velocity.current.x;
    const vy = velocity.current.y;
    if (Math.abs(vx) < 0.5 && Math.abs(vy) < 0.5) return;

    let currentX = offsetRef.current.x;
    let currentY = offsetRef.current.y;
    let velX = vx * 12;
    let velY = vy * 12;

    const animate = () => {
      velX *= 0.93;
      velY *= 0.93;
      currentX += velX;
      currentY += velY;

      const next = clampOffset(currentX, currentY, zoomRef.current);
      offsetRef.current = next;
      setOffset(next);

      if (Math.abs(velX) > 0.5 || Math.abs(velY) > 0.5) {
        rafId.current = requestAnimationFrame(animate);
      } else {
        rafId.current = undefined;
      }
    };

    rafId.current = requestAnimationFrame(animate);
  }, [clampOffset, reduceMotion]);

  useEffect(() => {
    return () => {
      if (rafId.current) cancelAnimationFrame(rafId.current);
    };
  }, []);

  const validNavLinks = getValidLinks(navLinks);
  const heroRect = layout.heroRect;

  return (
    <div
      ref={viewportRef}
      aria-hidden={!interactive}
      inert={!interactive ? true : undefined}
      className={`theme-muji relative select-none overflow-hidden ${
        embedded ? "h-full w-full" : "h-dvh w-full"
      }`}
      style={{ backgroundColor: "var(--muji-bg)" }}
    >
      {!ready && (
        <div className="flex h-full w-full items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-site-stone-300 border-t-site-ink motion-reduce:animate-none" />
        </div>
      )}

      {ready && (
        <div
          className={`absolute ${
            interactive
              ? isMouseDragging
                ? "touch-none cursor-grabbing"
                : "touch-none cursor-grab"
              : "pointer-events-none"
          }`}
          style={{
            width: CANVAS_SIZE,
            height: CANVAS_SIZE,
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${displayScale})`,
            transformOrigin: "0 0",
          }}
          onPointerDown={interactive ? handlePointerDown : undefined}
          onPointerMove={interactive ? handlePointerMove : undefined}
          onPointerUp={interactive ? handlePointerUp : undefined}
          onPointerCancel={interactive ? handlePointerUp : undefined}
          onPointerLeave={interactive ? handlePointerUp : undefined}
          onTouchStart={interactive ? handleTouchStart : undefined}
          onTouchMove={interactive ? handleTouchMove : undefined}
          onTouchEnd={interactive ? handleTouchEnd : undefined}
          onTouchCancel={interactive ? handleTouchEnd : undefined}
          onClickCapture={(event) => {
            if (suppressNextClick.current) {
              event.stopPropagation();
              event.preventDefault();
            }
          }}
          onClick={interactive ? () => setActiveStampId(null) : undefined}
        >
          <div
            className="absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage: `radial-gradient(circle, currentColor 1px, transparent 1px)`,
              backgroundSize: "40px 40px",
            }}
          />

          <div
            className="absolute"
            style={{
              width: heroRect.width,
              height: heroRect.height,
              left: `calc(50% + ${heroRect.x}px - ${heroRect.width / 2}px)`,
              top: `calc(50% + ${heroRect.y}px - ${heroRect.height / 2}px)`,
            }}
          >
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: reduceMotion ? 0 : 0.5 }}
              className="flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl border border-site-stone-300 bg-site-neutral-50 px-6 py-5 shadow-sm"
            >
              <div className="flex items-center justify-between gap-4">
                <h1 className="font-serif text-2xl font-bold tracking-tight text-site-neutral-900">
                  駅スタンプ · 车站印章簿
                </h1>
                {validNavLinks.length > 0 && (
                  <div className="flex items-center gap-4">
                    {validNavLinks.slice(0, 4).map((link) => (
                      <Link
                        key={link.label}
                        href={link.href}
                        className="group flex items-center gap-1 text-xs font-medium text-site-stone-700 transition-colors hover:text-site-ink"
                      >
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-site-neutral-900 text-[8px] text-site-neutral-50 transition-transform group-hover:scale-110">
                          <Plus className="h-2.5 w-2.5" aria-hidden="true" />
                        </span>
                        {link.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
              <p className="max-w-md text-sm leading-relaxed text-site-stone-700">
                这是我的日本车站印章收藏，共 {stamps.length} 枚。拖拽或滚轮平移，Ctrl/Cmd + 滚轮缩放，点击任意印章展开站台随记。
              </p>
              <div className="flex items-end justify-between gap-4">
                <div className="min-w-0" onClick={(event) => event.stopPropagation()}>
                  <div className="flex items-center gap-1.5" role="group" aria-label="分组方式">
                    {GROUP_MODES.map((mode) => {
                      const isSelected = groupMode === mode.key;
                      return (
                        <button
                          key={mode.key}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setGroupMode(mode.key);
                            setSelectedGroupValue(null);
                            setActiveStampId(null);
                          }}
                          className={`min-h-8 cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 ${
                            isSelected
                              ? "bg-site-neutral-900 text-site-neutral-50"
                              : "bg-site-stone-200 text-site-stone-700 hover:bg-site-stone-300"
                          }`}
                        >
                          {mode.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex max-h-[84px] max-w-[390px] flex-wrap items-center gap-1.5 overflow-y-auto pr-1" role="group" aria-label="按地区或铁路公司筛选">
                    <button
                      type="button"
                      aria-pressed={selectedGroupValue === null}
                      onClick={() => {
                        setSelectedGroupValue(null);
                        setActiveStampId(null);
                      }}
                      className={`min-h-7 cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 ${
                        selectedGroupValue === null
                          ? "bg-site-neutral-900 text-site-neutral-50"
                          : "bg-site-stone-200 text-site-stone-700 hover:bg-site-stone-300"
                      }`}
                    >
                      全部
                    </button>
                    {groupOptions.map((option) => {
                      const isSelected = selectedGroupValue === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setSelectedGroupValue(isSelected ? null : option.value);
                            setActiveStampId(null);
                          }}
                          className={`min-h-7 cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 ${
                            isSelected
                              ? "bg-site-neutral-900 text-site-neutral-50"
                              : "bg-site-stone-200 text-site-stone-700 hover:bg-site-stone-300"
                          }`}
                          title={`${option.value} · ${option.count}`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-center gap-2 whitespace-nowrap font-mono text-xs text-site-stone-600">
                  <span>東京 JST</span>
                  <span className="tabular-nums">{tokyoTime || "--:--:--"}</span>
                </div>
              </div>
            </motion.div>
          </div>

          {orderedStamps.map((stamp, index) => (
            <StampCard
              key={stamp.id}
              stamp={stamp}
              index={index}
              layoutRect={layout.stampRects[index]}
              stamps={orderedStamps}
              isActive={!isMobileViewport && activeStampId === stamp.id}
              hasActive={!isMobileViewport && activeStampId !== null}
              isFilteredOut={
                selectedGroupValue !== null &&
                getStampGroupValue(stamp, groupMode) !== selectedGroupValue
              }
              reduceMotion={reduceMotion}
              onOpen={() => setActiveStampId(stamp.id)}
              onClose={() => setActiveStampId(null)}
            />
          ))}
        </div>
      )}

      {/* 移动端：自适应底部详情抽屉，避免 852px 卡片爆出手机屏幕 */}
      {interactive && isMobileViewport && activeStamp && (
        <div
          data-stamp-sheet="true"
          role="dialog"
          aria-modal="true"
          aria-label={`${activeStamp.station.name} 车站印章详情`}
          className="fixed inset-0 z-50 flex items-end bg-site-neutral-950/45 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveStampId(null);
          }}
        >
          <div className="flex max-h-[84dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-site-stone-300 bg-site-neutral-50 text-site-ink shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-site-stone-200 px-5 py-4">
              <div className="min-w-0">
                <p className="font-mono text-xs text-site-stone-600">{activeStamp.date}</p>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-site-ink">
                  {activeStamp.station.name}
                </h2>
                <p className="mt-1 text-xs text-site-stone-600">
                  {activeStamp.station.line} · {activeStamp.station.prefecture}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveStampId(null)}
                aria-label="关闭车站详情"
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-site-stone-300 text-site-ink hover:bg-site-stone-200"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              <div className="relative mx-auto aspect-square w-52">
                <StampImage stamp={activeStamp} imageFailed={false} onImageFailed={() => undefined} expanded />
              </div>
              <div className="rounded-xl bg-site-stone-100 p-4">
                <p className="mb-2 font-mono text-xs text-site-stone-600">站台随记</p>
                <p className="text-sm leading-7 text-site-ink">
                  {activeStamp.story ?? "这枚印章还没有写下故事。等下一次整理旅途照片时，再把当时的天气、路线和心情补上。"}
                </p>
              </div>
              <div className="h-64">
                <StampRouteMap stamp={activeStamp} stamps={orderedStamps} />
              </div>
            </div>
          </div>
        </div>
      )}

      {interactive && ready && (
        <div
          role="group"
          aria-label="画布缩放"
          className="absolute bottom-4 left-1/2 z-40 flex h-11 -translate-x-1/2 items-center overflow-hidden rounded-md border border-site-neutral-900/15 bg-site-neutral-50/92 text-site-neutral-800 shadow-md backdrop-blur-sm"
        >
          <button
            type="button"
            aria-label="缩小画布"
            title="缩小画布 (-)"
            disabled={zoom <= MIN_ZOOM + 0.001}
            onClick={() => zoomAtViewportCenter(zoomRef.current - ZOOM_STEP)}
            className="flex h-full w-11 cursor-pointer items-center justify-center transition-colors hover:bg-site-stone-200 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="恢复百分之百缩放"
            title="恢复 100% (0)"
            onClick={() => zoomAtViewportCenter(1)}
            className="h-full min-w-16 cursor-pointer border-x border-site-neutral-900/10 px-3 text-xs font-medium tabular-nums transition-colors hover:bg-site-stone-200"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            aria-label="放大画布"
            title="放大画布 (+)"
            disabled={zoom >= MAX_ZOOM - 0.001}
            onClick={() => zoomAtViewportCenter(zoomRef.current + ZOOM_STEP)}
            className="flex h-full w-11 cursor-pointer items-center justify-center transition-colors hover:bg-site-stone-200 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="适配画布内容"
            title="适配画布内容"
            onClick={fitContent}
            className="flex h-full w-11 cursor-pointer items-center justify-center border-l border-site-neutral-900/10 transition-colors hover:bg-site-stone-200"
          >
            <Scan className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
