"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
    ArrowLeft,
    ArrowUpRight,
    List,
    MoveHorizontal,
    MousePointer2,
    X,
} from 'lucide-react';
import { getCreativeGalleryItems } from '@/data/creative-gallery';
import {
    assignCreativeCardLevels,
    creativeEntryTone,
    creativeEntryVariant,
    type CreativeEntryKind,
} from '@/lib/creative/canvas-entries';
import {
    createCreativeCanvasLayout,
    type CreativeCanvasLayout,
    type CreativeCanvasLayoutItem,
    type CreativeCanvasPlacement,
} from '@/lib/creative/canvas-layout';

gsap.registerPlugin(ScrollTrigger);

export interface CreativePostPreview {
    slug: string;
    title: string;
    date: string;
    excerpt: string;
    coverImage: string;
    tags: string[];
}

export interface CreativeCanvasColumn {
    key: string;
    name: string;
    description: string;
    cover: string;
    articles: CreativePostPreview[];
}

interface CreativeInfiniteCanvasProps {
    columns: CreativeCanvasColumn[];
}

interface CreativeArtboardProps {
    model: CreativeCanvasModel;
    duplicate: boolean;
    cycleRef?: React.RefObject<HTMLDivElement | null>;
}

interface CreativeCanvasEntry {
    id: string;
    kind: CreativeEntryKind;
    group: string;
    title: string;
    eyebrow: string;
    description: string;
    image: string;
    alt: string;
    href?: string;
    date?: string;
    featured?: boolean;
}

interface CreativeCanvasModel {
    layout: CreativeCanvasLayout;
    width: number;
    entries: CreativeCanvasEntry[];
    fillers: CreativeCanvasPlacement[];
}

const CELL_WIDTH = 160;
const CELL_GAP = 24;

function findVisualArticle(column?: CreativeCanvasColumn) {
    return column?.articles.find((article) => article.coverImage) ?? column?.articles[0];
}

function placementStyle(placement?: CreativeCanvasPlacement): CSSProperties | undefined {
    if (!placement) {
        return undefined;
    }
    return {
        gridColumn: `${placement.column + 1} / span ${placement.columns}`,
        gridRow: `${placement.row + 1} / span ${placement.rows}`,
    };
}

function buildCreativeCanvasModel(columns: CreativeCanvasColumn[]): CreativeCanvasModel {
    const columnEntries: CreativeCanvasEntry[] = columns.map((column) => {
        const visualArticle = findVisualArticle(column);
        return {
            id: `column-${column.key}`,
            kind: 'column',
            group: column.key,
            title: column.name,
            eyebrow: '专栏',
            description: column.description,
            image: visualArticle?.coverImage || column.cover,
            alt: column.name,
            href: `/blog/creative/${column.key}`,
        };
    });
    const articleEntries: CreativeCanvasEntry[] = columns.flatMap((column) => (
        column.articles.map((article) => ({
            id: `article-${article.slug}`,
            kind: 'article' as const,
            group: column.key,
            title: article.title,
            eyebrow: column.name,
            description: article.excerpt,
            image: article.coverImage,
            alt: article.title,
            href: `/blog/${article.slug}`,
            date: article.date,
        }))
    ));
    const galleryEntries: CreativeCanvasEntry[] = getCreativeGalleryItems('creative').map((item) => ({
        id: `gallery-${item.id}`,
        kind: 'gallery',
        group: 'gallery',
        title: item.title,
        eyebrow: item.eyebrow,
        description: '来自首页 Creative 阶段的视觉实验。',
        image: item.src,
        alt: item.alt,
        featured: item.featured,
    }));
    const sizedEntries = assignCreativeCardLevels([
        ...columnEntries,
        ...articleEntries,
        ...galleryEntries,
    ]);
    const entries = sizedEntries.map(({ entry }) => entry);

    const items: CreativeCanvasLayoutItem[] = [
        { id: 'intro', sizes: [{ columns: 5, rows: 2 }], anchor: { column: 0, row: 0 }, priority: 100 },
        ...sizedEntries.map(({ entry, size }, index): CreativeCanvasLayoutItem => ({
            id: entry.id,
            sizes: [size],
            tone: creativeEntryTone(entry.id),
            order: index,
        })),
    ];
    const layout = createCreativeCanvasLayout(items, {
        seed: 'creative-channel-v3',
        fillEmpty: true,
        fillerIdPrefix: 'unit',
    });

    return {
        layout,
        width: layout.columns * (CELL_WIDTH + CELL_GAP),
        entries,
        fillers: layout.placements.filter((placement) => placement.id.startsWith('unit-')),
    };
}

