'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  bookshelfBooks,
  getBookshelfOpenHref,
  type BookshelfBook,
} from '@/data/bookshelf-books';

interface DisplayBook extends BookshelfBook {
  volume: string;
}

interface BookShelfProps {
  books?: readonly BookshelfBook[];
}

export function BookShelf({ books = bookshelfBooks }: BookShelfProps) {
  const items = useMemo<DisplayBook[]>(
    () =>
      books.map((book, index) => ({
        ...book,
        volume: book.author || `Vol. ${index + 1}`,
      })),
    [books],
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const openTriggerRef = useRef<HTMLButtonElement | null>(null);

  const initialActiveIndex = Math.round((items.length - 1) / 2);
  const [activeIndex, setActiveIndex] = useState(initialActiveIndex);
  const [openedBook, setOpenedBook] = useState<DisplayBook | null>(null);
  const activeIndexRef = useRef<number>(initialActiveIndex);
  const targetIndexRef = useRef<number>(initialActiveIndex);
  const wakeTickerRef = useRef<(() => void) | null>(null);
  const textContainerRef = useRef<HTMLDivElement>(null);
  const activeBook = items[activeIndex];
  const activeBookHref = getBookshelfOpenHref(activeBook);

  const selectAdjacentBook = (direction: -1 | 1) => {
    targetIndexRef.current = Math.max(
      0,
      Math.min(items.length - 1, Math.round(targetIndexRef.current) + direction),
    );
    wakeTickerRef.current?.();
  };

  useEffect(() => {
    const SPACING_X = 62;
    const SPACING_Y = -17;
    const STATIC_ROT_Y = -38;
    const STATIC_ROT_X = 0;
    const PUSH_SLOTS = 2.2;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let isHovered = false;
    let isTouchDragging = false;
    let touchStartX = 0;
    let touchStartTarget = targetIndexRef.current;
    let lockedTargetIndex = targetIndexRef.current;
    let smoothTargetIndex = lockedTargetIndex;
    let smoothHover = reduceMotion ? 1 : 0;
    let lastActiveIndex = -1;
    let isInView = true;
    let tickerActive = false;

    const cardFocusArray = new Float32Array(items.length).fill(0);

    const startTicker = () => {
      if (!tickerActive) {
        tickerActive = true;
        gsap.ticker.add(updateCoverflow);
      }
    };

    const stopTicker = () => {
      if (tickerActive) {
        tickerActive = false;
        gsap.ticker.remove(updateCoverflow);
      }
    };

    wakeTickerRef.current = startTicker;

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      isHovered = true;
      startTicker();
    };

    const onMouseLeave = () => {
      isHovered = false;
      startTicker();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      isTouchDragging = true;
      touchStartX = e.clientX;
      touchStartTarget = targetIndexRef.current;
      startTicker();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isTouchDragging || e.pointerType === 'mouse') return;
      const dx = e.clientX - touchStartX;
      const next = Math.max(0, Math.min(items.length - 1, touchStartTarget - dx / 110));
      targetIndexRef.current = next;
      startTicker();
    };

    const onPointerEnd = () => {
      if (!isTouchDragging) return;
      isTouchDragging = false;
      targetIndexRef.current = Math.round(targetIndexRef.current);
      startTicker();
    };

    const onResize = () => {
      startTicker();
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('mousemove', onMouseMove);
      container.addEventListener('mouseleave', onMouseLeave);
      container.addEventListener('mouseenter', onMouseMove);
      container.addEventListener('pointerdown', onPointerDown);
      container.addEventListener('pointermove', onPointerMove);
      container.addEventListener('pointerup', onPointerEnd);
      container.addEventListener('pointercancel', onPointerEnd);
    }
    window.addEventListener('resize', onResize);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        if (isInView) startTicker();
        else stopTicker();
      },
      { rootMargin: '200px 0px' },
    );

    if (container) {
      intersectionObserver.observe(container);
    }

    const updateCoverflow = () => {
      if (!isInView) {
        stopTicker();
        return;
      }

      const numItems = items.length;
      const screenW = window.innerWidth;
      const screenH = window.innerHeight;
      const isMouseInSliderZone = isHovered && mouseY < screenH * 0.62;

      if (isTouchDragging) {
        lockedTargetIndex = targetIndexRef.current;
      } else if (isMouseInSliderZone) {
        const padding = Math.min(250, screenW * 0.15);
        const workArea = Math.max(1, screenW - padding * 2);
        const clampedX = Math.max(0, Math.min(workArea, mouseX - padding));
        const progress = clampedX / workArea;
        lockedTargetIndex = progress * (numItems - 1);
        targetIndexRef.current = lockedTargetIndex;
      } else {
        lockedTargetIndex = Math.round(targetIndexRef.current);
        targetIndexRef.current = lockedTargetIndex;
      }

      if (reduceMotion) {
        smoothTargetIndex = lockedTargetIndex;
        smoothHover = 1;
      } else {
        smoothTargetIndex += (lockedTargetIndex - smoothTargetIndex) * 0.08;
        smoothHover += (1 - smoothHover) * 0.06;
      }

      const trackOffX = screenW / 2 - smoothTargetIndex * SPACING_X;
      const trackCenterY = screenH * (screenW < 768 ? 0.27 : 0.28);
      const trackOffY = trackCenterY - smoothTargetIndex * SPACING_Y;

      const activeIdx = Math.round(smoothTargetIndex);
      if (activeIdx >= 0 && activeIdx < numItems && activeIdx !== lastActiveIndex) {
        lastActiveIndex = activeIdx;
        activeIndexRef.current = activeIdx;
        setActiveIndex(activeIdx);
      }

      if (textContainerRef.current) {
        gsap.set(textContainerRef.current, {
          autoAlpha: smoothHover,
          y: (1 - smoothHover) * 20,
        });
      }

      let maxFocusDelta = 0;

      cardRefs.current.forEach((card, i) => {
        if (!card) return;

        const baseX = i * SPACING_X;
        const baseY = i * SPACING_Y;
        const targetX = trackOffX + baseX;
        const targetY = trackOffY + baseY;

        const dist = i - smoothTargetIndex;
        const pushFactor = Math.tanh(dist * 2.5);
        const xPush = pushFactor * (PUSH_SLOTS * SPACING_X) * smoothHover;
        const yPush = pushFactor * (PUSH_SLOTS * SPACING_Y) * smoothHover;
        const idealFocus = Math.max(0, 1 - Math.abs(dist * 1.5));

        if (reduceMotion) {
          cardFocusArray[i] = idealFocus;
        } else {
          const factor = idealFocus > cardFocusArray[i] ? 0.055 : 0.15;
          const nextFocus = cardFocusArray[i] + (idealFocus - cardFocusArray[i]) * factor;
          maxFocusDelta = Math.max(maxFocusDelta, Math.abs(idealFocus - nextFocus));
          cardFocusArray[i] = nextFocus;
        }

        const eSmoothFocus = cardFocusArray[i] * smoothHover;
        const scale = 1 + eSmoothFocus * 0.65;
        const rotateY = STATIC_ROT_Y + eSmoothFocus * -STATIC_ROT_Y;
        const rotateX = STATIC_ROT_X + eSmoothFocus * -STATIC_ROT_X;
        const baseZIndex = numItems - i;
        const activeZIndex = Math.round(eSmoothFocus * 1000);

        gsap.set(card, {
          x: targetX + xPush,
          y: targetY + yPush,
          z: eSmoothFocus * 250,
          rotateY,
          rotateX,
          scale,
          zIndex: baseZIndex + activeZIndex,
          transformOrigin: 'center center',
        });
      });

      const isSettled =
        !isHovered &&
        !isTouchDragging &&
        Math.abs(lockedTargetIndex - smoothTargetIndex) < 0.001 &&
        Math.abs(1 - smoothHover) < 0.001 &&
        maxFocusDelta < 0.001;

      if (isSettled) {
        stopTicker();
      }
    };

    startTicker();
    updateCoverflow();

    return () => {
      stopTicker();
      wakeTickerRef.current = null;
      window.removeEventListener('resize', onResize);
      if (container) {
        container.removeEventListener('mousemove', onMouseMove);
        container.removeEventListener('mouseleave', onMouseLeave);
        container.removeEventListener('mouseenter', onMouseMove);
        container.removeEventListener('pointerdown', onPointerDown);
        container.removeEventListener('pointermove', onPointerMove);
        container.removeEventListener('pointerup', onPointerEnd);
        container.removeEventListener('pointercancel', onPointerEnd);
      }
      intersectionObserver.disconnect();
    };
  }, [items]);

  return (
    <div className="relative flex h-full w-full select-none flex-col items-center justify-center overflow-hidden font-sans">
      <div
        ref={containerRef}
        className="flex h-full w-full cursor-ew-resize items-center touch-pan-y"
        style={{ perspective: '4000px', perspectiveOrigin: '50% -120%', transformStyle: 'preserve-3d' }}
      >
        {items.map((_, reverseIndex) => {
          const i = items.length - 1 - reverseIndex;
          const item = items[i];
          return (
            <div
              key={item.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="absolute left-0 top-0"
              style={{
                width: '180px',
                height: '252px',
                marginLeft: '-90px',
                marginTop: '-126px',
                transformStyle: 'preserve-3d',
              }}
            >
              <div
                className="pointer-events-none absolute inset-0 bg-transparent"
                style={{
                  transform: 'translateZ(-17px)',
                  boxShadow: '-15px 25px 25px rgba(0,0,0,0.22)',
                }}
              />

              <div
                className="absolute inset-0 flex bg-site-neutral-50"
                style={{
                  transform: 'translateZ(16px)',
                  backfaceVisibility: 'hidden',
                  boxShadow: 'inset 0 0 0 3px white',
                }}
              >
                <div className="group relative h-full w-full overflow-hidden">
                  <Image
                    src={item.coverUrl}
                    loading="lazy"
                    alt={item.title}
                    fill
                    sizes="317px"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-site-neutral-950/10 transition-colors duration-500 group-hover:bg-transparent" />
                  <div className="pointer-events-none absolute inset-0 border-[3px] border-site-neutral-50" />
                </div>
              </div>

              <div
                className="absolute inset-0 bg-site-neutral-100"
                style={{
                  transform: 'rotateY(180deg) translateZ(16px)',
                  boxShadow: 'inset 0 0 0 3px white',
                }}
              />

              <div
                className="absolute top-0 bg-site-stone-50"
                style={{
                  width: '32px',
                  height: '100%',
                  left: '50%',
                  marginLeft: '-16px',
                  transform: 'rotateY(90deg) translateZ(90px)',
                  borderTop: '3px solid white',
                  borderBottom: '3px solid white',
                  backgroundImage:
                    'repeating-linear-gradient(to right, transparent, transparent 1px, rgba(0,0,0,0.04) 2px, transparent 3px)',
                }}
              />

              <div
                className="absolute top-0 bg-site-stone-50"
                style={{
                  width: '32px',
                  height: '100%',
                  left: '50%',
                  marginLeft: '-16px',
                  transform: 'rotateY(-90deg) translateZ(90px)',
                  borderTop: '3px solid white',
                  borderBottom: '3px solid white',
                  backgroundImage:
                    'repeating-linear-gradient(to right, transparent, transparent 1px, rgba(0,0,0,0.04) 2px, transparent 3px)',
                }}
              />

              <div
                className="absolute left-0 bg-site-stone-50"
                style={{
                  width: '100%',
                  height: '32px',
                  top: '50%',
                  marginTop: '-16px',
                  transform: 'rotateX(90deg) translateZ(126px)',
                  borderLeft: '3px solid white',
                  borderRight: '3px solid white',
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, transparent, transparent 1px, rgba(0,0,0,0.04) 2px, transparent 3px)',
                }}
              />

              <div
                className="absolute left-0 bg-site-stone-50"
                style={{
                  width: '100%',
                  height: '32px',
                  top: '50%',
                  marginTop: '-16px',
                  transform: 'rotateX(-90deg) translateZ(126px)',
                  borderLeft: '3px solid white',
                  borderRight: '3px solid white',
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, transparent, transparent 1px, rgba(0,0,0,0.04) 2px, transparent 3px)',
                }}
              />
            </div>
          );
        })}
      </div>

      <div
        ref={textContainerRef}
        className="pointer-events-none absolute bottom-[4%] left-1/2 z-50 flex w-full max-w-3xl -translate-x-1/2 flex-col items-center justify-start px-6 text-center opacity-0"
        aria-live="polite"
      >
        <h3
          className="mb-3 max-w-full line-clamp-2 text-[20px] font-medium leading-tight text-site-ink md:text-[26px]"
          title={activeBook.title}
        >
          {activeBook.title}
        </h3>

        <div className="pointer-events-auto mb-3 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => selectAdjacentBook(-1)}
            disabled={activeIndex === 0}
            aria-label="选择上一册"
            title="上一册"
            className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-site-stone-700 transition-colors hover:bg-site-stone-200 hover:text-site-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <p className="max-w-[min(65vw,32rem)] text-center text-sm font-semibold text-site-red-700">
            {activeBook.volume}
          </p>
          <button
            type="button"
            onClick={() => selectAdjacentBook(1)}
            disabled={activeIndex === items.length - 1}
            aria-label="选择下一册"
            title="下一册"
            className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-site-stone-700 transition-colors hover:bg-site-stone-200 hover:text-site-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mx-auto mb-5 max-w-2xl line-clamp-2 font-serif text-sm leading-relaxed text-site-stone-600 md:text-[15px]">
          {activeBook.description}
        </p>

        {activeBookHref ? (
          <Link
            href={activeBookHref}
            aria-label={`打开《${activeBook.title}》`}
            className="pointer-events-auto relative z-[60] inline-flex min-h-11 items-center rounded-full bg-site-neutral-900 px-8 py-2.5 text-sm font-medium text-site-neutral-50 shadow-lg transition-transform hover:scale-105 hover:bg-site-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 focus-visible:ring-offset-2"
          >
            {activeBook.open.type === 'sketchbook' ? '展开游记' : '阅读笔记'}
          </Link>
        ) : (
          <button
            ref={openTriggerRef}
            type="button"
            onClick={() => {
              if (items[activeIndexRef.current]) {
                setOpenedBook(items[activeIndexRef.current]);
              }
            }}
            aria-label={`翻开《${activeBook.title}》`}
            className="pointer-events-auto relative z-[60] inline-flex min-h-11 cursor-pointer items-center rounded-full bg-site-neutral-900 px-8 py-2.5 text-sm font-medium text-site-neutral-50 shadow-lg transition-transform hover:scale-105 hover:bg-site-neutral-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 focus-visible:ring-offset-2"
          >
            翻开阅读
          </button>
        )}
      </div>

      {openedBook && (
        <OpenBookViewer
          book={openedBook}
          onClose={() => {
            setOpenedBook(null);
            window.requestAnimationFrame(() => {
              openTriggerRef.current?.focus();
            });
          }}
        />
      )}
    </div>
  );
}

