"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUp } from 'lucide-react';
import { NAV_LINKS } from './navLinks';

const IMMERSIVE_PREFIXES = [
    '/blog/creative',
    '/blog/life/japan/stamps',
    '/blog/life/bookshelf',
    '/blog/life/sketchbook',
];

export default function SiteFooter() {
    const pathname = usePathname();
    const [isEmbeddedPreview, setIsEmbeddedPreview] = useState(false);

    useEffect(() => {
        if (pathname === '/blog/preview') {
            const params = new URLSearchParams(window.location.search);
            setIsEmbeddedPreview(params.get('embed') === '1');
        } else {
            setIsEmbeddedPreview(false);
        }
    }, [pathname]);

    if (
        pathname === '/' ||
        isEmbeddedPreview ||
        pathname === '/blog/creative' ||
        IMMERSIVE_PREFIXES.some((prefix) => prefix !== '/blog/creative' && pathname.startsWith(prefix))
    ) {
        return null;
    }

    const scrollToTop = () => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    };

    return (
        <footer className="border-t border-site-ink/15 bg-[var(--site-page-bg)] text-site-ink">
            <div className="mx-auto w-full max-w-[1480px] px-6 py-12 sm:px-10 lg:px-16">
                <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
                    <div className="max-w-md">
                        <Link
                            href="/blog"
                            className="font-serif text-xl font-semibold tracking-tight text-site-ink hover:text-site-stone-700"
                        >
                            大盈若冲
                        </Link>
                        <p className="mt-2 text-sm leading-6 text-site-stone-600">
                            阿松的数字花园：记录技术、创意、生活与市场思考。
                        </p>
                    </div>

                    <nav aria-label="页脚导航" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-site-stone-600">
                        {NAV_LINKS.filter((item) => item.href !== '/').map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                className="inline-flex min-h-10 items-center transition-colors hover:text-site-ink focus-visible:outline-none focus-visible:underline"
                            >
                                {item.label}
                            </Link>
                        ))}
                        <Link
                            href="/blog/columns"
                            className="inline-flex min-h-10 items-center transition-colors hover:text-site-ink focus-visible:outline-none focus-visible:underline"
                        >
                            全部专栏
                        </Link>
                        <button
                            type="button"
                            onClick={scrollToTop}
                            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 border border-site-ink/20 px-3 py-1.5 text-xs font-medium text-site-ink transition-colors hover:bg-site-stone-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600"
                        >
                            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                            回到顶部
                        </button>
                    </nav>
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-site-ink/10 pt-6 font-mono text-xs text-site-stone-600">
                    <span>© {new Date().getFullYear()} 大盈若冲 · 阿松</span>
                    <a
                        href="https://lprota.dev"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="transition-colors hover:text-site-ink"
                    >
                        友链：lprota.dev
                    </a>
                </div>
            </div>
        </footer>
    );
}