function GridGuides({ columns }: { columns: number }) {
    return (
        <div className="pointer-events-none absolute inset-0 text-site-neutral-400/45" aria-hidden="true">
            <div
                className="absolute inset-0 grid gap-6 pr-6"
                style={{ gridTemplateColumns: `repeat(${columns}, ${CELL_WIDTH}px)` }}
            >
                {Array.from({ length: columns }, (_, index) => (
                    <span key={`column-${index}`} className="border-x border-dashed border-current" />
                ))}
            </div>
            <div className="absolute inset-0 grid grid-rows-4 gap-6 py-20 sm:py-24">
                {Array.from({ length: 4 }, (_, index) => (
                    <span key={`row-${index}`} className="border-y border-dashed border-current" />
                ))}
            </div>
        </div>
    );
}

function CardArrow() {
    return (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-current/25 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </span>
    );
}

function CreativeEntryCard({
    entry,
    placement,
    duplicate,
}: {
    entry: CreativeCanvasEntry;
    placement?: CreativeCanvasPlacement;
    duplicate: boolean;
}) {
    if (!placement) {
        return null;
    }

    const variant = creativeEntryVariant(entry.id);
    const compact = placement.rows === 1 || placement.columns <= 2;
    const spacious = placement.rows >= 3 || (placement.rows >= 2 && placement.columns >= 4);
    const hasBackgroundImage = Boolean(entry.image) && (
        entry.kind === 'gallery' || variant === 0 || spacious
    );
    const titleSize = hasBackgroundImage
        ? spacious
            ? 'text-3xl sm:text-4xl'
            : compact
                ? 'text-lg sm:text-xl'
                : 'text-2xl'
        : spacious
            ? 'text-4xl sm:text-5xl'
            : compact
                ? 'text-xl sm:text-2xl'
                : 'text-3xl';
    const variantClasses = [
        'border-site-stone-300 bg-site-stone-100 text-site-neutral-950',
        'border-site-neutral-200 bg-site-stone-50 text-site-neutral-950',
        'border-site-neutral-800 bg-site-neutral-900 text-site-stone-50',
        'border-site-violet-300 bg-site-violet-100 text-site-violet-950',
        'border-site-orange-300 bg-site-orange-200 text-site-orange-950',
        'border-site-lime-300 bg-site-lime-200 text-site-lime-950',
    ];
    const isLink = Boolean(entry.href);
    const content = (
        <>
            {hasBackgroundImage ? (
                <>
                    <Image
                        src={entry.image}
                        alt={duplicate ? '' : entry.alt}
                        fill
                        priority={!duplicate && placement.column < 8}
                        className={`object-cover transition duration-700 ${isLink ? 'group-hover:scale-[1.035]' : ''}`}
                        sizes={`${placement.columns * (CELL_WIDTH + CELL_GAP)}px`}
                    />
                    <div
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-site-neutral-950/85 via-site-neutral-950/40 to-site-neutral-950/25"
                        aria-hidden="true"
                    />
                </>
            ) : null}
            <div className={`relative flex h-full flex-col justify-between ${compact ? 'p-5 sm:p-6' : 'p-7 sm:p-8'} ${hasBackgroundImage ? 'text-site-stone-50' : ''}`}>
                <div className="flex items-center justify-between gap-4 font-mono text-[10px] uppercase tracking-[0.2em] opacity-85">
                    <span className="truncate">{entry.eyebrow}</span>
                    <span className="shrink-0">{entry.date?.slice(0, 4) || (entry.kind === 'gallery' ? '实验品' : '专栏')}</span>
                </div>
                <div className="flex items-end justify-between gap-5">
                    <div className="min-w-0">
                        <h2 className={`${titleSize} line-clamp-3 font-semibold leading-[1.06] tracking-[-0.03em]`}>
                            {entry.title}
                        </h2>
                        {!compact && entry.description ? (
                            <p className="mt-3 line-clamp-2 max-w-lg text-sm leading-5 opacity-85">{entry.description}</p>
                        ) : null}
                    </div>
                    {isLink ? <CardArrow /> : (
                        <span className="shrink-0 rounded-full border border-current/30 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] opacity-85">
                            展品
                        </span>
                    )}
                </div>
            </div>
        </>
    );

    const baseCardClass = `relative z-10 overflow-hidden rounded-[26px] border shadow-[0_14px_38px_rgba(20,20,19,0.08)] ${variantClasses[variant]}`;

    if (entry.href) {
        return (
            <Link
                href={entry.href}
                tabIndex={duplicate ? -1 : undefined}
                style={placementStyle(placement)}
                className={`group transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-violet-600 focus-visible:ring-offset-2 ${baseCardClass}`}
            >
                {content}
            </Link>
        );
    }

    return (
        <article
            style={placementStyle(placement)}
            className={baseCardClass}
        >
            {content}
        </article>
    );
}