function OpenBookViewer({ book, onClose }: { book: DisplayBook; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    if (reduceMotion) {
      setStep(4);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }

    const t1 = setTimeout(() => setStep(1), 50);
    const t2 = setTimeout(() => setStep(2), 650);
    const t3 = setTimeout(() => setStep(3), 850);
    const t4 = setTimeout(() => setStep(4), 1050);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onClose]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`《${book.title}》详情`}
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-site-canvas/95 font-sans backdrop-blur-md transition-opacity duration-500 ease-out ${step > 0 ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}
    >
      <button
        type="button"
        onClick={onClose}
        autoFocus
        aria-label="关闭书籍详情"
        className="absolute right-4 top-4 z-[110] inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-site-stone-300 bg-site-canvas text-site-ink transition-colors hover:bg-site-stone-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 md:right-8 md:top-8"
      >
        <X className="size-5" aria-hidden="true" />
      </button>

      <div style={{ perspective: '3000px' }}>
        <div
          className="relative aspect-[5/7] transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0"
          style={{
            width: 'min(340px, calc((100vw - 32px) / 2), calc((100dvh - 64px) * 5 / 7))',
            transformStyle: 'preserve-3d',
            transform: step > 0 ? 'translateX(50%)' : 'translateX(0px)',
          }}
        >
          <div className="absolute inset-0 flex flex-col items-center justify-start border-l border-site-stone-300 bg-site-stone-50 px-4 py-5 text-center shadow-2xl sm:px-10 sm:py-12">
            <h3 className="mb-3 line-clamp-1 text-xs font-semibold text-site-stone-700 sm:mb-6">
              {book.title}
            </h3>
            <Image
              src={book.coverUrl}
              alt={`${book.title} 封面`}
              width={340}
              height={224}
              className="mb-3 h-[42%] w-full rounded-sm object-cover opacity-90 shadow-inner grayscale contrast-125 sm:mb-6 sm:h-52"
            />
            <p className="line-clamp-5 text-justify font-serif text-xs leading-relaxed text-site-ink sm:text-sm">
              {book.description}
            </p>
            {book.href ? (
              <Link
                href={book.href}
                className="mt-4 inline-flex min-h-10 items-center rounded-full border border-site-ink/30 px-4 text-xs font-medium text-site-ink transition-colors hover:bg-site-ink hover:text-site-canvas sm:mt-6"
              >
                阅读相关笔记 →
              </Link>
            ) : null}
          </div>

          <div
            className="absolute inset-0 origin-left transition-transform duration-[1100ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0"
            style={{
              transformStyle: 'preserve-3d',
              transform: step > 0 ? 'rotateY(-180deg)' : 'rotateY(0deg)',
              zIndex: 40,
            }}
          >
            <div className="absolute inset-0 bg-site-neutral-50" style={{ backfaceVisibility: 'hidden' }}>
              <Image src={book.coverUrl} alt={`${book.title} 封面`} width={340} height={476} className="h-full w-full object-cover shadow-2xl" />
            </div>
            <div
              className="absolute inset-0 flex flex-col items-center justify-center border-l border-site-stone-200 bg-site-stone-50 px-4 py-5 text-center font-serif text-site-ink shadow-inner sm:px-10 sm:py-12"
              style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
            >
              <h2 className="mb-3 line-clamp-4 text-sm font-semibold leading-snug sm:mb-5 sm:text-lg">
                {book.title}
              </h2>
              <div className="mb-4 h-px w-12 bg-site-red-700 sm:mb-6" />
              <p className="font-sans text-xs leading-relaxed text-site-stone-600">
                作者：{book.volume}
              </p>
              <div className="mt-4 font-mono text-xs text-site-stone-600 sm:mt-6">
                {book.year} · {book.pageCount} 页
              </div>
            </div>
          </div>

          <div
            className="absolute inset-0 origin-left transition-transform duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0"
            style={{
              transformStyle: 'preserve-3d',
              transform: step > 1 ? 'rotateY(-180deg)' : 'rotateY(0deg)',
              zIndex: 30,
            }}
          >
            <div className="absolute inset-0 border-r border-site-stone-200 bg-site-neutral-50" style={{ backfaceVisibility: 'hidden' }}>
              <Image src={book.coverUrl} alt="" aria-hidden="true" width={340} height={476} className="h-full w-full object-cover opacity-10" />
            </div>
            <div className="absolute inset-0 bg-site-stone-50" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }} />
          </div>

          <div
            className="absolute inset-0 origin-left transition-transform duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0"
            style={{
              transformStyle: 'preserve-3d',
              transform: step > 2 ? 'rotateY(-180deg)' : 'rotateY(0deg)',
              zIndex: 20,
            }}
          >
            <div className="absolute inset-0 flex flex-col justify-end border-r border-site-stone-200 bg-site-neutral-50 p-4 sm:p-10" style={{ backfaceVisibility: 'hidden' }}>
              <div className="mb-4 h-1/2 w-full rounded-sm bg-site-stone-200 opacity-30" />
              <div className="mb-2 h-3 w-3/4 bg-site-stone-200" />
              <div className="h-3 w-1/2 bg-site-stone-200" />
            </div>
            <div className="absolute inset-0 bg-site-stone-50" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }} />
          </div>

          <div
            className="absolute inset-0 origin-left shadow-[-10px_0_20px_rgba(0,0,0,0.05)] transition-transform duration-[950ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:duration-0"
            style={{
              transformStyle: 'preserve-3d',
              transform: step > 3 ? 'rotateY(-180deg)' : 'rotateY(0deg)',
              zIndex: 10,
            }}
          >
            <div className="absolute inset-0 border-r border-site-stone-200 bg-site-neutral-50" style={{ backfaceVisibility: 'hidden' }} />
            <div className="absolute inset-0 bg-site-stone-50" style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }} />
          </div>
        </div>
      </div>
    </div>
  );
}
