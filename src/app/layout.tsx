import { Suspense, type ReactNode } from 'react';
import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Newsreader, Noto_Serif_SC } from 'next/font/google';
import Navbar from '@/components/layout/Navbar';
import SiteFooter from '@/components/layout/SiteFooter';
import PerformanceMonitor from '@/components/debug/PerformanceMonitor';
import RouteTransitionFeedback from '@/components/layout/RouteTransitionFeedback';
import { SITE_CONFIG } from '@/lib/seo-utils';
import { SITE_WARM_BACKGROUND } from '@/lib/site-theme';
import './globals.css';

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
    display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
    subsets: ['latin'],
    variable: '--font-jetbrains-mono',
    display: 'swap',
    preload: false,
});

const newsreader = Newsreader({
    subsets: ['latin'],
    variable: '--font-newsreader',
    style: ['normal', 'italic'],
    display: 'swap',
    preload: false,
});

const notoSerifSc = Noto_Serif_SC({
    subsets: ['latin'],
    variable: '--font-noto-serif-sc',
    display: 'swap',
    preload: false,
});

export const metadata: Metadata = {
    metadataBase: new URL(SITE_CONFIG.url),
    title: {
        default: '大盈若冲',
        template: '%s | 大盈若冲',
    },
    description: SITE_CONFIG.description,
    icons: {
        icon: [
            {
                url: '/logo.svg',
                type: 'image/svg+xml',
                sizes: 'any',
            },
        ],
        shortcut: '/logo.svg',
    },
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html
            lang="zh-CN"
            className={`${inter.variable} ${jetbrainsMono.variable} ${newsreader.variable} ${notoSerifSc.variable}`}
        >
            <body
                className="overflow-x-clip font-sans text-foreground"
                style={{ backgroundColor: SITE_WARM_BACKGROUND }}
                suppressHydrationWarning
            >
                <a
                    href="#main-content"
                    className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:border focus:border-site-ink focus:bg-site-canvas focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-site-ink focus:shadow-lg"
                >
                    跳到主要内容
                </a>
                <PerformanceMonitor />
                <Suspense fallback={null}>
                    <RouteTransitionFeedback />
                </Suspense>
                <Navbar />
                <main id="main-content">{children}</main>
                <SiteFooter />
            </body>
        </html>
    );
}
