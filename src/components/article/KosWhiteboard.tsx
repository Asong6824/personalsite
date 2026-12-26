"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minimize2, RotateCcw, X, ZoomIn, ZoomOut } from "lucide-react";

export interface WhiteboardSnapshotItem {
  id: string;
  kind: "card" | "text" | "section";
  x: number;
  y: number;
  width: number;
  height: number;
  title?: string;
  text?: string;
  tags?: string[];
  folded?: boolean;
  color?: string;
}

export interface WhiteboardSnapshotLink {
  id: string;
  from: string;
  to: string;
  label?: string;
  color?: string;
}

export interface WhiteboardSnapshotData {
  version: 1;
  exported_at: number;
  items: WhiteboardSnapshotItem[];
  links: WhiteboardSnapshotLink[];
}

export interface KosWhiteboardProps {
  id?: string;
  title?: string;
  height?: number;
  snapshot?: WhiteboardSnapshotData | null;
}

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 2.2;

const COLOR_SWATCH: Record<string, string> = {
  "1": "#ef4444",
  "2": "#f97316",
  "3": "#eab308",
  "4": "#22c55e",
  "5": "#06b6d4",
  "6": "#a855f7",
};

function resolveAccent(color?: string): string | undefined {
  if (!color) return undefined;
  return COLOR_SWATCH[color] ?? (color.startsWith("#") || color.startsWith("rgb") || color.startsWith("hsl") ? color : undefined);
}

function edgeEndpoints(a: WhiteboardSnapshotItem, b: WhiteboardSnapshotItem) {
  const ax = a.x + a.width / 2;
  const ay = a.y + a.height / 2;
  const bx = b.x + b.width / 2;
  const by = b.y + b.height / 2;
  const dx = bx - ax;
  const dy = by - ay;

  if (Math.abs(dx) >= Math.abs(dy)) {
    const startX = dx >= 0 ? a.x + a.width : a.x;
    const endX = dx >= 0 ? b.x : b.x + b.width;
    const bend = Math.max(40, Math.min(180, Math.abs(endX - startX) * 0.45));
    const c1x = dx >= 0 ? startX + bend : startX - bend;
    const c2x = dx >= 0 ? endX - bend : endX + bend;
    return {
      path: `M ${startX} ${ay} C ${c1x} ${ay}, ${c2x} ${by}, ${endX} ${by}`,
      midX: (startX + endX) / 2,
      midY: (ay + by) / 2,
    };
  }
  const startY = dy >= 0 ? a.y + a.height : a.y;
  const endY = dy >= 0 ? b.y : b.y + b.height;
  const bend = Math.max(40, Math.min(180, Math.abs(endY - startY) * 0.45));
  const c1y = dy >= 0 ? startY + bend : startY - bend;
  const c2y = dy >= 0 ? endY - bend : endY + bend;
  return {
    path: `M ${ax} ${startY} C ${ax} ${c1y}, ${bx} ${c2y}, ${bx} ${endY}`,
    midX: (ax + bx) / 2,
    midY: (startY + endY) / 2,
  };
}

