import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { getMarketStudyCatalog } from '@/lib/finance/market-study-loader';
import { SITE_WARM_BACKGROUND } from '@/lib/site-theme';

export const metadata = {
    title: '金融频道',
    description: '投资交易、固定阶段市场研究与金融观察记录。',
};

export default async function FinanceChannelPage() {
    const catalog = await getMarketStudyCatalog();
    const studies = catalog.studies ?? [];

    return (
        <div
            className="min-h-[calc(100svh-5rem)] text-site-ink"
            style={{ backgroundColor: SITE_WARM_BACKGROUND }}
        >
            <div className="mx-auto w-full max-w-[1160px] px-6 pb-24 pt-32 sm:px-10 lg:px-12 lg:pt-40">
                <header className="border-b border-site-ink/20 pb-10">
                    <p className="mb-4 font-mono text-xs uppercase tracking-[0.24em] text-site-lime-700">
                        Finance Channel / 市场研究与投资笔记
                    </p>
                    <h1
                        className="font-serif text-4xl font-semibold tracking-tight text-site-neutral-900 sm:text-5xl"
                        style={{ fontFamily: 'var(--font-noto-serif-sc)' }}
                    >
                        金融
                    </h1>
                    <p className="mt-4 max-w-2xl text-base leading-7 text-site-stone-600 sm:text-lg">
                        聚焦固定阶段的市场数据复盘、资产回报结构与长期投资观察，所有结论以可复核的公开数据与口径披露为前提。
                    </p>
                </header>

                {studies.length > 0 ? (
                    <section aria-labelledby="finance-studies-heading" className="mt-12">
                        <div className="mb-6 flex items-baseline justify-between gap-4">
                            <h2 id="finance-studies-heading" className="text-sm font-semibold tracking-[0.12em] text-site-neutral-900">
                                已发布市场研究
                            </h2>
                            <span className="font-mono text-xs text-site-stone-600">
                                共 {studies.length} 篇研究
                            </span>
                        </div>
                        <div className="divide-y divide-site-ink/15 border-y border-site-ink/15">
                            {studies.map((study) => (
                                <Link
                                    key={study.id}
                                    href={`/blog/finance/market-studies/${study.id}`}
                                    className="group flex flex-col justify-between gap-4 py-6 transition-colors hover:bg-site-stone-200/60 sm:flex-row sm:items-center sm:px-4"
                                >
                                    <div className="min-w-0">
                                        <p className="font-mono text-xs text-site-lime-700">
                                            {study.period.label} · {study.period.start} → {study.period.end}
                                        </p>
                                        <h3 className="mt-2 font-serif text-2xl font-semibold text-site-neutral-900">
                                            {study.title}
                                        </h3>
                                        {study.subtitle && (
                                            <p className="mt-2 max-w-2xl text-sm leading-6 text-site-stone-600">
                                                {study.subtitle}
                                            </p>
                                        )}
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-site-lime-700">
                                        阅读研究
                                        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </section>
                ) : (
                    <section aria-labelledby="finance-empty-heading" className="mt-14 border border-site-stone-300 bg-site-stone-200/50 p-8 sm:p-12">
                        <p className="font-mono text-xs uppercase tracking-[0.2em] text-site-lime-700">
                            In Preparation
                        </p>
                        <h2 id="finance-empty-heading" className="mt-3 font-serif text-2xl font-semibold text-site-neutral-900 sm:text-3xl">
                            首批研究与笔记正在整理中
                        </h2>
                        <p className="mt-4 max-w-2xl text-base leading-7 text-site-stone-600">
                            金融频道目前已搭建好固定阶段行情研究与复权口径验证体系，正式文章将在完成数据核验后陆续发布。在此之前，你可以先浏览技术、创意与生活频道的已发布内容。
                        </p>
                        <div className="mt-8 flex flex-wrap items-center gap-4">
                            <Link
                                href="/blog"
                                className="inline-flex min-h-11 items-center gap-2 border border-site-ink bg-site-ink px-5 py-2.5 text-sm font-medium text-site-canvas transition-opacity hover:opacity-85"
                            >
                                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                                返回博客目录
                            </Link>
                            <Link
                                href="/blog/tech"
                                className="inline-flex min-h-11 items-center border border-site-ink/25 px-5 py-2.5 text-sm font-medium text-site-ink transition-colors hover:bg-site-stone-200"
                            >
                                逛逛技术频道 →
                            </Link>
                            <Link
                                href="/blog/life"
                                className="inline-flex min-h-11 items-center border border-site-ink/25 px-5 py-2.5 text-sm font-medium text-site-ink transition-colors hover:bg-site-stone-200"
                            >
                                逛逛生活频道 →
                            </Link>
                        </div>
                    </section>
                )}
            </div>
        </div>
    );
}