function UnitWidget({
    placement,
    index,
}: {
    placement: CreativeCanvasPlacement;
    index: number;
}) {
    const variant = creativeEntryVariant(placement.id);
    const baseClass = 'relative z-10 flex items-center justify-center overflow-hidden rounded-[24px] border shadow-[0_10px_28px_rgba(20,20,19,0.06)]';
    const content = [
        <span key="dot" className="h-12 w-12 rounded-full bg-site-orange-500" />,
        <div key="index" className="text-center font-mono text-site-stone-600">
            <span className="block text-[10px] uppercase tracking-[0.2em]">No.</span>
            <span className="mt-1 block text-2xl text-site-neutral-950">{String(index + 1).padStart(2, '0')}</span>
        </div>,
        <div key="cross" className="relative h-14 w-14 text-site-violet-600" aria-hidden="true">
            <span className="absolute left-1/2 top-0 h-full w-px bg-current" />
            <span className="absolute left-0 top-1/2 h-px w-full bg-current" />
            <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-current bg-site-canvas" />
        </div>,
        <div key="rings" className="relative h-12 w-12 text-site-lime-700" aria-hidden="true">
            <span className="absolute inset-0 rounded-full border border-current" />
            <span className="absolute inset-3 rounded-full border border-current" />
        </div>,
        <div key="palette" className="grid grid-cols-2 gap-2" aria-hidden="true">
            <span className="h-5 w-5 rounded-full bg-site-orange-500" />
            <span className="h-5 w-5 rounded-full bg-site-violet-600" />
            <span className="h-5 w-5 rounded-full bg-site-amber-500" />
            <span className="h-5 w-5 rounded-full bg-site-neutral-900" />
        </div>,
        <div key="signal" className="w-20 space-y-2" aria-hidden="true">
            <span className="block h-1 w-8 rounded-full bg-site-violet-400" />
            <span className="block h-1 w-16 rounded-full bg-site-violet-400" />
            <span className="block h-1 w-11 rounded-full bg-site-violet-400" />
        </div>,
    ][variant];
    const variantClass = [
        'border-site-orange-300 bg-site-orange-100',
        'border-site-neutral-200 bg-site-stone-50',
        'border-site-violet-300 bg-site-violet-100',
        'border-site-lime-300 bg-site-lime-100',
        'border-site-neutral-200 bg-site-stone-50',
        'border-site-neutral-800 bg-site-neutral-900',
    ][variant];

    return (
        <section
            style={placementStyle(placement)}
            className={`${baseClass} ${variantClass}`}
            aria-hidden="true"
        >
            {content}
        </section>
    );
}

