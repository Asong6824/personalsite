import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import type { MarketStudyArtifact } from "@/lib/finance/market-study-schema";
import StockStageChart from "./StockStageChart";
import StudyMetricStrip from "./StudyMetricStrip";
import StudySourceDisclosure from "./StudySourceDisclosure";

interface MarketStudySectionProps {
  study: MarketStudyArtifact;
  compact?: boolean;
}

function formatPct(value: number | null) {
  if (value === null) return "—";
  return new Intl.NumberFormat("zh-CN", {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  }).format(value);
}

export default function MarketStudySection({ study, compact = false }: MarketStudySectionProps) {
  const HeadingTag = compact ? "h2" : "h1";

  return (
    <section className={compact ? "mx-auto mb-24 max-w-7xl px-6 md:mb-32" : "mx-auto w-full max-w-7xl px-5 pb-24 pt-24 sm:px-8 md:pt-28"}>
      {!compact && (
        <nav
          aria-label="面包屑导航"
          className="mb-8 flex flex-wrap items-center gap-2 font-mono text-xs text-site-stone-600"
        >
          <Link href="/blog" className="transition-colors hover:text-site-ink">
            博客
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/blog/finance" className="transition-colors hover:text-site-ink">
            金融
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-medium text-site-emerald-900">
            {study.title}
          </span>
        </nav>
      )}

      <div className="mb-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.45fr)] lg:items-end">
        <div>
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-site-emerald-700">
            Market stage study · {study.period.label}
          </p>
          <HeadingTag
            className={
              compact
                ? "text-3xl font-bold leading-tight text-site-emerald-950 md:text-4xl"
                : "text-4xl font-bold leading-tight text-site-emerald-950 md:text-5xl"
            }
            style={{ fontFamily: "var(--font-noto-serif-sc)" }}
          >
            {study.title}
          </HeadingTag>
          <p className="mt-4 max-w-3xl text-base leading-7 text-site-neutral-600">{study.subtitle}</p>
        </div>
        <div className="lg:text-right">
          <p className="font-mono text-sm text-site-emerald-900">
            {study.period.start} → {study.period.end}
          </p>
          <p className="mt-2 text-xs text-site-stone-600">
            版本 {study.version} · 截至 {study.source.retrievedAt}
          </p>
          {compact && (
            <Link
              href={`/blog/finance/market-studies/${study.id}`}
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-site-emerald-700 hover:underline"
            >
              打开完整研究 <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      {!compact && (
        <div className="mb-8 max-w-4xl border-l-2 border-site-amber-600 pl-5 text-sm leading-7 text-site-neutral-700">
          <p>{study.summary}</p>
          {study.thesis && <p className="mt-2 font-semibold text-site-emerald-900">研究判断：{study.thesis}</p>}
        </div>
      )}

      <StudyMetricStrip study={study} />
      <div className="mt-8 min-w-0">
        <StockStageChart study={study} compact={compact} />
      </div>

      <details className="mt-6 border border-site-neutral-300 bg-site-stone-50/70 px-5 py-4 text-sm text-site-neutral-700">
        <summary className="cursor-pointer font-medium text-site-emerald-950 focus-visible:outline-none focus-visible:underline">
          查看图表数据摘要表（键盘与无障碍可读）
        </summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[30rem] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-site-neutral-300 font-mono text-site-stone-600">
                <th className="py-2 pr-4">标的</th>
                <th className="py-2 pr-4">名称</th>
                <th className="py-2 pr-4">阶段总回报</th>
                <th className="py-2 pr-4">最大回撤</th>
                <th className="py-2">交易日数</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-site-neutral-200">
              {study.instruments.map((inst) => (
                <tr key={inst.id}>
                  <td className="py-2 pr-4 font-mono font-semibold text-site-emerald-950">{inst.symbol}</td>
                  <td className="py-2 pr-4">{inst.name}</td>
                  <td className="py-2 pr-4 font-mono">{formatPct(inst.metrics.totalReturn)}</td>
                  <td className="py-2 pr-4 font-mono">{formatPct(inst.metrics.maxDrawdown)}</td>
                  <td className="py-2 font-mono">{inst.metrics.tradingDays}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      <div className="mt-8">
        <StudySourceDisclosure study={study} />
      </div>
    </section>
  );
}
