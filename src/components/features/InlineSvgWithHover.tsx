"use client";

import React, { useEffect, useRef, useState } from "react";

interface InlineSvgWithHoverProps {
  src: string;
  className?: string;
  style?: React.CSSProperties;
  idToLabel?: Record<string, string>;
  hoverStyle?: {
    stroke?: string;
    strokeWidth?: string;
    filter?: string;
  };
  onRegionClick?: (id: string, label: string) => void;
}

interface TooltipState {
  label: string;
  x: number;
  y: number;
}

export default function InlineSvgWithHover({
  src,
  className,
  style,
  idToLabel,
  hoverStyle,
  onRegionClick,
}: InlineSvgWithHoverProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const svgHostRef = useRef<HTMLDivElement | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const host = svgHostRef.current;
    if (!wrapper || !host) return;
    let aborted = false;

    const applyHover = (p: SVGPathElement | null) => {
      if (!p) return;
      if (p.dataset._prevTransform === undefined) {
        p.dataset._prevTransform = p.style.transform || "";
        p.dataset._prevTransformOrigin = p.style.transformOrigin || "";
        p.dataset._prevTransformBox = p.style.transformBox || "";
        p.dataset._prevFilter = p.style.filter || "";
        p.dataset._prevStroke = p.style.stroke || "";
        p.dataset._prevStrokeWidth = p.style.strokeWidth || "";
      }
      const hs = hoverStyle || {};
      p.style.transformBox = "fill-box";
      p.style.transformOrigin = "center";
      p.style.transform = "scale(1.06)";
      p.style.filter = hs.filter || "brightness(1.08)";
      if (hs.stroke) p.style.stroke = hs.stroke;
      if (hs.strokeWidth) p.style.strokeWidth = hs.strokeWidth;
    };

    const clearHover = (p: SVGPathElement | null) => {
      if (!p) return;
      if (p.dataset._prevTransform !== undefined) {
        p.style.transform = p.dataset._prevTransform;
        p.style.transformOrigin = p.dataset._prevTransformOrigin ?? "";
        p.style.transformBox = p.dataset._prevTransformBox ?? "";
        p.style.filter = p.dataset._prevFilter ?? "";
        p.style.stroke = p.dataset._prevStroke ?? "";
        p.style.strokeWidth = p.dataset._prevStrokeWidth ?? "";
      }
    };

    let lastTarget: SVGPathElement | null = null;

    const fetchAndInject = async () => {
      try {
        const res = await fetch(src);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        if (aborted) return;
        const parser = new DOMParser();
        const doc = parser.parseFromString(text, "image/svg+xml");
        const svg = doc.documentElement;
        if (!svg || svg.nodeName.toLowerCase() !== "svg") return;

        const paths = svg.querySelectorAll("path");
        paths.forEach((p, idx) => {
          const id = p.getAttribute("id") || `region-${idx + 1}`;
          p.setAttribute("id", id);
          const label = idToLabel?.[id] || id;
          p.setAttribute("role", "button");
          p.setAttribute("tabindex", "0");
          p.setAttribute("aria-label", `选择地区：${label}`);
          p.style.cursor = "pointer";
          p.style.outline = "none";
        });

        svg.setAttribute("width", "100%");
        svg.setAttribute("height", "100%");
        host.innerHTML = "";
        host.appendChild(svg);
      } catch {
        // Ignore fetch failure gracefully
      }
    };

    fetchAndInject();

    const showTooltipForPath = (target: SVGPathElement, clientX?: number, clientY?: number) => {
      const id = target.getAttribute("id") || "unknown";
      const label = idToLabel?.[id] || id;
      const wrapperRect = wrapper.getBoundingClientRect();
      if (typeof clientX === "number" && typeof clientY === "number") {
        setTooltip({
          label,
          x: clientX - wrapperRect.left,
          y: clientY - wrapperRect.top,
        });
      } else {
        const pathRect = target.getBoundingClientRect();
        setTooltip({
          label,
          x: pathRect.left + pathRect.width / 2 - wrapperRect.left,
          y: pathRect.top - wrapperRect.top,
        });
      }
    };

    const onMove = (ev: MouseEvent) => {
      const target = ev.target;
      if (target instanceof SVGPathElement) {
        if (lastTarget !== target) {
          clearHover(lastTarget);
          applyHover(target);
          lastTarget = target;
        }
        showTooltipForPath(target, ev.clientX, ev.clientY);
      } else {
        clearHover(lastTarget);
        lastTarget = null;
        setTooltip(null);
      }
    };

    const onLeave = () => {
      clearHover(lastTarget);
      lastTarget = null;
      setTooltip(null);
    };

    const onClick = (ev: MouseEvent) => {
      const target = ev.target;
      if (target instanceof SVGPathElement) {
        const id = target.getAttribute("id") || "unknown";
        const label = idToLabel?.[id] || id;
        onRegionClick?.(id, label);
      }
    };

    const onFocusIn = (ev: FocusEvent) => {
      const target = ev.target;
      if (target instanceof SVGPathElement) {
        clearHover(lastTarget);
        applyHover(target);
        lastTarget = target;
        showTooltipForPath(target);
      }
    };

    const onFocusOut = () => {
      clearHover(lastTarget);
      lastTarget = null;
      setTooltip(null);
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      const target = ev.target;
      if (target instanceof SVGPathElement && (ev.key === "Enter" || ev.key === " ")) {
        ev.preventDefault();
        const id = target.getAttribute("id") || "unknown";
        const label = idToLabel?.[id] || id;
        onRegionClick?.(id, label);
      }
    };

    host.addEventListener("mousemove", onMove);
    host.addEventListener("mouseleave", onLeave);
    host.addEventListener("click", onClick);
    host.addEventListener("focusin", onFocusIn);
    host.addEventListener("focusout", onFocusOut);
    host.addEventListener("keydown", onKeyDown);

    return () => {
      aborted = true;
      host.removeEventListener("mousemove", onMove);
      host.removeEventListener("mouseleave", onLeave);
      host.removeEventListener("click", onClick);
      host.removeEventListener("focusin", onFocusIn);
      host.removeEventListener("focusout", onFocusOut);
      host.removeEventListener("keydown", onKeyDown);
    };
  }, [src, idToLabel, hoverStyle, onRegionClick]);

  return (
    <div ref={wrapperRef} className="relative h-full w-full">
      <div ref={svgHostRef} className={className} style={style} />
      {tooltip && (
        <div
          role="tooltip"
          className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-[135%] whitespace-nowrap rounded border border-site-ink/15 bg-site-ink px-2.5 py-1 text-xs font-medium text-site-canvas shadow-md"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          {tooltip.label}
        </div>
      )}
    </div>
  );
}