function CreativeArtboard({ model, duplicate, cycleRef }: CreativeArtboardProps) {
    const tabIndex = duplicate ? -1 : undefined;

    return (
        <div
            ref={cycleRef}
            className="relative grid h-full shrink-0 grid-rows-4 gap-6 py-20 pr-6 sm:py-24"
            style={{
                width: model.width,
                gridTemplateColumns: `repeat(${model.layout.columns}, ${CELL_WIDTH}px)`,
            }}
            aria-hidden={duplicate ? true : undefined}
        >
            <GridGuides columns={model.layout.columns} />

            <header
                style={placementStyle(model.layout.byId.intro)}
                className="relative z-10 flex max-w-[720px] flex-col justify-center px-8 sm:px-12"
            >
                <div className="mb-5 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.24em] text-site-stone-600">
                    <span>Creative channel</span>
                    <span className="h-px w-10 bg-site-stone-400" />
                    <span>Infinite index</span>
                </div>
                <h1 className="max-w-[680px] text-4xl font-semibold leading-[1.02] tracking-[-0.04em] text-site-neutral-950 sm:text-5xl lg:text-6xl">
                    <span className="block">把想法，排成一张</span>
                    <span className="whitespace-nowrap text-site-violet-700">不断延伸</span>的画布。
                </h1>
                <p className="mt-5 max-w-lg text-sm leading-6 text-site-stone-700 sm:text-base">
                    专栏、文章与视觉实验共同落在这张无限网格上。滚动、拖拽或使用方向键继续探索。
                </p>
                <Link
                    href="/blog"
                    tabIndex={tabIndex}
                    className="mt-6 inline-flex w-fit items-center gap-2 text-xs font-medium text-site-stone-600 transition-colors hover:text-site-neutral-950 focus-visible:outline-none focus-visible:underline"
                >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    返回博客索引
                </Link>
            </header>

            {model.entries.map((entry) => (
                <CreativeEntryCard
                    key={entry.id}
                    entry={entry}
                    placement={model.layout.byId[entry.id]}
                    duplicate={duplicate}
                />
            ))}

            {model.fillers.map((placement, index) => (
                <UnitWidget key={placement.id} placement={placement} index={index} />
            ))}
        </div>
    );
}

/*
 * The repeated artboards below are translated as one track. The middle copy
 * (copyIndex === 1) is the primary accessible artboard and is measured at runtime.
 */
