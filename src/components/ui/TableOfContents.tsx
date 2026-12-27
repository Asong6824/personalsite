"use client";

import { useState, useEffect } from 'react';
import { ChevronDown, ListTree } from 'lucide-react';

interface HeadingItem {
  id: string;
  text: string;
  level: number;
}

function useArticleHeadings() {
  const [headings, setHeadings] = useState<HeadingItem[]>([]);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    const headingElements = document.querySelectorAll('article .prose h2, article .prose h3, article .prose h4');
    const headingData: HeadingItem[] = Array.from(headingElements).map((heading, index) => {
      let cleanText = (heading.textContent || '').trim();
      if (cleanText.endsWith('#')) {
        cleanText = cleanText.slice(0, -1).trim();
      }

      return {
        id: heading.id || `heading-${index}`,
        text: cleanText,
        level: parseInt(heading.tagName.charAt(1), 10),
      };
    });

    const uniqueHeadings = headingData.filter((heading, index, array) => {
      return array.findIndex((h) => h.text === heading.text && h.level === heading.level) === index;
    });

    const filteredHeadings = uniqueHeadings.filter((heading) => heading.text.length > 0);
    setHeadings(filteredHeadings);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      {
        rootMargin: '-20% 0% -35% 0%',
        threshold: 0,
      }
    );

    headingElements.forEach((heading) => {
      if (heading.id) {
        observer.observe(heading);
      }
    });

    return () => {
      headingElements.forEach((heading) => {
        if (heading.id) {
          observer.unobserve(heading);
        }
      });
    };
  }, []);

  const scrollToHeading = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
    const navbarOffset = 96;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: elementPosition - navbarOffset,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  return { headings, activeId, scrollToHeading };
}

export function TableOfContents() {
  const { headings, activeId, scrollToHeading } = useArticleHeadings();

  if (headings.length === 0) {
    return null;
  }

  const borderColor = 'var(--channel-border)';
  const activeColor = 'var(--channel-ink)';
  const mutedColor = 'var(--channel-muted)';

  return (
    <nav aria-label="文章目录">
      <div className="border-l pl-4" style={{ borderColor }}>
        <h2 className="mb-4 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: mutedColor }}>
          目录
        </h2>
        <ul className="space-y-2.5 text-[13px] leading-5">
          {headings.map((heading, index) => {
            const isActive = activeId === heading.id;
            const indentRem = Math.max(heading.level - 2, 0) * 0.65;

            return (
              <li key={`${heading.id}-${index}`}>
                <button
                  type="button"
                  onClick={() => scrollToHeading(heading.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`-ml-[17px] block w-full cursor-pointer border-l-2 py-0.5 text-left transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-site-blue-600 ${
                    isActive ? 'font-medium' : 'border-transparent hover:opacity-80'
                  }`}
                  style={{
                    paddingLeft: `calc(${indentRem}rem + 13px)`,
                    borderColor: isActive ? activeColor : 'transparent',
                    color: isActive ? activeColor : mutedColor,
                  }}
                >
                  <span className="line-clamp-2 break-words">{heading.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

export function MobileTableOfContents() {
  const { headings, activeId, scrollToHeading } = useArticleHeadings();
  const [open, setOpen] = useState(false);

  if (headings.length < 2) {
    return null;
  }

  return (
    <div className="mb-8 border border-[var(--channel-border)] bg-[color-mix(in_srgb,var(--channel-card)_55%,transparent)] xl:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-article-toc"
        className="flex min-h-12 w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-medium text-[var(--channel-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-site-blue-600"
      >
        <span className="inline-flex items-center gap-2">
          <ListTree className="h-4 w-4 text-[var(--channel-muted)]" aria-hidden="true" />
          <span>文章目录（{headings.length} 节）</span>
        </span>
        <ChevronDown
          className={`h-4 w-4 text-[var(--channel-muted)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <nav
          id="mobile-article-toc"
          aria-label="文章目录"
          className="border-t border-[var(--channel-border)] px-4 py-3"
        >
          <ul className="max-h-72 space-y-1.5 overflow-y-auto text-sm">
            {headings.map((heading, index) => {
              const isActive = activeId === heading.id;
              const indentRem = Math.max(heading.level - 2, 0) * 0.85;
              return (
                <li key={`${heading.id}-${index}`}>
                  <button
                    type="button"
                    onClick={() => {
                      scrollToHeading(heading.id);
                      setOpen(false);
                    }}
                    aria-current={isActive ? 'location' : undefined}
                    className={`block min-h-9 w-full cursor-pointer py-1 text-left transition-colors ${
                      isActive ? 'font-semibold text-[var(--channel-ink)]' : 'text-[var(--channel-muted)] hover:text-[var(--channel-ink)]'
                    }`}
                    style={{ paddingLeft: `${indentRem}rem` }}
                  >
                    {heading.text}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
