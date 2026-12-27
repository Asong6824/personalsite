"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion, useScroll, useMotionValueEvent } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { NAV_LINKS } from './navLinks';

const NAVBAR_LINKS = NAV_LINKS.filter((linkItem) => linkItem.href !== '/');

function NavPendingIndicator({ active }: { active: boolean }) {
    const { pending } = useLinkStatus();

    return (
        <span
            aria-hidden="true"
            className="site-nav-pending-dot"
            data-pending={pending || active}
        />
    );
}

const Navbar = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [hidden, setHidden] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [isEmbeddedPreview, setIsEmbeddedPreview] = useState(false);
    const [pendingHref, setPendingHref] = useState<string | null>(null);
    const navRef = useRef<HTMLElement | null>(null);
    const pathname = usePathname();
    const shouldReduceMotion = useReducedMotion();
    const { scrollY } = useScroll();

    const isHomePage = pathname === '/';
    const isDarkImmersive = pathname.startsWith('/blog/life/bookshelf');

    const activeHref = useMemo(() => {
        const matchingLinks = NAVBAR_LINKS
            .filter((linkItem) => pathname === linkItem.href || pathname.startsWith(`${linkItem.href}/`))
            .sort((a, b) => b.href.length - a.href.length);

        return matchingLinks[0]?.href ?? null;
    }, [pathname]);

    useEffect(() => {
        setPendingHref(null);
        setIsMobileMenuOpen(false);
        setHidden(false);
        if (pathname === '/blog/preview') {
            const params = new URLSearchParams(window.location.search);
            setIsEmbeddedPreview(params.get('embed') === '1');
        } else {
            setIsEmbeddedPreview(false);
        }
    }, [pathname]);

    useEffect(() => {
        if (!pendingHref) {
            return;
        }

        const timeout = window.setTimeout(() => {
            setPendingHref(null);
        }, 5000);

        return () => window.clearTimeout(timeout);
    }, [pendingHref]);

    useEffect(() => {
        const navEl = navRef.current;
        if (!navEl) return;
        if (hidden) {
            navEl.setAttribute('inert', '');
        } else {
            navEl.removeAttribute('inert');
        }
    }, [hidden]);

    useMotionValueEvent(scrollY, "change", (latest) => {
        const previous = scrollY.getPrevious() ?? 0;
        setScrolled(latest > 16);

        const hasFocusInside = navRef.current?.contains(document.activeElement);
        if (latest > previous && latest > 80 && !hasFocusInside && !isMobileMenuOpen) {
            setHidden(true);
        } else {
            setHidden(false);
        }
    });

    if (isEmbeddedPreview) {
        return null;
    }

    const scrollToSection = (sectionIdWithHash: string) => {
        const sectionId = sectionIdWithHash.startsWith('#') ? sectionIdWithHash : `#${sectionIdWithHash}`;
        const sectionElement = document.querySelector(sectionId);

        if (sectionElement) {
            const navbarHeight = document.querySelector('nav')?.offsetHeight || 80;
            const sectionTop = sectionElement.getBoundingClientRect().top + window.pageYOffset - navbarHeight;
            window.scrollTo({ top: sectionTop, behavior: 'smooth' });
        }
    };

    const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        setIsMobileMenuOpen(false);
        if (window.location.pathname === '/') {
            e.preventDefault();
            scrollToSection('#hero');
            setPendingHref(null);
            return;
        }

        setPendingHref('/');
    };

    const handleNavLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string, type: string) => {
        setIsMobileMenuOpen(false);

        if (type === 'scroll') {
            if (window.location.pathname === '/') {
                e.preventDefault();
                const targetId = href.startsWith('/#') ? href.substring(1) : href;
                scrollToSection(targetId);
                setPendingHref(null);
                return;
            }
        }

        if (href !== pathname) {
            setPendingHref(href);
        }
    };

    const navSurfaceClass = isHomePage
        ? 'bg-transparent'
        : isDarkImmersive
            ? 'bg-site-zinc-900/80 backdrop-blur-md border-b border-site-stone-50/12'
            : scrolled || isMobileMenuOpen
                ? 'bg-[var(--site-page-bg)]/92 backdrop-blur-md border-b border-[var(--site-nav-border)]'
                : 'bg-transparent';

    const navThemeStyle = isDarkImmersive
        ? ({
            '--site-nav-ink': 'var(--color-site-stone-100)',
            '--site-nav-muted': 'var(--color-site-stone-300)',
            '--site-nav-hover-surface': 'rgba(248, 246, 244, 0.12)',
            '--site-nav-active-surface': 'rgba(248, 246, 244, 0.2)',
            '--site-nav-pending-surface': 'rgba(248, 246, 244, 0.26)',
        } as React.CSSProperties)
        : undefined;

    return (
        <motion.nav
            ref={navRef}
            aria-label="主导航"
            initial={{ y: 0 }}
            animate={{ y: hidden ? "-100%" : "0%" }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.3, ease: [0.25, 0.1, 0.25, 1] }}
            style={navThemeStyle}
            className={`site-navbar fixed top-0 left-0 right-0 z-50 transition-colors duration-200 ${navSurfaceClass}`}
        >
            <div className="w-full px-6 sm:px-10 lg:px-16 xl:px-24">
                <div className="flex h-20 items-center justify-between">
                    <div className="flex-shrink-0">
                        <Link
                            href="/"
                            onClick={handleLogoClick}
                            className="inline-flex min-h-11 items-center rounded-md px-1 text-2xl font-bold text-[var(--site-nav-ink)] transition-colors duration-200 hover:text-[var(--site-nav-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--site-nav-focus)] cursor-pointer"
                        >
                            大盈若冲
                        </Link>
                    </div>

                    <div className="hidden md:block">
                        <div className="ml-10 flex items-baseline space-x-1">
                            {NAVBAR_LINKS.map((linkItem) => {
                                const isActive = activeHref === linkItem.href;
                                const isPending = pendingHref === linkItem.href;

                                return (
                                    <Link
                                        key={linkItem.label}
                                        href={linkItem.href}
                                        onClick={(e) => handleNavLinkClick(e, linkItem.href, linkItem.type)}
                                        className="site-nav-link cursor-pointer rounded-md px-3 py-2 text-lg font-medium"
                                        data-active={isActive}
                                        data-pending={isPending}
                                        aria-current={isActive ? 'page' : undefined}
                                    >
                                        <span>{linkItem.label}</span>
                                        <NavPendingIndicator active={isPending} />
                                    </Link>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex items-center md:hidden">
                        <button
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            type="button"
                            className="site-nav-link inline-flex h-11 w-11 items-center justify-center rounded-md"
                            aria-controls="mobile-menu"
                            aria-expanded={isMobileMenuOpen}
                        >
                            <span className="sr-only">
                                {isMobileMenuOpen ? '关闭主导航菜单' : '打开主导航菜单'}
                            </span>
                            {isMobileMenuOpen ? (
                                <X className="block h-6 w-6" aria-hidden="true" />
                            ) : (
                                <Menu className="block h-6 w-6" aria-hidden="true" />
                            )}
                        </button>
                    </div>
                </div>
            </div>

            <AnimatePresence initial={false}>
                {isMobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -10 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                        className={`md:hidden backdrop-blur-md border-b ${
                            isDarkImmersive
                                ? 'bg-site-zinc-900/95 border-site-stone-50/15'
                                : 'bg-[var(--site-page-bg)]/95 border-[var(--site-nav-border)]'
                        }`}
                        id="mobile-menu"
                    >
                        <div className="space-y-1 px-4 pt-2 pb-4 sm:px-6">
                            {NAVBAR_LINKS.map((linkItem) => {
                                const isActive = activeHref === linkItem.href;
                                const isPending = pendingHref === linkItem.href;

                                return (
                                    <Link
                                        key={linkItem.label}
                                        href={linkItem.href}
                                        onClick={(e) => handleNavLinkClick(e, linkItem.href, linkItem.type)}
                                        className="site-nav-link min-h-11 w-full rounded-md px-3 py-2 text-base font-medium"
                                        data-active={isActive}
                                        data-pending={isPending}
                                        aria-current={isActive ? 'page' : undefined}
                                    >
                                        <span>{linkItem.label}</span>
                                        <NavPendingIndicator active={isPending} />
                                    </Link>
                                );
                            })}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.nav>
    );
};

export default Navbar;