export function CreativeInfiniteCanvas({ columns }: CreativeInfiniteCanvasProps) {
    const viewportRef = useRef<HTMLDivElement>(null);
    const trackRef = useRef<HTMLDivElement>(null);
    const cycleRef = useRef<HTMLDivElement>(null);
    const indexButtonRef = useRef<HTMLButtonElement>(null);
    const [indexOpen, setIndexOpen] = useState(false);
    const copies = useMemo(() => Array.from({ length: 3 }, (_, index) => index), []);
    const model = useMemo(() => buildCreativeCanvasModel(columns), [columns]);

    useEffect(() => {
        if (!indexOpen) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIndexOpen(false);
                indexButtonRef.current?.focus();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [indexOpen]);

    useLayoutEffect(() => {
        const viewport = viewportRef.current;
        const track = trackRef.current;
        const cycle = cycleRef.current;

        if (!viewport || !track || !cycle) {
            return;
        }

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const position = { x: 0 };
        let targetX = 0;
        let cycleWidth = cycle.offsetWidth;
        let movementTween: gsap.core.Tween | null = null;
        let observer: ReturnType<typeof ScrollTrigger.observe> | null = null;
        let handleKeyDown: ((event: KeyboardEvent) => void) | null = null;
        let handleFocusIn: ((event: FocusEvent) => void) | null = null;
        let resetPosition: (() => void) | null = null;

        const context = gsap.context(() => {
            const render = () => {
                const wrappedX = gsap.utils.wrap(-cycleWidth * 2, -cycleWidth, position.x);
                gsap.set(track, { x: wrappedX });
            };

            resetPosition = () => {
                cycleWidth = cycle.offsetWidth;
                const visibleCut = Math.min(window.innerWidth * 0.08, 180);
                targetX = -cycleWidth + visibleCut;
                position.x = targetX;
                render();
                ScrollTrigger.refresh();
            };

            const moveBy = (distance: number, dragging = false, clampDistance = true) => {
                const delta = clampDistance ? gsap.utils.clamp(-240, 240, distance) : distance;
                targetX += delta;
                movementTween?.kill();
                movementTween = gsap.to(position, {
                    x: targetX,
                    duration: reduceMotion ? 0 : dragging ? 0.24 : 0.65,
                    ease: dragging ? 'power2.out' : 'power3.out',
                    overwrite: true,
                    onUpdate: render,
                });
            };

            resetPosition();

            observer = ScrollTrigger.observe({
                target: viewport,
                type: 'wheel,touch,pointer',
                preventDefault: true,
                allowClicks: true,
                dragMinimum: 5,
                tolerance: 2,
                onChange: (self) => {
                    if (self.isDragging) {
                        moveBy(self.deltaX * 1.15, true);
                        return;
                    }

                    const wheelDelta = Math.abs(self.deltaX) > Math.abs(self.deltaY)
                        ? self.deltaX
                        : self.deltaY;
                    moveBy(-wheelDelta * 0.9);
                },
                onRelease: (self) => {
                    if (Math.abs(self.velocityX) > 120) {
                        moveBy(self.velocityX * 0.045);
                    }
                },
            });

            handleKeyDown = (event: KeyboardEvent) => {
                if (event.key === 'ArrowRight' || event.key === 'PageDown') {
                    event.preventDefault();
                    moveBy(-Math.min(window.innerWidth * 0.42, 560), false, false);
                }
                if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
                    event.preventDefault();
                    moveBy(Math.min(window.innerWidth * 0.42, 560), false, false);
                }
            };

            handleFocusIn = (event: FocusEvent) => {
                const focused = event.target;
                if (!(focused instanceof HTMLElement) || !cycle.contains(focused)) {
                    return;
                }
                const rect = focused.getBoundingClientRect();
                const viewportRect = viewport.getBoundingClientRect();
                const padding = 64;
                if (rect.left < viewportRect.left + padding || rect.right > viewportRect.right - padding) {
                    const targetCenter = viewportRect.left + viewportRect.width / 2;
                    const elementCenter = rect.left + rect.width / 2;
                    moveBy(targetCenter - elementCenter, false, false);
                }
            };

            viewport.addEventListener('keydown', handleKeyDown);
            viewport.addEventListener('focusin', handleFocusIn);
            window.addEventListener('resize', resetPosition);
        }, viewport);

        return () => {
            observer?.kill();
            movementTween?.kill();
            if (handleKeyDown) {
                viewport.removeEventListener('keydown', handleKeyDown);
            }
            if (handleFocusIn) {
                viewport.removeEventListener('focusin', handleFocusIn);
            }
            if (resetPosition) {
                window.removeEventListener('resize', resetPosition);
            }
            context.revert();
        };
    }, []);

    return (
        <div className="relative h-svh w-full overflow-hidden bg-site-canvas text-site-neutral-950">
            <div
                ref={viewportRef}
                tabIndex={0}
                role="region"
                aria-roledescription="无限横向创意画布"
                aria-label="创意频道。上下滚动、左右拖拽或使用方向键浏览。"
                className="relative h-full w-full touch-none cursor-grab overflow-hidden overscroll-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-site-violet-600 active:cursor-grabbing"
            >
                <div
                    ref={trackRef}
                    className="absolute inset-y-0 left-0 flex w-max"
                >
                    {copies.map((copyIndex) => (
                        <CreativeArtboard
                            key={copyIndex}
                            model={model}
                            duplicate={copyIndex !== 1}
                            cycleRef={copyIndex === 1 ? cycleRef : undefined}
                        />
                    ))}
                </div>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-4 bg-gradient-to-t from-site-canvas via-site-canvas/80 to-transparent px-5 pb-5 pt-14 sm:px-8 sm:pb-7">
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 rounded-full border border-site-stone-300 bg-site-stone-50/90 px-4 py-2 text-xs font-medium text-site-stone-700 shadow-sm backdrop-blur-sm">
                        <MousePointer2 className="h-3.5 w-3.5" aria-hidden="true" />
                        滚轮 / 拖拽浏览
                    </div>
                    <button
                        ref={indexButtonRef}
                        type="button"
                        onClick={() => setIndexOpen(true)}
                        className="pointer-events-auto inline-flex min-h-10 items-center gap-2 rounded-full border border-site-ink/20 bg-site-canvas/95 px-4 py-2 text-xs font-medium text-site-ink shadow-sm transition-colors hover:bg-site-stone-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-violet-600"
                    >
                        <List className="h-3.5 w-3.5" aria-hidden="true" />
                        全部内容目录
                    </button>
                </div>
                <div className="hidden items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-site-stone-600 sm:flex">
                    <MoveHorizontal className="h-4 w-4" aria-hidden="true" />
                    Drag · Wheel · Arrow keys
                </div>
            </div>

            <div className="pointer-events-none absolute inset-y-0 left-0 z-20 w-12 bg-gradient-to-r from-site-canvas to-transparent sm:w-20" />
            <div className="pointer-events-none absolute inset-y-0 right-0 z-20 w-12 bg-gradient-to-l from-site-canvas to-transparent sm:w-20" />

            {indexOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="创意频道全部内容目录"
                    className="fixed inset-0 z-50 flex justify-end bg-site-neutral-950/35 backdrop-blur-xs"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) {
                            setIndexOpen(false);
                            indexButtonRef.current?.focus();
                        }
                    }}
                >
                    <div className="flex h-full w-full max-w-md flex-col border-l border-site-stone-300 bg-site-canvas text-site-ink shadow-2xl">
                        <div className="flex items-center justify-between border-b border-site-ink/15 px-6 py-5">
                            <div>
                                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-site-stone-600">
                                    Creative Index
                                </p>
                                <h2 className="mt-1 font-serif text-xl font-semibold">创意频道全部内容</h2>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setIndexOpen(false);
                                    indexButtonRef.current?.focus();
                                }}
                                aria-label="关闭目录"
                                className="inline-flex h-11 w-11 items-center justify-center border border-site-ink/20 text-site-ink transition-colors hover:bg-site-stone-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-violet-600"
                            >
                                <X className="h-5 w-5" aria-hidden="true" />
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto px-6 py-6">
                            <div className="space-y-8">
                                {columns.map((column) => (
                                    <div key={column.key}>
                                        <div className="flex items-baseline justify-between border-b border-site-ink/15 pb-2">
                                            <Link
                                                href={`/blog/creative/${column.key}`}
                                                onClick={() => setIndexOpen(false)}
                                                className="font-serif text-lg font-semibold text-site-violet-700 hover:underline"
                                            >
                                                {column.name}
                                            </Link>
                                            <span className="font-mono text-xs text-site-stone-600">
                                                {column.articles.length} 篇
                                            </span>
                                        </div>
                                        <ul className="mt-3 space-y-2.5">
                                            {column.articles.map((article) => (
                                                <li key={article.slug}>
                                                    <Link
                                                        href={`/blog/${article.slug}`}
                                                        onClick={() => setIndexOpen(false)}
                                                        className="group flex items-baseline justify-between gap-4 py-1 text-sm text-site-ink hover:text-site-violet-700"
                                                    >
                                                        <span className="line-clamp-1">{article.title}</span>
                                                        <time dateTime={article.date} className="shrink-0 font-mono text-xs text-site-stone-600">
                                                            {article.date.slice(0, 10)}
                                                        </time>
                                                    </Link>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
