"use client";

import React from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import StockComparisonChart from '../../../components/features/StockComparisonChart';

export default function Page() {
  const ranges = [
    { id: 'q1-2025', label: '2025 Q1', start: '2025-01-01', end: '2025-03-31' },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl min-w-0 px-6 pb-16 pt-28 sm:px-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-site-ink/15 pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-site-stone-600">
            Internal Demo / 非公开索引
          </p>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-site-ink">
            数据集图表演示
          </h1>
        </div>
        <Link
          href="/blog"
          className="inline-flex min-h-11 items-center gap-2 border border-site-ink/20 px-4 py-2 text-sm text-site-ink transition-colors hover:bg-site-stone-200"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回博客目录
        </Link>
      </div>
      <StockComparisonChart
        symbols={["AAPL", "MSFT"]}
        ranges={ranges}
        defaultRangeId={ranges[0].id}
        datasetId={"stocks-aapl-msft-demo"}
        theme={'light'}
      />
    </div>
  );
}
