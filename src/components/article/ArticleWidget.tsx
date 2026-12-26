"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

export interface ArticleWidgetProps {
  id?: string;
  title?: string;
  height?: number;
  bundleHtml?: string;
}

function buildSandboxedDocument(widgetId: string, rawHtml: string, isDark: boolean): string {
  const themeInit = `
<script>
(function() {
  var WIDGET_ID = ${JSON.stringify(widgetId)};
  function applyTheme(dark, vars) {
    document.documentElement.classList.toggle('dark', !!dark);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    if (vars && typeof vars === 'object') {
      Object.keys(vars).forEach(function(k) {
        document.documentElement.style.setProperty(k, vars[k]);
      });
    }
  }
  function reportHeight() {
    var h = Math.max(
      document.documentElement ? document.documentElement.scrollHeight : 0,
      document.body ? document.body.scrollHeight : 0
    );
    if (h > 0) {
      window.parent.postMessage({ type: 'umeda-widget-height', id: WIDGET_ID, height: h }, '*');
    }
  }
  applyTheme(${JSON.stringify(isDark)});
  window.addEventListener('message', function(ev) {
    if (ev.data && ev.data.type === 'umeda-widget-theme') {
      applyTheme(ev.data.dark, ev.data.vars);
      setTimeout(reportHeight, 40);
    }
  });
  window.addEventListener('load', function() {
    reportHeight();
    if (typeof ResizeObserver !== 'undefined' && document.body) {
      new ResizeObserver(reportHeight).observe(document.body);
    }
  });
})();
</script>
<style>
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: transparent;
    color: var(--widget-ink, #1c1917);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Noto Sans SC", sans-serif;
  }
  html.dark, html.dark body { color: var(--widget-ink, #f5f5f4); }
</style>`;

  if (/<head[\s>]/i.test(rawHtml)) {
    return rawHtml.replace(/<head([^>]*)>/i, `<head$1>${themeInit}`);
  }
  if (/<html[\s>]/i.test(rawHtml)) {
    return rawHtml.replace(/<html([^>]*)>/i, `<html$1><head>${themeInit}</head>`);
  }
  return `<!doctype html><html><head><meta charset="utf-8" />${themeInit}</head><body>${rawHtml}</body></html>`;
}

export function ArticleWidget({
  id = "widget",
  title,
  height = 420,
  bundleHtml,
}: ArticleWidgetProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [frameHeight, setFrameHeight] = useState(Math.max(160, height));
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isDark, setIsDark] = useState(false);

  const syncTheme = () => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const dark = root.classList.contains("dark") || root.dataset.theme === "dark";
    setIsDark(dark);
    const computed = getComputedStyle(root);
    const vars: Record<string, string> = {
      "--widget-bg": computed.getPropertyValue("--channel-bg").trim() || (dark ? "#171717" : "#ffffff"),
      "--widget-card": computed.getPropertyValue("--channel-card").trim() || (dark ? "#262626" : "#f5f5f4"),
      "--widget-ink": computed.getPropertyValue("--channel-ink").trim() || (dark ? "#f5f5f4" : "#1c1917"),
      "--widget-muted": computed.getPropertyValue("--channel-muted").trim() || (dark ? "#a8a29e" : "#57534e"),
      "--widget-border": computed.getPropertyValue("--channel-border").trim() || (dark ? "#404040" : "#e7e5e4"),
    };
    iframeRef.current?.contentWindow?.postMessage(
      { type: "umeda-widget-theme", dark, vars },
      "*",
    );
  };

  useEffect(() => {
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (
        event.data &&
        event.data.type === "umeda-widget-height" &&
        event.data.id === id &&
        typeof event.data.height === "number" &&
        Number.isFinite(event.data.height)
      ) {
        setFrameHeight(Math.max(160, Math.min(1800, Math.ceil(event.data.height) + 4)));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [id]);

  const srcDoc = useMemo(
    () => (bundleHtml ? buildSandboxedDocument(id, bundleHtml, isDark) : ""),
    [id, bundleHtml, isDark],
  );

  if (!bundleHtml) {
    return (
      <div className="not-prose my-6 rounded-xl border border-dashed border-[var(--channel-border)] bg-[var(--channel-card)]/40 px-5 py-8 text-center text-sm text-[var(--channel-muted)]">
        交互组件「{title || id}」尚未提供渲染内容
      </div>
    );
  }

  return (
    <figure className="not-prose my-8 overflow-hidden rounded-2xl border border-[var(--channel-border)] bg-[var(--channel-card)]/35">
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-[var(--channel-border)] bg-[var(--channel-card)]/70 px-4 py-2">
          <span className="text-xs font-semibold text-[var(--channel-ink)]">{title}</span>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="rounded-md p-1 text-[var(--channel-muted)] transition-colors hover:bg-[var(--channel-card-hover)] hover:text-[var(--channel-ink)]"
            aria-label="重置交互组件"
            title="重置交互组件"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      <iframe
        key={reloadNonce}
        ref={iframeRef}
        title={title || `Article widget ${id}`}
        sandbox="allow-scripts"
        srcDoc={srcDoc}
        onLoad={syncTheme}
        style={{ height: `${frameHeight}px` }}
        className="block w-full border-0 bg-transparent"
      />
    </figure>
  );
}