export function KosWhiteboard({
  id,
  title,
  height = 520,
  snapshot,
}: KosWhiteboardProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);
  const dragOriginRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);
  const [activeCard, setActiveCard] = useState<WhiteboardSnapshotItem | null>(null);
  const [expanded, setExpanded] = useState(false);

  const items = useMemo(() => snapshot?.items ?? [], [snapshot]);
  const links = useMemo(() => snapshot?.links ?? [], [snapshot]);
  const itemById = useMemo(() => new Map(items.map((item) => [item.id, item])), [items]);

  const sections = useMemo(() => items.filter((i) => i.kind === "section"), [items]);
  const foregroundItems = useMemo(() => items.filter((i) => i.kind !== "section"), [items]);

  const bounds = useMemo(() => {
    if (items.length === 0) return { minX: 0, minY: 0, maxX: 800, maxY: 500 };
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const item of items) {
      minX = Math.min(minX, item.x);
      minY = Math.min(minY, item.y);
      maxX = Math.max(maxX, item.x + item.width);
      maxY = Math.max(maxY, item.y + item.height);
    }
    return { minX, minY, maxX, maxY };
  }, [items]);

  const fitView = useCallback(() => {
    const el = stageRef.current;
    if (!el || items.length === 0) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const pad = 48;
    const worldW = Math.max(120, bounds.maxX - bounds.minX);
    const worldH = Math.max(120, bounds.maxY - bounds.minY);
    const nextZoom = Math.max(
      MIN_ZOOM,
      Math.min(1.15, Math.min((rect.width - pad * 2) / worldW, (rect.height - pad * 2) / worldH)),
    );
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;
    setZoom(nextZoom);
    setPan({
      x: rect.width / 2 - centerX * nextZoom,
      y: rect.height / 2 - centerY * nextZoom,
    });
  }, [bounds, items.length]);

  useEffect(() => {
    const timer = requestAnimationFrame(fitView);
    return () => cancelAnimationFrame(timer);
  }, [fitView, expanded]);

  if (!snapshot) {
    return (
      <div className="not-prose my-6 rounded-xl border border-dashed border-[var(--channel-border)] bg-[var(--channel-card)]/40 px-5 py-8 text-center text-sm text-[var(--channel-muted)]">
        未找到白板快照{id ? `（${id}）` : ""}
      </div>
    );
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-wb-interactive='true']")) return;
    setDragging(true);
    dragOriginRef.current = { clientX: e.clientX, clientY: e.clientY, panX: pan.x, panY: pan.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !dragOriginRef.current) return;
    const { clientX, clientY, panX, panY } = dragOriginRef.current;
    setPan({
      x: panX + (e.clientX - clientX),
      y: panY + (e.clientY - clientY),
    });
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragOriginRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setZoom((z) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(z * factor * 100) / 100)));
  };

  const svgPad = 400;
  const svgMinX = bounds.minX - svgPad;
  const svgMinY = bounds.minY - svgPad;
  const svgW = Math.max(1000, bounds.maxX - bounds.minX + svgPad * 2);
  const svgH = Math.max(800, bounds.maxY - bounds.minY + svgPad * 2);

  return (
    <figure
      className={
        expanded
          ? "not-prose fixed inset-4 z-50 flex flex-col overflow-hidden rounded-2xl border border-[var(--channel-border)] bg-[var(--channel-bg)] shadow-2xl"
          : "not-prose my-8 flex flex-col overflow-hidden rounded-2xl border border-[var(--channel-border)] bg-[var(--channel-card)]/35"
      }
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--channel-border)] bg-[var(--channel-card)]/70 px-4 py-2.5">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-[var(--channel-ink)]">
            {title || "白板视图"}
          </div>
          <div className="text-[11px] text-[var(--channel-muted)]">
            只读快照 · 拖拽平移 · 点击卡片展开阅读 · {items.length} 个元素
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Math.round((z - 0.15) * 100) / 100))}
            className="rounded-lg p-1.5 text-[var(--channel-muted)] transition-colors hover:bg-[var(--channel-card-hover)] hover:text-[var(--channel-ink)]"
            aria-label="缩小"
            title="缩小"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[40px] text-center font-mono text-[11px] text-[var(--channel-muted)]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Math.round((z + 0.15) * 100) / 100))}
            className="rounded-lg p-1.5 text-[var(--channel-muted)] transition-colors hover:bg-[var(--channel-card-hover)] hover:text-[var(--channel-ink)]"
            aria-label="放大"
            title="放大"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={fitView}
            className="rounded-lg p-1.5 text-[var(--channel-muted)] transition-colors hover:bg-[var(--channel-card-hover)] hover:text-[var(--channel-ink)]"
            aria-label="适应画布"
            title="适应画布"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="rounded-lg p-1.5 text-[var(--channel-muted)] transition-colors hover:bg-[var(--channel-card-hover)] hover:text-[var(--channel-ink)]"
            aria-label={expanded ? "退出全屏" : "全屏查看"}
            title={expanded ? "退出全屏" : "全屏查看"}
          >
            {expanded ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Interactive Viewport */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        style={{
          height: expanded ? undefined : `${Math.max(320, Math.min(900, height))}px`,
          backgroundImage: "radial-gradient(circle, color-mix(in srgb, var(--channel-ink) 14%, transparent) 1px, transparent 1px)",
          backgroundSize: `${Math.max(12, 24 * zoom)}px ${Math.max(12, 24 * zoom)}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
        className={`relative flex-1 overflow-hidden select-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      >
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: "0 0",
          }}
          className="absolute left-0 top-0"
        >
          {/* Section / Group frames */}
          {sections.map((sec) => {
            const accent = resolveAccent(sec.color);
            return (
              <div
                key={sec.id}
                style={{
                  left: sec.x,
                  top: sec.y,
                  width: sec.width,
                  height: sec.height,
                  borderColor: accent || undefined,
                }}
                className="absolute rounded-2xl border border-dashed border-[var(--channel-border)] bg-[var(--channel-card)]/30 p-3"
              >
                {sec.text && (
                  <div className="text-xs font-semibold tracking-wide text-[var(--channel-muted)]">
                    {sec.text}
                  </div>
                )}
              </div>
            );
          })}

          {/* Edges SVG Layer */}
          <svg
            width={svgW}
            height={svgH}
            viewBox={`${svgMinX} ${svgMinY} ${svgW} ${svgH}`}
            style={{ left: svgMinX, top: svgMinY }}
            className="pointer-events-none absolute overflow-visible"
          >
            <defs>
              <marker
                id={`wb-arrow-${id || "default"}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="currentColor" />
              </marker>
            </defs>
            {links.map((link) => {
              const fromItem = itemById.get(link.from);
              const toItem = itemById.get(link.to);
              if (!fromItem || !toItem) return null;
              const { path, midX, midY } = edgeEndpoints(fromItem, toItem);
              const strokeColor = resolveAccent(link.color) || "var(--channel-muted)";
              return (
                <g key={link.id} style={{ color: strokeColor }}>
                  <path
                    d={path}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.75}
                    strokeOpacity={0.72}
                    markerEnd={`url(#wb-arrow-${id || "default"})`}
                  />
                  {link.label && (
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x={-(link.label.length * 6 + 10)}
                        y={-11}
                        width={link.label.length * 12 + 20}
                        height={22}
                        rx={11}
                        fill="var(--channel-bg)"
                        stroke="var(--channel-border)"
                        strokeWidth={1}
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={11}
                        fill="var(--channel-ink)"
                      >
                        {link.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Cards and Text Notes */}
          {foregroundItems.map((item) => {
            const accent = resolveAccent(item.color);
            const isCard = item.kind === "card";
            return (
              <div
                key={item.id}
                data-wb-interactive={isCard ? "true" : undefined}
                onClick={isCard ? () => setActiveCard(item) : undefined}
                style={{
                  left: item.x,
                  top: item.y,
                  width: item.width,
                  height: item.height,
                  borderTopColor: accent || undefined,
                  borderTopWidth: accent ? 3 : undefined,
                }}
                className={`absolute flex flex-col overflow-hidden rounded-xl border border-[var(--channel-border)] bg-[var(--channel-bg)] p-3.5 text-left shadow-sm transition-shadow ${
                  isCard ? "cursor-pointer hover:shadow-md" : ""
                }`}
              >
                {isCard && item.title && (
                  <div className="mb-1.5 line-clamp-2 text-sm font-semibold leading-snug text-[var(--channel-ink)]">
                    {item.title}
                  </div>
                )}
                {item.text && (
                  <div className="min-h-0 flex-1 overflow-hidden whitespace-pre-wrap text-xs leading-relaxed text-[var(--channel-muted)]">
                    {item.text}
                  </div>
                )}
                {isCard && item.tags && item.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {item.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-[var(--channel-card)] px-1.5 py-0.5 text-[10px] text-[var(--channel-muted)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Read-only Card Detail Drawer */}
        {activeCard && (
          <div
            data-wb-interactive="true"
            className="absolute bottom-3 right-3 top-3 z-20 flex w-full max-w-[360px] flex-col overflow-hidden rounded-xl border border-[var(--channel-border)] bg-[var(--channel-bg)]/95 shadow-xl backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-2 border-b border-[var(--channel-border)] px-4 py-3">
              <div className="min-w-0">
                <h4 className="text-sm font-semibold text-[var(--channel-ink)]">
                  {activeCard.title || "卡片详情"}
                </h4>
                {activeCard.tags && activeCard.tags.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {activeCard.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-[var(--channel-card)] px-1.5 py-0.5 text-[10px] text-[var(--channel-muted)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveCard(null)}
                className="rounded-lg p-1 text-[var(--channel-muted)] hover:bg-[var(--channel-card)] hover:text-[var(--channel-ink)]"
                aria-label="关闭卡片详情"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto whitespace-pre-wrap px-4 py-3 text-xs leading-6 text-[var(--channel-ink)]">
              {activeCard.text || "（该卡片暂无正文内容）"}
            </div>
          </div>
        )}
      </div>
    </figure>
  );
}
