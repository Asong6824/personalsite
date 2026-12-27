"use client";

import { useEffect } from "react";
import Link from "next/link";

import { SITE_WARM_BACKGROUND } from "@/lib/site-theme";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error("[GlobalError]", error);
  }, [error]);

  return (
    <div
      className="flex min-h-[calc(100svh-5rem)] items-center justify-center px-6 py-24 text-center text-site-ink"
      style={{ backgroundColor: SITE_WARM_BACKGROUND }}
    >
      <div className="max-w-md">
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.28em] text-site-stone-600">
          Something Went Wrong
        </p>
        <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
          页面加载遇到异常
        </h1>
        <p className="mt-5 text-base leading-7 text-site-stone-600">
          抱歉，渲染当前页面时出现了意外错误。可以尝试重新加载，或先回到文章目录。
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4 text-sm font-medium">
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer border border-site-ink bg-site-ink px-5 py-2.5 text-site-canvas transition-opacity hover:opacity-85"
          >
            重试加载
          </button>
          <Link
            href="/blog"
            className="border border-site-ink/25 px-5 py-2.5 text-site-ink transition-colors hover:bg-site-stone-200"
          >
            返回博客
          </Link>
        </div>
      </div>
    </div>
  );
}
