import Link from "next/link";

import { SITE_WARM_BACKGROUND } from "@/lib/site-theme";

export default function NotFound() {
  return (
    <div
      className="flex min-h-[calc(100svh-5rem)] items-center justify-center px-6 py-24 text-center text-site-ink"
      style={{ backgroundColor: SITE_WARM_BACKGROUND }}
    >
      <div className="max-w-md">
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.28em] text-site-stone-600">
          404 / Not Found
        </p>
        <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
          页面走丢了
        </h1>
        <p className="mt-5 text-base leading-7 text-site-stone-600">
          你访问的地址可能已经移动或不再存在，可以回到首页或浏览文章目录。
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-4 text-sm font-medium">
          <Link
            href="/blog"
            className="border border-site-ink bg-site-ink px-5 py-2.5 text-site-canvas transition-opacity hover:opacity-85"
          >
            浏览博客目录
          </Link>
          <Link
            href="/"
            className="border border-site-ink/25 px-5 py-2.5 text-site-ink transition-colors hover:bg-site-stone-200"
          >
            返回首页
          </Link>
        </div>
      </div>
    </div>
  );
}
